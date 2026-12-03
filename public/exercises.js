import { studyWords, sentenceBank } from './content.js';
import { icon } from './icons.js';

const modes = [
  { id: 'pairs', name: 'Nối từ', subtitle: 'Lật và ghép thẻ chữ Hán với thẻ nghĩa.', icon: 'cards' },
  { id: 'listen-choice', name: 'Nghe và chọn từ', subtitle: 'Chọn cách viết đúng bằng chữ Hán hoặc pinyin.', icon: 'volume' },
  { id: 'listen-write', name: 'Nghe và viết từ', subtitle: 'Gõ chữ Hán hoặc pinyin bạn vừa nghe.', icon: 'pen' },
  { id: 'cloze', name: 'Nghe và điền từ', subtitle: 'Nghe câu và điền chữ Hán còn thiếu.', icon: 'file' },
  { id: 'translate', name: 'Dịch câu', subtitle: 'Đổi chiều dịch Việt–Trung hoặc Trung–Việt.', icon: 'book' },
];

export function exerciseCards(level) {
  return `<div class="tool-grid exercise-links">${modes.map(mode => `<a class="tool-card panel" href="/luyen-tap/${mode.id}?cap=${level}"><span class="tool-icon">${icon(mode.icon)}</span><div><h3>${mode.name}</h3><p>${mode.subtitle}</p></div>${icon('chevron', 18)}</a>`).join('')}</div>`;
}

export function exerciseMode(id) { return modes.find(mode => mode.id === id); }

