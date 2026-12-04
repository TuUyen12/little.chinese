import { createServer } from 'node:http';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { open, readFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, inWriteTransaction } from './database.js';
import { dictionaryEntries, seedDictionary } from './dictionary.js';
import { writingCatalog, writingStrokes, writingWords } from './writing-data.js';
import { buildLearnedWorkbook } from './vocabulary-xlsx.js';
import { gradeSpeech, maxSpeechSeconds, prepareRecognizer, recognizeMandarin, speechSampleRate } from './speech-recognition.js';
import { levels, lessonById, wordById, goals, currentLevels, writingSets, questionsFor, sentenceBank, dateInVietnam, dayOffset, calendarDaysBetween, mockMinutes, learnedWorkbookName } from './public/content.js';

const scryptAsync = promisify(scrypt);
const root = fileURLToPath(new URL('./public/', import.meta.url));
const dataDir = resolve(process.env.LITTLE_DATA_DIR || fileURLToPath(new URL('./.little-data/', import.meta.url)));
const onRender = process.env.RENDER === 'true';
const onNorthflank = Boolean(process.env.NF_OBJECT_ID);
const northflankHost = onNorthflank && (process.env.NF_HOSTS_CUSTOM || process.env.NF_HOSTS)?.split(',')[0].trim();
const configuredOrigin = process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL || (northflankHost && 'https://' + northflankHost);
const publicOrigin = configuredOrigin ? new URL(configuredOrigin).origin : null;
if (onNorthflank && !publicOrigin?.startsWith('https://')) {
  throw Error('Cần mở cổng HTTP công khai trên Northflank hoặc đặt PUBLIC_ORIGIN bằng địa chỉ HTTPS.');
}
const { client: database, sql } = await openDatabase(join(dataDir, 'little.sqlite'));
const writeTransaction = work => inWriteTransaction(database, work);
await database.executeMultiple(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    salt TEXT NOT NULL, password_hash TEXT NOT NULL, plan TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS progress (
    user_id INTEGER NOT NULL REFERENCES users(id), key TEXT NOT NULL,
    score INTEGER, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, key)
  );
  CREATE TABLE IF NOT EXISTS bookmarks (
    user_id INTEGER NOT NULL REFERENCES users(id), word TEXT NOT NULL, PRIMARY KEY (user_id, word)
  );
  CREATE TABLE IF NOT EXISTS exams (
    id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), level TEXT NOT NULL,
    deadline INTEGER NOT NULL, answers TEXT NOT NULL DEFAULT '[]', finished INTEGER, score INTEGER
  );
  CREATE TABLE IF NOT EXISTS user_vocabulary (
    id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
    han TEXT NOT NULL, pinyin TEXT NOT NULL, pos TEXT NOT NULL, meaning TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '', mastered INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS user_vocabulary_word ON user_vocabulary (user_id, han);
  CREATE INDEX IF NOT EXISTS exams_user_level ON exams (user_id, level, finished);
  CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions (expires);
  CREATE TABLE IF NOT EXISTS app_metadata (key TEXT PRIMARY KEY);
  CREATE TABLE IF NOT EXISTS dictionary_terms (
    id TEXT PRIMARY KEY, collection TEXT NOT NULL CHECK (collection IN ('hsk', 'practice')),
    han TEXT NOT NULL, pinyin TEXT NOT NULL, pos TEXT NOT NULL, meaning TEXT NOT NULL, source TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS dictionary_terms_han ON dictionary_terms (han, collection);
`);
await seedDictionary(database, sql);
const secretHash = token => createHash('sha256').update(token).digest('hex');
const sessionLength = 30 * 86400;
const secureCookie = publicOrigin?.startsWith('https:') ? '; Secure' : '';
const cookie = (value, age) => `little_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secureCookie}`;
const strokeChars = new Set(Object.values(writingSets).flat());
const hasLevel = id => levels.some(item => item.id === id);
const mimeTypes = { '.css': 'text/css', '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.mp4': 'video/mp4' };

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const reject = (status, message) => { throw new RequestError(status, message); };

function send(response, status, data, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  response.end(JSON.stringify(data));
}

async function body(request) {
  if (!request.headers['content-type']?.startsWith('application/json')) reject(415, 'Dữ liệu cần ở dạng JSON.');
  let bytes = 0;
  const chunks = [];
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 16000) reject(413, 'Dữ liệu quá dài.');
    chunks.push(chunk);
  }
  let parsed;
  try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { reject(400, 'Dữ liệu không hợp lệ.'); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) reject(400, 'Dữ liệu không hợp lệ.');
  return parsed;
}

async function userFor(token) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return (await sql.get('SELECT users.* FROM users JOIN sessions ON sessions.user_id = users.id WHERE token = ? AND expires > ?',
    secretHash(token), Date.now())) ?? null;
}

async function state(user) {
  if (!user) return { user: null, plan: null, progress: {}, saved: [], learned: [] };
  const [progress, saved, exams, learned] = await Promise.all([
    sql.all('SELECT key, score FROM progress WHERE user_id = ?', user.id),
    sql.all('SELECT word FROM bookmarks WHERE user_id = ?', user.id),
    sql.get('SELECT COUNT(*) AS count, MAX(score) AS best FROM exams WHERE user_id = ? AND finished IS NOT NULL', user.id),
    learnedWords(user.id),
  ]);
  return { user: { name: user.name, email: user.email }, plan: JSON.parse(user.plan), progress: Object.fromEntries(progress.map(row => [row.key, row.score])), saved: saved.map(row => row.word), exams, learned };
}

function learnedWords(id) {
  return sql.all('SELECT id, han, pinyin, pos, meaning, note, mastered FROM user_vocabulary WHERE user_id = ? ORDER BY id', id);
}

const matchingWord = 'SELECT mastered FROM user_vocabulary WHERE user_id = ? AND han = ? LIMIT 1';
const insertWord = 'INSERT INTO user_vocabulary (user_id, han, pinyin, pos, meaning, note, mastered) VALUES (?, ?, ?, ?, ?, ?, ?)';
const setMastered = 'UPDATE user_vocabulary SET mastered = ? WHERE user_id = ? AND han = ?';
const rememberWord = (userId, word, db = sql) => db.run(`INSERT INTO user_vocabulary (user_id, han, pinyin, pos, meaning)
  SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM user_vocabulary WHERE user_id = ? AND han = ?)`,
  userId, word.han, word.pinyin, word.pos, word.meaning, userId, word.han);

if (!(await sql.get("SELECT key FROM app_metadata WHERE key = 'vocabulary-backfill-v1'"))) {
  await writeTransaction(async tx => {
    const completed = await tx.all("SELECT user_id, key FROM progress WHERE key LIKE 'words:%' ORDER BY updated_at");
    for (const row of completed) {
      for (const word of lessonById.get(row.key.slice(6))?.words ?? []) await rememberWord(row.user_id, word, tx);
    }
    await tx.run("INSERT OR IGNORE INTO app_metadata VALUES ('vocabulary-backfill-v1')");
  });
}

const authAttempts = new Map();
const emptySalt = randomBytes(16).toString('hex');
async function authenticate(request, response, registering) {
  const now = Date.now();
  for (const [key, entry] of authAttempts) if (now >= entry.expires) authAttempts.delete(key);
  const forwarded = onNorthflank ? request.headers['x-envoy-external-address']
    : onRender ? request.headers['x-forwarded-for']?.split(',').at(-1)?.trim() : undefined;
  const key = typeof forwarded === 'string' && isIP(forwarded) ? forwarded : request.socket.remoteAddress;
  const entry = authAttempts.get(key) ?? { count: 0, expires: now + 60000 };
  if (++entry.count > 15) reject(429, 'Bạn đã thử quá nhiều lần. Vui lòng đợi một phút.');
  authAttempts.set(key, entry);

  const fields = await body(request);
  const email = typeof fields.email === 'string' ? fields.email.trim().toLowerCase() : '';
  const name = typeof fields.name === 'string' ? fields.name.trim() : '';
  const password = fields.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) reject(400, 'Email không hợp lệ.');
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) reject(400, 'Mật khẩu cần từ 8 đến 128 ký tự.');
  let user;
  if (registering) {
    if (!name || name.length > 60) reject(400, 'Nhập tên từ 1 đến 60 ký tự.');
    const salt = randomBytes(16).toString('hex');
    const hash = (await scryptAsync(password, salt, 64)).toString('hex');
    const result = await sql.run('INSERT OR IGNORE INTO users (email, name, salt, password_hash) VALUES (?, ?, ?, ?)', email, name, salt, hash);
    if (!result.rowsAffected) reject(409, 'Email này đã được đăng ký. Bạn có thể đăng nhập.');
    user = { id: Number(result.lastInsertRowid), email, name, plan: null };
  } else {
    user = await sql.get('SELECT * FROM users WHERE email = ?', email);
    const hash = await scryptAsync(password, user?.salt ?? emptySalt, 64);
    if (!user || !timingSafeEqual(hash, Buffer.from(user.password_hash, 'hex'))) reject(401, 'Email hoặc mật khẩu chưa đúng.');
  }
  authAttempts.delete(key);
  const token = randomBytes(32).toString('hex');
  await database.batch([
    { sql: 'DELETE FROM sessions WHERE expires <= ?', args: [Date.now()] },
    { sql: 'INSERT INTO sessions VALUES (?, ?, ?)', args: [secretHash(token), user.id, Date.now() + sessionLength * 1000] },
  ], 'write');
  send(response, registering ? 201 : 200, await state(user), { 'Set-Cookie': cookie(token, sessionLength) });
}

function saveProgress(user, key, score = null, db = sql) {
  return db.run(`INSERT INTO progress VALUES (?, ?, ?, ?)
    ON CONFLICT (user_id, key) DO UPDATE SET
      score = MAX(COALESCE(progress.score, excluded.score), COALESCE(excluded.score, progress.score)),
      updated_at = excluded.updated_at`, user.id, key, score, Date.now());
}

function grade(questions, answers) {
  const correct = questions.map((question, index) => question.answer === answers[index]);
  const count = correct.filter(Boolean).length;
  return { correct: count, total: questions.length, score: Math.round(count / questions.length * 100), details: questions.map((question, index) => ({ answer: question.answer, selected: answers[index] ?? null })) };
}

async function examFor(user, id, db) {
  const exam = await db.get('SELECT * FROM exams WHERE id = ? AND user_id = ?', String(id), user.id);
  if (!exam) reject(404, 'Không tìm thấy lượt thi.');
  return exam;
}

// The attempt ID keeps the same question order across reloads and releases.
const isExpandedExam = exam => exam.id.startsWith('hsk30-v2-');
const examVersion = exam => isExpandedExam(exam) ? 2 : exam.id.startsWith('hsk30-') ? 1 : 0;
const examVariant = exam => isExpandedExam(exam) ? Number.parseInt(exam.id.slice(9, 17), 16) : 0;
const examQuestions = exam => questionsFor('mock', exam.level, examVersion(exam), examVariant(exam));
function examData(exam) {
  return { id: exam.id, level: exam.level, timeLeftMs: Math.max(0, exam.deadline - Date.now()), answers: JSON.parse(exam.answers),
    finished: exam.finished !== null, legacy: examVersion(exam) === 0, version: examVersion(exam), variant: examVariant(exam) };
}

async function finishExam(user, id) {
  const result = await writeTransaction(async tx => {
    const exam = await examFor(user, id, tx);
    const graded = grade(examQuestions(exam), JSON.parse(exam.answers));
    if (exam.finished === null) {
      await tx.run('UPDATE exams SET finished = ?, score = ? WHERE id = ?', Date.now(), graded.score, exam.id);
      await saveProgress(user, 'mock:' + exam.level, graded.score, tx);
    }
    return graded;
  });
  return { ...result, state: await state(user) };
}

function speakingPrompt(params) {
  const level = params.get('level');
  const index = params.get('index');
  const sample = hasLevel(level) && /^\d{1,3}$/.test(index ?? '') && sentenceBank(level)[Number(index)];
  if (!sample) reject(404, 'Không tìm thấy câu mẫu luyện nói.');
  return sample;
}

let sampleIndex;
async function speakingSample(request, response, params) {
  const { text } = speakingPrompt(params);
  sampleIndex ??= JSON.parse(await readFile(new URL('./data/speaking/index.json', import.meta.url), 'utf8'));
  const entry = sampleIndex[secretHash(text)];
  if (!entry) reject(404, 'Câu này chưa có giọng mẫu.');
  const [offset, length] = entry;
  const file = await open(new URL('./data/speaking/audio.bin', import.meta.url), 'r');
  try {
    const clip = Buffer.alloc(length);
    if ((await file.read(clip, 0, length, offset)).bytesRead !== length) throw new Error('Incomplete sample audio');
    return sendMedia(request, response, clip, 'audio/mpeg');
  } finally {
    await file.close();
  }
}

let gradingSpeech = false;
async function checkSpeaking(request, response, params) {
  const { text } = speakingPrompt(params);
  if (request.headers['content-type'] !== 'application/octet-stream') reject(415, 'Định dạng bản thu không hợp lệ.');
  const maxLength = (maxSpeechSeconds + 1) * speechSampleRate * 2;
  if (Number(request.headers['content-length']) > maxLength) reject(413, 'Bản thu quá dài. Hãy thử lại.');
  let length = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > maxLength) {
      request.resume();
      reject(413, 'Bản thu quá dài. Hãy thử lại.');
    }
    chunks.push(chunk);
  }
  if (length % 2 || length < speechSampleRate / 3) reject(400, 'Bản thu quá ngắn hoặc không hợp lệ. Hãy thử lại.');
  if (gradingSpeech) reject(429, 'Đang chấm một bản thu khác. Hãy chờ vài giây rồi thử chấm lại.');
  gradingSpeech = true;
  let result;
  try {
    result = gradeSpeech(text, await recognizeMandarin(Buffer.concat(chunks, length)));
  } catch (error) {
    console.error('Mandarin recognition unavailable:', error);
    reject(503, 'Chưa thể nhận dạng lúc này. Hãy thử chấm lại sau ít giây.');
  } finally {
    gradingSpeech = false;
  }
  if (!result) reject(422, 'Chưa nhận ra lời nói. Hãy kiểm tra micrô và thử đọc lại gần mic hơn.');
  return send(response, 200, result);
}

async function api(request, response, path, params) {
  const method = request.method;
  const token = request.headers.cookie?.match(/(?:^|;\s*)little_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  const user = await userFor(token);
  if (method === 'GET' && path === '/api/state') return send(response, 200, await state(user));
  if (method === 'GET' && path === '/api/learned/export') {
    if (!user) reject(401, 'Hãy đăng nhập để tải danh sách từ.');
    if (!user.plan) reject(409, 'Hãy thiết lập mục tiêu học tập trước.');
    const workbook = await buildLearnedWorkbook(await learnedWords(user.id));
    response.writeHead(200, {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="' + learnedWorkbookName + '"',
      'Content-Length': workbook.length,
      'Cache-Control': 'private, no-store',
    });
    return response.end(workbook);
  }
  if (method !== 'POST') reject(404, 'Không tìm thấy chức năng.');
  const origin = request.headers.origin;
  if (origin && origin !== (publicOrigin ?? 'http://' + request.headers.host)) reject(403, 'Yêu cầu cần đến từ trang Little.');
  if (path === '/api/register' || path === '/api/login') return authenticate(request, response, path === '/api/register');
  if (path === '/api/logout') {
    if (token) await sql.run('DELETE FROM sessions WHERE token = ?', secretHash(token));
    return send(response, 200, await state(null), { 'Set-Cookie': cookie('', 0) });
  }
  if (!user) reject(401, 'Hãy đăng nhập để lưu tiến độ.');
  if (path === '/api/speaking/check') {
    if (!user.plan) reject(409, 'Hãy thiết lập mục tiêu học tập trước.');
    return checkSpeaking(request, response, params);
  }
  const fields = await body(request);
  if (path === '/api/plan') {
    const { level, goal, days, targetDate, minutes, restart } = fields;
    const usesDate = targetDate !== undefined;
    if (!hasLevel(level) || !goals.includes(goal) || ![10, 15, 25].includes(minutes) ||
        (!usesDate && (!Number.isInteger(days) || days < 1 || days > 365))) {
      reject(400, 'Chọn lộ trình, mục tiêu và thời gian hợp lệ.');
    }
    await writeTransaction(async tx => {
      const previousPlan = JSON.parse((await tx.get('SELECT plan FROM users WHERE id = ?', user.id)).plan);
      const currentLevel = fields.currentLevel === undefined ? previousPlan?.currentLevel ?? '0' : fields.currentLevel;
      const current = currentLevels.find(item => item.id === currentLevel);
      if (!current || current.completed > Number(level)) reject(400, 'Chọn trình độ hiện tại và cấp HSK mục tiêu phù hợp.');
      const today = dateInVietnam();
      const sameDeadline = usesDate ? previousPlan?.targetDate === targetDate : previousPlan?.days === days;
      const keepTiming = sameDeadline && restart !== true;
      const daysToTarget = usesDate ? calendarDaysBetween(today, targetDate) : days;
      if (usesDate && (!Number.isInteger(daysToTarget) || (!keepTiming && (daysToTarget < 0 || daysToTarget > 365)))) {
        reject(400, 'Chọn ngày mục tiêu từ hôm nay đến 365 ngày tới.');
      }
      const startDate = keepTiming ? previousPlan.startDate : today;
      const duration = keepTiming ? previousPlan.days : daysToTarget;
      user.plan = JSON.stringify({ level, currentLevel, goal, days: duration, minutes, startDate,
        targetDate: usesDate ? targetDate : dayOffset(startDate, duration) });
      await tx.run('UPDATE users SET plan = ? WHERE id = ?', user.plan, user.id);
    });
    return send(response, 200, await state(user));
  }
  if (!user.plan) reject(409, 'Hãy thiết lập mục tiêu học tập trước.');
  if (path === '/api/writing/complete') {
    const { han, char } = fields;
    const entries = writingWords.get(han);
    if (!entries?.[0].chars.includes(char)) reject(400, 'Chữ luyện viết không hợp lệ.');
    const keys = await writeTransaction(async tx => {
      const key = 'writing-word:' + han + ':' + char;
      await saveProgress(user, key, null, tx);
      const chars = entries[0].chars;
      const wordKeys = chars.map(value => 'writing-word:' + han + ':' + value);
      const result = [key];
      const row = await tx.get(`SELECT COUNT(*) AS count FROM progress WHERE user_id = ?
        AND key IN (${wordKeys.map(() => '?').join(', ')})`, user.id, ...wordKeys);
      if (Number(row.count) === chars.length) {
        const levels = new Set(entries.flatMap(entry => entry.levels));
        for (const level of levels) {
          const activity = 'writing:' + level;
          await saveProgress(user, activity, null, tx);
          result.push(activity);
        }
      }
      return result;
    });
    return send(response, 200, { keys });
  }
  if (path === '/api/learned/view') {
    const word = wordById.get(fields.wordId);
    if (!word) reject(400, 'Không tìm thấy từ vựng.');
    if (fields.mastered !== undefined && typeof fields.mastered !== 'boolean') reject(400, 'Trạng thái không hợp lệ.');
    if (typeof fields.mastered === 'boolean') {
      await writeTransaction(async tx => {
        await rememberWord(user.id, word, tx);
        await tx.run(setMastered, Number(fields.mastered), user.id, word.han);
      });
    } else await rememberWord(user.id, word);
    return send(response, 200, await learnedWords(user.id));
  }
  if (path === '/api/learned/add') {
    const clean = (value, limit) => typeof value === 'string' && value.length <= limit ? value.trim().normalize('NFC') : '';
    const han = clean(fields.han, 48);
    const pinyin = clean(fields.pinyin, 120);
    const pos = clean(fields.pos, 80);
    const meaning = clean(fields.meaning, 250);
    const note = clean(fields.note, 500);
    if (!/^\p{Script=Han}{1,24}$/u.test(han) || !pinyin || !pos || !meaning) reject(400, 'Nhập từ bằng chữ Hán, pinyin, từ loại và nghĩa.');
    await writeTransaction(async tx => {
      const prior = await tx.get(matchingWord, user.id, han);
      if (prior && fields.duplicate !== true) reject(409, 'Từ này đã có trong danh sách.');
      await tx.run(insertWord, user.id, han, pinyin, pos, meaning, note, prior?.mastered ?? 0);
    });
    return send(response, 201, await learnedWords(user.id));
  }
  if (path === '/api/learned/edit') {
    if (!Number.isSafeInteger(fields.id)) reject(400, 'Dòng từ vựng không hợp lệ.');
    const row = await sql.get('SELECT han FROM user_vocabulary WHERE id = ? AND user_id = ?', fields.id, user.id);
    if (!row) reject(404, 'Không tìm thấy dòng từ vựng.');
    if (typeof fields.note === 'string' && fields.note.length <= 500) {
      await sql.run('UPDATE user_vocabulary SET note = ? WHERE id = ? AND user_id = ?', fields.note, fields.id, user.id);
    } else if (typeof fields.mastered === 'boolean') {
      await sql.run(setMastered, Number(fields.mastered), user.id, row.han);
    } else reject(400, 'Ghi chú hoặc trạng thái không hợp lệ.');
    return send(response, 200, await learnedWords(user.id));
  }
  if (path === '/api/learned/confirm-quick') {
    const { changes } = fields;
    if (!Array.isArray(changes) || !changes.length || changes.length > 10 ||
        changes.some(change => !change || !Number.isSafeInteger(change.id) || typeof change.before !== 'boolean' ||
          typeof change.mastered !== 'boolean' || change.before === change.mastered)) {
      reject(400, 'Chọn các thay đổi muốn xác nhận.');
    }
    await writeTransaction(async tx => {
      const seen = new Set();
      for (const change of changes) {
        const row = await tx.get('SELECT han, mastered FROM user_vocabulary WHERE id = ? AND user_id = ?', change.id, user.id);
        if (!row || seen.has(row.han)) reject(400, 'Danh sách thay đổi chứa từ không hợp lệ.');
        seen.add(row.han);
        if (Boolean(row.mastered) === change.before) await tx.run(setMastered, Number(change.mastered), user.id, row.han);
      }
    });
    return send(response, 200, await learnedWords(user.id));
  }
  if (path === '/api/progress') {
    const { kind, id, answers } = fields;
    const item = lessonById.get(id);
    const validLesson = kind === 'grammar' ? item?.grammar : ['words', 'review'].includes(kind) && item?.words.length;
    const validLevel = ['writing', 'speaking', 'prep'].includes(kind) && hasLevel(id);
    if (!validLesson && !validLevel) reject(400, 'Không tìm thấy hoạt động.');
    if (['review', 'grammar', 'prep'].includes(kind)) {
      const questions = questionsFor(kind, id, fields.version === 2 ? 2 : 1);
      if (!questions.length || !Array.isArray(answers) || answers.length !== questions.length ||
          answers.some((answer, index) => !Number.isInteger(answer) || answer < 0 || answer >= questions[index].options.length)) {
        reject(400, 'Kiểm tra lại câu trả lời.');
      }
      const result = grade(questions, answers);
      if (result.score >= 60) await saveProgress(user, kind + ':' + id, result.score);
      return send(response, 200, { ...result, state: await state(user) });
    }
    if (kind === 'words') {
      await writeTransaction(async tx => {
        for (const word of item.words) await rememberWord(user.id, word, tx);
        await saveProgress(user, kind + ':' + id, null, tx);
      });
    } else await saveProgress(user, kind + ':' + id);
    return send(response, 200, await state(user));
  }
  if (path === '/api/bookmark') {
    if (!wordById.has(fields.id) || typeof fields.saved !== 'boolean') reject(400, 'Không tìm thấy từ vựng.');
    if (fields.saved) await sql.run('INSERT OR IGNORE INTO bookmarks VALUES (?, ?)', user.id, fields.id);
    else await sql.run('DELETE FROM bookmarks WHERE user_id = ? AND word = ?', user.id, fields.id);
    return send(response, 200, await state(user));
  }
  if (path === '/api/exam/start') {
    const level = fields.level;
    const expanded = fields.version === 2;
    if (!hasLevel(level)) reject(400, 'Hãy chọn cấp độ HSK.');
    const data = await writeTransaction(async tx => {
      const existing = await tx.get('SELECT * FROM exams WHERE user_id = ? AND level = ? AND finished IS NULL', user.id, level);
      if (existing) {
        if (isExpandedExam(existing) && !expanded) reject(409, 'Tải lại trang để tiếp tục đề này.');
        return examData(existing);
      }
      const id = (expanded ? 'hsk30-v2-' : 'hsk30-') + randomUUID();
      await tx.run('INSERT INTO exams (id, user_id, level, deadline) VALUES (?, ?, ?, ?)', id, user.id, level, Date.now() + (expanded ? mockMinutes : 8) * 60000);
      return examData(await examFor(user, id, tx));
    });
    return send(response, 200, data);
  }
  if (path === '/api/exam/answer' || path === '/api/exam/finish') {
    if (path.endsWith('/finish')) return send(response, 200, await finishExam(user, fields.id));
    const data = await writeTransaction(async tx => {
      const exam = await examFor(user, fields.id, tx);
      if (exam.finished !== null || exam.deadline <= Date.now()) return { expired: true };
      const answers = JSON.parse(exam.answers);
      const { index, answer } = fields;
      const question = examQuestions(exam)[index];
      if (index === answers.length - 1 && answers[index] === answer && question) return examData(exam);
      if (!Number.isInteger(index) || index !== answers.length || !question || !Number.isInteger(answer) || answer < 0 || answer >= question.options.length) {
        reject(400, 'Câu trả lời không hợp lệ.');
      }
      answers.push(answer);
      exam.answers = JSON.stringify(answers);
      await tx.run('UPDATE exams SET answers = ? WHERE id = ?', exam.answers, exam.id);
      return examData(exam);
    });
    return send(response, 200, data);
  }
  reject(404, 'Không tìm thấy chức năng.');
}

function staticFile(path) {
  if (path === '/favicon.ico') return null;
  if (path === '/pinyin-engine.js') return fileURLToPath(import.meta.resolve('pinyin-pro/dist/index.js'));
  if (['/styles.css', '/app.js', '/site-layout.js', '/site-menu.js', '/content.js', '/icons.js', '/hsk1.js', '/hsk23.js', '/exam-hsk23.js', '/learned.js', '/exercises.js', '/lexicon.js', '/word-illustrations.js',
    '/quick-test.js', '/flashcard-details.js', '/flashcard-examples.js', '/flashcard-cedict.json', '/flashcard-hanzi.json', '/video-lessons.js', '/video-dialogues.js',
    '/writing.js', '/speaking.js', '/pinyin.js', '/exam-practice.js', '/exercise-sentences.js', '/exercise-hsk2-extra.js', '/exercise-hsk3-extra.js', '/grammar-lessons.js'].includes(path)) {
    return join(root, path.slice(1));
  }
  if (/^\/assets\/[a-zA-Z0-9-]+\.(png|webp|woff2|js|txt|mp4)$/.test(path)) return join(root, path.slice(1));
  if (path === '/strokes/ARPHICPL.TXT') return join(root, path.slice(1));
  if (path === '/strokes/hsk1.json' || path === '/strokes/sample.json') return join(root, path.slice(1));
  const char = /^\/strokes\/(.)\.json$/u.exec(path)?.[1];
  if (strokeChars.has(char)) return join(root, 'strokes', char + '.json');
  if (!extname(path) && !path.startsWith('/assets/') && !path.startsWith('/strokes/')) return join(root, 'index.html');
  return null;
}

function sendMedia(request, response, content, type) {
  const size = content.length;
  const headers = { 'Content-Type': type, 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' };
  const range = request.method === 'GET' && /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '');
  if (!range || (!range[1] && !range[2])) {
    response.writeHead(200, { ...headers, 'Content-Length': size });
    return response.end(request.method === 'HEAD' ? undefined : content);
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  if (start >= size || start > end) {
    response.writeHead(416, { ...headers, 'Content-Range': 'bytes */' + size });
    return response.end();
  }
  const bytes = content.subarray(start, end + 1);
  response.writeHead(206, { ...headers, 'Content-Length': bytes.length, 'Content-Range': 'bytes ' + start + '-' + end + '/' + size });
  return response.end(bytes);
}

const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'same-origin');
  response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https://p16-oec-sg.ibyteimg.com/tos-alisg-i-aphluv4xwc-sg/; media-src 'self' blob:; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'");
  try {
    let url, path;
    try {
      url = new URL(request.url, 'http://localhost');
      path = decodeURIComponent(url.pathname);
    }
    catch { reject(400, 'Địa chỉ không hợp lệ.'); }
    if (path === '/health' && request.method === 'GET') return send(response, 200, { ok: true });
    if (path === '/api/writing/catalog' && request.method === 'GET') {
      return send(response, 200, writingCatalog, { 'Cache-Control': 'public, max-age=300' });
    }
    if (path === '/api/writing/strokes' && request.method === 'GET') {
      const data = writingStrokes.get(url.searchParams.get('char'));
      if (!data) reject(404, 'Chưa có mẫu nét cho chữ này.');
      return send(response, 200, { strokes: data.strokes, medians: data.medians }, { 'Cache-Control': 'public, max-age=3600' });
    }
    if (path === '/api/dictionary' && request.method === 'GET') {
      const term = url.searchParams.get('term')?.trim().normalize('NFC');
      if (!term || Array.from(term).length > 45 || !/\p{Script=Han}/u.test(term)) reject(400, 'Chọn một từ tiếng Trung để tra.');
      return send(response, 200, await dictionaryEntries(sql, term), { 'Cache-Control': 'public, max-age=120' });
    }
    if (path === '/api/speaking/sample' && ['GET', 'HEAD'].includes(request.method)) {
      return await speakingSample(request, response, url.searchParams);
    }
    if (path.startsWith('/api/')) return await api(request, response, path, url.searchParams);
    if (!['GET', 'HEAD'].includes(request.method)) reject(405, 'Phương thức không hợp lệ.');
    if (path === '/favicon.ico') { response.writeHead(204); return response.end(); }
    const filename = staticFile(path);
    if (!filename) reject(404, 'Không tìm thấy tệp.');
    const content = await readFile(filename).catch(error => {
      if (error.code === 'ENOENT') reject(404, 'Không tìm thấy tệp.');
      throw error;
    });
    const type = mimeTypes[extname(filename).toLowerCase()];
    if (type === 'video/mp4') return sendMedia(request, response, content, type);
    response.writeHead(200, { 'Content-Type': type + (type.startsWith('text/') || type === 'application/json' ? '; charset=utf-8' : ''), 'Cache-Control': 'no-cache', 'Content-Length': content.length });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    if (!(error instanceof RequestError)) console.error(error);
    if (!response.headersSent && !response.destroyed) send(response, error.status || 500, { error: error.status ? error.message : 'Có lỗi xảy ra. Hãy thử lại.' });
  }
});

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || (publicOrigin ? '0.0.0.0' : '127.0.0.1');
server.listen(port, host, () => {
  console.log('Little đang chạy tại ' + (publicOrigin ?? 'http://' + host + ':' + server.address().port));
  if (onRender || onNorthflank || process.env.LITTLE_PRELOAD_SPEECH === 'true') prepareRecognizer().then(
    () => console.log('Mandarin recognition ready'),
    error => console.error('Could not warm Mandarin recognition:', error),
  );
});
