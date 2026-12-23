const CACHE_NAME = 'speed-memory-pro-v270';
const CORE_ASSETS = [
  './',
  './index.html',
  './css/styles.css?v=184',
  './js/db.js',
  './js/casillero.js?v=100',
  './js/stats.js?v=97',
  './js/supabase-config.js?v=64',
  './js/cloud.js?v=72',
  './js/app.js?v=215',
  './img/ruri.png',
  './manifest.json'
];

const AUTH_QUERY_KEYS = [
  'code',
  'access_token',
  'refresh_token',
  'token_hash',
  'error_description',
  'provider_token'
];

function shouldBypassCache(request, url) {
  if (request.method !== 'GET') return true;
  if (request.headers.has('Authorization')) return true;

  const host = url.hostname.toLowerCase();
  if (
    host === 'supabase.co' ||
    host.endsWith('.supabase.co') ||
    host === 'supabase.in' ||
    host.endsWith('.supabase.in')
  ) {
    return true;
  }

  if (url.origin !== self.location.origin) return true;

  const pathname = url.pathname.toLowerCase();
  if (pathname.includes('/auth/') || pathname.includes('/oauth') || pathname.includes('/callback')) {
    return true;
  }

  for (let i = 0; i < AUTH_QUERY_KEYS.length; i++) {
    if (url.searchParams.has(AUTH_QUERY_KEYS[i])) return true;
  }

  const authType = url.searchParams.get('type');
  if (authType === 'magiclink' || authType === 'recovery' || authType === 'signup' || authType === 'email') {
    return true;
  }

  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Nunca interceptar ni cachear peticiones a Supabase, CDNs externos ni flujos de autenticación/OAuth
  if (shouldBypassCache(request, url)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return Response.error();
      })
  );
});
