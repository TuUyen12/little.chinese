import { icon } from './icons.js';

export const tools = [
  { path: '/hoc-tu', title: 'Học từ mới', description: 'Từ vựng theo chủ đề', art: 'words', icon: 'book', tone: 'mint' },
  { path: '/luyen-viet', title: 'Luyện viết', description: 'Từng nét, đúng thứ tự', art: 'writing', icon: 'pen', tone: 'peach' },
  { path: '/luyen-noi', title: 'Luyện nói', description: 'Phát âm và giao tiếp', art: 'speaking', icon: 'mic', tone: 'butter' },
  { path: '/ngu-phap', title: 'Ngữ pháp', description: 'Hiểu và áp dụng cấu trúc câu', art: 'grammar', icon: 'cards', tone: 'rose' },
  { path: '/luyen-tu', title: 'Luyện từ', description: 'Ghi nhớ từ đã học', icon: 'cards', tone: 'lilac' },
  { path: '/luyen-thi#practice', title: 'Luyện thi', description: 'Ôn từ vựng và ngữ pháp', icon: 'target', tone: 'sky' },
  { path: '/luyen-thi#mock', title: 'Thi thử', description: 'Làm bài có giới hạn thời gian', icon: 'file', tone: 'coral' },
  { path: '/tu-da-hoc', title: 'Từ vựng đã học', description: 'Xem, ghi chú và cập nhật từ đã thuộc', icon: 'chart', tone: 'sand' },
];

const nav = [
  ['/', 'Trang chủ'], ['/lo-trinh', 'Lộ trình HSK'], ['/luyen-tap', 'Luyện tập'], ['/thu-vien', 'Thư viện'], ['/luyen-thi', 'Luyện thi'],
  ['/hoc-qua-video', 'Video'], ['/tai-lieu', 'Tài liệu & dụng cụ'],
];

export function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

export const button = (label, path, style = 'primary', extra = '') => `<a href="${escape(path)}" class="button ${style}" ${extra}>${label}</a>`;
export const art = type => `<span class="art art-${type}" aria-hidden="true"></span>`;
export const tag = (label, type = 'orange') => `<span class="tag tag-${type}">${escape(label)}</span>`;
export const progress = (current, total) => `<progress value="${current}" max="${total}" aria-label="Tiến độ hoàn thành"></progress>`;

export function headerView({ section = '/', user, appOrigin = '' } = {}) {
  const current = ['/hoc-tu', '/luyen-tu', '/luyen-viet', '/luyen-noi', '/ngu-phap'].includes(section) ? '/luyen-tap' : section;
  const link = path => escape(path === '/' ? path : appOrigin + path);
  return `<div class="header-inner">
    <a class="wordmark" href="/" aria-label="Little. Trung – Trang chủ"><span>little.</span>${art('logo')}</a>
    <nav class="top-nav" id="top-nav" aria-label="Điều hướng chính">${nav.map(([path, name]) =>
      `<a href="${link(path)}" ${current === path ? 'aria-current="page"' : ''}>${escape(name)}</a>`).join('')}</nav>
    <div class="header-actions">
      <a class="icon-button search-link" href="${link('/thu-vien?tim=1')}" aria-label="Tìm từ vựng">${icon('search', 30)}</a>
      ${user ? `<details class="account"><summary aria-label="Tài khoản" title="Tài khoản">${escape(Array.from(user.name)[0].toLocaleUpperCase('vi'))}</summary>
        <div class="account-menu"><strong>${escape(user.name)}</strong><span class="muted">${escape(user.email)}</span>
        <a href="/muc-tieu">${icon('target', 18)} Mục tiêu</a><a href="/tien-do">${icon('chart', 18)} Tiến độ</a><a href="/tu-da-hoc">${icon('book', 18)} Từ vựng đã học</a>
        <button type="button" data-action="logout">${icon('logout', 18)} Đăng xuất</button></div></details>` :
        button('Đăng nhập', appOrigin + '/dang-nhap', 'primary login-link')}
      <button class="icon-button menu-toggle" aria-expanded="false" aria-controls="top-nav" aria-label="Mở menu" type="button" data-action="menu">${icon('menu', 24)}</button>
    </div>
  </div>`;
}

export function landing(appOrigin = '') {
  return `<section class="guest-hero" aria-labelledby="welcome-heading">
    <div class="guest-stage">
      <h1 id="welcome-heading">Học Tiếng Trung<span>Mỗi ngày</span></h1>
      ${art('panda')}
      ${button('<span class="play" aria-hidden="true"></span>Bắt đầu học', appOrigin + '/dang-nhap', 'primary guest-start')}
    </div>
  </section>
  <section class="guest-features" aria-label="Các tính năng học tập">
    ${tools.slice(0, 4).map(item => `<a class="guest-card" data-tone="${item.tone}" href="${escape(appOrigin + item.path)}">
      ${art(item.art)}<div><h2>${item.title}</h2><p>${item.description}</p></div></a>`).join('')}
  </section>
  <section class="guest-intros" aria-label="Khám phá Little. Trung">
    <article class="guest-intro" data-tone="lilac">
      <div class="intro-copy">${tag('HSK 1 · 300 mục từ')}<h2>Học từ mới ngay trên điện thoại</h2>
        <p>Mỗi thẻ có chữ Hán, pinyin, nghĩa tiếng Việt và phát âm. Mở ô viết để xem từng nét chạy theo thứ tự rồi tự viết theo mẫu.</p>
        ${button('Khám phá thẻ từ ' + icon('arrow', 18), appOrigin + '/hoc-tu?cap=1')}</div>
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
        ${button('Xem danh sách từ ' + icon('arrow', 18), appOrigin + '/tu-da-hoc', 'secondary')}</div>
      <div class="phone-scene" aria-label="Minh họa danh sách từ vựng đã học trên điện thoại">
        <div class="phone"><div class="phone-camera"></div><div class="phone-screen">
          <div class="phone-brand"><b>little.</b> ${icon('search', 16)}</div><div class="phone-title">Từ vựng đã học</div>
          <table class="phone-sheet"><thead><tr><th>Từ</th><th>Pinyin</th><th>Status</th></tr></thead>
          <tbody><tr><th lang="zh-Hans">爱</th><td>ài</td><td>Đã thuộc</td></tr><tr><th lang="zh-Hans">茶</th><td>chá</td><td>Chưa thuộc</td></tr><tr><th lang="zh-Hans">书</th><td>shū</td><td>Chưa thuộc</td></tr><tr><th lang="zh-Hans">看</th><td>kàn</td><td>Đã thuộc</td></tr></tbody></table>
          <span class="phone-button outline">Thêm từ</span>
        </div></div>
      </div>
    </article>
    <div class="guest-try" data-tone="butter"><div><h2>Ôn lại theo cách bạn muốn</h2><p>Ghép thẻ, nghe và chọn chữ, gõ pinyin hoặc dịch câu theo hai chiều.</p></div>${button('Vào luyện tập ' + icon('arrow', 18), appOrigin + '/luyen-tap')}</div>
  </section>`;
}
