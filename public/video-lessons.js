import { icon } from './icons.js';
import { dialogueVideos } from './video-dialogues.js';
import { pinyinHint, pinyinToggle } from './pinyin.js';

const route = '/hoc-qua-video';
const levels = [
  { id: '1', name: 'HSK 1', tone: 'peach' },
  { id: '2', name: 'HSK 2', tone: 'mint' },
  { id: '3', name: 'HSK 3', tone: 'sky' },
];
const languageOptions = [
  ['han', 'zh-Hans', 'Tiếng Trung'],
  ['pinyin', 'zh-Latn-pinyin', 'Pinyin'],
  ['translation', 'vi', 'Tiếng Việt'],
];
const lessons = [
  ...dialogueVideos,
  {
    id: 'day-la-gi',
    title: 'Đây là gì?',
    description: 'Nghe cách hỏi và gọi tên sách, bút máy, tạp chí và từ điển.',
    level: '1',
    duration: 19.25,
    videoSource: 'illustrated',
    sourceNote: 'Little dựng chuyển động 2D từ khung hình tạo bằng ImageGen và dùng Kokoro để tạo hai giọng Quan thoại.',
    speakers: ['Thỏ', 'Gấu trúc', 'Thỏ', 'Gấu trúc', 'Thỏ', 'Gấu trúc', 'Gấu trúc'],
    captions: [
      [0.45, 1.964, '这是什么？', 'Zhè shì shénme?', 'Đây là gì?'],
      [2.57, 3.906, '这是书。', 'Zhè shì shū.', 'Đây là sách.'],
      [4.95, 6.529, '那是什么？', 'Nà shì shénme?', 'Kia là gì?'],
      [7.12, 8.657, '那是钢笔。', 'Nà shì gāngbǐ.', 'Kia là bút máy.'],
      [10.41, 12.327, '那是杂志吗？', 'Nà shì zázhì ma?', 'Kia là tạp chí à?'],
      [12.71, 14.64, '不，那不是杂志。', 'Bù, nà bú shì zázhì.', 'Không, kia không phải tạp chí.'],
      [16.16, 17.729, '那是字典。', 'Nà shì zìdiǎn.', 'Đó là từ điển.'],
    ],
  },
  {
    id: 'gioi-thieu-ban-be',
    title: 'Giới thiệu bạn bè',
    description: 'Nghe cách giới thiệu quốc tịch, nghề nghiệp và mối quan hệ.',
    level: '2',
    duration: 13.08,
    recording: 'https://commons.wikimedia.org/wiki/File:Chinese-lesson-7-dialogue-2.ogg',
    captions: [
      [0, 2.09, '王明是中国人。', 'Wáng Míng shì Zhōngguó rén.', 'Vương Minh là người Trung Quốc.'],
      [2.09, 4.9, '王明是学生。', 'Wáng Míng shì xuéshēng.', 'Vương Minh là học sinh.'],
      [4.9, 7.98, '史密斯是美国人。', 'Shǐmìsī shì Měiguó rén.', 'Smith là người Mỹ.'],
      [7.98, 11.22, '史密斯是王明的朋友。', 'Shǐmìsī shì Wáng Míng de péngyou.', 'Smith là bạn của Vương Minh.'],
      [11.22, 13.08, '史密斯是律师。', 'Shǐmìsī shì lǜshī.', 'Smith là luật sư.'],
    ],
  },
];

export const videoLesson = id => lessons.find(lesson => lesson.id === id);

function timeLabel(seconds) {
  const whole = Math.floor(seconds);
  return String(Math.floor(whole / 60)).padStart(2, '0') + ':' + String(whole % 60).padStart(2, '0');
}

function captionLines(cue, escape) {
  return languageOptions.map(([key, lang], index) =>
    `<p class="video-caption-line" data-video-line="${key}" lang="${lang}"${key === 'han' ? ' data-lookup' : ''}>${escape(cue[index + 2])}</p>`).join('');
}

