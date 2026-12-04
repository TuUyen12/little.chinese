import { icon } from './icons.js';
import { pinyinToggle, textWithPinyin } from './pinyin.js';

function shuffled(values) {
  const order = [...values];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const senses = text => text.toLowerCase().normalize('NFC')
  .replace(/\([^)]*\)/g, '').split(/[,;/]/).map(value => value.trim()).filter(Boolean);
function distinctMeanings(a, b) {
  const left = senses(a.meaning);
  const right = senses(b.meaning);
  return a.meaning.trim().toLowerCase() !== b.meaning.trim().toLowerCase() &&
    !left.some(value => right.includes(value));
}

export function buildQuickTest(rows) {
  const unique = new Map();
  for (const row of rows) {
    const han = row.han.normalize('NFC');
    if (!unique.has(han)) unique.set(han, row);
  }
  const words = shuffled(unique.values()).slice(0, 10);
  const group = [];
  if (words.length >= 5) {
    for (const word of words.slice(2)) {
      if (group.every(other => distinctMeanings(other, word))) group.push(word);
      if (group.length === 4) break;
    }
  }
  const matching = group.length >= 3 ? group : [];
  const steps = words.filter(word => !matching.includes(word)).map((word, index) => {
    const others = [];
    for (const other of shuffled(words)) {
      if (other !== word && distinctMeanings(word, other) && others.every(candidate => distinctMeanings(candidate, other))) others.push(other);
      if (others.length === 3) break;
    }
    if (!others.length) return { type: 'recall', word };
    return { type: index % 2 ? 'han' : 'meaning', word, options: shuffled([word, ...others]) };
  });
  if (matching.length) steps.splice(2, 0, { type: 'match', words: matching, options: shuffled(matching) });
  return { words, steps };
}

