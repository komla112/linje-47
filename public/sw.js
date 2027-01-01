// Retire the previous service worker when an existing browser checks for updates.
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const names = await caches.keys();
      await Promise.all(names.filter(name => name.startsWith('bilguide-pwa-')).map(name => caches.delete(name)));
    } finally {
      await self.registration.unregister();
    }
  })());
});
