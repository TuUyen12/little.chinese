import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { access, mkdir, rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const modelBase = 'https://huggingface.co/csukuangfj/sherpa-onnx-zipformer-ctc-small-zh-int8-2025-07-16/resolve/220fccc064f49a904d0db9500e4d7e50a9da2490/';
const modelFiles = {
  'model.int8.onnx': '32e5f17cc9a77d480f8d94bda97b7cc7a40965b6651b35385813f561a74129c8',
  'tokens.txt': '6fed8c6c248516f38e7faa19404b57413e8ce259f1cbc1fa4aebc86eac32fdfd',
};
const segmenter = new Intl.Segmenter('zh-CN', { granularity: 'word' });
const units = text => text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]/gu) ?? [];
const erhuaSpellings = new Set(['这儿', '那儿', '哪儿']);
const comparisonUnits = word => units(erhuaSpellings.has(word) ? word.slice(0, -1) : word);
export const speechSampleRate = 16000;
export const maxSpeechSeconds = 18;
const speechModelDirectory = resolve(process.env.LITTLE_SPEECH_MODEL_DIR ||
  join(process.env.LITTLE_DATA_DIR || fileURLToPath(new URL('./.little-data/', import.meta.url)), 'speech-model'));

async function ensureModelFile(directory, filename, expectedHash) {
  const path = join(directory, filename);
  if (await access(path).then(() => true, () => false)) return;
  const download = path + '.' + process.pid + '.part';
  try {
    const response = await fetch(modelBase + filename, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error('Speech model download returned ' + response.status);
    const hash = createHash('sha256');
    const verify = new Transform({ transform(chunk, encoding, done) {
      hash.update(chunk);
      done(null, chunk);
    } });
    await pipeline(response.body, verify, createWriteStream(download));
    if (hash.digest('hex') !== expectedHash) throw new Error('Speech model checksum did not match for ' + filename);
    await rename(download, path);
  } finally {
    await rm(download, { force: true });
  }
}

function modelConfig(directory) {
  return {
    featConfig: { sampleRate: speechSampleRate, featureDim: 80 },
    modelConfig: {
      zipformerCtc: { model: join(directory, 'model.int8.onnx') },
      tokens: join(directory, 'tokens.txt'), provider: 'cpu', numThreads: 1,
    },
    decodingMethod: 'greedy_search',
  };
}

if (!isMainThread && workerData?.speechModelDirectory) {
  const { default: sherpa } = await import('sherpa-onnx');
  const recognizer = sherpa.createOfflineRecognizer(modelConfig(workerData.speechModelDirectory));
  if (!recognizer.handle) throw new Error('Mandarin model failed to initialize');
  parentPort.postMessage('ready');
  parentPort.on('message', samples => {
    const stream = recognizer.createStream();
    try {
      stream.acceptWaveform(speechSampleRate, samples);
      recognizer.decode(stream);
      parentPort.postMessage(recognizer.getResult(stream).text);
    } finally { stream.free(); }
  });
}

function wasmRecognizer(directory) {
  const worker = new Worker(new URL(import.meta.url), {
    workerData: { speechModelDirectory: directory }, execArgv: [],
  });
  function request(send) {
    worker.ref();
    return new Promise((resolve, reject) => {
      const onMessage = text => {
        worker.off('exit', onExit);
        worker.unref();
        resolve(text);
      };
      const onExit = code => {
        worker.off('message', onMessage);
        reject(new Error('Mandarin recognition worker exited (' + code + ')'));
      };
      worker.once('message', onMessage);
      worker.once('exit', onExit);
      send?.();
    });
  }
  worker.on('error', error => console.error('Mandarin recognition worker:', error));
  worker.on('exit', () => { model = undefined; });
  return request().then(() => samples => request(() => worker.postMessage(samples, [samples.buffer])));
}

async function prepareModelFiles(directory) {
  await mkdir(directory, { recursive: true });
  for (const [filename, digest] of Object.entries(modelFiles)) await ensureModelFile(directory, filename, digest);
}

let model;
export function prepareRecognizer() {
  if (!model) model = (async () => {
    await prepareModelFiles(speechModelDirectory);
    let sherpa;
    try { ({ default: sherpa } = await import('sherpa-onnx-node')); }
    // Keep recognition available on systems that block native Node extensions.
    catch { return wasmRecognizer(speechModelDirectory); }
    const recognizer = new sherpa.OfflineRecognizer(modelConfig(speechModelDirectory));
    return async samples => {
      const stream = recognizer.createStream();
      stream.acceptWaveform({ samples, sampleRate: speechSampleRate });
      return (await recognizer.decodeAsync(stream)).text;
    };
  })().catch(error => { model = undefined; throw error; });
  return model;
}

export async function recognizeMandarin(pcm) {
  const samples = new Float32Array(pcm.length / 2);
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    samples[i] = pcm.readInt16LE(i * 2) / 32768;
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  if (peak < 0.005) return '';
  const recognize = await prepareRecognizer();
  return (await recognize(samples)).trim();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && isMainThread) {
  await prepareModelFiles(speechModelDirectory);
  console.log('Mandarin model files ready');
}

export function gradeSpeech(reference, transcript) {
  // A recognizer can transcribe these locatives without writing the erhua suffix.
  const referenceWords = Array.from(segmenter.segment(reference), part => part.segment);
  const expected = referenceWords.flatMap(comparisonUnits);
  const heard = Array.from(segmenter.segment(transcript), part => comparisonUnits(part.segment)).flat();
  if (!heard.length) return null;
  const distance = Array.from({ length: expected.length + 1 }, (_, row) => [row]);
  for (let j = 1; j <= heard.length; j++) distance[0][j] = j;
  for (let i = 1; i <= expected.length; i++) {
    for (let j = 1; j <= heard.length; j++) {
      distance[i][j] = Math.min(distance[i - 1][j] + 1, distance[i][j - 1] + 1,
        distance[i - 1][j - 1] + Number(expected[i - 1] !== heard[j - 1]));
    }
  }

  let i = expected.length, j = heard.length, matched = 0;
  const alignment = [], extra = [];
  while (i || j) {
    const cost = distance[i][j];
    if (i && j && expected[i - 1] === heard[j - 1] && cost === distance[i - 1][j - 1]) {
      alignment[--i] = { heard: heard[--j], status: 'match' };
      matched++;
    } else if (i && j && cost === distance[i - 1][j - 1] + 1) {
      alignment[--i] = { heard: heard[--j], status: 'different' };
    } else if (i && cost === distance[i - 1][j] + 1) {
      alignment[--i] = { heard: '', status: 'missing' };
    } else {
      extra.push(heard[--j]);
    }
  }

  const words = [];
  let start = 0;
  for (const segment of referenceWords) {
    const size = comparisonUnits(segment).length;
    if (!size) continue;
    const characters = alignment.slice(start, start + size);
    start += size;
    words.push({ expected: segment, heard: characters.map(char => char.heard).join(''),
      status: characters.every(char => char.status === 'match') ? 'match'
        : characters.every(char => char.status === 'missing') ? 'missing' : 'different' });
  }
  const edits = distance[expected.length][heard.length];
  return { transcript, score: Math.round(100 * (1 - edits / Math.max(expected.length, heard.length))),
    matched, total: expected.length, words, extra: extra.reverse().join('') };
}
