// npm run build:web: вебверсія для початкового екрана iPhone, працює без інтернету. Результат у dist/.
const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const base = process.env.BASE_URL || '';

fs.rmSync(dist, { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve('expo/bin/cli', { paths: [root] }), 'export', '--platform', 'web', '--output-dir', 'dist'], { cwd: root, stdio: 'inherit' });

// Кирилиця в JS записана як \uXXXX; звичайні літери зменшують файл більш як удвічі
const jsDir = path.join(dist, '_expo/static/js/web');
for (const f of fs.readdirSync(jsDir).filter((x) => x.endsWith('.js'))) {
  const p = path.join(jsDir, f);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/(?<!\\)\\u(04[0-9a-f]{2}|2116)/gi, (_, h) => String.fromCharCode(parseInt(h, 16))));
}
fs.copyFileSync(path.join(root, 'assets/icon-180.png'), path.join(dist, 'icon-180.png'));
fs.copyFileSync(path.join(root, 'assets/icon-512.png'), path.join(dist, 'icon-512.png'));
fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), JSON.stringify({
  name: 'Земельне право', short_name: 'Земельне право', lang: 'uk', start_url: base + '/', scope: base + '/', display: 'standalone',
  background_color: '#2C6245', theme_color: '#2C6245', icons: [{ src: base + '/icon-512.png', sizes: '512x512', type: 'image/png' }],
}));

const htmlPath = path.join(dist, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8')
  .replace(/<html[^>]*>/, '<html lang="uk">')
  .replace(/<title>[^<]*<\/title>/, '<title>Земельне право</title>')
  .replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')
  .replace('</head>', `<meta name="robots" content="noindex">
<link rel="manifest" href="${base}/manifest.webmanifest">
<link rel="apple-touch-icon" href="${base}/icon-180.png">
<meta name="apple-mobile-web-app-title" content="Земельне право">
<meta name="mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1D211E" media="(prefers-color-scheme: dark)">
<style>body{background:#fff}#root{box-sizing:border-box;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}@media(prefers-color-scheme:dark){body{background:#1D211E}}</style>
<script>
if ('serviceWorker' in navigator) {
  // Нова версія вмикається, коли додаток згорнуто, щоб не перервати читання
  let fresh = false, had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) fresh = true; had = true;
    // Додаток відкрито зі сповіщення: щойно нові тексти завантажено, показуємо їх
    if (fresh && /[?&]new=/.test(location.search)) location.replace(location.pathname);
  });
  navigator.serviceWorker.register('${base}/sw.js', { updateViaCache: 'none' }).then((r) => {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (fresh) location.reload(); } else r.update().catch(() => {});
    });
  });
}
</script>
</head>`);
fs.writeFileSync(htmlPath, html);

const files = fs.readdirSync(dist, { recursive: true }).map((f) => f.split(path.sep).join('/'))
  .filter((f) => fs.statSync(path.join(dist, f)).isFile() && !['checked.json', 'metadata.json'].includes(f)).sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(fs.readFileSync(path.join(dist, f)));
fs.writeFileSync(path.join(dist, 'sw.js'), `const CACHE = 'zemelne-pravo-${hash.digest('hex').slice(0, 16)}';
const BASE = ${JSON.stringify(base + '/')};
const FILES = ${JSON.stringify(files.map((f) => new URL(f, 'http://x/').pathname.slice(1)))};
self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(BASE + f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('zemelne-pravo-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data.json(); } catch {}
  // Після сповіщення одразу завантажуємо нові тексти, щоб вони були готові до відкриття
  e.waitUntil(self.registration.showNotification(m.title || 'Зміни в законах', { body: m.body || '', icon: BASE + 'icon-180.png', tag: m.url || 'test', data: m.url || '' })
    .then(() => self.registration.update()).catch(() => {}));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(BASE + (e.notification.data || ''), location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async ([w]) => {
    if (!w) return self.clients.openWindow(url);
    try { await w.navigate(url); await w.focus(); } catch { await self.clients.openWindow(url); }
  }));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname === BASE + 'checked.json') {
    e.respondWith(fetch(e.request, { cache: 'no-store' }).then(async (r) => {
      if (r.ok) (await caches.open('checked')).put(url.pathname, r.clone());
      return r;
    }).catch(async () => (await caches.match(url.pathname)) ?? Response.error()));
    return;
  }
  const key = e.request.mode === 'navigate' ? BASE + 'index.html' : url.pathname;
  e.respondWith(caches.match(key).then((r) => r ?? fetch(e.request)));
});
`);
// GitHub Pages віддає 404.html для внутрішніх адрес додатка
fs.copyFileSync(htmlPath, path.join(dist, '404.html'));
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
console.log('Готово: dist/');
