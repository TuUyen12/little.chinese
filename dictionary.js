import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';

const decompress = promisify(gunzip);
let dictionary;

export function accent(syllable) {
  const match = /^([a-zü:]+)([1-5])$/i.exec(syllable);
  if (!match) return syllable;
  const plain = match[1].replace(/u:/gi, 'ü');
  const vowel = plain.search(/[ae]/i);
  const ou = plain.toLowerCase().indexOf('ou');
  const last = Array.from(plain.matchAll(/[iouü]/gi)).at(-1)?.index;
  const index = vowel >= 0 ? vowel : ou >= 0 ? ou : last;
  const mark = ['', '\u0304', '\u0301', '\u030c', '\u0300', ''][Number(match[2])];
  if (index === undefined) return plain + mark;
  return (plain.slice(0, index + 1) + mark + plain.slice(index + 1)).normalize('NFC');
}

async function loadDictionary() {
  const compressed = await readFile(new URL('./data/cedict-ts.u8.gz', import.meta.url));
  const lines = (await decompress(compressed)).toString('utf8').split(/\r?\n/);
  const index = new Map();
  for (const line of lines) {
    const entry = /^(\S+) (\S+) \[([^\]]+)\] \/(.+)\/$/.exec(line);
    if (!entry) continue;
    const [, traditional, simplified, reading, gloss] = entry;
    const pinyin = reading.split(/ +/).map(accent).join(' ');
    const senses = gloss.split('/').filter(Boolean);
    for (const han of new Set([traditional, simplified])) {
      const readings = index.get(han) ?? new Map();
      readings.set(pinyin, [...new Set([...(readings.get(pinyin) ?? []), ...senses])]);
      index.set(han, readings);
    }
  }
  return index;
}

export async function dictionaryEntries(han) {
  dictionary ??= loadDictionary().catch(error => {
    dictionary = undefined;
    throw error;
  });
  const entries = (await dictionary).get(han);
  return Array.from(entries ?? [], ([pinyin, senses]) => ({ pinyin, senses }));
}
