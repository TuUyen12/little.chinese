import { icon } from './icons.js';
import {
  levels, goals, lessonById, vocabulary, wordById, courseLessons, studyWords, writingSets, activityNames, activitiesFor, questionsFor,
  mockMinutes, dateInVietnam, dayOffset, calendarDaysBetween, daysLeft, learnedSheetTitle, learnedWorkbookName, syllabusCount, currentLevels, studyLevels,
} from './content.js';
import { sheetView, mountSheet, mountLookup, mountCardStrokes } from './learned.js';
import { exerciseCards, exerciseMode, mountExercises } from './exercises.js';
import { mountQuickTest } from './quick-test.js';
import { flashDefinition, loadFlashDictionary } from './flashcard-details.js';
import { illustrationFor } from './word-illustrations.js';
import { videoCatalog, videoLesson, videoLessonView, mountVideoLesson } from './video-lessons.js';

const header = document.querySelector('#site-header');
const main = document.querySelector('#main');
const toast = document.querySelector('#toast');
const tools = [
  { path: '/hoc-tu', title: 'Học từ mới', description: 'Từ vựng theo chủ đề', art: 'words', icon: 'book', tone: 'mint' },
  { path: '/luyen-viet', title: 'Luyện viết', description: 'Từng nét, đúng thứ tự', art: 'writing', icon: 'pen', tone: 'peach' },
  { path: '/luyen-noi', title: 'Luyện nói', description: 'Phát âm và giao tiếp', art: 'speaking', icon: 'mic', tone: 'butter' },
  { path: '/ngu-phap', title: 'Ngữ pháp', description: 'Hiểu và áp dụng cấu trúc câu', art: 'grammar', icon: 'cards', tone: 'rose' },
  { path: '/luyen-tu', title: 'Luyện từ', description: 'Ghi nhớ từ đã học', icon: 'cards', tone: 'lilac' },
  { path: '/luyen-thi#practice', title: 'Luyện thi', description: 'Ôn từ vựng và ngữ pháp', icon: 'target', tone: 'sky' },
  { path: '/luyen-thi#mock', title: 'Thi thử', description: 'Làm bài có giới hạn thời gian', icon: 'file', tone: 'coral' },
  { path: '/tu-da-hoc', title: 'Từ vựng đã học', description: 'Xem, ghi chú và cập nhật từ đã thuộc', icon: 'chart', tone: 'sand' },
];
const levelTones = { 1: 'peach', 2: 'mint', 3: 'lilac' };
const nav = [
  ['/', 'Trang chủ'], ['/lo-trinh', 'Lộ trình HSK'], ['/luyen-tap', 'Luyện tập'], ['/thu-vien', 'Thư viện'], ['/luyen-thi', 'Luyện thi'],
  ['/hoc-qua-video', 'Video'], ['/tai-lieu', 'Tài liệu & dụng cụ'],
];
const productPreviews = 'https://p16-oec-sg.ibyteimg.com/tos-alisg-i-aphluv4xwc-sg/';
const resourceCategories = {
  sach: { label: 'Sách và tài liệu', icon: 'book' },
  'dung-cu': { label: 'Dụng cụ học tập', icon: 'cards' },
};
const studyProducts = [
  {
    title: 'Giáo trình New HSK 3.0',
    category: 'sach',
    tone: 'mint',
    description: 'Giáo trình luyện HSK 3.0 kèm file nghe MP3 và slide bài giảng theo giới thiệu của shop.',
    image: '08d8f66be33c4041a076405634539f6c',
    url: 'https://vt.tiktok.com/ZS95jY1MjNprF-U49iS/',
  },
  {
    title: 'Combo giáo trình và sổ tay HSK 3',
    category: 'sach',
    tone: 'sky',
    description: 'Bộ giáo trình và sổ tay HSK 3 thuộc bộ New HSK 3.0 của Zenbooks.',
    image: 'fa2a565a56de48adad8e1b7f2f9546ed',
    url: 'https://vt.tiktok.com/ZS95jY2mWjryP-Ywuuh/',
  },
  {
    title: 'Flashcard từ vựng HSK 1–3',
    category: 'dung-cu',
    tone: 'peach',
    description: 'Bộ thẻ từ HSK 3.0 của Tiếng Trung Leyi, có audio đi kèm theo giới thiệu của shop.',
    image: 'be6d0925b9aa4c9aa2893e6085543434',
    url: 'https://vt.tiktok.com/ZS95jYBHtVyaa-9FoMz/',
  },
];
const authPaths = ['/dang-nhap', '/dang-ky'];
const protectedPaths = new Set(['/muc-tieu', '/tien-do', '/lo-trinh', '/luyen-tap', '/thu-vien', '/hoc-tu', '/luyen-tu', '/ngu-phap', '/luyen-viet', '/luyen-noi', '/luyen-thi', '/tu-da-hoc', '/kiem-tra-nhanh']);
const allWords = vocabulary.filter(word => word.official);
let state;
let route;
let resourceNotice;
let cleanup = () => {};
let toastTimeout;
let pending = false;
let learnedUpdates = Promise.resolve();

function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function localUrl(value) {
  if (!value?.startsWith('/') || value.startsWith('//')) return '/';
  const url = new URL(value, location.origin);
  const section = url.pathname.split('/').slice(0, 2).join('/');
  return url.origin === location.origin && (protectedPaths.has(section) || section === '/hoc-qua-video') ? url.pathname + url.search + url.hash : '/';
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('is-visible'), 4000);
}

async function api(path, data) {
  const response = await fetch('/api/' + path, data === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(Error(result.error), { status: response.status });
  return result;
}

function updateLearned(action, data) {
  const email = state.user?.email;
  const update = learnedUpdates.then(async () => {
    if (!email || state.user?.email !== email) throw Error('Hãy đăng nhập để lưu từ.');
    const rows = await api('learned/' + action, data);
    if (state.user?.email === email) state.learned = rows;
  });
  learnedUpdates = update.catch(() => {});
  return update;
}
const getRows = () => state.learned ?? [];
const masteredWord = word => getRows().some(row => row.han === word.han && row.mastered);

function go(path, replace = false) {
  if (replace) history.replaceState(null, '', path);
  else if (path !== location.pathname + location.search + location.hash) history.pushState(null, '', path);
  render();
  const target = ['#danh-muc', '#mock', '#practice'].includes(location.hash) ? document.querySelector(location.hash) : null;
  if (target) target.scrollIntoView({ block: 'start' });
  else window.scrollTo(0, 0);
  const focusTarget = target?.querySelector('[aria-current="page"]') ?? main;
  focusTarget.focus({ preventScroll: true });
}

function activeLevel() {
  return levels.find(level => level.id === state.plan?.level) ?? levels[0];
}

const completed = (kind, id) => Object.hasOwn(state.progress, kind + ':' + id);
const labelDate = value => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value + 'T00:00:00Z'));
const button = (label, path, style = 'primary', extra = '') => `<a href="${escape(path)}" class="button ${style}" ${extra}>${label}</a>`;
const art = type => `<span class="art art-${type}" aria-hidden="true"></span>`;
const tag = (label, type = 'orange') => `<span class="tag tag-${type}">${escape(label)}</span>`;
const progress = (current, total) => `<progress value="${current}" max="${total}" aria-label="Tiến độ hoàn thành"></progress>`;
const crumb = (path, title) => `<a class="back-link" href="${path}">${icon('back', 18)} ${title}</a>`;

function headerView() {
  const { section } = route;
  const current = ['/hoc-tu', '/luyen-tu', '/luyen-viet', '/luyen-noi', '/ngu-phap'].includes(section) ? '/luyen-tap' : section;
  return `<div class="header-inner">
    <a class="wordmark" href="/" aria-label="Little. Trung – Trang chủ"><span>little.</span>${art('logo')}</a>
    <nav class="top-nav" id="top-nav" aria-label="Điều hướng chính">${nav.map(([path, name]) =>
      `<a href="${path}" ${current === path ? 'aria-current="page"' : ''}>${escape(name)}</a>`).join('')}</nav>
    <div class="header-actions">
      <a class="icon-button search-link" href="/thu-vien?tim=1" aria-label="Tìm từ vựng">${icon('search', 30)}</a>
      ${state.user ? `<details class="account"><summary aria-label="Tài khoản" title="Tài khoản">${escape(Array.from(state.user.name)[0].toLocaleUpperCase('vi'))}</summary>
        <div class="account-menu"><strong>${escape(state.user.name)}</strong><span class="muted">${escape(state.user.email)}</span>
        <a href="/muc-tieu">${icon('target', 18)} Mục tiêu</a><a href="/tien-do">${icon('chart', 18)} Tiến độ</a><a href="/tu-da-hoc">${icon('book', 18)} Từ vựng đã học</a>
        <button type="button" data-action="logout">${icon('logout', 18)} Đăng xuất</button></div></details>` :
        button('Đăng nhập', '/dang-nhap', 'primary login-link')}
      <button class="icon-button menu-toggle" aria-expanded="false" aria-controls="top-nav" aria-label="Mở menu" type="button" data-action="menu">${icon('menu', 24)}</button>
    </div>
  </div>`;
}

