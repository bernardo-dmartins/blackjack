// Pós-processa o export web (dist/) para funcionar como app instalável no iPhone
// ("Adicionar à Tela de Início"): manifest, ícones, meta tags da Apple, service worker
// para uso offline e fallback 404.html para o GitHub Pages.
import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const base = (process.env.EXPO_BASE_URL ?? '').replace(/\/+$/, '');
const indexPath = join(dist, 'index.html');
let html = readFileSync(indexPath, 'utf8');

const manifest = {
  name: 'Macros',
  short_name: 'Macros',
  description: 'Acompanhe macros, refeições, treinos e gasto calórico.',
  lang: 'pt-BR',
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#0B0B10',
  theme_color: '#0B0B10',
  icons: [
    { src: `${base}/icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
    { src: `${base}/icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
    { src: `${base}/icons/maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
writeFileSync(join(dist, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

const head = `
    <link rel="manifest" href="${base}/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${base}/icons/icon-180.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="Macros" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black" />
    <meta name="theme-color" content="#0B0B10" />
    <style>html, body { background-color: #0B0B10; } input, textarea { outline: none; }</style>
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('${base}/sw.js', { scope: '${base}/' }).catch(function () {});
        });
      }
    </script>
`;
if (!html.includes('rel="manifest"')) html = html.replace('</head>', `${head}</head>`);
writeFileSync(indexPath, html);

// Lista de arquivos para o cache offline (versão muda a cada build)
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else files.push(full);
  }
};
walk(dist);
const assets = files
  .map((f) => relative(dist, f).split('\\').join('/'))
  .filter((f) => !['sw.js', '404.html', '.nojekyll', 'metadata.json'].includes(f))
  .filter((f) => !f.endsWith('.map'))
  .map((f) => `${base}/${f}`);
const hash = createHash('sha256');
for (const f of files) hash.update(readFileSync(f));
const version = hash.digest('hex').slice(0, 12);

const sw = `// Gerado por scripts/build-pwa.mjs
const CACHE = 'macros-${version}';
const BASE = '${base}';
const ASSETS = ${JSON.stringify([`${base}/`, ...assets])};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('macros-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // APIs externas (Open Food Facts) vão direto para a rede
  if (req.mode === 'navigate') {
    // Páginas: rede primeiro (pega atualizações), cache se estiver offline
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(BASE + '/', copy));
            return res;
          }
          // servidor sem a página (ex.: endereço mudou): abre o app guardado, se houver
          return caches.match(BASE + '/').then((hit) => hit || res);
        })
        .catch(() => caches.match(BASE + '/')),
    );
    return;
  }
  // Arquivos estáticos (nomes com hash): cache primeiro
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
`;
writeFileSync(join(dist, 'sw.js'), sw);
copyFileSync(indexPath, join(dist, '404.html'));
writeFileSync(join(dist, '.nojekyll'), '');
console.log(`PWA pronto em ${dist} (base "${base || '/'}", ${assets.length} arquivos no cache, versão ${version})`);
