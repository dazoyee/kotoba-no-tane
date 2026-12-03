// ことばのたね Service Worker
// アプリ一式をキャッシュして、オフラインでも起動できるようにする。
// ファイルを更新したら CACHE の番号を上げると、古いキャッシュが確実に入れ替わる。

const CACHE = 'kotoba-no-tane-v4';

const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/words.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  // 絵（tools/update-sw-assets.cjs が書きこむ）
  // <img>
  './img/words/ame.svg',
  './img/words/ashi.svg',
  './img/words/ball.svg',
  './img/words/banana.svg',
  './img/words/bike.svg',
  './img/words/boushi.svg',
  './img/words/broccoli.svg',
  './img/words/budou.svg',
  './img/words/bus.svg',
  './img/words/buta.svg',
  './img/words/cake.svg',
  './img/words/chou.svg',
  './img/words/cookie.svg',
  './img/words/corn.svg',
  './img/words/curry.svg',
  './img/words/densha.svg',
  './img/words/denwa.svg',
  './img/words/donut.svg',
  './img/words/fune.svg',
  './img/words/fusen.svg',
  './img/words/gohan.svg',
  './img/words/gyunyu.svg',
  './img/words/ha.svg',
  './img/words/hana.svg',
  './img/words/happa.svg',
  './img/words/hikouki.svg',
  './img/words/hiyoko.svg',
  './img/words/hon.svg',
  './img/words/hoshi.svg',
  './img/words/ice.svg',
  './img/words/ichigo.svg',
  './img/words/inu.svg',
  './img/words/jitensha.svg',
  './img/words/kaban.svg',
  './img/words/kaeru.svg',
  './img/words/kagi.svg',
  './img/words/kame.svg',
  './img/words/kao.svg',
  './img/words/kasa.svg',
  './img/words/katatsumuri.svg',
  './img/words/ki.svg',
  './img/words/kirin.svg',
  './img/words/kuchi.svg',
  './img/words/kujira.svg',
  './img/words/kuma.svg',
  './img/words/kumo.svg',
  './img/words/kuruma.svg',
  './img/words/kutsu.svg',
  './img/words/kutsushita.svg',
  './img/words/kyukyusha.svg',
  './img/words/lion.svg',
  './img/words/me.svg',
  './img/words/melon.svg',
  './img/words/mikan.svg',
  './img/words/mimi.svg',
  './img/words/momo.svg',
  './img/words/neko.svg',
  './img/words/niji.svg',
  './img/words/ninjin.svg',
  './img/words/niwatori.svg',
  './img/words/ocha.svg',
  './img/words/ofuro.svg',
  './img/words/ohana.svg',
  './img/words/ohisama.svg',
  './img/words/onigiri.svg',
  './img/words/pan.svg',
  './img/words/panda.svg',
  './img/words/patocar.svg',
  './img/words/penguin.svg',
  './img/words/ramen.svg',
  './img/words/ringo.svg',
  './img/words/sakana.svg',
  './img/words/saru.svg',
  './img/words/shinkansen.svg',
  './img/words/shita.svg',
  './img/words/shoubousha.svg',
  './img/words/suika.svg',
  './img/words/tako.svg',
  './img/words/tamago.svg',
  './img/words/te.svg',
  './img/words/tentou.svg',
  './img/words/tokei.svg',
  './img/words/tomato.svg',
  './img/words/tori.svg',
  './img/words/truck.svg',
  './img/words/tsuki.svg',
  './img/words/uma.svg',
  './img/words/umi.svg',
  './img/words/usagi.svg',
  './img/words/ushi.svg',
  './img/words/yama.svg',
  './img/words/yukidaruma.svg',
  './img/words/zou.svg',
  './img/extra/karasu.svg',
  './img/extra/nasu.svg',
  './img/ui/butterfly.svg',
  './img/ui/dice.svg',
  './img/ui/flower-daisy.svg',
  './img/ui/flower-hibiscus.svg',
  './img/ui/flower-himawari.svg',
  './img/ui/flower-sakura.svg',
  './img/ui/flower-tulip.svg',
  './img/ui/leaves.svg',
  './img/ui/palette.svg',
  './img/ui/sparkle.svg',
  './img/ui/sprout.svg',
  './img/ui/star.svg',
  './img/ui/target.svg',
  // </img>
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// キャッシュがあればすぐ返し、裏で最新版を取りにいく（stale-while-revalidate）。
// 更新は次回の起動から反映される。
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      const refresh = fetch(url.href, { cache: 'no-cache' })
        .then((response) => {
          if (response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(refresh);
        return cached;
      }
      const fresh = await refresh;
      if (fresh) return fresh;
      if (request.mode === 'navigate') {
        const shell = await cache.match('./index.html');
        if (shell) return shell;
      }
      return new Response('オフラインです', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    })
  );
});