function practiceView(lesson, escape) {
  const { prompt, question, options } = lesson.practice;
  return `<section class="panel video-practice" aria-labelledby="video-practice-heading">
    <h2 id="video-practice-heading">Luyện hội thoại</h2>
    <p>${escape(prompt)}</p>
    ${pinyinToggle()}
    <div class="video-practice-prompt">
      <div><p lang="zh-Hans" data-lookup>${escape(lesson.captions[question][2])}</p>${pinyinHint(lesson.captions[question][2], lesson.captions[question][3])}</div>
      <button type="button" class="button secondary" data-video-replay="${question}">${icon('volume', 18)} Nghe câu hỏi</button>
    </div>
    <div class="video-practice-options" role="group" aria-label="Các câu trả lời">
      ${options.map(index => `<button type="button" class="choice" data-video-answer="${index}" aria-pressed="false">
        <span lang="zh-Hans">${escape(lesson.captions[index][2])}</span><small>${escape(lesson.captions[index][3])}</small>
      </button>`).join('')}
    </div>
    <p class="video-practice-feedback" data-video-feedback role="status"></p>
  </section>`;
}

export function videoCatalog({ level, pageHeading, escape }) {
  const selected = levels.find(item => item.id === level);
  return `<section class="shell">
    ${pageHeading('Học qua video', 'Chọn cấp độ gợi ý và luyện nghe với phụ đề chữ Hán, pinyin và tiếng Việt.')}
    <nav class="level-tabs" aria-label="Lọc video theo cấp độ HSK">
      <a class="choice" href="${route}"${selected ? '' : ' aria-current="page"'}>Tất cả</a>
      ${levels.map(item => `<a class="choice" href="${route}?cap=${item.id}"${selected === item ? ' aria-current="page"' : ''}>${item.name}</a>`).join('')}
    </nav>
    ${(selected ? [selected] : levels).map(item => `<section class="video-level" aria-labelledby="video-level-${item.id}">
      <h2 id="video-level-${item.id}">${item.name}</h2>
      <div class="video-catalog">
        ${lessons.filter(lesson => lesson.level === item.id).map(lesson => `<a class="panel video-card" data-tone="${item.tone}" href="${route}/${lesson.id}">
          <div class="video-card-art">
            <img src="/assets/${lesson.id}.webp" alt="" width="960" height="540" loading="lazy">
            <span class="video-card-play" aria-hidden="true"><i class="play"></i></span>
            <small class="video-duration" aria-label="Thời lượng ${timeLabel(lesson.duration)}">${timeLabel(lesson.duration)}</small>
          </div>
          <div class="video-card-copy"><h3>${escape(lesson.title)}</h3><p>${escape(lesson.description)}</p></div>
        </a>`).join('')}
      </div>
    </section>`).join('')}
  </section>`;
}

