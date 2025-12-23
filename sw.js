const CACHE_NAME = 'darts-trainer-v6'; 
const ASSETS = [
  './',
  './index.html',
  './css/main.css',
  './css/layout.css',
  './css/controls.css',
  './js/app.js',
  './js/utils.js',
  './js/storage.js',
  './js/board-render.js',
  './js/games/bobs27.js',
  './js/games/x01.js',
  './js/games/routine.js', 
  './manifest.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((response) => response || fetch(e.request)));
});