export function mountQuickTest(container, { getRows, update, escape, toast }) {
  let round, step, results, selection, pairs, activePair, revealed, done, proposals, pending;
  const title = value => `<h2 tabindex="-1">${value}</h2>`;
  const wordLabel = word => `<span class="quick-han" lang="zh-Hans">${escape(word.han)}</span> <small>${escape(word.pinyin)}</small>`;

  function start() {
    round = buildQuickTest(getRows());
    step = 0;
    results = [];
    draw();
  }

  function draw() {
    selection = null;
    pairs = new Map();
    activePair = null;
    revealed = false;
    const task = round.steps[step];
    if (!round.words.length) {
      container.innerHTML = `<section class="panel panel-pad quick-empty">${title('Chưa có từ để kiểm tra')}
        <p>Học một vài thẻ từ mới để bắt đầu lượt kiểm tra.</p><a class="button primary" href="/hoc-tu">Học từ mới ${icon('arrow', 18)}</a></section>`;
      return;
    }
    if (!task) { showResults(); return; }
    const format = {
      han: 'Chọn từ ứng với nghĩa',
      meaning: 'Chọn nghĩa của từ',
      match: 'Nối từ với nghĩa',
      recall: 'Tự nhớ nghĩa của từ',
    }[task.type];
    container.innerHTML = `<div class="lesson-step"><span>Đã kiểm tra ${results.length}/${round.words.length} từ</span>
      <progress value="${results.length}" max="${round.words.length}" aria-label="Tiến độ kiểm tra"></progress></div>
      <section class="panel panel-pad question quick-question">
        ${title(format)}
        ${task.type === 'match' ? `<p class="muted">Chọn một từ, rồi chọn nghĩa tương ứng. Bạn có thể đổi cặp trước khi nộp.</p>
          <div class="quick-pairs">
            <div><strong>Từ vựng</strong>${task.words.map(word => `<button class="option" type="button" data-quick="pair-word" data-id="${word.id}" aria-pressed="false">${wordLabel(word)} <b></b></button>`).join('')}</div>
            <div><strong>Nghĩa</strong>${task.options.map(word => `<button class="option" type="button" data-quick="pair-meaning" data-id="${word.id}">${escape(word.meaning)} <b></b></button>`).join('')}</div>
          </div>` : `<p class="quick-prompt">${task.type === 'han' ? escape(task.word.meaning) : wordLabel(task.word)}</p>
          ${task.type === 'recall' ? `<p class="muted">Hãy nghĩ đến nghĩa trước khi xem đáp án.</p>
            <button class="button secondary" type="button" data-quick="reveal">Xem đáp án</button>
            <div class="quick-recall" hidden><p><strong>${escape(task.word.meaning)}</strong></p>
              <div class="result-actions"><button class="button secondary" type="button" data-quick="recall-no">Mình chưa nhớ</button>
              <button class="button primary" type="button" data-quick="recall-yes">Mình nhớ đúng</button></div></div>` :
            `<div class="options">${task.options.map((word, index) => `<button class="option" type="button" data-quick="choice" data-id="${word.id}" aria-pressed="false"><span>${'ABCD'[index]}</span>${task.type === 'han' ? wordLabel(word) : escape(word.meaning)}</button>`).join('')}</div>`}`}
        ${task.type === 'recall' ? '' : '<button class="button primary quick-next" type="button" data-quick="next" disabled>Xác nhận đáp án</button>'}
      </section>`;
    container.querySelector('h2').focus({ preventScroll: true });
  }

  function grade(word, chosen, correct, label) {
    results.push({ word, chosen, correct, label });
  }

  function showResults() {
    proposals = results.flatMap(result => {
      const current = getRows().find(row => row.id === result.word.id);
      return current && Boolean(current.mastered) !== result.correct
        ? [{ ...result, current }] : [];
    });
    done = false;
    const correctCount = results.filter(result => result.correct).length;
    const resultList = (label, correct) => {
      const entries = results.filter(result => result.correct === correct);
      return `<article class="panel panel-pad quick-result-list"><h3>${label} <span>${entries.length}</span></h3>
        ${entries.length ? `<ul>${entries.map(({ word, chosen, label: format }) => `<li>
          <strong>${!correct && format === 'han' ? escape(word.meaning) : wordLabel(word)}</strong>
          ${correct ? `<p>${escape(word.meaning)}</p>` : `<p class="quick-correction">Đáp án đúng là ${format === 'han' ? wordLabel(word) : escape(word.meaning)}</p>
          <small>${format === 'recall' ? 'Bạn tự đánh dấu chưa nhớ.' : 'Bạn chọn ' + textWithPinyin(chosen)}</small>`}
        </li>`).join('')}</ul>` : '<p class="muted">Không có từ trong nhóm này.</p>'}</article>`;
    };
    container.innerHTML = `<section class="panel result-card quick-summary">
      <span class="result-icon">${icon('target', 27)}</span>${title('Kết quả kiểm tra nhanh')}
      <strong class="quick-score">${correctCount}/${results.length}</strong>
      <p>${Math.round(100 * correctCount / results.length)}% đúng. Kết quả phản ánh câu trả lời trong lượt này.</p>
      </section>
      ${results.some(result => !result.correct && /\p{Script=Han}/u.test(result.chosen)) ? pinyinToggle() : ''}
      <div class="quick-result-grid">${resultList('Các từ đã thuộc', true)}${resultList('Các từ chưa thuộc', false)}</div>
      ${proposals.length ? `<form class="panel panel-pad quick-proposals">
        <h3>Bạn có muốn cập nhật trạng thái?</h3>
        <p class="muted">Chọn các thay đổi bạn đồng ý, rồi xác nhận để lưu vào danh sách từ đã học.</p>
        <label class="quick-proposal-all"><input type="checkbox" data-quick-all> Chọn tất cả thay đổi</label>
        <div class="quick-proposal-list">${proposals.map(({ word, correct, current }) => `<label>
          <input type="checkbox" name="suggestions" value="${word.id}"> <strong>${wordLabel(word)}</strong>
          <span>${current.mastered ? 'Đã thuộc' : 'Chưa thuộc'} → ${correct ? 'Đã thuộc' : 'Chưa thuộc'}</span></label>`).join('')}</div>
        <div class="result-actions"><button class="button secondary" type="button" data-quick="skip">Bỏ qua</button>
        <button class="button primary" type="submit" disabled>Xác nhận thay đổi</button></div>
      </form>` : ''}
      <div class="result-actions quick-result-actions"><a class="button secondary" href="/tu-da-hoc">Danh sách từ đã học</a>
      <button class="button primary" type="button" data-quick="restart">Kiểm tra lại</button></div>`;
    container.querySelector('h2').focus({ preventScroll: true });
  }

  function settle(message) {
    done = true;
    const form = container.querySelector('.quick-proposals');
    if (!form) return;
    form.innerHTML = '<p role="status">' + escape(message) + '</p>';
    const status = form.querySelector('[role="status"]');
    status.tabIndex = -1;
    status.focus();
  }

  container.addEventListener('click', event => {
    const control = event.target.closest('[data-quick]');
    if (!control || pending) return;
    const action = control.dataset.quick;
    const task = round.steps[step];
    if (action === 'restart') { start(); return; }
    if (action === 'skip') { settle('Đã bỏ qua cập nhật.'); return; }
    if (!task) return;
    const id = Number(control.dataset.id);
    if (action === 'choice') {
      selection = id;
      container.querySelectorAll('[data-quick="choice"]').forEach(option => option.setAttribute('aria-pressed', String(option === control)));
      container.querySelector('.quick-next').disabled = false;
    }
    if (action === 'pair-word') {
      activePair = id;
      container.querySelectorAll('[data-quick="pair-word"]').forEach(option => option.setAttribute('aria-pressed', String(option === control)));
    }
    if (action === 'pair-meaning' && activePair !== null) {
      for (const [wordId, meaningId] of pairs) if (meaningId === id) pairs.delete(wordId);
      pairs.set(activePair, id);
      activePair = null;
      const markers = new Map(task.words.map((word, i) => [word.id, i + 1]));
      container.querySelectorAll('[data-quick="pair-word"], [data-quick="pair-meaning"]').forEach(option => {
        const optionId = Number(option.dataset.id);
        const isWord = option.dataset.quick === 'pair-word';
        const paired = isWord ? (pairs.has(optionId) ? optionId : null) : [...pairs].find(([, value]) => value === optionId)?.[0];
        option.querySelector('b').textContent = markers.get(paired) ?? '';
        if (isWord) option.setAttribute('aria-pressed', 'false');
      });
      container.querySelector('.quick-next').disabled = pairs.size !== task.words.length;
    }
    if (action === 'reveal') {
      revealed = true;
      control.hidden = true;
      container.querySelector('.quick-recall').hidden = false;
      container.querySelector('[data-quick="recall-no"]').focus();
    }
    if (action === 'next') {
      if (task.type === 'match') {
        if (pairs.size !== task.words.length) return;
        for (const word of task.words) {
          const chosen = task.options.find(option => option.id === pairs.get(word.id));
          grade(word, chosen.meaning, word.id === chosen.id, task.type);
        }
      } else {
        const chosen = task.options.find(option => option.id === selection);
        if (!chosen) return;
        grade(task.word, task.type === 'han' ? chosen.han : chosen.meaning, task.word.id === chosen.id, task.type);
      }
      step++; draw();
    }
    if (revealed && ['recall-no', 'recall-yes'].includes(action)) {
      grade(task.word, '', action === 'recall-yes', task.type);
      step++; draw();
    }
  });

  container.addEventListener('change', event => {
    const form = event.target.closest('.quick-proposals');
    if (!form) return;
    const all = form.querySelector('[data-quick-all]');
    const choices = [...form.querySelectorAll('[name="suggestions"]')];
    if (event.target === all) choices.forEach(control => { control.checked = all.checked; });
    const checked = choices.filter(control => control.checked).length;
    all.checked = checked === choices.length;
    all.indeterminate = checked > 0 && checked < choices.length;
    form.querySelector('[type="submit"]').disabled = !checked;
  });

  container.addEventListener('submit', async event => {
    const form = event.target;
    if (!form.matches('.quick-proposals')) return;
    event.preventDefault();
    if (pending || done) return;
    const ids = new Set(new FormData(form).getAll('suggestions').map(Number));
    const changes = proposals.filter(({ word }) => ids.has(word.id)).map(({ word, current, correct }) =>
      ({ id: word.id, before: Boolean(current.mastered), mastered: correct }));
    if (!changes.length) return;
    pending = true;
    const controls = [...form.querySelectorAll('input, button')];
    controls.forEach(control => { control.disabled = true; });
    try {
      await update('confirm-quick', { changes });
      if (container.isConnected) settle('Đã cập nhật trạng thái cho ' + changes.length + ' từ.');
    } catch (error) {
      toast(error.message);
      controls.forEach(control => { control.disabled = false; });
    } finally {
      pending = false;
    }
  });
  start();
}