export function videoLessonView(lesson, { pageHeading, crumb, escape }) {
  const credits = lesson.videoSource === 'gemini' || lesson.videoSource === 'illustrated'
    ? `${escape(lesson.sourceNote ?? 'Cảnh hoạt hình do Gemini tạo từ khung hình tham chiếu và được người dùng chỉnh sửa. Little lồng giọng Quan thoại bằng Kokoro và căn giờ phụ đề.')}
        <a href="https://k2-fsa.github.io/sherpa/onnx/tts/all/Chinese-English/kokoro-multi-lang-v1_1.html" target="_blank" rel="noopener noreferrer">Mô hình Kokoro v1.1</a>.`
    : lesson.recording ? `${escape(lesson.sourceNote || 'Âm thanh do Supernaturalist thu, đã đưa vào phạm vi công cộng. Little dựng hoạt hình 2D, đồng bộ phụ đề và biên soạn bản dịch tiếng Việt.')}
        <a href="${lesson.recording}" target="_blank" rel="noopener noreferrer">Bản thu và thông tin quyền sử dụng</a>.`
    : `Little biên soạn lời thoại, phụ đề và dựng hoạt hình 2D theo từng lượt nói. Giọng Quan thoại được tổng hợp bằng mô hình Icefall AISHELL-3.
        <a href="https://huggingface.co/csukuangfj/icefall-tts-aishell3-vits-low-2024-04-06" target="_blank" rel="noopener noreferrer">Mô hình và giấy phép Apache 2.0</a>.`;
  return `<section class="shell video-lesson" data-video-mode="transcript">
    ${pageHeading(escape(lesson.title), 'HSK ' + lesson.level + ' · ' + escape(lesson.description), crumb(route + '?cap=' + lesson.level, 'Học qua video'))}
    <div class="level-tabs video-modes" role="group" aria-label="Vị trí phụ đề">
      <button type="button" class="choice" data-video-display="transcript" aria-pressed="true">
        <span class="video-mode-side">Phụ đề bên cạnh</span><span class="video-mode-below">Phụ đề bên dưới</span>
      </button>
      <button type="button" class="choice" data-video-display="overlay" aria-pressed="false">Phụ đề trên video</button>
    </div>
    <div class="video-layout">
      <div class="video-player">
        <div class="video-media">
          <video playsinline webkit-playsinline width="960" height="540" preload="metadata"
            src="/assets/${lesson.id}.mp4" poster="/assets/${lesson.id}.webp" aria-label="Video ${escape(lesson.title)}"></video>
          <div class="video-overlay" hidden></div>
        </div>
        <div class="video-controls" role="group" aria-label="Điều khiển video" hidden>
          <button type="button" class="button primary video-play" data-video-play>Phát</button>
          <div class="video-progress">
            <input type="range" data-video-progress min="0" max="${lesson.duration}" step="0.01" value="0" aria-label="Vị trí phát video" disabled>
            <span data-video-elapsed aria-hidden="true">00:00 / ${timeLabel(lesson.duration)}</span>
          </div>
          <button type="button" class="icon-button" data-video-mute aria-label="Tắt tiếng">${icon('volume', 20)}</button>
          <button type="button" class="icon-button" data-video-fullscreen aria-label="Toàn màn hình" hidden>${icon('fullscreen', 20)}</button>
        </div>
        <p class="video-playback-error" role="status"></p>
        ${lesson.practice ? `<label class="video-speed">Tốc độ
          <select data-video-rate>
            ${[0.5,0.75,1,1.25,1.5,1.75,2].map(rate => `<option value="${rate}"${rate === 1 ? ' selected' : ''}>${String(rate).replace('.', ',')}×</option>`).join('')}
          </select>
        </label>` : ''}
      </div>
      <section class="panel video-transcript" aria-label="Toàn bộ phụ đề">
        <h2>Toàn bộ phụ đề</h2>
        <div class="video-cues">
          ${lesson.captions.map((cue, index) => `<div class="video-cue">
            <button type="button" class="video-time" data-video-seek="${index}" aria-label="Chuyển đến ${timeLabel(cue[0])}">${timeLabel(cue[0])}</button>
            <div class="video-cue-text">${lesson.speakers ? `<small class="video-speaker">${escape(lesson.speakers[index])}</small>` : ''}${captionLines(cue, escape)}</div>
            ${lesson.practice ? `<button type="button" class="icon-button video-replay" data-video-replay="${index}" aria-label="Nghe lại câu ${index + 1}">${icon('volume', 19)}</button>` : ''}
          </div>`).join('')}
        </div>
      </section>
    </div>
    <fieldset class="video-languages">
      <legend>Hiển thị phụ đề</legend>
      ${languageOptions.map(([key, , label]) => `<label><input type="checkbox" value="${key}" checked> ${label}</label>`).join('')}
    </fieldset>
    <p class="muted video-hint">Bôi đen chữ Hán trong phụ đề để tra nghĩa và lưu từ.</p>
    ${lesson.practice ? practiceView(lesson, escape) : ''}
    <details class="video-credits"><summary>Nguồn và giấy phép</summary>
      <p>${credits}</p>
    </details>
  </section>`;
}

function isVideoFullscreen(video) {
  return document.fullscreenElement === video || video.webkitDisplayingFullscreen === true;
}

