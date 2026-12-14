/*
 * ホーム画面用の Service Worker（第4段階③）
 * - 画面のファイル（このシステム自身）だけを端末に保存し、ネットがなくても開けるようにする
 * - 置き場所と同じサーバーへの GET だけを扱う。入力した値・案件データはここを通らない
 *   （案件は IndexedDB に暗号化して保存。外部送信なし）
 * - 10fe33666a16 はビルド時に index.html の内容から作る番号に置き換わる。
 *   中身が変わると番号が変わり、古い保存分は自動で消える
 */
const PREFIX = 'shoukei-shindan-';
const CACHE = PREFIX + '10fe33666a16';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// 画面側の「更新する」ボタンから呼ばれる
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 外部には関与しない（そもそも外部への通信はない）
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const page = await c.match('./index.html');
      if (page) return page;
    }
    return fetch(req);
  })());
});
