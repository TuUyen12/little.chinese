const preferenceKey = 'little.show-pinyin';
const han = /\p{Script=Han}/u;
const hanRuns = /([\p{Script=Han}][\p{Script=Han}，。！？、；：_0-9]*)/gu;
const escape = text => String(text ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const segmenter = globalThis.Intl?.Segmenter && new Intl.Segmenter('zh-CN', { granularity: 'word' });
const wordReadings = new Map(Object.entries({
  包子: 'bāozi', 早上: 'zǎoshang', 晚上: 'wǎnshang', 名字: 'míngzi', 时候: 'shíhou', 朋友: 'péngyou',
  这儿: 'zhèr', 那儿: 'nàr', 哪儿: 'nǎr', 一点儿: 'yìdiǎnr', 好玩儿: 'hǎowánr',
  面条儿: 'miàntiáor', 玩儿: 'wánr', 打电话: 'dǎ diànhuà',
  一个: 'yí ge', 两个: 'liǎng ge', 这本书: 'zhè běn shū', 那本书: 'nà běn shū',
}));
const phraseBoundary = /^(?:[我你他她它]们?|[这那很不没])(?=[的在是想要有会能去喝看买做来家好快慢大难])/u;
const complementVerbs = /[说唱跑游写睡聊看做]/u;

let enabled = false;
try { enabled = localStorage.getItem(preferenceKey) === 'true'; } catch {}

export function pinyinToggle() {
  return `<label class="pinyin-toggle"><input type="checkbox" data-pinyin-toggle ${enabled ? 'checked' : ''}> Hiện pinyin</label>`;
}

export function pinyinHint(text, reading) {
  if (!han.test(text ?? '')) return '';
  return `<span class="pinyin-hint" lang="zh-Latn-pinyin"${reading ? '' : ` data-pinyin-source="${escape(text)}"`}>${escape(reading)}</span>`;
}

export function pinyinCharacter(word, index) {
  return `<span class="pinyin-hint" lang="zh-Latn-pinyin" data-pinyin-source="${escape(word)}" data-pinyin-character="${index}"></span>`;
}

export function textWithPinyin(text) {
  return String(text ?? '').split(hanRuns).map((part, index) => index % 2
    ? `<span class="pinyin-inline"><span lang="zh-Hans">${escape(part)}</span>${pinyinHint(part)}</span>`
    : escape(part)).join('');
}

export function formatPinyin(text, convert) {
  const syllables = convert(text, { type: 'all' });
  let offset = 0;
  const words = segmenter ? Array.from(segmenter.segment(text), part => part.segment) : Array.from(text);
  return words.map(word => {
    const end = offset + Array.from(word).length;
    const group = syllables.slice(offset, end);
    offset = end;
    if (/^\s+$/u.test(word)) return '';
    if (/^_+$/u.test(word)) return word;
    const boundary = word.match(phraseBoundary)?.[0].length;
    const spoken = group.map((char, index) => {
      const value = char.pinyin || char.origin;
      const previous = syllables[end - group.length + index - 1]?.origin ?? '';
      if (char.origin === '得' && complementVerbs.test(previous)) return (index ? ' ' : '') + 'de';
      if (index === boundary || (index > 0 && char.origin === '了' && value === 'le')) return ' ' + value;
      return index > 0 && char.isZh && /^[aeo]/u.test(value.normalize('NFD')) ? '’' + value : value;
    }).join('');
    return wordReadings.get(word) ?? spoken;
  }).filter(Boolean).join(' ').replace(/[，。！？、；：]/gu, char =>
    ({ '，': ',', '。': '.', '！': '!', '？': '?', '、': ',', '；': ';', '：': ':' })[char])
    .replace(/\s+([,.!?;:])/gu, '$1');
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
        const { pinyinSource, pinyinCharacter } = element.dataset;
        element.textContent = pinyinCharacter === undefined ? formatPinyin(pinyinSource, converter)
          : converter(pinyinSource, { type: 'array' })[Number(pinyinCharacter)] ?? '';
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