function mountVideoControls(player, video, lessonDuration) {
  const controls = player.querySelector('.video-controls');
  const play = controls.querySelector('[data-video-play]');
  const progress = controls.querySelector('[data-video-progress]');
  const elapsed = controls.querySelector('[data-video-elapsed]');
  const mute = controls.querySelector('[data-video-mute]');
  const fullscreen = controls.querySelector('[data-video-fullscreen]');
  const status = player.querySelector('.video-playback-error');
  const touchLayout = window.matchMedia('(max-width: 760px), (pointer: coarse)');
  const standardFullscreen = document.fullscreenEnabled && typeof video.requestFullscreen === 'function';

  function updateControls() {
    const inline = touchLayout.matches && !isVideoFullscreen(video);
    video.controls = !inline;
    controls.hidden = !inline;
    player.toggleAttribute('data-inline-controls', inline);
    fullscreen.hidden = !standardFullscreen && !video.webkitSupportsFullscreen;
  }

  function updateProgress() {
    const duration = Number.isFinite(video.duration) ? video.duration : lessonDuration;
    progress.max = duration;
    progress.disabled = video.readyState < 1;
    progress.value = video.currentTime;
    const time = timeLabel(video.currentTime) + ' / ' + timeLabel(duration);
    elapsed.textContent = time;
    progress.setAttribute('aria-valuetext', time);
  }

  function updatePlayButton() {
    play.textContent = video.paused ? 'Phát' : 'Tạm dừng';
  }

  function showPlaybackError() {
    status.textContent = 'Không phát được video. Bạn thử tải lại trang.';
  }

  function togglePlayback() {
    if (!video.paused) {
      video.pause();
      return;
    }
    status.textContent = '';
    video.play()?.catch(error => {
      if (error.name !== 'AbortError') showPlaybackError();
    });
  }

  play.addEventListener('click', togglePlayback);
  video.addEventListener('click', () => {
    if (!video.controls) togglePlayback();
  });
  progress.addEventListener('input', () => { video.currentTime = Number(progress.value); });
  mute.addEventListener('click', () => { video.muted = !video.muted; });
  video.addEventListener('volumechange', () => {
    mute.setAttribute('aria-label', video.muted ? 'Bật tiếng' : 'Tắt tiếng');
    mute.innerHTML = icon(video.muted ? 'volumeOff' : 'volume', 20);
  });
  fullscreen.addEventListener('click', async () => {
    try {
      if (standardFullscreen) await video.requestFullscreen();
      else video.webkitEnterFullscreen();
    } catch {
      status.textContent = 'Không mở được chế độ toàn màn hình.';
    }
  });
  for (const event of ['play', 'pause', 'ended']) video.addEventListener(event, updatePlayButton);
  for (const event of ['durationchange', 'loadedmetadata', 'timeupdate']) video.addEventListener(event, updateProgress);
  for (const event of ['loadedmetadata', 'webkitbeginfullscreen', 'webkitendfullscreen']) video.addEventListener(event, updateControls);
  video.addEventListener('error', showPlaybackError);
  document.addEventListener('fullscreenchange', updateControls);
  touchLayout.addEventListener?.('change', updateControls);
  updateControls();
  updateProgress();
  return () => {
    document.removeEventListener('fullscreenchange', updateControls);
    touchLayout.removeEventListener?.('change', updateControls);
  };
}

function mountVideoPractice(section, video, lesson) {
  const speed = section.querySelector('[data-video-rate]');
  const feedback = section.querySelector('[data-video-feedback]');
  const answers = [...section.querySelectorAll('[data-video-answer]')];
  const status = section.querySelector('.video-playback-error');
  let replay;
  let timer;

  function keepInReplay() {
    clearTimeout(timer);
    if (!replay || video.paused || video.seeking || video.readyState < 3) return;
    const remaining = replay.end - video.currentTime;
    if (remaining <= .024) {
      const end = replay.end;
      replay = undefined;
      video.pause();
      video.currentTime = end - .025;
      return;
    }
    timer = setTimeout(keepInReplay, Math.min(115, remaining / video.playbackRate * 1000));
  }

  function hearLine(index) {
    const [start,end] = lesson.captions[index];
    replay = {start,end};
    status.textContent = '';
    video.currentTime = start;
    video.play()?.catch(error => {
      if (error.name === 'AbortError') return;
      replay = undefined;
      status.textContent = 'Không phát được câu này. Bạn thử tải lại trang.';
    });
  }

  section.addEventListener('click', event => {
    const replayButton = event.target.closest('[data-video-replay]');
    if (replayButton) hearLine(Number(replayButton.dataset.videoReplay));
    if (event.target.closest('[data-video-seek]')) replay = undefined;
    const answer = event.target.closest('[data-video-answer]');
    if (!answer) return;
    const selection = Number(answer.dataset.videoAnswer);
    const correct = selection === lesson.practice.answer;
    answers.forEach(button => {
      button.setAttribute('aria-pressed', String(button === answer));
      button.removeAttribute('data-feedback');
    });
    answer.dataset.feedback = correct ? 'correct' : 'retry';
    feedback.textContent = correct
      ? 'Đúng rồi! ' + lesson.captions[selection][4]
      : lesson.practice.retry;
    if (correct) hearLine(selection);
  });
  speed.addEventListener('change', () => { video.playbackRate = Number(speed.value); });
  video.addEventListener('ratechange', () => { speed.value = String(video.playbackRate); });
  video.addEventListener('seeking', () => {
    if (replay && (video.currentTime < replay.start - .025 || video.currentTime > replay.end + .025)) replay = undefined;
  });
  for (const event of ['playing','timeupdate','seeked','ratechange','pause']) video.addEventListener(event, keepInReplay);
  return () => {
    replay = undefined;
    clearTimeout(timer);
  };
}

