// Basic Service Worker for Share Target
const CACHE_NAME = 'edusync-cache-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Handle Web Share Target POST /share
  if (event.request.method === 'POST' && url.pathname === '/share') {
    event.respondWith(
      (async () => {
        const formData = await event.request.formData();
        const audioFile = formData.get('audio');
        
        // Store in IndexedDB to be picked up by the app
        if (audioFile) {
          await saveToIndexedDB('shared-audio', audioFile);
        }

        // Redirect to main page with a hint
        return Response.redirect('/?shared=true', 303);
      })()
    );
  }
  // Otherwise, do nothing! This prevents the Service Worker from breaking cross-origin Firebase streams and CORS requests.
});

async function saveToIndexedDB(key, file) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('EduSyncShared', 1);
    request.onupgradeneeded = (e) => {
      e.target.result.createObjectStore('shares');
    };
    request.onsuccess = (e) => {
      const db = e.target.result;
      const tx = db.transaction('shares', 'readwrite');
      tx.objectStore('shares').put(file, key);
      tx.oncomplete = () => resolve();
    };
    request.onerror = reject;
  });
}
