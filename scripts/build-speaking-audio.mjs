import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { levels, sentenceBank } from '../public/content.js';

async function makeClips({ texts, model, ffmpeg }) {
  const kokoro = {
    model: join(model, 'model.int8.onnx'),
    voices: join(model, 'voices.bin'),
    tokens: join(model, 'tokens.txt'),
    lexicon: ['lexicon-us-en.txt', 'lexicon-zh.txt'].map(file => join(model, file)).join(','),
  };
  const cpu = { numThreads: 1, provider: 'cpu' };
  const config = {
    ruleFsts: ['phone-zh.fst', 'date-zh.fst', 'number-zh.fst'].map(file => join(model, file)).join(','),
    maxNumSentences: 1,
  };
  const native = await import('sherpa-onnx-node').then(module => module.default, () => null);
  const tts = native ? new native.OfflineTts({ ...config, model: { ...cpu, kokoro } })
    : (await import('sherpa-onnx')).default.createOfflineTts({ ...config,
      offlineTtsModelConfig: { ...cpu, offlineTtsKokoroModelConfig: kokoro },
    });
  try {
    for (const text of texts) {
      // zf_001 is a Mandarin voice from Kokoro v1.1-zh.
      const voiceConfig = { sid: 3, speed: .91, silenceScale: .38 };
      const result = native ? tts.generate({ text, generationConfig: voiceConfig }) : tts.generateWithConfig(text, voiceConfig);
      const samples = result.samples;
      const first = samples.findIndex(value => Math.abs(value) >= .008);
      const last = samples.findLastIndex(value => Math.abs(value) >= .008);
      if (first < 0 || last - first < result.sampleRate * .2) throw Error('Empty voice sample: ' + text);
      const head = Math.max(0, first - Math.round(result.sampleRate * .10));
      const end = Math.min(samples.length, last + Math.round(result.sampleRate * .17));
      const voice = samples.subarray(head, end);
      let peak = 0, power = 0;
      for (const sample of voice) {
        peak = Math.max(peak, Math.abs(sample));
        power += sample * sample;
      }
      const gain = Math.min(.89 / peak, .14 / Math.sqrt(power / voice.length));
      const audio = voice.map(sample => sample * gain);
      const mp3 = spawnSync(ffmpeg, [
        '-hide_banner', '-v', 'error', '-f', 'f32le', '-ar', String(result.sampleRate), '-ac', '1', '-i', 'pipe:0',
        '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '0', '-f', 'mp3', 'pipe:1',
      ], { input: Buffer.from(audio.buffer, audio.byteOffset, audio.byteLength), windowsHide: true });
      if (mp3.status !== 0 || !mp3.stdout.length) throw (mp3.error ?? Error(mp3.stderr.toString()));
      const clip = Uint8Array.from(mp3.stdout);
      parentPort.postMessage(clip, [clip.buffer]);
    }
  } finally { tts.free?.(); }
}

function buildChunk(config, onClip) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: config });
    const clips = [];
    worker.on('message', clip => { clips.push(clip); onClip(); });
    worker.once('error', reject);
    worker.once('exit', code => {
      if (code || clips.length !== config.texts.length) reject(Error('Audio worker stopped early'));
      else resolve(clips);
    });
  });
}

async function buildBank() {
  const [modelDir, ffmpeg = 'ffmpeg', concurrency = Math.min(availableParallelism(), 4)] = process.argv.slice(2);
  if (!modelDir || !/^\d+$/.test(String(concurrency)) || Number(concurrency) < 1) {
    throw Error('Usage: node scripts/build-speaking-audio.mjs KOKORO_MODEL_DIR [FFMPEG] [WORKERS]');
  }
  const texts = [...new Set(levels.flatMap(level => sentenceBank(level.id).map(row => row.text)))];
  const chunkSize = Math.ceil(texts.length / Number(concurrency));
  let generated = 0;
  const onClip = () => { if (++generated % 25 === 0) console.log('Generated', generated, '/', texts.length); };
  const jobs = [];
  for (let start = 0; start < texts.length; start += chunkSize) {
    jobs.push(buildChunk({ texts: texts.slice(start, start + chunkSize), model: resolve(modelDir), ffmpeg }, onClip));
  }
  const clips = (await Promise.all(jobs)).flat();
  const manifest = {};
  let offset = 0;
  for (const [index, text] of texts.entries()) {
    const length = clips[index].byteLength;
    manifest[createHash('sha256').update(text).digest('hex')] = [offset, length];
    offset += length;
  }
  const data = new URL('../data/speaking/', import.meta.url);
  mkdirSync(data, { recursive: true });
  writeFileSync(new URL('audio.bin', data), Buffer.concat(clips));
  writeFileSync(new URL('index.json', data), JSON.stringify(manifest) + '\n');
  console.log(texts.length + ' Mandarin recordings, ' + offset + ' bytes');
}

if (isMainThread) await buildBank();
else await makeClips(workerData);