export function mountVideoLesson(section, lesson, escape) {
  const video = section.querySelector('video');
  const resetControls = mountVideoControls(section.querySelector('.video-player'), video, lesson.duration);
  const resetPractice = lesson.practice && mountVideoPractice(section, video, lesson);
  const overlay = section.querySelector('.video-overlay');
  const transcript = section.querySelector('.video-transcript');
  const list = section.querySelector('.video-cues');
  const rows = [...list.children];
  const modeButtons = [...section.querySelectorAll('[data-video-display]')];
  const languages = [...section.querySelectorAll('.video-languages input')];
  let active = -1;
  let follow = true;
  let fullscreenTrack;

  function updateOverlay() {
    overlay.hidden = section.dataset.videoMode !== 'overlay' || active < 0 || !languages.some(input => input.checked);
  }

  function updateCue() {
    const time = Math.round(video.currentTime * 1000) / 1000;
    const next = video.ended ? -1 : lesson.captions.findIndex(([start, end]) => time >= start && time < end);
    if (next === active) return;
    rows[active]?.removeAttribute('aria-current');
    active = next;
    const row = rows[active];
    row?.setAttribute('aria-current', 'true');
    overlay.innerHTML = active < 0 ? '' : captionLines(lesson.captions[active], escape);
    updateOverlay();
    if (!row || video.paused || !follow || transcript.hidden) return;
    const bounds = list.getBoundingClientRect();
    const current = row.getBoundingClientRect();
    if (current.top < bounds.top || current.bottom > bounds.bottom) list.scrollTop += current.top - bounds.top;
  }

  function syncFullscreenTrack() {
    const columns = languages.flatMap((input, index) => input.checked ? [index + 2] : []);
    if (!isVideoFullscreen(video) || section.dataset.videoMode !== 'overlay' || !columns.length) {
      if (fullscreenTrack) fullscreenTrack.mode = 'disabled';
      return;
    }
    if (typeof VTTCue !== 'function') return;
    fullscreenTrack ??= video.addTextTrack('captions', 'Phụ đề Little');
    fullscreenTrack.mode = 'hidden';
    for (const cue of Array.from(fullscreenTrack.cues)) fullscreenTrack.removeCue(cue);
    for (const caption of lesson.captions) {
      const text = columns.map(column => caption[column]).join('\n');
      fullscreenTrack.addCue(new VTTCue(caption[0], caption[1], text));
    }
    fullscreenTrack.mode = 'showing';
  }

  for (const button of modeButtons) button.addEventListener('click', () => {
    const mode = button.dataset.videoDisplay;
    section.dataset.videoMode = mode;
    modeButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    transcript.hidden = mode === 'overlay';
    updateOverlay();
  });

  for (const input of languages) input.addEventListener('change', () => {
    section.toggleAttribute('data-hide-' + input.value, !input.checked);
    updateOverlay();
  });

  list.addEventListener('click', event => {
    const seek = event.target.closest('[data-video-seek]');
    if (!seek) return;
    video.currentTime = lesson.captions[Number(seek.dataset.videoSeek)][0];
    updateCue();
  });
  for (const event of ['wheel', 'pointerdown', 'touchstart']) list.addEventListener(event, () => { follow = false; }, { passive: true });
  section.addEventListener('pointerdown', event => {
    if (event.target.closest('[data-video-line="han"]')) video.pause();
  });
  video.addEventListener('play', () => { follow = true; });
  for (const event of ['timeupdate', 'seeking', 'seeked', 'loadedmetadata', 'ended']) video.addEventListener(event, updateCue);
  document.addEventListener('fullscreenchange', syncFullscreenTrack);
  video.addEventListener('webkitbeginfullscreen', syncFullscreenTrack);
  video.addEventListener('webkitendfullscreen', syncFullscreenTrack);
  updateCue();
  return () => {
    if (resetPractice) resetPractice();
    resetControls();
    document.removeEventListener('fullscreenchange', syncFullscreenTrack);
    video.pause();
  };
}
