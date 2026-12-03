import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { vocabulary } from '../public/content.js';

// Pass a directory containing the upstream files documented in README.md.
const source = process.argv[2];
const input = name => readFileSync(join(source, name), 'utf8');
const content = new Map(vocabulary.map(word => [word.han + '|' + word.pinyin, word]));
const chars = new Set(vocabulary.flatMap(word => [...word.han]));
const headwords = new Set(vocabulary.map(word => word.han));
const entries = new Map();
const referenceForms = new Map([
  ['好玩儿|hǎowánr', ['好玩', 'hǎowán']],
  ['面条儿|miàntiáor', ['面条', 'miàntiáo']],
  ['一点儿|yìdiǎnr', ['一点', 'yīdiǎn']],
  ['那里|nàlǐ', ['那里', 'nàli']],
]);
for (const [headword] of referenceForms.values()) headwords.add(headword);

function accent(syllable) {
  const match = /^([a-zü:]+)([1-5])$/i.exec(syllable);
  if (!match) return syllable;
  const plain = match[1].replace(/u:/gi, 'ü');
  const tone = Number(match[2]);
  const vowel = plain.search(/[ae]/i);
  const ou = plain.toLowerCase().indexOf('ou');
  const last = Array.from(plain.matchAll(/[iouü]/gi)).at(-1)?.index;
  const index = vowel >= 0 ? vowel : ou >= 0 ? ou : last;
  const mark = ['', '\u0304', '\u0301', '\u030c', '\u0300', ''][tone];
  if (index === undefined) return plain + mark;
  return (plain.slice(0, index + 1) + mark + plain.slice(index + 1)).normalize('NFC');
}

const compact = value => value.normalize('NFC').replace(/[\s'’\-]/g, '').toLowerCase();
const bare = value => compact(value).normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g, '').normalize('NFC');
const raw = gunzipSync(readFileSync(join(source, 'little-cedict.gz'))).toString('utf8');
for (const line of raw.split(/\r?\n/)) {
  const match = /^(\S+) (\S+) \[([^\]]+)\] \/(.+)\/$/.exec(line);
  if (!match || !headwords.has(match[2])) continue;
  const reading = match[3].split(/ +/).map(accent).join(' ');
  const senses = match[4].split('/').filter(gloss =>
    !/^(CL:|see |variant of |old variant of |erhua variant of |surname\b|used in\b)/i.test(gloss));
  if (!senses.length) continue;
  const rows = entries.get(match[2]) ?? [];
  rows.push({ traditional: match[1], reading, senses });
  entries.set(match[2], rows);
}
const cedict = {};
for (const [key, word] of content) {
  const [headword, pinyin] = referenceForms.get(key) ?? [word.han, word.pinyin];
  const options = (entries.get(headword) ?? []).filter(option => key !== '只|zhī' || option.traditional === '隻');
  const readings = pinyin.split('/').map(compact);
  const exact = options.filter(option => readings.includes(compact(option.reading)));
  const possible = options.filter(option => readings.some(reading => bare(reading) === bare(option.reading)));
  const reference = exact.length ? exact : possible.length === 1 ? possible : [];
  const glosses = [...new Set(reference.flatMap(option => option.senses))].slice(0, 6);
  if (glosses.length) cedict[key] = glosses;
}

const radicalCodes = new Map();
for (const line of input('little-radicals.txt').split(/\r?\n/)) {
  if (!line || line.startsWith('#')) continue;
  const [index, , hex] = line.split(';').map(value => value.trim());
  if (hex) radicalCodes.set(index, String.fromCodePoint(Number.parseInt(hex, 16)));
}
const indexes = new Map();
for (const line of input('little-unihan-index.txt').split(/\r?\n/)) {
  if (!line.startsWith('U+') || !line.includes('\tkRSUnicode\t')) continue;
  const [code, , values] = line.split('\t');
  const han = String.fromCodePoint(Number.parseInt(code.slice(2), 16));
  if (!chars.has(han)) continue;
  const radicals = values.split(' ').map(value => radicalCodes.get(value.split('.')[0])).filter(Boolean);
  indexes.set(han, [...new Set(radicals)]);
}
const hanzi = {};
for (const line of input('little-mmah.txt').trim().split(/\r?\n/)) {
  const item = JSON.parse(line);
  if (!chars.has(item.character)) continue;
  const parts = Array.from(item.decomposition ?? '').filter(char => /\p{Script=Han}/u.test(char));
  hanzi[item.character] = {
    pinyin: item.pinyin,
    definition: item.definition ?? '',
    radical: indexes.get(item.character) ?? [],
    parts: parts.length > 1 && !/[？?]/u.test(item.decomposition) ? parts : [],
  };
}
for (const [han, radical] of indexes) {
  if (!hanzi[han]) hanzi[han] = { pinyin: [], definition: '', radical, parts: [] };
}

const prettyRows = object => '{\n' + Object.entries(object).map(([key, value]) => '  ' + JSON.stringify(key) + ': ' + JSON.stringify(value)).join(',\n') + '\n}\n';
writeFileSync(new URL('../public/flashcard-cedict.json', import.meta.url), prettyRows(cedict));
writeFileSync(new URL('../public/flashcard-hanzi.json', import.meta.url), prettyRows(hanzi));
console.log({ words: content.size, dictionaryMatches: Object.keys(cedict).length, characters: chars.size, foundCharacters: Object.keys(hanzi).length });

