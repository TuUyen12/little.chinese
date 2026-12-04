import { icon } from './icons.js';
import { learnedColumnLabels } from './content.js';
import { pronunciationFor } from './lexicon.js';
import { pinyinCharacter } from './pinyin.js';

async function lookup(term, signal) {
  const response = await fetch('/api/dictionary?lang=vi&term=' + encodeURIComponent(term), { signal });
  if (!response.ok) throw Error('Chưa tải được nghĩa tiếng Việt. Hãy thử lại.');
  return response.json();
}

export function sheetView() {
  return `<div class="sheet-tools">
    <label class="search-field">${icon('search', 20)}<input type="search" id="sheet-search" aria-label="Tìm trong danh sách" placeholder="Tìm chữ Hán, pinyin hoặc nghĩa"></label>
    <label><span class="visually-hidden">Lọc trạng thái</span><select id="sheet-filter"><option value="">Tất cả trạng thái</option><option value="1">Đã thuộc</option><option value="0">Chưa thuộc</option></select></label>
    <button type="button" class="button secondary sheet-download" data-action="download-learned" aria-label="Tải toàn bộ danh sách dưới dạng Excel" title="Tải toàn bộ danh sách dưới dạng Excel">${icon('download', 20)} <span class="download-label">Tải Excel</span></button>
    <button type="button" class="button primary" id="open-add">Thêm từ</button>
  </div>
  <form id="add-word" class="panel panel-pad add-word" hidden>
    <h2>Thêm từ vựng</h2>
    <div class="add-grid">
      <label>Từ vựng<input name="han" lang="zh-Hans" maxlength="48" required placeholder="你好"></label>
      <label>Từ loại<input name="pos" maxlength="80" required placeholder="Cụm chào hỏi"></label>
      <label>Pinyin<input name="pinyin" maxlength="120" required placeholder="nǐ hǎo"></label>
      <label>Nghĩa<input name="meaning" maxlength="250" required placeholder="Xin chào"></label>
      <label>Note<input name="note" maxlength="500" placeholder="Ghi chú của bạn"></label>
    </div>
    <p class="form-error" role="alert"></p>
    <div class="sheet-actions"><button class="button primary" type="submit" id="save-new">Lưu từ</button><button class="button secondary" type="submit" id="confirm-duplicate" hidden>Vẫn thêm từ</button><button class="button secondary" type="button" id="close-add">Hủy</button></div>
  </form>
  <p id="sheet-count" class="muted" role="status"></p>
  <p class="sheet-mobile-tip muted">Vuốt bảng sang ngang để xem nghĩa, ghi chú và trạng thái.</p>
  <div class="sheet-scroll" tabindex="0" aria-label="Bảng từ vựng đã học">
    <table class="vocab-sheet"><thead><tr>${learnedColumnLabels.map(label => '<th scope="col">' + label + '</th>').join('')}</tr></thead>
    <tbody id="sheet-rows"></tbody></table>
  </div>`;
}

