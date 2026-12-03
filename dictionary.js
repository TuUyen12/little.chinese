import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { vocabulary } from './public/content.js';

const termLimit = 24;
const groupLimit = 8;
const segmentPattern = /\p{Script=Han}+/gu;

export async function seedDictionary(database, sql) {
  const extra = JSON.parse(await readFile(new URL('./data/practice-vocabulary.json', import.meta.url), 'utf8'));
  const official = vocabulary.filter(word => word.official);
  const known = new Set(official.map(word => word.han));
  const additional = new Map();
  for (const entry of extra) {
    const [han, pinyin, pos, meaning, source] = entry;
    const id = 'extra:' + han + ':' + pinyin;
    if (!known.has(han)) additional.set(id, [id, 'practice', han, pinyin, pos, meaning, source]);
  }
  const terms = [
    ...official.map(word => ['hsk:' + word.syllabusId, 'hsk', word.han, word.pinyin, word.pos, word.meaning, 'cti-syllabus']),
    ...additional.values(),
  ];
  const key = 'dictionary:' + createHash('sha256').update(JSON.stringify(terms)).digest('hex');
  if (await sql.get('SELECT key FROM app_metadata WHERE key = ?', key)) return;
  const statements = [];
  for (let index = 0; index < terms.length; index += 50) {
    const page = terms.slice(index, index + 50);
    statements.push({
      sql: `INSERT INTO dictionary_terms (id, collection, han, pinyin, pos, meaning, source) VALUES
        ${page.map(() => '(?, ?, ?, ?, ?, ?, ?)').join(', ')}
        ON CONFLICT(id) DO UPDATE SET pinyin = excluded.pinyin, pos = excluded.pos, meaning = excluded.meaning,
          han = excluded.han, source = excluded.source`,
      args: page.flat(),
    });
  }
  statements.push({ sql: 'INSERT OR IGNORE INTO app_metadata VALUES (?)', args: [key] });
  await database.batch(statements, 'write');
}

function preferCurriculum(entries) {
  const official = entries.filter(entry => entry.collection === 'hsk');
  return (official.length ? official : entries).map(({ han, pinyin, pos, meaning }) => ({ han, pinyin, pos, meaning }));
}

export async function dictionaryEntries(sql, text) {
  const segments = (text.match(segmentPattern) ?? []).map(segment => Array.from(segment));
  const candidates = new Set();
  for (const chars of segments) {
    for (let start = 0; start < chars.length; start++) {
      for (let end = start + 1; end <= Math.min(chars.length, start + termLimit); end++) {
        candidates.add(chars.slice(start, end).join(''));
      }
    }
  }
  if (!candidates.size) return { exact: false, entries: [] };
  const rows = await sql.all(`SELECT collection, han, pinyin, pos, meaning FROM dictionary_terms
    WHERE han IN (${Array(candidates.size).fill('?').join(', ')}) ORDER BY id`, ...candidates);
  const terms = new Map();
  for (const row of rows) {
    if (!terms.has(row.han)) terms.set(row.han, []);
    terms.get(row.han).push(row);
  }
  if (terms.has(text)) return { exact: true, entries: preferCurriculum(terms.get(text)) };
  const matches = new Set();
  for (const chars of segments) {
    for (let start = 0; start < chars.length && matches.size < groupLimit;) {
      let size = Math.min(chars.length - start, termLimit);
      while (size && !terms.has(chars.slice(start, start + size).join(''))) size--;
      if (size) matches.add(chars.slice(start, start + size).join(''));
      start += size || 1;
    }
  }
  return { exact: false, entries: Array.from(matches).flatMap(han => preferCurriculum(terms.get(han))) };
}