function landing() {
  return `<section class="guest-hero" aria-labelledby="welcome-heading">
    <div class="guest-stage">
      <h1 id="welcome-heading">Học Tiếng Trung<span>Mỗi ngày</span></h1>
      ${art('panda')}
      ${button('<span class="play" aria-hidden="true"></span>Bắt đầu học', '/dang-nhap', 'primary guest-start')}
    </div>
  </section>
  <section class="guest-features" aria-label="Các tính năng học tập">
    ${tools.slice(0, 4).map(item => `<a class="guest-card" data-tone="${item.tone}" href="${item.path}">
      ${art(item.art)}<div><h2>${item.title}</h2><p>${item.description}</p></div></a>`).join('')}
  </section>
  <section class="guest-intros" aria-label="Khám phá Little. Trung">
    <article class="guest-intro" data-tone="lilac">
      <div class="intro-copy">${tag('HSK 1 · 300 mục từ')}<h2>Học từ mới ngay trên điện thoại</h2>
        <p>Mỗi thẻ có chữ Hán, pinyin, nghĩa tiếng Việt và phát âm. Mở ô viết để xem từng nét chạy theo thứ tự rồi tự viết theo mẫu.</p>
        ${button('Khám phá thẻ từ ' + icon('arrow', 18), '/hoc-tu?cap=1')}</div>
      <div class="phone-scene" aria-label="Minh họa giao diện flashcard trên điện thoại">
        <div class="phone"><div class="phone-camera"></div><div class="phone-screen">
          <div class="phone-brand"><b>little.</b> ${icon('volume', 16)}</div><div class="phone-title">Học từ mới</div>
          <div class="phone-meter"><small>Thẻ 1/12</small>${progress(1, 12)}</div>
          <div class="phone-flash"><strong lang="zh-Hans">爱</strong><b>ài</b><p>(yêu, thương)</p></div>
          <span class="phone-button">Xem thứ tự nét</span>
        </div></div>
      </div>
    </article>
    <article class="guest-intro intro-reverse" data-tone="mint">
      <div class="intro-copy"><h2>Từ đã học có chỗ để xem lại</h2>
        <p>Thẻ đã học xuất hiện trong một bảng riêng. Bạn có thể lọc từ chưa thuộc, ghi chú ngay trên từng dòng hoặc lưu thêm từ vừa gặp trong bài luyện.</p>
        ${button('Xem danh sách từ ' + icon('arrow', 18), '/tu-da-hoc', 'secondary')}</div>
      <div class="phone-scene" aria-label="Minh họa danh sách từ vựng đã học trên điện thoại">
        <div class="phone"><div class="phone-camera"></div><div class="phone-screen">
          <div class="phone-brand"><b>little.</b> ${icon('search', 16)}</div><div class="phone-title">Từ vựng đã học</div>
          <table class="phone-sheet"><thead><tr><th>Từ</th><th>Pinyin</th><th>Status</th></tr></thead>
          <tbody><tr><th lang="zh-Hans">爱</th><td>ài</td><td>Đã thuộc</td></tr><tr><th lang="zh-Hans">茶</th><td>chá</td><td>Chưa thuộc</td></tr><tr><th lang="zh-Hans">书</th><td>shū</td><td>Chưa thuộc</td></tr><tr><th lang="zh-Hans">看</th><td>kàn</td><td>Đã thuộc</td></tr></tbody></table>
          <span class="phone-button outline">Thêm từ</span>
        </div></div>
      </div>
    </article>
    <div class="guest-try" data-tone="butter"><div><h2>Ôn lại theo cách bạn muốn</h2><p>Ghép thẻ, nghe và chọn chữ, gõ pinyin hoặc dịch câu theo hai chiều.</p></div>${button('Vào luyện tập ' + icon('arrow', 18), '/luyen-tap')}</div>
  </section>`;
}

function authView() {
  const register = route.section === '/dang-ky';
  const next = localUrl(route.query.get('next'));
  const swap = register ? '/dang-nhap' : '/dang-ky';
  return `<section class="auth-layout shell">
    <div class="auth-illustration">
      <div class="auth-phrase" lang="zh-Hans">你好！</div>
      ${art('panda')}
      <p>Học Tiếng Trung <em>Mỗi ngày</em></p>
    </div>
    <div class="panel auth-panel">
      ${crumb('/', 'Trang chủ')}
      <h1>${register ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
      <p class="muted">${register ? 'Bắt đầu lộ trình tiếng Trung của bạn.' : 'Chào mừng bạn đến Little.'}</p>
      <form id="auth-form" data-registration="${register}" data-next="${escape(next)}">
        ${register ? '<label>Họ và tên<input name="name" autocomplete="name" maxlength="60" required placeholder="Tên của bạn"></label>' : ''}
        <label>Email<input name="email" autocomplete="username" type="email" maxlength="254" required placeholder="ban@example.com"></label>
        <label>Mật khẩu<span class="password-field"><input name="password" autocomplete="${register ? 'new-password' : 'current-password'}" type="password" required minlength="8" maxlength="128" placeholder="Ít nhất 8 ký tự"><button class="icon-button" type="button" data-action="password" aria-label="Hiện mật khẩu">${icon('eye', 20)}</button></span></label>
        <p class="form-error" role="alert"></p>
        <button type="submit" class="button primary full">${register ? 'Đăng ký' : 'Đăng nhập'} ${icon('arrow', 19)}</button>
      </form>
      <p class="auth-switch">${register ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <a href="${swap}${next !== '/' ? '?next=' + encodeURIComponent(next) : ''}">${register ? 'Đăng nhập' : 'Đăng ký ngay'}</a></p>
    </div>
  </section>`;
}

function planView() {
  const existing = state.plan;
  const target = existing?.targetDate ?? dayOffset(dateInVietnam(), 30);
  return `<section class="shell plan-shell">
    ${existing ? crumb('/', 'Trang chủ') : ''}
    <div class="page-heading"><h1>${existing ? 'Mục tiêu của bạn' : 'Thiết lập lộ trình học'}</h1><p>Chọn trình độ hiện tại, cấp HSK mục tiêu và thời gian học.</p></div>
    <form id="plan-form" class="plan-form">
      <fieldset><legend>Trình độ hiện tại</legend>
        <select name="currentLevel" class="current-level-picker" aria-label="Trình độ hiện tại">
          ${currentLevels.map(level => `<option value="${level.id}" ${(existing?.currentLevel ?? '0') === level.id ? 'selected' : ''}>${level.name}</option>`).join('')}
        </select>
      </fieldset>
      <fieldset><legend>Cấp HSK mục tiêu</legend><div class="level-options">
        ${levels.map(level => `<label class="choice level-choice">
          <input type="radio" name="level" value="${level.id}" ${(existing?.level ?? '1') === level.id ? 'checked' : ''}>
          ${tag(level.name, level.color)}<strong>${level.title}</strong><span>${level.description}</span>
        </label>`).join('')}
      </div><p id="course-preview" class="muted course-preview" aria-live="polite"></p></fieldset>
      <fieldset><legend>Mục tiêu đạt được</legend><div class="choice-row">
        ${goals.map(goal => `<label class="choice pill-choice"><input type="radio" name="goal" value="${goal}" ${(existing?.goal ?? goals[0]) === goal ? 'checked' : ''}>${goal}</label>`).join('')}
      </div></fieldset>
      <div class="plan-times">
        <fieldset class="deadline-picker"><legend>Thời gian đạt mục tiêu</legend>
          <label class="deadline-date">Ngày mục tiêu
            <input type="date" name="targetDate" value="${escape(target)}" aria-describedby="date-preview" required>
          </label>
          <p id="date-preview" class="date-preview" aria-live="polite"></p>
          <div class="choice-row duration-options" role="group" aria-label="Chọn nhanh số ngày">
            ${[7, 30, 60, 90].map(days => `<button type="button" class="choice duration" data-action="duration" data-days="${days}" aria-pressed="false">${days} ngày</button>`).join('')}
          </div>
        </fieldset>
        <fieldset><legend>Thời gian mỗi ngày</legend><div class="choice-row">
          ${[10, 15, 25].map(minutes => `<label class="choice pill-choice"><input type="radio" name="minutes" value="${minutes}" ${(existing?.minutes ?? 15) === minutes ? 'checked' : ''}>${minutes} phút</label>`).join('')}
        </div></fieldset>
      </div>
      ${existing ? '<label class="inline-check"><input type="checkbox" name="restart">Tính lại số ngày học từ hôm nay</label>' : ''}
      <div class="plan-footer"><p class="form-error" role="alert"></p><button type="submit" class="button primary">${existing ? 'Lưu mục tiêu' : 'Vào trang học'} ${icon('arrow', 19)}</button></div>
    </form>
  </section>`;
}

function levelProgress(level) {
  const keys = activitiesFor(level);
  const done = keys.filter(key => Object.hasOwn(state.progress, key)).length;
  return { done, total: keys.length, percent: Math.round(done / keys.length * 100) };
}

function stageFor(percent) {
  if (percent === 100) return ['Hoàn thành', 'green'];
  if (percent >= 75) return ['Sắp hoàn thành', 'green'];
  if (percent >= 25) return ['Đang tiến bộ', 'purple'];
  if (percent > 0) return ['Khởi động', 'orange'];
  return ['Chưa bắt đầu', 'neutral'];
}

function toolGrid(items = tools) {
  return `<div class="tool-grid">${items.map(item => `<a class="tool-card panel" data-tone="${item.tone}" href="${item.path}">
    <span class="tool-icon">${icon(item.icon, 24)}</span><div><h3>${item.title}</h3><p>${item.description}</p></div>${icon('chevron', 18)}
  </a>`).join('')}</div>`;
}

function unitNext(item) {
  for (const [kind, path] of [['words', '/hoc-tu'], ['review', '/luyen-tu'], ['grammar', '/ngu-phap']]) {
    if (!courseLessons(item.level, kind).includes(item)) continue;
    if (!completed(kind, item.id)) return path + '/' + item.id;
  }
  return '/luyen-thi?cap=' + item.level;
}