export function mountSheet({ getRows, update, escape, normalize, toast }) {
  const query = document.querySelector('#sheet-search');
  const status = document.querySelector('#sheet-filter');
  const rows = document.querySelector('#sheet-rows');
  const count = document.querySelector('#sheet-count');
  const form = document.querySelector('#add-word');
  const open = document.querySelector('#open-add');
  const duplicate = form.querySelector('#confirm-duplicate');
  const save = form.querySelector('#save-new');
  const errorLine = form.querySelector('.form-error');
  let pending = false;

  function draw() {
    const term = normalize(query.value.trim());
    const matches = getRows().map((word, index) => ({ word, index })).filter(({ word }) =>
      (!status.value || String(word.mastered) === status.value) && [word.han, word.pinyin, word.meaning, word.note].some(value => normalize(value).includes(term)));
    count.textContent = matches.length + ' / ' + getRows().length + ' từ';
    rows.innerHTML = matches.length ? matches.map(({ word, index }) => `<tr data-row="${word.id}">
      <td>${index + 1}</td><th scope="row" lang="zh-Hans">${escape(word.han)}</th><td>${escape(word.pos)}</td><td>${escape(word.pinyin)}</td><td>${escape(word.meaning)}</td>
      <td><input data-cell="note" value="${escape(word.note)}" maxlength="500" aria-label="Note cho ${escape(word.han)}" placeholder="Thêm ghi chú"></td>
      <td><select data-cell="status" aria-label="Trạng thái của ${escape(word.han)}"><option value="0" ${word.mastered ? '' : 'selected'}>Chưa thuộc</option><option value="1" ${word.mastered ? 'selected' : ''}>Đã thuộc</option></select></td></tr>`).join('') :
      '<tr><td colspan="7" class="sheet-empty">Chưa có từ phù hợp. Học thẻ từ hoặc bấm Thêm từ để bắt đầu.</td></tr>';
  }

  function indicateDuplicate(repeated = false) {
    duplicate.hidden = !repeated;
    save.hidden = repeated;
    save.disabled = repeated;
    errorLine.textContent = repeated ? 'Từ này đã có trong danh sách. Bạn có muốn thêm một dòng nữa không?' : '';
  }

  let fillRevision = 0;
  function fillFields(word) {
    for (const field of ['pos', 'pinyin', 'meaning']) {
      const input = form.elements[field];
      if (!input.value || input.dataset.auto === input.value) {
        input.value = word?.[field] ?? '';
        input.dataset.auto = input.value;
      }
    }
  }
  async function fill(value) {
    const han = value.trim();
    const revision = ++fillRevision;
    fillFields(null);
    if (!/^\p{Script=Han}{1,24}$/u.test(han)) return;
    try {
      const { exact, entries } = await lookup(han);
      if (revision === fillRevision && exact && !form.hidden && form.elements.han.value.trim() === han) fillFields(entries[0]);
    } catch {}
  }

  open.addEventListener('click', () => {
    form.hidden = false;
    form.elements.han.focus();
  });
  form.querySelector('#close-add').addEventListener('click', () => {
    form.hidden = true;
    form.reset();
    indicateDuplicate();
    open.focus();
  });
  form.addEventListener('input', () => indicateDuplicate(getRows().some(word => word.han === form.elements.han.value.trim())));
  form.elements.han.addEventListener('input', () => fill(form.elements.han.value));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    pending = true;
    const fields = Object.fromEntries(new FormData(form));
    try {
      await update('add', { ...fields, duplicate: event.submitter === duplicate });
      form.reset();
      form.hidden = true;
      indicateDuplicate();
      draw();
      toast('Đã thêm từ vào danh sách.');
      open.focus();
    } catch (error) {
      const repeated = error.status === 409;
      indicateDuplicate(repeated);
      if (!repeated) errorLine.textContent = error.message;
      if (repeated) duplicate.focus();
    } finally { pending = false; }
  });
  rows.addEventListener('change', async event => {
    const field = event.target.closest('[data-cell]');
    if (!field) return;
    const id = Number(field.closest('tr').dataset.row);
    const prior = getRows().find(word => word.id === id);
    const isNote = field.dataset.cell === 'note';
    field.disabled = true;
    try {
      await update('edit', isNote ? { id, note: field.value } : { id, mastered: field.value === '1' });
      if (!isNote) {
        for (const select of rows.querySelectorAll('[data-cell="status"]')) {
          const word = getRows().find(row => row.id === Number(select.closest('tr').dataset.row));
          select.value = word.mastered;
        }
        if (status.value) draw();
      }
      toast(isNote ? 'Đã lưu ghi chú.' : 'Đã cập nhật trạng thái.');
    } catch (error) {
      field.value = isNote ? prior.note : prior.mastered;
      toast(error.message);
    } finally { field.disabled = false; }
  });
  query.addEventListener('input', draw);
  status.addEventListener('change', draw);
  const prefill = new URLSearchParams(location.search).get('tu');
  if (prefill && /^\p{Script=Han}{1,24}$/u.test(prefill)) {
    form.elements.han.value = prefill;
    fill(prefill);
    indicateDuplicate(getRows().some(word => word.han === prefill));
    form.hidden = false;
  }
  draw();
}

