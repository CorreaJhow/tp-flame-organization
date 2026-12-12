// O build troca estas duas linhas pela lista real de arquivos (ver vite.config.ts).
const PRECACHE = [];
const CACHE_NAME = 'tp-flame-cache-v3';

const SHELL = ['/', '/index.html', '/manifest.json', '/icon-192.svg', '/icon-512.svg', '/icon-192.png'];
// Rede de igreja costuma "conectar e não responder": depois disso, abre pelo cache.
const ESPERA_DA_REDE_MS = 3000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll([...SHELL, ...PRECACHE]).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((nomes) => {
      // Guarda também o cache anterior: uma aba aberta na versão antiga ainda pede os arquivos dela.
      const antigos = nomes.filter((n) => n !== CACHE_NAME).slice(0, -1);
      return Promise.all(antigos.map((n) => caches.delete(n)));
    }).then(() => self.clients.claim())
  );
});

function buscarEGuardar(request) {
  return fetch(request).then((resposta) => {
    if (resposta && resposta.status === 200) {
      const copia = resposta.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copia));
    }
    return resposta;
  });
}

const semConexao = () => new Response('Offline - Conteúdo em cache não encontrado', {
  status: 503,
  headers: { 'Content-Type': 'text/plain; charset=utf-8' }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Só o próprio app. Firestore, login e players cuidam do próprio cache.
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  // Arquivos com hash no nome nunca mudam: cache primeiro.
  if (new URL(request.url).pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((guardado) => guardado || buscarEGuardar(request).catch(semConexao))
    );
    return;
  }

  // Página e demais arquivos: rede, com prazo; sem resposta, o que estiver guardado.
  const rede = buscarEGuardar(request);
  event.waitUntil(rede.catch(() => {})); // mesmo que o cache responda antes, atualiza para a próxima
  const guardadoDepoisDoPrazo = new Promise((resolve) => setTimeout(resolve, ESPERA_DA_REDE_MS))
    .then(() => caches.match(request.mode === 'navigate' ? '/' : request))
    .then((guardado) => guardado || rede);

  event.respondWith(
    Promise.race([rede, guardadoDepoisDoPrazo]).catch(async () =>
      (await caches.match(request)) ||
      (request.mode === 'navigate' && (await caches.match('/'))) ||
      semConexao()
    )
  );
});