function homeView() {
  const learning = studyLevels(state.plan);
  const level = learning.find(item => levelProgress(item.id).percent < 100) ?? activeLevel();
  const goalLevel = activeLevel();
  const summary = levelProgress(level.id);
  const items = [...new Set([...courseLessons(level.id, 'words'), ...courseLessons(level.id, 'grammar')])];
  const next = items.find(item => ['words', 'review', 'grammar'].some(kind => courseLessons(level.id, kind).includes(item) && !completed(kind, item.id)));
  const learned = new Set(getRows().map(word => word.han));
  const learnedCount = studyWords(level.id).filter(word => learned.has(word.han)).length;
  const targetDate = state.plan.targetDate;
  const [year, month, day] = targetDate.split('-');
  return `<section class="shell dashboard">
    <div class="page-heading"><h1>Chào ${escape(state.user.name)}!</h1><p>Đây là lộ trình học tiếng Trung của bạn.</p></div>
    <div class="goal-banner">
      <div class="goal-copy">
        ${tag(goalLevel.name)}<h2>${escape(state.plan.goal)}</h2>
        <p>Lộ trình ${learning.map(item => item.name).join(' → ')}</p>
        <p>${icon('clock', 18)} ${state.plan.minutes} phút mỗi ngày</p>
        ${button('Chỉnh mục tiêu', '/muc-tieu', 'secondary')}
      </div>
      <div class="goal-timing">
        <div class="countdown"><strong data-countdown>${daysLeft(targetDate)}</strong><span>ngày còn lại</span></div>
        <div class="goal-date"><span>${icon('calendar', 18)} Ngày mục tiêu</span><time datetime="${escape(targetDate)}">${day}/${month}/${year}</time></div>
      </div>
    </div>
    <div class="home-summary">
      <article class="panel next-panel" data-tone="blush">
        <span class="tool-icon">${icon('book', 24)}</span><div><p class="overline">Bài học tiếp theo</p><h2>${next?.title ?? 'Ôn tập ' + level.name}</h2></div>
        ${button((next ? 'Vào bài học' : 'Luyện thi') + icon('arrow', 19), next ? unitNext(next) : '/luyen-thi', 'primary')}
      </article>
      <a class="panel progress-panel" data-tone="sky" href="/tien-do"><div><strong>Tiến độ ${level.name}</strong><b>${summary.percent}%</b></div>
        ${progress(summary.done, summary.total)}<div class="muted"><span>${learnedCount} từ đã học</span><span>${summary.done}/${summary.total} hoạt động</span></div>
      </a>
    </div>
    <section class="panel next-panel quick-home" data-tone="lilac">
      <span class="tool-icon">${icon('target', 25)}</span>
      <div><h2>Kiểm tra nhanh</h2><p class="muted">Ôn ngẫu nhiên tối đa 10 từ đã học, kể cả từ đã thuộc.</p></div>
      ${button('Bắt đầu ' + icon('arrow', 18), '/kiem-tra-nhanh', 'primary', 'aria-label="Bắt đầu kiểm tra nhanh"')}
    </section>
    <div class="section-heading"><h2>Học và luyện tập</h2></div>${toolGrid()}
  </section>`;
}

function pageHeading(title, subtitle, back) {
  return `${back ?? ''}<div class="page-heading"><h1>${title}</h1><p>${subtitle}</p></div>`;
}

function resourcesView() {
  const category = route.query.get('nhom');
  const selected = Object.hasOwn(resourceCategories, category) ? category : '';
  const products = selected ? studyProducts.filter(product => product.category === selected) : studyProducts;
  const filters = [['', { label: 'Tất cả' }], ...Object.entries(resourceCategories)];
  return `<section class="shell resources-shell">
    ${pageHeading('Tài liệu, dụng cụ tham khảo', 'Giáo trình, sổ tay và thẻ từ để học và ôn tiếng Trung.')}
    <aside class="resource-notice" aria-label="Thông báo về các liên kết mua hàng">
      <div class="resource-disclosure" id="resource-disclosure" data-tone="blush">
        <strong class="resource-letter-label">Gửi bạn từ Little.chinese</strong>
        <span class="resource-letter-clip" aria-hidden="true"></span>
        <div class="resource-notice-copy">
          <div class="resource-notice-heading">
            <strong>Về các liên kết mua hàng</strong>
            <button class="icon-button resource-notice-close" type="button" aria-label="Đóng thông báo">${icon('close', 19)}</button>
          </div>
          <p>Đây là những tài liệu và dụng cụ học tập đã được Little.chinese tìm hiểu và chọn lọc kỹ lưỡng. Khi bạn mua hàng qua liên kết trên trang, Little.chinese sẽ nhận được một chút hoa hồng nhỏ để duy trì kênh <em>(hoàn toàn không tăng thêm chi phí của bạn)</em>.</p>
          <p>Cảm ơn bạn đã đồng hành. Chúc tất cả mọi người tiền đồ như gấm! <span class="resource-letter-heart" aria-hidden="true">❤️</span></p>
        </div>
      </div>
      <button class="button secondary resource-notice-toggle" type="button" aria-label="Thông báo" title="Thông báo"
        aria-controls="resource-disclosure" aria-expanded="false">
        ${icon('info', 21)}
      </button>
    </aside>
    <nav id="danh-muc" class="choice-row resource-filters" aria-label="Phân loại tài liệu và dụng cụ">
      ${filters.map(([id, { label, icon: symbol }]) => `<a class="choice pill-choice" href="/tai-lieu${id ? '?nhom=' + id : ''}#danh-muc"
        ${selected === id ? 'aria-current="page"' : ''}>${symbol ? icon(symbol, 17) : ''}${label}</a>`).join('')}
    </nav>
    <div class="resource-grid">
      ${products.map(product => `
        <a class="panel resource-card" data-tone="${product.tone}" href="${product.url}" target="_blank" rel="sponsored noopener noreferrer"
          aria-label="Xem ${escape(product.title)} trên TikTok Shop">
          <img class="resource-photo" src="${productPreviews + product.image}~tplv-aphluv4xwc-resize-jpeg:800:800.jpeg"
            alt="Ảnh sản phẩm ${escape(product.title)}" width="800" height="800" referrerpolicy="no-referrer" decoding="async">
          <div class="resource-copy">
            ${tag(resourceCategories[product.category].label)}
            <h2>${escape(product.title)} ${icon('arrow', 18)}</h2>
            <p>${escape(product.description)}</p>
          </div>
        </a>`).join('')}
    </div>
  </section>`;
}

function mountResourceNotice() {
  const notice = main.querySelector('.resource-notice');
  const panel = notice.querySelector('.resource-disclosure');
  const toggle = notice.querySelector('.resource-notice-toggle');
  const closeButton = notice.querySelector('.resource-notice-close');
  const compact = window.matchMedia('(max-width: 760px), (max-height: 540px) and (pointer: coarse)');
  let timer;

  function setExpanded(open) {
    const wasFocusedInside = panel.contains(document.activeElement);
    notice.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open && wasFocusedInside) toggle.focus({ preventScroll: true });
  }

  function dismiss() {
    clearTimeout(timer);
    resourceNotice = { open: false };
    setExpanded(false);
  }

  function sync() {
    clearTimeout(timer);
    if (!compact.matches) return;
    resourceNotice ??= { open: true, expiresAt: performance.now() + 10000 };
    if (resourceNotice.expiresAt !== undefined) {
      const remaining = resourceNotice.expiresAt - performance.now();
      if (remaining <= 0) {
        dismiss();
        return;
      }
      timer = setTimeout(dismiss, remaining);
    }
    setExpanded(resourceNotice.open);
  }

  function onKeydown(event) {
    if (event.key === 'Escape' && compact.matches && resourceNotice?.open) dismiss();
  }

  toggle.addEventListener('click', () => {
    if (resourceNotice.open) {
      dismiss();
    } else {
      resourceNotice = { open: true };
      setExpanded(true);
      closeButton.focus({ preventScroll: true });
    }
  });
  closeButton.addEventListener('click', dismiss);
  document.addEventListener('keydown', onKeydown);
  compact.addEventListener('change', sync);
  sync();
  return () => {
    clearTimeout(timer);
    document.removeEventListener('keydown', onKeydown);
    compact.removeEventListener('change', sync);
  };
}

function levelTabs(base, chosen, available = studyLevels(state.plan)) {
  return `<nav class="level-tabs" aria-label="Cấp độ HSK">${available.map(level =>
    `<a class="choice" href="${base}?cap=${level.id}" ${chosen === level.id ? 'aria-current="page"' : ''}>${level.name}</a>`).join('')}</nav>`;
}

function selectedLevel() {
  const available = studyLevels(state.plan);
  return available.find(level => level.id === route.query.get('cap')) ?? available[0] ?? activeLevel();
}

function examLevels() {
  return levels.filter(level => Number(level.id) <= Number(activeLevel().id));
}

function selectedExamLevel() {
  const available = examLevels();
  return available.find(level => level.id === route.query.get('cap')) ?? available[0];
}

function roadmapView() {
  const level = selectedLevel();
  const summary = levelProgress(level.id);
  return `<section class="shell">
    ${pageHeading('Lộ trình HSK', `${syllabusCount(level.id)} mục từ mới theo đề cương thi HSK 3.0.`)}
    ${levelTabs('/lo-trinh', level.id)}
    <div class="panel track-summary" data-tone="${levelTones[level.id]}"><div>${tag(level.name, level.color)}<h2>${level.title}</h2><p>${level.description}</p></div><div>${tag(...stageFor(summary.percent))}<strong>${summary.percent}%</strong>${progress(summary.done, summary.total)}</div></div>
    <div class="roadmap-extra">${button('Ngữ pháp ' + level.name, '/ngu-phap?cap=' + level.id, 'secondary')}${button('Danh sách từ đã học', '/tu-da-hoc', 'secondary')}</div>
    <div class="unit-list">${courseLessons(level.id, 'words').map((item, index) => {
      const kinds = item.official ? ['words', 'review'] : ['words', 'review', 'grammar'];
      const done = kinds.filter(kind => completed(kind, item.id)).length;
      return `<article class="panel unit"><span class="unit-num">${done === kinds.length ? icon('check') : String(index + 1).padStart(2, '0')}</span>
        <div><h3>${item.title}</h3><p>${item.words.length} từ mới <span aria-hidden="true">/</span> ${done}/${kinds.length} hoạt động</p></div>
        <div class="unit-actions">${button('Từ vựng', '/hoc-tu/' + item.id, 'secondary')}${button('Luyện từ', '/luyen-tu/' + item.id, 'secondary')}${item.grammar ? button('Ngữ pháp', '/ngu-phap/' + item.id, 'secondary') : ''}</div>
      </article>`;
    }).join('')}</div>
  </section>`;
}

