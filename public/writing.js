import { icon } from './icons.js';
import { pinyinCharacter } from './pinyin.js';

const pageSize = 24;
const keyFor = (han, char) => 'writing-word:' + han + ':' + char;
const pinyinKey = value => value.replace(/[\s'’\-·1-5]/g, '').replaceAll('v', 'u');
let catalogRequest;
const strokeRequests = new Map();

function loadStrokes(api, char) {
  if (!strokeRequests.has(char)) {
    strokeRequests.set(char, api('writing/strokes?char=' + encodeURIComponent(char))
      .catch(error => { strokeRequests.delete(char); throw error; }));
  }
  return strokeRequests.get(char);
}

export function mountWriting(container, { api, escape, normalize, progress, record, initialLevel }) {
  container.innerHTML = `<div class="writing-layout">
    <section class="panel panel-pad writing-picker"><h2>Danh sách luyện viết</h2>
      <div class="writing-filters">
        <label class="search-field">${icon('search', 20)}<input type="search" placeholder="Chữ Hán, pinyin hoặc nghĩa" aria-label="Tìm từ để luyện viết"></label>
        <select aria-label="Lọc danh sách luyện viết"><option value="">Tất cả</option><option value="1">HSK 1</option>
          <option value="2">HSK 2</option><option value="3">HSK 3</option><option value="library">Thư viện</option></select>
      </div>
      <div class="writing-tabs" role="group" aria-label="Tiến độ luyện viết">
        <button type="button" class="choice" data-write-view="all" aria-pressed="true">Tất cả</button>
        <button type="button" class="choice" data-write-view="practiced" aria-pressed="false">Đã luyện</button>
      </div>
      <p class="muted" data-writing-count role="status">Đang tải danh sách…</p>
      <ul class="writing-results" aria-label="Từ và chữ Hán"></ul>
      <div class="writing-pagination" hidden>
        <button class="choice" type="button" data-write-page="-1">Trang trước</button>
        <span data-writing-page></span>
        <button class="choice" type="button" data-write-page="1">Trang sau</button>
      </div>
    </section>
    <section class="panel writing-board" aria-label="Ô luyện viết" tabindex="-1" hidden>
      <div class="writing-term"></div>
      <div class="character-set" role="group" aria-label="Chọn chữ trong từ"></div>
      <div class="writing-grid"><div id="stroke-target"></div></div>
      <p id="writing-status" class="muted" role="status"></p>
      <div class="writing-controls">
        <button class="button secondary" type="button" data-write-tool="animate" disabled>${icon('eye', 18)} Xem thứ tự nét</button>
        <button class="button primary" type="button" data-write-tool="quiz" disabled>${icon('pen', 18)} Viết theo mẫu</button>
        <button class="button secondary" type="button" data-write-tool="retry" hidden>Thử lưu lại</button>
      </div>
    </section>
  </div>`;

  const input = container.querySelector('input');
  const filter = container.querySelector('select');
  const count = container.querySelector('[data-writing-count]');
  const list = container.querySelector('.writing-results');
  const pagination = container.querySelector('.writing-pagination');
  const board = container.querySelector('.writing-board');
  const box = container.querySelector('#stroke-target');
  const status = container.querySelector('#writing-status');
  const characterSet = container.querySelector('.character-set');
  const term = container.querySelector('.writing-term');
  const retry = container.querySelector('[data-write-tool="retry"]');
  const tools = container.querySelectorAll('[data-write-tool="animate"], [data-write-tool="quiz"]');
  const failed = new Set();
  const pending = new Set();
  let entries = [], active, char, writer, watcher, viewing = 'all', page = 0, generation = 0, disposed = false;

  if (['1', '2', '3', 'library'].includes(initialLevel)) filter.value = initialLevel;
  const done = (word, value) => Object.hasOwn(progress(), keyFor(word.han, value));
  const practiced = word => word.chars.filter(value => done(word, value)).length;
  const levelLabel = word => word.levels.length ? word.levels.map(level => 'HSK ' + level).join(' / ') : 'Thư viện';
  const shortProgress = word => {
    const n = practiced(word);
    if (n && n === word.chars.length) return 'Đã luyện xong';
    return n ? n + '/' + word.chars.length + ' chữ đã luyện' : '';
  };

  function drawList(resetScroll = false) {
    const query = normalize(input.value.trim());
    const phonetic = pinyinKey(query);
    const level = filter.value;
    const results = entries.filter(word =>
      (!level || (level === 'library' ? !word.levels.length : word.levels.includes(level))) &&
      (viewing === 'all' || practiced(word) > 0) &&
      (!query || word.han.includes(query) || word.reading.includes(query) || word.gloss.includes(query) ||
        (phonetic && word.phonetic.includes(phonetic))));
    const pages = Math.max(1, Math.ceil(results.length / pageSize));
    page = Math.min(page, pages - 1);
    count.textContent = results.length + ' mục' + (viewing === 'practiced' ? ' đã luyện' : '');
    list.innerHTML = results.slice(page * pageSize, (page + 1) * pageSize).map(word => `<li>
      <button type="button" class="writing-result" data-write-entry="${word.index}" aria-pressed="${word === active}">
        <span class="writing-result-title"><b lang="zh-Hans">${escape(word.han)}</b> <span class="pinyin">${escape(word.pinyin)}</span></span>
        ${word.meaning ? `<span>${escape(word.meaning)}</span>` : ''}
        <small>${levelLabel(word)}${shortProgress(word) ? ' · ' + shortProgress(word) : ''}</small>
      </button></li>`).join('') || `<li class="muted writing-empty">${viewing === 'practiced' && !query && !level
        ? 'Hãy viết đúng theo mẫu để từ xuất hiện ở đây.' : 'Không tìm thấy từ hoặc chữ phù hợp.'}</li>`;
    pagination.hidden = pages === 1;
    pagination.querySelector('[data-writing-page]').textContent = (page + 1) + '/' + pages;
    pagination.querySelector('[data-write-page="-1"]').disabled = page === 0;
    pagination.querySelector('[data-write-page="1"]').disabled = page === pages - 1;
    if (resetScroll) list.scrollTop = 0;
    return results;
  }

  function drawCharacters() {
    term.innerHTML = `<h2 lang="zh-Hans">${escape(active.han)}</h2><p class="pinyin">${escape(active.pinyin)}</p>
      ${active.meaning ? `<p>${escape(active.meaning)}</p>` : ''}`;
    const glyphs = Array.from(active.han);
    characterSet.innerHTML = active.chars.map(value => `<button type="button" class="choice"
      data-write-character="${escape(value)}" aria-pressed="${value === char}">
      <span lang="zh-Hans">${escape(value)}</span>${pinyinCharacter(active.han, glyphs.indexOf(value))}${done(active, value) ? icon('check', 13) + '<span class="visually-hidden">Đã luyện</span>' : ''}</button>`).join('');
  }

  function loadCharacter(value) {
    writer?.cancelQuiz();
    watcher?.disconnect();
    const token = ++generation;
    char = value;
    drawCharacters();
    retry.hidden = !failed.has(keyFor(active.han, value));
    tools.forEach(button => { button.disabled = true; });
    box.replaceChildren();
    box.setAttribute('aria-label', 'Ô luyện viết chữ ' + (value ?? active.han));
    if (!value || !window.HanziWriter) {
      status.textContent = !value ? 'Chưa có mẫu nét cho mục này.' : 'Chưa tải được công cụ luyện viết. Hãy tải lại trang.';
      return;
    }
    status.textContent = 'Đang tải nét chữ…';
    const size = () => Math.floor(box.getBoundingClientRect().width);
    const width = size();
    writer = window.HanziWriter.create(box, value, {
      width, height: width, padding: Math.round(width * .11), showOutline: true, showCharacter: true,
      strokeColor: '#262320', outlineColor: '#dfcdbc', highlightColor: '#c9651d',
      drawingColor: '#d16c20', drawingWidth: 6, strokeAnimationSpeed: 1.2, delayBetweenStrokes: 250,
      charDataLoader: (value, onLoad, onError) => loadStrokes(api, value).then(onLoad, onError),
      onLoadCharDataSuccess(data) {
        if (token !== generation) return;
        status.textContent = data.strokes.length + ' nét. Chọn xem mẫu hoặc viết thử.';
        tools.forEach(button => { button.disabled = false; });
      },
      onLoadCharDataError() {
        if (token === generation) status.textContent = 'Chưa tải được nét chữ. Chọn lại chữ để thử lại.';
      },
    });
    let previous = width;
    watcher = new ResizeObserver(() => {
      const next = size();
      if (next && next !== previous && token === generation) {
        previous = next;
        writer.updateDimensions({ width: next, height: next, padding: Math.round(next * .11) });
      }
    });
    watcher.observe(box);
  }

  async function save(word, value, token) {
    const key = keyFor(word.han, value);
    if (pending.has(key)) return;
    pending.add(key);
    retry.hidden = true;
    if (token === generation) status.textContent = 'Đúng chữ ' + value + '! Đang lưu…';
    try {
      const { keys } = await api('writing/complete', { han: word.han, char: value });
      record(keys);
      failed.delete(key);
      if (!disposed) {
        drawList();
        drawCharacters();
      }
      if (token === generation) status.textContent = 'Đã lưu chữ ' + value + '.' +
        (word.chars.every(next => done(word, next)) ? ' Bạn đã luyện xong từ này.' : ' Bạn có thể chọn chữ tiếp theo.');
    } catch {
      failed.add(key);
      if (token === generation) {
        status.textContent = 'Bạn đã viết đúng, nhưng kết nối lưu tiến độ bị gián đoạn.';
        retry.hidden = false;
      }
    } finally {
      pending.delete(key);
    }
  }

  function select(word, focus = false) {
    active = word;
    board.hidden = false;
    loadCharacter(word.chars.find(value => !done(word, value)) ?? word.chars[0]);
    drawList();
    if (focus) {
      if (window.matchMedia('(max-width: 920px)').matches) board.scrollIntoView({ block: 'start' });
      board.focus({ preventScroll: true });
    }
  }

  const resetList = () => { page = 0; drawList(true); };
  input.addEventListener('input', event => { if (!event.isComposing) resetList(); });
  input.addEventListener('compositionend', resetList);
  filter.addEventListener('change', resetList);
  container.addEventListener('click', event => {
    const control = event.target.closest('button');
    if (!control || disposed) return;
    const { writeView, writeEntry, writeTool, writePage, writeCharacter } = control.dataset;
    if (writeView) {
      viewing = writeView;
      container.querySelectorAll('[data-write-view]').forEach(button => button.setAttribute('aria-pressed', String(button === control)));
      resetList();
    }
    if (writePage) { page += Number(writePage); drawList(true); }
    if (writeEntry !== undefined) select(entries[Number(writeEntry)], true);
    if (writeCharacter) loadCharacter(writeCharacter);
    if (writeTool === 'animate') {
      writer.cancelQuiz();
      status.textContent = 'Quan sát thứ tự và hướng đi của nét.';
      writer.animateCharacter();
    }
    if (writeTool === 'quiz') {
      const [word, value, token] = [active, char, generation];
      status.textContent = 'Viết nét đầu tiên theo mẫu mờ.';
      writer.quiz({
        showHintAfterMisses: 2,
        onMistake: ({ strokeNum }) => { status.textContent = 'Thử lại nét ' + (strokeNum + 1) + ' theo đúng hướng.'; },
        onCorrectStroke: ({ strokeNum }) => { status.textContent = 'Đúng nét ' + (strokeNum + 1) + '.'; },
        onComplete: () => { if (token === generation) save(word, value, token); },
      });
    }
    if (writeTool === 'retry') save(active, char, generation);
  });

  catalogRequest ??= api('writing/catalog').catch(error => { catalogRequest = null; throw error; });
  catalogRequest.then(data => {
    if (disposed) return;
    entries = data.map((word, index) => {
      const reading = normalize(word.pinyin);
      return { ...word, index, reading, phonetic: pinyinKey(reading), gloss: normalize(word.meaning) };
    });
    const first = drawList()[0];
    if (first) select(first);
  }).catch(() => {
    if (!disposed) count.textContent = 'Chưa tải được danh sách. Hãy tải lại trang.';
  });
  return () => { disposed = true; ++generation; writer?.cancelQuiz(); watcher?.disconnect(); };
}
