const preferenceKey = 'little.show-pinyin';
const han = /\p{Script=Han}/u;
const hanRuns = /([\p{Script=Han}][\p{Script=Han}，。！？、；：_0-9]*)/gu;
const escape = text => String(text ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const segmenter = globalThis.Intl?.Segmenter && new Intl.Segmenter('zh-CN', { granularity: 'word' });
const wordReadings = new Map(Object.entries({
  包子: ['bāo', 'zi'], 早上: ['zǎo', 'shang'], 晚上: ['wǎn', 'shang'], 名字: ['míng', 'zi'],
  时候: ['shí', 'hou'], 朋友: ['péng', 'you'], 这儿: ['zhè', 'r'], 那儿: ['nà', 'r'], 哪儿: ['nǎ', 'r'],
  一点儿: ['yì', 'diǎn', 'r'], 好玩儿: ['hǎo', 'wán', 'r'], 面条儿: ['miàn', 'tiáo', 'r'], 玩儿: ['wán', 'r'],
  一个: ['yí', 'ge'], 两个: ['liǎng', 'ge'],
}));
const complementVerbs = /[说唱跑游写睡聊看做]/u;
const plain = reading => reading.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC');

let enabled = false;
try { enabled = localStorage.getItem(preferenceKey) === 'true'; } catch {}

export function pinyinToggle() {
  return `<label class="pinyin-toggle"><input type="checkbox" data-pinyin-toggle ${enabled ? 'checked' : ''}> Hiện pinyin</label>`;
}

function annotation(text, source, attributes = '') {
  return `<span class="annotated-han" lang="zh-Hans" data-pinyin-source="${escape(source)}"${attributes}>${escape(text)}</span>`;
}

export function hanWithPinyin(text, reading) {
  if (!han.test(text ?? '')) return escape(text);
  return annotation(text, text, reading ? ` data-pinyin-reading="${escape(reading)}"` : '');
}

export function pinyinCharacter(word, index) {
  const char = Array.from(word)[index];
  return char ? annotation(char, word, ` data-pinyin-character="${index}"`) : '';
}

export function textWithPinyin(text) {
  return String(text ?? '').split(hanRuns).map((part, index) => index % 2
    ? hanWithPinyin(part)
    : escape(part)).join('');
}

function alignReading(hanzi, reading) {
  const joined = reading.split('/')[0].toLowerCase().normalize('NFC').replace(/[^\p{Script=Latin}]/gu, '');
  const target = plain(joined);
  const failed = new Set();

  function align(index, offset) {
    if (index === hanzi.length) return offset === target.length ? [] : null;
    const key = `${index}:${offset}`;
    if (failed.has(key)) return null;
    const { origin, pinyin, polyphonic } = hanzi[index];
    for (const stem of new Set([pinyin, ...(origin === '儿' ? ['r'] : []), ...polyphonic].filter(Boolean).map(plain))) {
      if (!target.startsWith(stem, offset)) continue;
      const end = offset + stem.length;
      const rest = align(index + 1, end);
      if (rest) return [joined.slice(offset, end), ...rest];
    }
    failed.add(key);
    return null;
  }

  return align(0, 0);
}

export function annotatedSyllables(text, convert, reading = '') {
  const parts = convert(text, { type: 'all' });
  for (const [index, part] of parts.entries()) {
    if (part.origin === '得' && complementVerbs.test(parts[index - 1]?.origin ?? '')) part.pinyin = 'de';
  }
  if (segmenter) {
    let offset = 0;
    for (const { segment } of segmenter.segment(text)) {
      const known = wordReadings.get(segment);
      known?.forEach((value, index) => { parts[offset + index].pinyin = value; });
      offset += Array.from(segment).length;
    }
  }
  if (reading) {
    const hanzi = parts.filter(part => part.isZh);
    const preferred = alignReading(hanzi, reading);
    preferred?.forEach((value, index) => { hanzi[index].pinyin = value; });
  }
  return parts;
}

export function mountPinyin(root, notify) {
  const source = '[data-pinyin-source]';
  let converter, pending;

  async function fill() {
    if (!enabled || pending || !root.querySelector(source)) return;
    pending = true;
    try {
      if (!converter) {
        await import('./pinyin-engine.js');
        converter = globalThis.pinyinPro.pinyin;
      }
      if (enabled) for (const element of root.querySelectorAll(source)) {
        const { pinyinSource, pinyinCharacter, pinyinReading } = element.dataset;
        const sentence = annotatedSyllables(pinyinSource, converter, pinyinReading);
        const parts = pinyinCharacter === undefined ? sentence : sentence.slice(Number(pinyinCharacter), Number(pinyinCharacter) + 1);
        element.innerHTML = parts.map(({ origin, isZh, pinyin }) => isZh && pinyin
          ? `<ruby>${escape(origin)}<rt lang="zh-Latn-pinyin">${escape(pinyin)}</rt></ruby>`
          : escape(origin)).join('');
        delete element.dataset.pinyinSource;
      }
    } catch {
      notify('Chưa tải được pinyin. Hãy tải lại trang để thử.');
    } finally { pending = false; }
  }

  const observer = new MutationObserver(changes => {
    if (changes.some(change => Array.from(change.addedNodes).some(node =>
      node.nodeType === 1 && (node.matches(source) || node.querySelector(source))))) void fill();
  });

  function sync() {
    root.toggleAttribute('data-show-pinyin', enabled);
    for (const checkbox of root.querySelectorAll('[data-pinyin-toggle]')) checkbox.checked = enabled;
    if (enabled) {
      observer.observe(root, { childList: true, subtree: true });
      void fill();
    } else observer.disconnect();
  }

  root.addEventListener('change', event => {
    if (!event.target.matches('[data-pinyin-toggle]')) return;
    enabled = event.target.checked;
    try { localStorage.setItem(preferenceKey, String(enabled)); } catch {}
    sync();
  });
  sync();
}