function practiceView() {
  const level = selectedLevel();
  return `<section class="shell">${pageHeading('Luyện tập', 'Chọn kỹ năng và cấp độ bạn muốn luyện hôm nay.')}
    ${levelTabs('/luyen-tap', level.id)}${exerciseCards(level.id)}
    <div class="section-heading"><h2>Học theo bài</h2></div>${toolGrid()}</section>`;
}

function practiceModeView(mode, level) {
  return `<section class="shell lesson-shell">${pageHeading(mode.name, mode.subtitle, crumb('/luyen-tap?cap=' + level, 'Luyện tập'))}<div id="exercise"></div><p class="lookup-tip">Bôi đen chữ Hán trong bài để tra và lưu từ.</p></section>`;
}

function learnedView() {
  return `<section class="shell sheet-shell">${pageHeading(learnedSheetTitle, 'Ghi chú và theo dõi các từ bạn đã thuộc.')}${sheetView()}</section>`;
}

function progressView() {
  return `<section class="shell">
    ${pageHeading('Tiến độ học tập', 'Theo dõi hoạt động đã hoàn thành và kết quả thi thử.', crumb('/', 'Trang chủ'))}
    <div class="progress-grid">${studyLevels(state.plan).map(level => {
      const summary = levelProgress(level.id);
      return `<article class="panel panel-pad progress-card" data-tone="${levelTones[level.id]}"><header>${tag(level.name, level.color)}${tag(...stageFor(summary.percent))}</header>
        <h2>${summary.percent}%</h2>${progress(summary.done, summary.total)}
        <p class="muted">${summary.done}/${summary.total} hoạt động</p>
        ${button('Xem lộ trình ' + level.name, '/lo-trinh?cap=' + level.id, 'secondary')}</article>`;
    }).join('')}</div>
    <div class="panel panel-pad exam-stats"><span class="tool-icon">${icon('trophy')}</span>
      <div><h2>Kết quả thi thử</h2><p class="muted">${state.exams.count ? `${state.exams.count} lượt thi đã nộp / Cao nhất ${state.exams.best}%` : 'Bạn chưa nộp bài thi thử.'}</p></div>
      ${button('Tới phòng thi', '/luyen-thi#mock', 'secondary')}</div>
  </section>`;
}

function picker(kind) {
  const level = selectedLevel();
  const [title, base, subtitle] = {
    words: ['Học từ mới', '/hoc-tu', 'Học chữ Hán, pinyin và nghĩa qua thẻ từ.'],
    review: ['Luyện từ', '/luyen-tu', 'Ôn lại từ vựng theo chủ đề.'],
    grammar: ['Ngữ pháp', '/ngu-phap', 'Học mẫu câu, xem ví dụ và làm bài củng cố.'],
  }[kind];
  return `<section class="shell">${pageHeading(title, subtitle, crumb('/luyen-tap', 'Luyện tập'))}
    ${levelTabs(base, level.id)}
    ${kind === 'review' ? `<div class="section-heading"><h2>Luyện thêm theo dạng bài</h2></div>${exerciseCards(level.id)}<div class="section-heading"><h2>Ôn theo nhóm từ</h2></div>` : ''}
    ${kind !== 'grammar' ? `<p class="course-note">${syllabusCount(level.id)} mục từ mới ${level.name} theo đề cương thi HSK 3.0.</p>` : ''}
    <div class="unit-list">${courseLessons(level.id, kind).map((item, index) =>
      `<a class="panel unit unit-link" href="${base}/${item.id}"><span class="unit-num">${completed(kind, item.id) ? icon('check') : index + 1}</span>
        <div><h2>${item.title}</h2><p>${kind === 'grammar' ? item.grammar.title : item.words.length + ' từ vựng'}</p></div>${icon('chevron')}</a>`).join('')}
    </div></section>`;
}

function sound(text, label = 'Nghe phát âm') {
  return `<button type="button" class="icon-button sound" data-action="speak" data-text="${escape(text)}" aria-label="${escape(label)}" title="${escape(label)}">${icon('volume', 21)}</button>`;
}

function bookmark(word) {
  const saved = state.saved.includes(word.id);
  return `<button type="button" class="icon-button bookmark" data-action="bookmark" data-id="${word.id}" aria-pressed="${saved}" aria-label="${saved ? 'Bỏ lưu' : 'Lưu'} ${word.han}" title="${saved ? 'Bỏ lưu từ' : 'Lưu từ'}">${icon('save', 20)}</button>`;
}

function wordView(item) {
  return `<section class="shell flash-shell">${pageHeading(item.title, 'Học từ mới / HSK ' + item.level + (item.official ? ' / HSK 3.0' : ''), crumb('/hoc-tu?cap=' + item.level, 'Học từ mới'))}
    <div id="flashcard"></div></section>`;
}

function mountWords(item) {
  const container = document.querySelector('#flashcard');
  const compact = window.matchMedia('(max-width: 760px)');
  let index = 0;
  let revealed = false;
  let saving = false;
  let showStrokes = false;
  let backHasStrokes = false;
  let strokeCleanup;
  let finishing = false;

  function showFace() {
    const card = container.querySelector('.flashcard');
    const flipped = revealed || (compact.matches && showStrokes);
    card.classList.toggle('is-flipped', flipped);
    card.querySelectorAll('.flash-face').forEach((face, faceIndex) => {
      const visible = flipped === Boolean(faceIndex);
      face.inert = !visible;
      face.setAttribute('aria-hidden', String(!visible));
    });
    card.querySelector('.flash-definition-face').hidden = backHasStrokes;
    card.querySelector('#flash-strokes-back').hidden = !backHasStrokes;
    const flip = card.querySelector('[data-card="flip"]');
    flip.setAttribute('aria-pressed', String(flipped));
    flip.querySelector('.flip-label').textContent = flipped ? 'Về mặt trước' : 'Lật thẻ';
    const strokes = card.querySelector('[data-card="strokes"]');
    strokes.setAttribute('aria-expanded', String(showStrokes));
    const returning = compact.matches && showStrokes;
    const label = returning ? 'Quay lại từ vựng' : showStrokes ? 'Đóng ô viết' : 'Thứ tự nét và cách viết';
    strokes.innerHTML = icon(returning ? 'back' : 'pen', 18) + ' <span>' + label + '</span>';
  }
  function draw() {
    strokeCleanup?.();
    strokeCleanup = undefined;
    const word = item.words[index];
    const illustration = illustrationFor(word);
    const sidePanel = showStrokes && !compact.matches;
    backHasStrokes = compact.matches && showStrokes;
    container.innerHTML = `<div class="lesson-step"><span>Thẻ ${index + 1}/${item.words.length}</span>${progress(index + 1, item.words.length)}</div>
      <div class="flash-layout ${sidePanel ? 'with-strokes' : ''}"><article class="panel flashcard" data-tone="${levelTones[item.level]}">
        <div class="card-tools">${sound(word.han)}${bookmark(word)}</div>
        <button class="flash-flip-button" type="button" data-card="flip" aria-pressed="false"><span aria-hidden="true">↻</span> <span class="flip-label">Lật thẻ</span></button>
        <div class="flash-flip-layer">
          <div class="flash-face flash-front ${illustration ? 'flash-front-illustrated' : ''}">
            ${illustration ? `<div class="flash-art-slot"><span class="flash-illustration" role="img" aria-label="${escape(illustration.label)}" style="${illustration.style}"></span></div>` : ''}
            <div class="flash-word"><div class="flash-han" lang="zh-Hans">${word.han}</div><div class="pinyin">${escape(word.pinyin)}</div></div>
          </div>
          <div class="flash-face flash-back" inert aria-hidden="true">
            <div class="flash-definition-face">${flashDefinition(word, escape, sound)}</div>
            <section class="card-stroke" id="flash-strokes-back" aria-labelledby="flash-strokes-title" hidden>
              <h2 id="flash-strokes-title">Thứ tự nét và cách viết</h2>
              <div class="flash-strokes-content"></div>
            </section>
          </div>
        </div>
        <div class="flash-stroke-action"><button class="button secondary" type="button" data-card="strokes" aria-expanded="false" aria-controls="${compact.matches ? 'flash-strokes-back' : 'flash-strokes-side'}">${icon('pen', 18)} <span>Thứ tự nét và cách viết</span></button></div>
      </article>
      <section class="panel panel-pad card-stroke" aria-label="Cách viết chữ Hán" id="flash-strokes-side" ${sidePanel ? '' : 'hidden'}></section></div>
      <div class="lesson-footer">
        <button class="button secondary" type="button" data-card="prev" ${index === 0 ? 'disabled' : ''}>${icon('back', 18)} Thẻ trước</button>
        <button class="button primary" type="button" data-card="next">${index + 1 === item.words.length ? 'Hoàn thành bài' : 'Thẻ tiếp theo'} ${icon('arrow', 18)}</button>
      </div>`;
    showFace();
    if (showStrokes) {
      const panel = sidePanel ? '#flash-strokes-side' : '.flash-strokes-content';
      strokeCleanup = mountCardStrokes(container.querySelector(panel), word.han, escape);
    }
  }

  function handleViewport() {
    if (!finishing) draw();
  }
  compact.addEventListener('change', handleViewport);

  container.addEventListener('click', async event => {
    const control = event.target.closest('[data-card]');
    const card = event.target.closest('.flashcard');
    const selected = window.getSelection();
    const selectingCard = selected && !selected.isCollapsed && card?.contains(selected.anchorNode);
    const onCard = card && !selectingCard && !event.target.closest('a, button, summary, details, input, select, textarea, [contenteditable], .card-stroke');
    const action = control?.dataset.card ?? (onCard ? 'flip' : null);
    if (!action || (saving && action !== 'flip')) return;
    if (action === 'strokes') {
      showStrokes = !showStrokes;
      if (!compact.matches) {
        draw();
        container.querySelector('[data-card="strokes"]').focus({ preventScroll: true });
        return;
      }
      revealed = false;
      backHasStrokes = true;
      showFace();
      if (showStrokes && !strokeCleanup) {
        strokeCleanup = mountCardStrokes(container.querySelector('.flash-strokes-content'), item.words[index].han, escape);
      }
      return;
    }
    if (action === 'flip') {
      if (compact.matches && showStrokes) {
        showStrokes = false;
        showFace();
        return;
      }
      revealed = !revealed;
      if (revealed) backHasStrokes = false;
      if (!revealed) container.querySelectorAll('.flash-back details[open]').forEach(detail => { detail.open = false; });
      showFace();
      if (revealed) {
        const word = item.words[index];
        if (!getRows().some(row => row.han === word.han)) {
          updateLearned('view', { wordId: word.id }).catch(error => showToast(error.message));
        }
      }
      return;
    }
    if (action === 'next' && index === item.words.length - 1) {
      saving = true;
      finishing = true;
      control.disabled = true;
      try {
        await learnedUpdates;
        state = await api('progress', { kind: 'words', id: item.id });
        if (container.isConnected) {
          strokeCleanup?.();
          container.innerHTML = `<section class="panel result-card"><span class="result-icon">${icon('check', 28)}</span>
            <h2>Hoàn thành từ vựng</h2><p class="muted">Bạn đã xem ${item.words.length} thẻ từ trong bài “${item.title}”.</p>
            <div class="result-actions">${button('Về lộ trình', '/lo-trinh?cap=' + item.level, 'secondary')}${button('Danh sách từ đã học', '/tu-da-hoc', 'secondary')}${button('Luyện các từ vừa học ' + icon('arrow', 18), '/luyen-tu/' + item.id)}</div>
          </section>`;
          container.querySelector('h2').setAttribute('tabindex', '-1');
          container.querySelector('h2').focus();
        }
      } catch (error) {
        finishing = false;
        showToast(error.message);
        control.disabled = false;
      } finally {
        saving = false;
      }
      return;
    }
    if (action === 'next' && !getRows().some(row => row.han === item.words[index].han)) {
      control.disabled = saving = true;
      try { await updateLearned('view', { wordId: item.words[index].id }); }
      catch (error) { showToast(error.message); return; }
      finally { control.disabled = saving = false; }
      if (!container.isConnected) return;
    }
    index += action === 'next' ? 1 : -1;
    revealed = false;
    showStrokes = false;
    draw();
    container.querySelector('button[data-card="flip"]').focus({ preventScroll: true });
  });
  draw();
  const refreshDefinition = () => {
    const back = container.querySelector('.flash-definition-face');
    if (!back || !container.isConnected || finishing) return;
    const open = back.querySelector('details[open]');
    const focusedSummary = document.activeElement === open?.querySelector('summary');
    back.innerHTML = flashDefinition(item.words[index], escape, sound);
    if (open) {
      back.querySelector('details').open = true;
      if (focusedSummary) back.querySelector('summary').focus();
    }
  };
  loadFlashDictionary().then(refreshDefinition, refreshDefinition);
  return () => {
    compact.removeEventListener('change', handleViewport);
    strokeCleanup?.();
  };
}

