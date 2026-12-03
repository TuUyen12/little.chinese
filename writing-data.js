import { readFile } from 'node:fs/promises';
import { vocabulary } from './public/content.js';

const read = path => readFile(new URL(path, import.meta.url), 'utf8').then(JSON.parse);
const [beginner, other, extra, metadata, terms] = await Promise.all([
  read('./public/strokes/hsk1.json'), read('./public/strokes/sample.json'),
  read('./data/writing-strokes.json'), read('./public/flashcard-hanzi.json'),
  read('./data/practice-vocabulary.json'),
]);

export const writingStrokes = new Map(Object.entries({ ...beginner, ...other, ...extra }));
export const writingCatalog = [];
export const writingWords = new Map();
const termsByReading = new Map();

function add(han, pinyin, meaning, level) {
  const chars = [...new Set(han.match(/\p{Script=Han}/gu))];
  if (!chars.length) return;
  const key = JSON.stringify([han, pinyin.normalize('NFC'), meaning]);
  const existing = termsByReading.get(key);
  if (existing) {
    if (level && !existing.levels.includes(level)) existing.levels.push(level);
    return;
  }
  const entry = { han, pinyin, meaning, levels: level ? [level] : [], chars: chars.filter(char => writingStrokes.has(char)) };
  termsByReading.set(key, entry);
  writingCatalog.push(entry);
  const spellings = writingWords.get(han) ?? [];
  spellings.push(entry);
  writingWords.set(han, spellings);
}

for (const word of vocabulary.filter(word => word.official)) add(word.han, word.pinyin, word.meaning, word.level);
const curriculum = new Set(writingWords.keys());
for (const word of vocabulary.filter(word => !word.official && !curriculum.has(word.han))) add(word.han, word.pinyin, word.meaning);
for (const [han, pinyin, , meaning] of terms) if (!curriculum.has(han)) add(han, pinyin, meaning);
for (const [char, data] of writingStrokes) {
  if (!writingWords.has(char)) add(char, (metadata[char]?.pinyin ?? data.pinyin ?? []).join(' / '), '');
}
