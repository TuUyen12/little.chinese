import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { headerView, landing } from '../public/site-layout.js';

const appOrigin = 'https://little-chinese.onrender.com';
const source = new URL('../public/', import.meta.url);
const output = new URL('../dist/cloudflare-pages/', import.meta.url);
const stylesheet = await readFile(new URL('styles.css', source), 'utf8');

await mkdir(new URL('assets/', output), { recursive: true });
const files = new Set([
  'styles.css', 'site-menu.js', 'assets/OFL-Montserrat.txt', 'assets/OFL-Bricolage-Grotesque.txt',
  ...Array.from(stylesheet.matchAll(/url\(['"]\/assets\/([^'"]+)['"]\)/g), match => 'assets/' + match[1]),
]);
await Promise.all(Array.from(files, file => copyFile(new URL(file, source), new URL(file, output))));

await writeFile(new URL('index.html', output), `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#fbf6f0">
  <meta name="description" content="Học tiếng Trung mỗi ngày cùng Little. Lộ trình HSK, từ vựng, luyện viết và thi thử.">
  <title>Little. Trung — Học tiếng Trung mỗi ngày</title>
  <link rel="preload" href="/assets/reading-panda.webp" as="image">
  <link rel="stylesheet" href="/styles.css">
  <script defer src="/site-menu.js"></script>
</head>
<body>
  <a class="skip-link" href="#main">Đến nội dung chính</a>
  <header id="site-header" class="site-header">${headerView({ appOrigin })}</header>
  <main id="main" tabindex="-1">${landing(appOrigin)}</main>
</body>
</html>
`);
console.log('Đã tạo trang chủ tại dist/cloudflare-pages.');