function quizView(kind, id, item) {
  const level = item?.level ?? id;
  const name = activityNames[kind];
  const back = kind === 'prep' || kind === 'mock' ? '/luyen-thi?cap=' + level : (kind === 'grammar' ? '/ngu-phap' : '/luyen-tu') + '?cap=' + level;
  const intro = item && kind === 'grammar' ? `<div class="panel panel-pad grammar-note">
    <h2>${item.grammar.title}</h2><p>${item.grammar.explanation}</p><div class="formula">${item.grammar.pattern}</div>
    <div class="grammar-example"><strong lang="zh-Hans">${item.grammar.example}</strong>${sound(item.grammar.example)}<p>${item.grammar.translation}</p></div>
  </div>` : '';
  return `<section class="shell lesson-shell">
    ${pageHeading(item?.title ?? name + ' HSK ' + level, item ? name + ' / HSK ' + level : 'Cấp độ HSK ' + level, crumb(back, kind === 'mock' ? 'Phòng thi' : name))}
    ${intro}<div id="quiz"></div><p class="lookup-tip">Bôi đen chữ Hán trong bài để tra và lưu từ.</p>
  </section>`;
}

function mountQuiz(kind, id) {
  const container = document.querySelector('#quiz');
  let questions = questionsFor(kind, id);
  const timed = kind === 'mock';
  let index = 0, selected = null, answers = [], exam = null, exposed = false, busy = false, ticking = null;
  let timerEnd = 0;
  let expired = false;

  function resultView(result) {
    const passed = result.score >= 60;
    const back = timed || kind === 'prep' ? '/luyen-thi?cap=' + id : '/lo-trinh?cap=' + lessonById.get(id).level;
    container.innerHTML = `<section class="panel result-card">
      <span class="result-icon">${icon(passed ? 'trophy' : 'target', 29)}</span>
      <h2>${timed ? 'Kết quả thi thử' : passed ? 'Hoàn thành bài luyện' : 'Thử lại để củng cố'}</h2>
      <div class="result-score">${result.score}%</div>
      <p>Đúng ${result.correct}/${result.total} câu${expired ? ' / Đã hết giờ' : ''}</p>
      <div class="result-actions">${button('Quay về', back, 'secondary')}<button class="button primary" type="button" data-quiz="retry">Làm lại</button></div>
      <details class="answer-review"><summary>Xem đáp án</summary><ol>${result.details.map((detail, position) => {
        const q = questions[position];
        return `<li><strong>${q.text ? '<span lang="zh-Hans">' + q.text + '</span> — ' : ''}${q.prompt}</strong><br>
          ${q.audio ? `<span lang="zh-Hans">${escape(q.audio)}</span> ${sound(q.audio, 'Nghe lại câu hỏi')}<br>` : ''}
          <span>Đáp án đúng: ${q.options[detail.answer]}.</span><br><span class="muted">Bạn chọn: ${detail.selected === null ? 'Chưa trả lời' : q.options[detail.selected]}.</span></li>`;
      }).join('')}</ol></details>
    </section>`;
    container.querySelector('h2').setAttribute('tabindex', '-1');
    container.querySelector('h2').focus();
  }

  function intro() {
    container.innerHTML = `<section class="panel panel-pad exam-intro">
      <span class="tool-icon">${icon('clock', 25)}</span><h2>Sẵn sàng làm bài?</h2>
      <p>${questions.length} câu hỏi trong ${mockMinutes} phút. Nếu còn lượt thi đang mở, bạn sẽ tiếp tục với thời gian còn lại.</p>
      <button class="button primary" type="button" data-quiz="start">Vào thi thử ${icon('arrow', 19)}</button>
    </section>`;
  }

  function syncExam(data) {
    if (!exam || exam.id !== data.id) questions = questionsFor(kind, id, data.legacy);
    exam = data;
    answers = data.answers;
    index = answers.length;
    timerEnd = performance.now() + data.timeLeftMs;
  }

  function draw() {
    const q = questions[index];
    if (!q) return;
    const feedback = exposed ? (selected === q.answer ? 'Chính xác!' : 'Chưa đúng. Đáp án là ' + q.options[q.answer] + '.') : '';
    container.innerHTML = `<div class="lesson-step"><span>Câu ${index + 1}/${questions.length} / ${q.kind}</span>
      ${timed ? `<span class="timer">${icon('clock', 19)} <strong id="exam-timer"></strong></span>` : ''}${progress(index, questions.length)}</div>
      <article class="panel panel-pad question">
        <h2 tabindex="-1">${q.prompt}</h2>
        ${q.text ? `<div class="question-han" lang="zh-Hans">${q.text}</div>` : ''}
        ${q.audio ? `<div class="question-listen">${sound(q.audio, 'Nghe câu hỏi')}<span>Nghe câu hỏi</span></div>` : ''}
        ${q.hint && (!timed || q.disambiguate) ? `<p class="pinyin">${q.hint}</p>` : ''}
        ${kind === 'review' && q.word ? `<button type="button" data-quiz="mastered" class="choice status-choice" aria-pressed="${masteredWord(q.word)}">${masteredWord(q.word) ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}</button>` : ''}
        <div class="options" aria-label="Đáp án">${q.options.map((option, number) => {
          const feedbackClass = exposed && number === q.answer ? 'correct' : exposed && selected === number ? 'wrong' : '';
          return `<button type="button" class="option ${feedbackClass}" data-quiz="choose" data-index="${number}" aria-pressed="${number === selected}" ${exposed ? 'disabled' : ''}><span>${'ABCD'[number]}</span>${option}</button>`;
        }).join('')}</div>
        <div class="question-footer"><p role="status" class="feedback ${exposed && selected !== q.answer ? 'incorrect' : ''}">${feedback}</p>
        <button class="button primary" type="button" data-quiz="step" ${selected === null ? 'disabled' : ''}>${!timed && !exposed ? 'Kiểm tra' : index + 1 === questions.length ? 'Nộp bài' : 'Câu tiếp theo'} ${icon('arrow', 18)}</button></div>
      </article>`;
    if (timed) tick();
  }

  async function finish() {
    const result = timed ? await api('exam/finish', { id: exam.id }) : await api('progress', { kind, id, answers });
    state = result.state;
    clearInterval(ticking);
    if (container.isConnected) resultView(result);
  }

  function tick() {
    const remaining = Math.max(0, Math.ceil((timerEnd - performance.now()) / 1000));
    const time = container.querySelector('#exam-timer');
    if (time) time.textContent = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
    if (!remaining && !busy && container.isConnected) {
      expired = busy = true;
      finish().catch(error => {
        clearInterval(ticking);
        showToast(error.message);
        container.innerHTML = '<button class="button primary" type="button" data-quiz="finish">Nộp bài đã hết giờ</button>';
      }).finally(() => { busy = false; });
    }
  }

  container.addEventListener('click', async event => {
    const control = event.target.closest('[data-quiz]');
    if (!control || busy) return;
    const action = control.dataset.quiz;
    if (action === 'mastered') {
      control.disabled = true;
      try {
        const mastered = control.getAttribute('aria-pressed') !== 'true';
        await updateLearned('view', { wordId: questions[index].word.id, mastered });
        control.setAttribute('aria-pressed', String(mastered));
        control.textContent = mastered ? 'Đã thuộc' : 'Đánh dấu đã thuộc';
        showToast('Đã cập nhật danh sách từ đã học.');
      } catch (error) { showToast(error.message); }
      finally { control.disabled = false; }
      return;
    }
    if (action === 'choose') {
      selected = Number(control.dataset.index);
      container.querySelectorAll('[data-quiz="choose"]').forEach(option => option.setAttribute('aria-pressed', String(option === control)));
      container.querySelector('[data-quiz="step"]').disabled = false;
      return;
    }
    if (action === 'retry') {
      index = 0; selected = null; answers = []; exposed = false; expired = false;
      if (timed) { questions = questionsFor(kind, id); intro(); } else draw();
      return;
    }
    busy = control.disabled = true;
    try {
      if (action === 'start') {
        const data = await api('exam/start', { level: id });
        if (!container.isConnected) return;
        syncExam(data);
        if (data.timeLeftMs <= 0 || index === questions.length) {
          expired = data.timeLeftMs <= 0;
          await finish();
        } else {
          draw();
          ticking = setInterval(tick, 250);
        }
      } else if (action === 'finish') {
        await finish();
      } else if (timed) {
        const data = await api('exam/answer', { id: exam.id, index, answer: selected });
        if (!container.isConnected) return;
        if (data.expired) { expired = true; await finish(); return; }
        syncExam(data);
        selected = null;
        if (index === questions.length) await finish();
        else draw();
      } else if (!exposed) {
        exposed = true;
        draw();
        container.querySelector('[data-quiz="step"]').focus();
      } else {
        answers[index] = selected;
        if (index + 1 === questions.length) await finish();
        else { index++; selected = null; exposed = false; draw(); }
      }
    } catch (error) {
      if (timed && index === questions.length) {
        container.innerHTML = '<button class="button primary" type="button" data-quiz="finish">Nộp bài</button>';
      }
      control.disabled = false;
      showToast(error.message);
    } finally {
      busy = false;
    }
  });
  if (timed) intro(); else draw();
  return () => clearInterval(ticking);
}

