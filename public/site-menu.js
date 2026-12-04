const siteHeader = document.querySelector('#site-header');

siteHeader.addEventListener('click', event => {
  const toggle = event.target.closest('[data-action="menu"]');
  if (!toggle) return;
  const open = siteHeader.classList.toggle('menu-open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
});
