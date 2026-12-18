// Modo offline do O Elvis Resolve.
// Ao instalar, guarda a página, as imagens e o índice das vozes.
// As vozes (som/v0.mp3 ... ) e o resto entram no cache na primeira vez que tocam,
// e depois funcionam sem internet.
// Ao publicar uma versão nova, troque o número abaixo para os celulares baixarem a atualização.
const VERSAO = 'elvis-resolve-v4.1';
const BASICO = [
  './',
  'index.html',
  'manifest.webmanifest',
  'img/home.jpg',
  'img/ok.jpg',
  'img/face.jpg',
  'img/icone-192.png',
  'img/icone-512.png',
  'som/indice.json',
  'som/v0.mp3'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASICO)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // A página: tenta a versão nova da internet; sem internet, usa a guardada.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => { const c = r.clone(); caches.open(VERSAO).then(k => k.put('index.html', c)); return r; })
        .catch(() => caches.match('index.html'))
    );
    return;
  }

  // Vídeo do Elvinho: o navegador pede em pedaços; deixa passar direto.
  if (req.headers.has('range')) return;

  // Resto (vozes, imagens, fontes do Google): usa o guardado; se não tiver, baixa e guarda.
  const mesmoSite = url.origin === self.location.origin;
  const fonte = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!mesmoSite && !fonte) return;
  e.respondWith(
    caches.match(req).then(achou => achou || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSAO).then(k => k.put(req, c)); }
      return r;
    }))
  );
});