function examView() {
  const level = selectedExamLevel();
  const tested = completed('mock', level.id);
  const subtitle = activeLevel().id === '1' ? 'Ôn tập và làm đề ngắn HSK 1 theo mục tiêu của bạn.' : 'Chọn cấp từ HSK 1 đến ' + activeLevel().name + ' theo mục tiêu của bạn.';
  return `<section class="shell">${pageHeading('Luyện thi HSK', subtitle)}
    ${levelTabs('/luyen-thi', level.id, examLevels())}
    <div class="exam-grid">
      <article id="practice" class="panel panel-pad exam-tile" data-tone="sky"><span class="tool-icon">${icon('target', 28)}</span><h2>Luyện thi ${level.name}</h2>
        <p>${questionsFor('prep', level.id).length} câu tự biên soạn. Xem phản hồi sau mỗi câu.</p>
        ${completed('prep', level.id) ? tag('Đã hoàn thành', 'green') : ''}
        ${button('Bắt đầu luyện ' + icon('arrow', 19), '/luyen-thi/luyen-tap?cap=' + level.id)}</article>
      <article id="mock" class="panel panel-pad exam-tile" data-tone="coral"><span class="tool-icon">${icon('file', 28)}</span><h2>Thi thử ${level.name}</h2>
        <p>${questionsFor('mock', level.id).length} câu trong ${mockMinutes} phút. Đề mẫu do Little biên soạn.</p>
        ${tested ? tag('Điểm cao nhất ' + state.progress['mock:' + level.id] + '%', 'green') : ''}
        ${button('Vào phòng thi ' + icon('arrow', 19), '/luyen-thi/thi-thu?cap=' + level.id)}</article>
    </div>
    <p class="exam-references">
      <a href="https://www.chinesetest.cn/hsk?lang=cn" target="_blank" rel="noopener noreferrer">Đề mẫu chính thức của CTI</a>
      ${level.id === '3' ? '<a href="https://study4.com/tests/7089/new-30-hsk-3-sample-test-1/" target="_blank" rel="noopener noreferrer">Đề luyện HSK 3 trên STUDY4</a>' : ''}
    </p>
  </section>`;
}

function libraryView() {
  const level = route.query.get('cap');
  return `<section class="shell">${pageHeading('Thư viện', 'Tra chữ Hán, pinyin hoặc nghĩa tiếng Việt.')}
    <div class="roadmap-extra">${button('Danh sách từ vựng đã học ' + icon('arrow', 18), '/tu-da-hoc', 'secondary')}</div>
    <div class="library-controls"><label class="search-field">${icon('search', 22)}<input id="library-search" type="search" placeholder="Tìm từ vựng" aria-label="Tìm từ vựng"></label>
      <label><span class="visually-hidden">Cấp độ</span><select id="library-level"><option value="">Tất cả cấp độ</option>${levels.map(option => `<option value="${option.id}" ${option.id === level ? 'selected' : ''}>${option.name}</option>`).join('')}</select></label>
      <label class="inline-check"><input id="saved-only" type="checkbox">Chỉ từ đã lưu</label>
    </div>
    <p class="muted results-label" id="library-count" role="status"></p><div class="word-grid" id="library-grid"></div>
  </section>`;
}

const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');

function mountLibrary() {
  const input = document.querySelector('#library-search');
  const level = document.querySelector('#library-level');
  const savedOnly = document.querySelector('#saved-only');
  const grid = document.querySelector('#library-grid');
  const count = document.querySelector('#library-count');
  const course = new Set(studyLevels(state.plan).map(level => level.id));
  function draw() {
    const query = normalize(input.value.trim());
    const source = savedOnly.checked ? vocabulary : allWords;
    const results = source.filter(word => (!level.value || word.level === level.value) &&
      (!savedOnly.checked || state.saved.includes(word.id)) &&
      [word.han, word.pinyin, word.meaning].some(value => normalize(value).includes(query)));
    count.textContent = results.length + ' từ';
    grid.innerHTML = results.length ? results.map(word => `<article class="panel library-word">
      <div>${tag('HSK ' + word.level)}<span>${sound(word.han)}${bookmark(word)}</span></div>
      <h2 lang="zh-Hans">${word.han}</h2><p class="pinyin">${word.pinyin}</p><p>(${word.meaning})</p><p class="muted">${word.pos}</p>
      ${course.has(word.level) ? `<a href="/hoc-tu/${word.unitId}">${word.lesson} ${icon('chevron', 15)}</a>` : ''}</article>`).join('') :
      '<div class="panel panel-pad empty">Không tìm thấy từ phù hợp.</div>';
  }
  input.addEventListener('input', draw);
  level.addEventListener('change', draw);
  savedOnly.addEventListener('change', draw);
  grid.addEventListener('bookmark-changed', () => { if (savedOnly.checked) draw(); });
  draw();
  if (route.query.has('tim')) requestAnimationFrame(() => input.focus());
}

function writingView() {
  const level = selectedLevel();
  return `<section class="shell">
    ${pageHeading('Luyện viết', 'Xem thứ tự nét rồi viết theo mẫu bằng chuột hoặc ngón tay.', crumb('/luyen-tap', 'Luyện tập'))}
    ${levelTabs('/luyen-viet', level.id)}<div id="writing"></div>
  </section>`;
}