function shuffle(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

const tidy = text => text.toLowerCase().normalize('NFC').replace(/[\p{P}\p{Z}\s]/gu, '');
const plainVietnamese = text => tidy(text).normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const phonetic = pinyin => pinyin.toLowerCase().split('/').map(tidy);
const toneCode = piece => {
  const tones = { '\u0304': '1', '\u0301': '2', '\u030c': '3', '\u0300': '4' };
  let code = '5';
  const text = piece.toLowerCase().normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g, mark => { code = tones[mark]; return ''; });
  return text.normalize('NFC').replaceAll('ü', 'v') + code;
};
function pinyinChecks(input, expected) {
  const compact = input.toLowerCase().replaceAll('u:', 'v').replaceAll('ü', 'v').replaceAll('0', '5').replace(/[\s'’\u2010-]/g, '');
  const segments = compact.match(/[a-z]+[1-5]/g);
  return expected.split('/').some(alternative => {
    if (tidy(input) === tidy(alternative)) return true;
    if (!segments || segments.join('') !== compact) return false;
    const letters = Array.from(tidy(alternative));
    let start = 0;
    const correct = segments.every(segment => {
      const end = start + segment.length - 1;
      const result = toneCode(letters.slice(start, end).join('')) === segment;
      start = end;
      return result;
    });
    return correct && start === letters.length;
  });
}

const alternateAnswers = new Map([
  ['我在家。', ['Tôi đang ở nhà', 'Mình ở nhà']],
  ['你喝茶吗？', ['Bạn có uống trà không', 'Bạn uống trà chứ']],
  ['这是我爸爸。', ['Đây là ba tôi', 'Đây là cha tôi']],
  ['那是我妈妈。', ['Kia là má tôi', 'Đó là mẹ tôi']],
  ['我学习汉语。', ['Tôi học tiếng Hán', 'Tôi học tiếng Hoa']],
  ['我想喝水。', ['Tôi muốn uống nước', 'Mình muốn uống nước']],
]);

export function mountExercises({ container, mode, level, getRows, update, escape, sound, toast }) {
  const pool = studyWords(level);
  let run = 0;
  let format = mode === 'translate' ? 'zh-vi' : 'han';

  function practiceWords(number) {
    const seen = new Map(getRows().map(word => [word.han, word]));
    const priority = shuffle(pool.filter(word => seen.has(word.han) && !seen.get(word.han).mastered));
    const fallback = shuffle(pool).filter(word => !priority.includes(word));
    const unique = [];
    for (const word of [...priority, ...fallback]) {
      if (!unique.some(item => item.meaning === word.meaning)) unique.push(word);
      if (unique.length === number) break;
    }
    const offset = run++ % Math.max(1, unique.length);
    return [...unique.slice(offset), ...unique.slice(0, offset)];
  }

  function mastery(words) {
    if (!words.length) return '';
    return `<div class="mastery-list">${words.map(word => {
      const mastered = getRows().some(row => row.han === word.han && row.mastered);
      return `<button type="button" class="choice" data-exercise-master="${word.id}" aria-pressed="${mastered}"><span lang="zh-Hans">${escape(word.han)}</span> ${mastered ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}</button>`;
    }).join('')}</div>`;
  }

  function controls() {
    const choices = mode === 'translate' ? [['zh-vi', 'Trung → Việt'], ['vi-zh', 'Việt → Trung']] : [['han', 'Chữ Hán'], ['pinyin', 'Pinyin']];
    if (!['listen-choice', 'listen-write', 'translate'].includes(mode)) return '';
    return `<fieldset class="exercise-format"><legend>${mode === 'translate' ? 'Chiều dịch' : 'Dạng trả lời'}</legend><div class="choice-row">${choices.map(([id, label]) =>
      `<label class="choice pill-choice"><input type="radio" name="exercise-format" value="${id}" ${format === id ? 'checked' : ''}>${label}</label>`).join('')}</div></fieldset>`;
  }

  function startPairs() {
    const words = practiceWords(5);
    const cards = shuffle(words.flatMap((word, group) => [
      { label: word.han, kind: 'Từ', group }, { label: word.meaning, kind: 'Nghĩa', group },
    ]));
    const found = new Set();
    let opened = [], misses = 0, delayed;
    const panel = document.createElement('section');
    panel.className = 'panel panel-pad match-panel';
    container.replaceChildren(panel);

    function draw(message = '') {
      panel.innerHTML = `<div class="match-header"><strong>${found.size}/${words.length} cặp</strong><span>Số lượt ghép sai ${misses}</span></div>
        <div class="match-grid">${cards.map((card, index) => {
          const correct = found.has(card.group);
          const visible = opened.includes(index) || correct;
          return `<button type="button" class="match-card" data-pair="${index}" aria-pressed="${visible}" ${correct ? 'disabled' : ''}>
            <span ${card.kind === 'Từ' && visible ? 'lang="zh-Hans"' : ''}>${escape(visible ? card.label : 'Lật thẻ ' + card.kind.toLowerCase())}</span></button>`;
        }).join('')}</div>
        <p role="status" class="exercise-feedback">${message}</p>
        ${found.size === words.length ? mastery(words) : ''}
        <button class="button secondary" type="button" data-replay>Lượt mới</button>`;
    }

    panel.addEventListener('click', event => {
      if (event.target.closest('[data-replay]')) { clearTimeout(delayed); start(); return; }
      const button = event.target.closest('[data-pair]');
      if (!button || opened.length === 2) return;
      const index = Number(button.dataset.pair);
      if (opened.includes(index)) return;
      opened.push(index);
      if (opened.length < 2) {
        draw();
        panel.querySelector('[data-pair="' + index + '"]')?.focus();
        return;
      }
      const first = cards[opened[0]];
      if (first.group === cards[index].group) {
        found.add(first.group);
        opened = [];
        draw(found.size === words.length ? 'Bạn đã ghép hết các cặp!' : 'Đúng cặp!');
      } else {
        misses++;
        draw('Hai thẻ chưa khớp.');
        delayed = setTimeout(() => {
          opened = [];
          if (panel.isConnected) draw();
        }, 800);
      }
    });
    draw();
  }

  function startQuestions() {
    const sentences = ['cloze', 'translate'].includes(mode);
    const words = sentences ? shuffle(sentenceBank(level)).slice(0, 6) : practiceWords(6);
    let position = 0, score = 0, checked = false, currentChoice = '';
    const formatText = format === 'han' ? 'chữ Hán' : 'pinyin';
    const label = word => format === 'han' ? word.han : word.pinyin;
    let options = [];
    const panel = document.createElement('section');
    panel.className = 'exercise-question';
    container.innerHTML = controls();
    container.append(panel);

    function draw() {
      const word = words[position];
      checked = false;
      currentChoice = '';
      const listening = mode !== 'translate';
      let prompt = 'Nghe và ' + (mode === 'listen-choice' ? 'chọn ' : 'gõ ') + formatText + ' phù hợp.';
      let text = '';
      if (mode === 'cloze') {
        prompt = 'Nghe câu và điền từ còn thiếu bằng chữ Hán.';
        text = word.text.replace(word.han, '____');
      } else if (mode === 'translate') {
        prompt = format === 'zh-vi' ? 'Dịch câu sau sang tiếng Việt.' : 'Dịch câu sau sang tiếng Trung.';
        text = format === 'zh-vi' ? word.text : word.vietnamese;
      }
      if (mode === 'listen-choice') {
        const sameSound = new Set(phonetic(word.pinyin));
        const alternatives = shuffle(pool).filter(other => other.han !== word.han && phonetic(other.pinyin).every(item => !sameSound.has(item)));
        const unique = [...new Set(alternatives.map(label))].slice(0, 3);
        options = shuffle([label(word), ...unique]);
      }
      const needsClue = mode === 'listen-write' && format === 'han' && pool.some(other =>
        other.han !== word.han && phonetic(other.pinyin).some(value => phonetic(word.pinyin).includes(value)));
      panel.innerHTML = `<div class="lesson-step"><span>Câu ${position + 1}/${words.length}</span><progress value="${position}" max="${words.length}" aria-label="Tiến độ luyện tập"></progress></div>
        <article class="panel panel-pad question">
          <h2 tabindex="-1">${prompt}</h2>
          ${text ? `<p class="exercise-prompt" ${format !== 'vi-zh' ? 'lang="zh-Hans"' : ''}>${escape(text)}</p>` : ''}
          ${listening ? `<div class="exercise-audio">${sound(sentences ? word.text : word.han, 'Phát âm thanh')}<span>Phát âm thanh</span></div>` : ''}
          ${needsClue ? `<p class="muted">Gợi ý nghĩa để phân biệt từ đồng âm là ${escape(word.meaning)}</p>` : ''}
          <form class="exercise-response">
            ${mode === 'listen-choice' ? `<div class="options">${options.map((option, index) => `<button type="button" class="option" data-choice="${index}" aria-pressed="false"><span>${'ABCD'[index]}</span><b ${format === 'han' ? 'lang="zh-Hans"' : ''}>${escape(option)}</b></button>`).join('')}</div>` :
              `<label>Đáp án của bạn<input name="answer" autocomplete="off" maxlength="250" required placeholder="${mode === 'listen-write' && format === 'pinyin' ? 'Pinyin có dấu, ví dụ nǐ hoặc ni3' : 'Nhập đáp án'}"></label>`}
            <p class="exercise-feedback" role="status"></p>
            <button class="button primary" type="submit" ${mode === 'listen-choice' ? 'disabled' : ''}>Kiểm tra</button>
          </form></article>`;
    }

    panel.addEventListener('click', event => {
      const pick = event.target.closest('[data-choice]');
      if (!pick || checked) return;
      currentChoice = options[Number(pick.dataset.choice)];
      panel.querySelectorAll('[data-choice]').forEach(option => option.setAttribute('aria-pressed', String(option === pick)));
      panel.querySelector('[type=submit]').disabled = false;
    });
    panel.addEventListener('submit', event => {
      const form = event.target;
      if (!form.matches('.exercise-response')) return;
      event.preventDefault();
      if (checked) {
        if (++position < words.length) {
          draw();
          panel.querySelector('h2').focus();
          return;
        }
        panel.innerHTML = `<section class="panel result-card"><span class="result-icon">${icon('check')}</span><h2>Hoàn thành lượt luyện</h2>
          <p>Đúng ${score}/${words.length} câu</p>${mastery(mode === 'translate' ? [] : words)}
          <button class="button primary" type="button" data-replay>Lượt mới</button></section>`;
        return;
      }
      const input = form.elements.answer;
      const given = input?.value.trim() ?? currentChoice;
      const word = words[position];
      const target = mode === 'translate' ? (format === 'zh-vi' ? word.vietnamese : word.text) : label(word);
      let correct = false;
      if (mode === 'listen-choice') correct = given === target;
      else if (mode === 'listen-write' && format === 'pinyin') correct = pinyinChecks(given, target);
      else if (mode === 'translate' && format === 'zh-vi') correct = [target, ...(alternateAnswers.get(word.text) ?? [])].some(answer => plainVietnamese(answer) === plainVietnamese(given));
      else correct = tidy(given) === tidy(target);
      checked = true;
      if (correct) score++;
      if (input) input.readOnly = true;
      panel.querySelectorAll('[data-choice]').forEach(button => {
        const option = options[Number(button.dataset.choice)];
        button.classList.toggle('correct', option === target);
        button.classList.toggle('wrong', option === given && !correct);
        button.disabled = true;
      });
      const message = panel.querySelector('.exercise-feedback');
      message.textContent = correct ? 'Chính xác!' : mode === 'translate' ? 'Câu mẫu ' + target : 'Đáp án ' + target;
      message.classList.toggle('incorrect', !correct);
      form.querySelector('[type=submit]').textContent = position + 1 === words.length ? 'Xem kết quả' : 'Câu tiếp theo';
    });
    draw();
  }

  function start() {
    if (mode === 'pairs') startPairs();
    else startQuestions();
  }

  container.addEventListener('click', async event => {
    const button = event.target.closest('[data-exercise-master]');
    if (event.target.closest('.result-card [data-replay]')) { start(); return; }
    if (!button) return;
    button.disabled = true;
    try {
      const mastered = button.getAttribute('aria-pressed') !== 'true';
      await update('view', { wordId: button.dataset.exerciseMaster, mastered });
      button.setAttribute('aria-pressed', String(mastered));
      button.lastChild.textContent = mastered ? ' Đã thuộc' : ' Đánh dấu đã thuộc';
      toast('Đã cập nhật danh sách từ đã học.');
    } catch (error) { toast(error.message); }
    finally { button.disabled = false; }
  });
  container.addEventListener('change', event => {
    if (event.target.name !== 'exercise-format') return;
    format = event.target.value;
    start();
    container.querySelector('input[name=exercise-format]:checked')?.focus();
  });
  start();
}

