// Service worker : réseau d'abord (pour toujours avoir la dernière version), cache en secours hors connexion.
const CACHE = 'dionysiades-nacre-candidat-6-6754f2a062c98003', FICHIERS = ['./', './index.html', './manifest.webmanifest', './icon-192.png','./icon-512.png','./tesseract.min.js','./worker.min.js','./tesseract-core-lstm.wasm.js','./fra.traineddata.gz'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("dionysiades-nacre-") && k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => { const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // la base de données ne passe jamais par le cache
  const shell = FICHIERS.find(f=>new URL(f,self.registration.scope).pathname===u.pathname);
  if (!shell) return;
  e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>caches.match(new URL(shell,self.registration.scope).href))); });