function mountWriting(level) {
  const container = document.querySelector('#writing');
  const chars = writingSets[level];
  const finished = new Set();
  let char = chars[0], writer, generation = 0;

  function finishButton() {
    const button = container.querySelector('[data-writing="finish"]');
    if (button) button.disabled = finished.size === 0;
  }

  function draw() {
    writer?.cancelQuiz();
    const token = ++generation;
    const status = completed('writing', level) ? tag('Đã ghi nhận', 'green') : '';
    container.innerHTML = `<div class="writing-layout"><div class="panel writing-board">
      <div class="writing-grid"><div id="stroke-target" aria-label="Ô luyện viết chữ ${char}"></div></div>
      <p id="writing-status" class="muted" role="status">Đang tải nét chữ…</p>
      <div class="writing-controls"><button class="button secondary" type="button" data-writing="animate" disabled>${icon('eye', 18)} Xem thứ tự nét</button>
        <button class="button primary" type="button" data-writing="quiz" disabled>${icon('pen', 18)} Viết theo mẫu</button></div>
      </div><div class="panel panel-pad writing-picker"><h2>Chọn chữ</h2>
        <div class="character-set">${chars.map(value => `<button type="button" data-writing="character" data-char="${value}" class="choice" lang="zh-Hans" aria-pressed="${value === char}">${value}${finished.has(value) ? icon('check', 13) : ''}</button>`).join('')}</div>
        ${level === '1' ? '<p class="muted">口 và 木 là chữ luyện nét bổ trợ.</p>' : ''}
        <p id="write-count" class="muted">Đã viết đúng ${finished.size}/${chars.length} chữ trong lượt này.</p>
        ${status}<button class="button secondary" type="button" data-writing="finish" ${finished.size === 0 ? 'disabled' : ''}>Lưu hoạt động ${icon('check', 18)}</button>
      </div></div>`;
    const statusLine = container.querySelector('#writing-status');
    if (!window.HanziWriter) {
      statusLine.textContent = 'Chưa tải được công cụ luyện viết. Hãy tải lại trang.';
      return;
    }
    const box = container.querySelector('#stroke-target');
    const size = Math.floor(box.getBoundingClientRect().width);
    writer = window.HanziWriter.create(box, char, {
      width: size, height: size, padding: Math.round(size * .11), showOutline: true, showCharacter: true,
      strokeColor: '#262320', outlineColor: '#dfcdbc', highlightColor: '#c9651d',
      drawingColor: '#d16c20', drawingWidth: 6, strokeAnimationSpeed: 1.2, delayBetweenStrokes: 250,
      charDataLoader: (value, onLoad, onError) => {
        fetch('/strokes/' + encodeURIComponent(value) + '.json').then(response => {
          if (!response.ok) throw Error('Không tìm thấy nét chữ.');
          return response.json();
        }).then(onLoad).catch(onError);
      },
      onLoadCharDataSuccess(data) {
        if (token !== generation) return;
        statusLine.textContent = data.strokes.length + ' nét. Chọn xem mẫu hoặc viết thử.';
        container.querySelectorAll('[data-writing="animate"], [data-writing="quiz"]').forEach(button => { button.disabled = false; });
      },
      onLoadCharDataError() {
        if (token === generation) statusLine.textContent = 'Chưa tải được nét chữ. Chọn lại chữ để thử lại.';
      },
    });
  }

  container.addEventListener('click', async event => {
    const control = event.target.closest('[data-writing]');
    if (!control) return;
    const action = control.dataset.writing;
    const statusLine = container.querySelector('#writing-status');
    if (action === 'character') { char = control.dataset.char; draw(); return; }
    if (action === 'animate') {
      writer.cancelQuiz();
      statusLine.textContent = 'Quan sát thứ tự và hướng đi của nét.';
      writer.animateCharacter();
    }
    if (action === 'quiz') {
      statusLine.textContent = 'Viết nét đầu tiên theo mẫu mờ.';
      writer.quiz({
        showHintAfterMisses: 2,
        onMistake: ({ strokeNum }) => { statusLine.textContent = 'Thử lại nét ' + (strokeNum + 1) + ' theo đúng hướng.'; },
        onCorrectStroke: ({ strokeNum }) => { statusLine.textContent = 'Đúng nét ' + (strokeNum + 1) + '.'; },
        onComplete: () => {
          finished.add(char);
          statusLine.textContent = 'Bạn đã viết đúng chữ ' + char + '!';
          container.querySelector('#write-count').textContent = 'Đã viết đúng ' + finished.size + '/' + chars.length + ' chữ trong lượt này.';
          finishButton();
        },
      });
    }
    if (action === 'finish') {
      control.disabled = true;
      try {
        state = await api('progress', { kind: 'writing', id: level });
        showToast('Đã lưu tiến độ luyện viết.');
        if (container.isConnected) draw();
      } catch (error) {
        showToast(error.message);
        control.disabled = false;
      }
    }
  });
  draw();
  let previous = window.innerWidth;
  function resize() {
    if (window.innerWidth === previous) return;
    previous = window.innerWidth;
    draw();
  }
  window.addEventListener('resize', resize);
  return () => { ++generation; writer?.cancelQuiz(); window.removeEventListener('resize', resize); };
}

function speakingView() {
  const level = selectedLevel();
  return `<section class="shell lesson-shell">${pageHeading('Luyện nói', 'Nghe mẫu, đọc theo và thu âm để nghe lại giọng của bạn.', crumb('/luyen-tap', 'Luyện tập'))}
    ${levelTabs('/luyen-noi', level.id)}<div id="speaking"></div>
  </section>`;
}

function mountSpeaking(level) {
  const container = document.querySelector('#speaking');
  const prompts = courseLessons(level, 'grammar').map(item => item.words[0]);
  let index = 0, recorder, stream, url, revision = 0;
  function release() {
    revision++;
    if (recorder?.state === 'recording') recorder.stop();
    stream?.getTracks().forEach(track => track.stop());
    if (url) URL.revokeObjectURL(url);
    recorder = stream = url = undefined;
  }
  function draw() {
    const sample = prompts[index];
    const listen = sound(sample.example, 'Nghe câu mẫu');
    container.innerHTML = `<article class="panel panel-pad speaking-card">
      <span class="muted">Câu ${index + 1}/${prompts.length}</span><h2 lang="zh-Hans">${sample.example}</h2><p>${sample.translation}</p>
      <div class="speaking-controls">${listen}<button type="button" data-speech="record" class="button secondary">${icon('mic', 20)} Thu âm</button><audio controls hidden></audio></div>
      <p role="status" id="record-status" class="muted"></p></article>
      <div class="lesson-footer"><button type="button" data-speech="prev" class="button secondary" ${index === 0 ? 'disabled' : ''}>Câu trước</button>
      <button type="button" data-speech="next" class="button primary">${index + 1 === prompts.length ? 'Lưu hoạt động' : 'Câu tiếp theo'} ${icon('arrow', 18)}</button></div>`;
  }
  container.addEventListener('click', async event => {
    const control = event.target.closest('[data-speech]');
    if (!control) return;
    const action = control.dataset.speech;
    if (action === 'record') {
      const status = container.querySelector('#record-status');
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        status.textContent = 'Trình duyệt này chưa hỗ trợ thu âm. Bạn vẫn có thể đọc theo mẫu.';
        return;
      }
      if (recorder?.state === 'recording') {
        recorder.stop();
        return;
      }
      release();
      const token = revision;
      control.disabled = true;
      try {
        const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (token !== revision || !container.isConnected) {
          microphone.getTracks().forEach(track => track.stop());
          return;
        }
        stream = microphone;
        recorder = new MediaRecorder(stream);
        const chunks = [];
        recorder.addEventListener('dataavailable', data => chunks.push(data.data));
        recorder.addEventListener('stop', () => {
          if (token !== revision) return;
          stream.getTracks().forEach(track => track.stop());
          const audio = container.querySelector('audio');
          url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
          audio.src = url;
          audio.hidden = false;
          control.textContent = 'Thu lại';
          status.textContent = 'Phát bản thu để nghe lại.';
        });
        recorder.start();
        status.textContent = 'Đang thu âm…';
        control.textContent = 'Dừng thu âm';
        container.querySelector('audio').hidden = true;
      } catch {
        release();
        status.textContent = 'Chưa mở được micrô. Kiểm tra quyền hoặc tự đọc theo mẫu.';
      } finally {
        control.disabled = false;
      }
      return;
    }
    if (action === 'next' && index === prompts.length - 1) {
      control.disabled = true;
      try {
        state = await api('progress', { kind: 'speaking', id: level });
        if (!container.isConnected) return;
        release();
        container.innerHTML = `<section class="panel result-card"><span class="result-icon">${icon('check', 28)}</span><h2>Đã lưu hoạt động luyện nói</h2>
          <p class="muted">Bạn đã đi qua ${prompts.length} câu mẫu.</p>${button('Về trang luyện tập', '/luyen-tap', 'secondary')}</section>`;
      } catch (error) { showToast(error.message); control.disabled = false; }
      return;
    }
    release();
    index += action === 'next' ? 1 : -1;
    draw();
  });
  draw();
  return release;
}

function updatePreview(form) {
  const current = currentLevels.find(level => level.id === form.elements.currentLevel.value);
  const targets = [...form.querySelectorAll('input[name="level"]')];
  targets.forEach(target => { target.disabled = Number(target.value) < current.completed; });
  if (targets.some(target => target.checked && target.disabled)) {
    const next = targets.find(target => Number(target.value) > current.completed) ?? targets.find(target => !target.disabled);
    next.checked = true;
  }
  const goal = form.elements.level.value;
  const path = studyLevels({ currentLevel: current.id, level: goal }).map(level => level.name);
  form.querySelector('#course-preview').textContent = Number(goal) === current.completed
    ? 'Ôn tập ' + path[0]
    : 'Bạn sẽ học ' + path.join(' → ');
  const today = dateInVietnam();
  const input = form.elements.targetDate;
  const savedDate = state.plan?.targetDate;
  const keepPastDate = Boolean(savedDate && savedDate < today && input.value === savedDate && !form.elements.restart?.checked);
  const earliest = keepPastDate ? savedDate : today;
  const latest = dayOffset(today, 365);
  if (input.min !== earliest) input.min = earliest;
  if (input.max !== latest) input.max = latest;
  const days = calendarDaysBetween(today, input.value);
  const preview = form.querySelector('#date-preview');
  form.querySelectorAll('[data-days]').forEach(item => item.setAttribute('aria-pressed', String(Number(item.dataset.days) === days)));
  let message = 'Chọn ngày trên lịch để tính số ngày.';
  if (keepPastDate) message = 'Mốc mục tiêu đã qua · 0 ngày còn lại.';
  else if (days === 0) message = 'Mục tiêu đến hạn hôm nay · 0 ngày.';
  else if (days >= 1 && days <= 365) message = 'Còn ' + days + ' ngày, đến ' + labelDate(input.value) + '.';
  else if (input.value) message = 'Chọn ngày từ hôm nay đến 365 ngày tới.';
  if (preview.textContent !== message) preview.textContent = message;
}