export function mountLookup({ escape, getRows, update, toast, sound, savePrompt }) {
  const popup = document.createElement('aside');
  popup.className = 'lookup-popup panel';
  popup.hidden = true;
  popup.setAttribute('aria-label', 'Tra nghĩa từ đã chọn');
  document.body.append(popup);
  let timer;
  let words = [];
  let query;
  let previousSelection;

  async function renderSelection() {
    const selection = getSelection();
    const origin = selection?.anchorNode?.parentElement;
    if (!selection?.rangeCount || selection.isCollapsed || !origin?.closest('[data-lookup]')) return;
    const range = selection.getRangeAt(0).cloneRange();
    const fragment = range.cloneContents();
    const annotations = fragment.querySelectorAll('rt');
    annotations.forEach(note => note.remove());
    const text = (annotations.length ? fragment.textContent : selection.toString()).trim();
    if (!text || Array.from(text).length > 45 || !/\p{Script=Han}/u.test(text)) return;
    if (previousSelection?.startContainer === range.startContainer && previousSelection.startOffset === range.startOffset &&
        previousSelection.endContainer === range.endContainer && previousSelection.endOffset === range.endOffset) return;
    const rect = range.getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    previousSelection = range;
    query?.abort();
    query = new AbortController();
    const { signal } = query;
    words = [];
    popup.innerHTML = `<div class="lookup-header"><strong>Tra từ</strong><button type="button" class="icon-button" data-close aria-label="Đóng tra từ">${icon('close', 17)}</button></div>
      <div class="lookup-results" aria-live="polite"><p>Đang tra nghĩa…</p></div>`;
    popup.hidden = false;
    function position() {
      const actual = popup.getBoundingClientRect();
      popup.style.left = Math.max(8, Math.min(rect.left, innerWidth - actual.width - 8)) + 'px';
      popup.style.top = (rect.bottom + actual.height + 12 <= innerHeight ? rect.bottom + 7 : Math.max(8, rect.top - actual.height - 7)) + 'px';
    }
    position();
    const target = popup.querySelector('.lookup-results');
    try {
      const { exact, entries } = await lookup(text, signal);
      if (signal.aborted || popup.hidden) return;
      words = entries;
      const status = exact ? '' : words.length ? '<p class="muted">Các từ nhận ra trong phần đã chọn</p>' : '<p>Chưa có nghĩa tiếng Việt cho phần đã chọn.</p>';
      const addManual = !exact && /^\p{Script=Han}{1,24}$/u.test(text);
      target.innerHTML = status + words.map((word, index) => {
        const phrase = pronunciationFor(word);
        return `<div class="lookup-entry" data-lookup-han="${escape(word.han)}">
          <div class="lookup-title"><div><b lang="zh-Hans">${escape(word.han)}</b> <span class="pinyin">${escape(word.pinyin)}</span></div>
          ${sound(phrase, phrase === word.han ? 'Nghe ' + word.han : 'Nghe trong cụm ' + phrase)}</div>
          <small>${escape(word.pos)}</small><p>${escape(word.meaning)}</p>
          ${savePrompt ? '' : getRows().some(row => row.han === word.han) ? '<span class="tag tag-green">Đã có trong danh sách</span>' :
            `<button type="button" class="button secondary" data-lookup-add="${index}">Thêm vào danh sách đã học</button>`}
        </div>`;
      }).join('');
      if (savePrompt) target.insertAdjacentHTML('beforeend', `<p><a class="back-link" href="${escape(savePrompt.href)}">${escape(savePrompt.label)}</a></p>`);
      else if (addManual) target.insertAdjacentHTML('beforeend', `<p><a class="back-link" href="/tu-da-hoc?tu=${encodeURIComponent(text)}">Nhập từ đã chọn vào danh sách</a></p>`);
      position();
    } catch (error) {
      if (!signal.aborted) target.textContent = error.message;
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (getSelection()?.isCollapsed) previousSelection = undefined;
    timer = setTimeout(renderSelection, 280);
  }
  function dismiss(event) {
    if ((event.type === 'pointerdown' && !popup.contains(event.target)) || event.key === 'Escape') {
      clearTimeout(timer);
      query?.abort();
      popup.hidden = true;
    }
  }
  popup.addEventListener('click', async event => {
    if (event.target.closest('[data-close]')) {
      query?.abort();
      popup.hidden = true;
      getSelection()?.removeAllRanges();
      return;
    }
    const button = event.target.closest('[data-lookup-add]');
    if (!button) return;
    const word = words[Number(button.dataset.lookupAdd)];
    button.disabled = true;
    try {
      await update('add', word);
      for (const entry of popup.querySelectorAll('[data-lookup-han]')) {
        if (entry.dataset.lookupHan === word.han) {
          entry.querySelector('[data-lookup-add]')?.replaceWith(Object.assign(document.createElement('span'), { className: 'tag tag-green', textContent: 'Đã thêm' }));
        }
      }
      toast('Đã thêm từ với trạng thái Chưa thuộc.');
    } catch (error) { toast(error.message); button.disabled = false; }
  });
  document.addEventListener('selectionchange', schedule);
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('keydown', dismiss);
  return () => {
    clearTimeout(timer);
    query?.abort();
    popup.remove();
    document.removeEventListener('selectionchange', schedule);
    document.removeEventListener('pointerdown', dismiss);
    document.removeEventListener('keydown', dismiss);
  };
}

let strokeData;
function loadStrokes() {
  if (!strokeData) strokeData = Promise.all(['/strokes/hsk1.json', '/strokes/sample.json'].map(async path => {
    const response = await fetch(path);
    if (!response.ok) throw Error('Chưa tải được dữ liệu nét chữ.');
    return response.json();
  })).then(([official, sample]) => ({ ...official, ...sample })).catch(error => { strokeData = null; throw error; });
  return strokeData;
}

export function mountCardStrokes(container, han) {
  const glyphs = Array.from(han);
  const chars = [...new Set(glyphs.filter(char => /\p{Script=Han}/u.test(char)))];
  container.innerHTML = `<p class="muted">Chọn một chữ để xem nét hoặc viết theo mẫu.</p>
    <div class="stroke-choices">${chars.map((char, index) => `<button type="button" class="choice" data-stroke-index="${index}" aria-pressed="${index === 0}">${pinyinCharacter(han, glyphs.indexOf(char))}</button>`).join('')}</div>
    <div class="writing-grid"><div class="card-stroke-target"></div></div>
    <p class="muted" role="status"></p>
    <div class="writing-controls"><button type="button" class="button secondary" data-stroke-action="animate" disabled>Xem thứ tự nét</button><button type="button" class="button primary" data-stroke-action="quiz" disabled>Viết theo mẫu</button></div>`;
  const status = container.querySelector('[role="status"]');
  const board = container.querySelector('.card-stroke-target');
  const actions = [...container.querySelectorAll('[data-stroke-action]')];
  let writer, active = 0, revision = 0, alive = true;

  async function show() {
    const token = ++revision;
    actions.forEach(button => { button.disabled = true; });
    status.textContent = 'Đang tải nét chữ…';
    try {
      const data = await loadStrokes();
      if (!alive || token !== revision) return;
      const char = chars[active];
      if (!data[char] || !window.HanziWriter) throw Error('Chưa có dữ liệu nét cho chữ này.');
      if (writer) {
        await writer.setCharacter(char);
      } else {
        const size = Math.floor(board.clientWidth);
        writer = window.HanziWriter.create(board, char, {
          width: size, height: size, padding: Math.round(size * .12), showOutline: true,
          strokeColor: '#27211c', drawingColor: '#b65313', strokeAnimationSpeed: 1.3, delayBetweenStrokes: 240,
          charDataLoader: (value, success) => success(data[value]),
        });
        await writer.getCharacterData();
      }
      if (!alive || token !== revision) return;
      actions.forEach(button => { button.disabled = false; });
      status.textContent = data[char].strokes.length + ' nét.';
    } catch (error) { if (alive && token === revision) status.textContent = error.message; }
  }

  container.addEventListener('click', event => {
    const pick = event.target.closest('[data-stroke-index]');
    if (pick) {
      active = Number(pick.dataset.strokeIndex);
      container.querySelectorAll('[data-stroke-index]').forEach(button => button.setAttribute('aria-pressed', String(button === pick)));
      show();
    }
    const action = event.target.closest('[data-stroke-action]')?.dataset.strokeAction;
    if (action === 'animate') {
      writer.cancelQuiz();
      writer.animateCharacter();
    }
    if (action === 'quiz') {
      status.textContent = 'Viết nét đầu tiên theo mẫu mờ.';
      writer.quiz({
        showHintAfterMisses: 2,
        onMistake: ({ strokeNum }) => { status.textContent = 'Thử lại nét ' + (strokeNum + 1) + '.'; },
        onCorrectStroke: ({ strokeNum }) => { status.textContent = 'Đúng nét ' + (strokeNum + 1) + '.'; },
        onComplete: () => { status.textContent = 'Bạn đã viết đúng chữ ' + chars[active] + '!'; },
      });
    }
  });
  const resize = new ResizeObserver(() => {
    const size = Math.floor(board.clientWidth);
    if (writer && size) writer.updateDimensions({ width: size, height: size, padding: Math.round(size * .12) });
  });
  resize.observe(board);
  show();
  return () => { alive = false; writer?.cancelQuiz(); resize.disconnect(); };
}