function render() {
  cleanup();
  cleanup = () => {};
  const [section = '', id] = location.pathname.slice(1).split('/');
  route = { section: '/' + section, id, query: new URLSearchParams(location.search) };
  if (route.section !== '/tai-lieu') resourceNotice = undefined;
  if (!state.user && protectedPaths.has(route.section)) {
    const next = location.pathname + location.search + location.hash;
    go('/dang-nhap?next=' + encodeURIComponent(next), true);
    return;
  }
  if (state.user && !state.plan && !['/muc-tieu', '/tai-lieu', '/hoc-qua-video'].includes(route.section)) { go('/muc-tieu', true); return; }
  if (state.user && authPaths.includes(route.section)) { go('/', true); return; }
  header.classList.remove('menu-open');
  header.innerHTML = headerView();
  let view, mount;
  const level = selectedLevel().id;
  const item = lessonById.get(id);
  const currentVideo = route.section === '/hoc-qua-video' ? videoLesson(id) : undefined;
  const kind = { '/hoc-tu': 'words', '/luyen-tu': 'review', '/ngu-phap': 'grammar' }[route.section];
  switch (route.section) {
    case '/': view = state.user ? homeView() : landing(); break;
    case '/tai-lieu': view = resourcesView(); mount = mountResourceNotice; break;
    case '/hoc-qua-video':
      if (!id) view = videoCatalog({ level: route.query.get('cap'), pageHeading, escape });
      else if (currentVideo) {
        view = videoLessonView(currentVideo, { pageHeading, crumb, escape });
        mount = () => mountVideoLesson(main.querySelector('.video-lesson'), currentVideo, escape);
      }
      break;
    case '/dang-nhap': case '/dang-ky': view = authView(); break;
    case '/muc-tieu': view = planView(); mount = () => updatePreview(main.querySelector('#plan-form')); break;
    case '/lo-trinh': view = roadmapView(); break;
    case '/luyen-tap': {
      const mode = exerciseMode(id);
      if (!id) view = practiceView();
      else if (mode) {
        view = practiceModeView(mode, level);
        mount = () => mountExercises({ container: main.querySelector('#exercise'), mode: mode.id, level, getRows, update: updateLearned, escape, sound, toast: showToast });
      }
      break;
    }
    case '/tu-da-hoc': view = learnedView(); mount = () => mountSheet({ getRows, update: updateLearned, escape, normalize, toast: showToast }); break;
    case '/kiem-tra-nhanh':
      view = `<section class="shell lesson-shell quick-shell">${pageHeading('Kiểm tra nhanh', 'Mỗi từ có một kết quả chấm. Một từ có thể xuất hiện thêm dưới dạng đáp án lựa chọn.', crumb('/', 'Trang chủ'))}<div id="quick-test"></div></section>`;
      mount = () => mountQuickTest(main.querySelector('#quick-test'), { getRows, update: updateLearned, escape, toast: showToast });
      break;
    case '/tien-do': view = progressView(); break;
    case '/thu-vien': view = libraryView(); mount = mountLibrary; break;
    case '/hoc-tu': case '/luyen-tu': case '/ngu-phap':
      if (!id) view = picker(kind);
      else if (item && !studyLevels(state.plan).some(level => level.id === item.level)) {
        go(route.section + '?cap=' + level, true);
        return;
      }
      else if (item && (kind !== 'grammar' || item.grammar)) {
        view = kind === 'words' ? wordView(item) : quizView(kind, item.id, item);
        mount = kind === 'words' ? () => mountWords(item) : () => mountQuiz(kind, item.id);
      }
      break;
    case '/luyen-viet': view = writingView(); mount = () => mountWriting(level); break;
    case '/luyen-noi': view = speakingView(); mount = () => mountSpeaking(level); break;
    case '/luyen-thi':
      if (!id) view = examView();
      else if (id === 'thi-thu' || id === 'luyen-tap') {
        const quiz = id === 'thi-thu' ? 'mock' : 'prep';
        const examLevel = selectedExamLevel().id;
        view = quizView(quiz, examLevel);
        mount = () => mountQuiz(quiz, examLevel);
      }
      break;
  }
  main.innerHTML = view ?? `<section class="shell">${pageHeading('Không tìm thấy trang', 'Kiểm tra lại địa chỉ hoặc quay về trang chủ.')}${button('Về trang chủ', '/')}</section>`;
  main.setAttribute('aria-busy', 'false');
  document.title = (main.querySelector('h1')?.textContent?.trim().replace('Mỗi ngày', ' Mỗi ngày') ?? 'Học tiếng Trung') + ' | Little.';
  const resetPage = mount?.();
  const canLookUp = Boolean(state.user && state.plan && ['/hoc-tu', '/luyen-tu', '/luyen-tap', '/luyen-thi', '/ngu-phap', '/thu-vien', '/luyen-noi', '/luyen-viet'].includes(route.section));
  main.toggleAttribute('data-lookup', canLookUp);
  const savePrompt = currentVideo && !state.plan ? state.user
    ? { href: '/muc-tieu', label: 'Đặt mục tiêu để lưu từ' }
    : { href: '/dang-nhap?next=' + encodeURIComponent(location.pathname), label: 'Đăng nhập để lưu từ' } : undefined;
  const resetLookup = canLookUp || currentVideo ? mountLookup({ escape, getRows, update: updateLearned, toast: showToast, sound, savePrompt }) : undefined;
  cleanup = () => { resetPage?.(); resetLookup?.(); };
}

document.addEventListener('click', async event => {
  const link = event.target.closest('a[href^="/"]');
  if (link && !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && state) {
    event.preventDefault();
    go(link.getAttribute('href'));
    return;
  }
  const control = event.target.closest('[data-action]');
  if (!control) {
    const menu = header.querySelector('.account[open]');
    if (menu && !menu.contains(event.target)) menu.open = false;
    return;
  }
  const action = control.dataset.action;
  if (action === 'download-learned') {
    control.disabled = true;
    try {
      await learnedUpdates;
      const response = await fetch('/api/learned/export');
      if (!response.ok) throw Error((await response.json()).error);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = learnedWorkbookName;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) { showToast(error.message); }
    finally { control.disabled = false; }
    return;
  }
  if (action === 'menu') {
    const open = control.getAttribute('aria-expanded') !== 'true';
    control.setAttribute('aria-expanded', String(open));
    control.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    header.classList.toggle('menu-open', open);
  }
  if (action === 'password') {
    const input = control.parentElement.querySelector('input');
    input.type = input.type === 'password' ? 'text' : 'password';
    control.setAttribute('aria-label', input.type === 'password' ? 'Hiện mật khẩu' : 'Ẩn mật khẩu');
  }
  if (action === 'duration') {
    const form = control.closest('form');
    form.elements.targetDate.value = dayOffset(dateInVietnam(), Number(control.dataset.days));
    updatePreview(form);
  }
  if (action === 'speak') {
    const engine = window.speechSynthesis;
    const voices = engine?.getVoices() ?? [];
    const voice = voices.find(item => /^zh-(CN|Hans)/i.test(item.lang)) ?? voices.find(item => /^zh/i.test(item.lang));
    if (!engine || (voices.length && !voice)) {
      showToast('Chưa có giọng tiếng Trung trên trình duyệt này.');
      return;
    }
    engine.cancel();
    const message = new SpeechSynthesisUtterance(control.dataset.text);
    message.lang = 'zh-CN';
    message.rate = .82;
    if (voice) message.voice = voice;
    message.onerror = error => {
      if (!['interrupted', 'canceled'].includes(error.error)) showToast('Chưa phát được giọng tiếng Trung. Kiểm tra giọng đọc của thiết bị.');
    };
    engine.speak(message);
  }
  if (action === 'bookmark' || action === 'logout') {
    control.disabled = true;
    try {
      if (action === 'logout') {
        state = await api('logout', {});
        go('/');
      } else {
        const word = wordById.get(control.dataset.id);
        const saved = control.getAttribute('aria-pressed') !== 'true';
        state = await api('bookmark', { id: word.id, saved });
        control.setAttribute('aria-pressed', String(saved));
        control.setAttribute('aria-label', (saved ? 'Bỏ lưu ' : 'Lưu ') + word.han);
        control.title = saved ? 'Bỏ lưu từ' : 'Lưu từ';
        control.dispatchEvent(new Event('bookmark-changed', { bubbles: true }));
        if (control.isConnected) control.disabled = false;
        showToast(saved ? 'Đã lưu từ vựng.' : 'Đã bỏ lưu từ vựng.');
      }
    } catch (error) { control.disabled = false; showToast(error.message); }
  }
});

function previewPlanInput(event) {
  if (event.target.form?.id === 'plan-form') updatePreview(event.target.form);
}
document.addEventListener('input', previewPlanInput);
document.addEventListener('change', previewPlanInput);

document.addEventListener('submit', async event => {
  const form = event.target;
  if (!['auth-form', 'plan-form'].includes(form.id)) return;
  event.preventDefault();
  if (pending) return;
  const submit = form.querySelector('[type="submit"]');
  const errorLine = form.querySelector('.form-error');
  const fields = Object.fromEntries(new FormData(form));
  errorLine.textContent = '';
  pending = submit.disabled = true;
  try {
    if (form.id === 'auth-form') {
      state = await api(form.dataset.registration === 'true' ? 'register' : 'login', fields);
      go(state.plan ? localUrl(form.dataset.next) : '/muc-tieu', true);
    } else {
      state = await api('plan', { level: fields.level, currentLevel: fields.currentLevel, goal: fields.goal, targetDate: fields.targetDate, minutes: Number(fields.minutes), restart: fields.restart === 'on' });
      go('/', true);
      showToast('Đã lưu mục tiêu học tập.');
    }
  } catch (error) {
    errorLine.textContent = error.message;
    submit.disabled = false;
  } finally { pending = false; }
});

window.addEventListener('popstate', () => { if (state) render(); });
setInterval(() => {
  const counter = document.querySelector('[data-countdown]');
  if (counter && state?.plan) counter.textContent = daysLeft(state.plan.targetDate);
  const form = document.querySelector('#plan-form');
  if (form) updatePreview(form);
}, 15000);

try {
  window.speechSynthesis?.getVoices();
  state = await api('state');
  render();
} catch {
  main.setAttribute('aria-busy', 'false');
  main.innerHTML = '<section class="shell"><h1>Chưa kết nối được</h1><p>Hãy kiểm tra máy chủ và tải lại trang.</p><a class="button primary" href="/">Tải lại</a></section>';
}



