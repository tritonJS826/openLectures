/* Project Open Lectures — minimal service worker.
   No offline caching: every request goes straight to the network. It only
   exists so browsers treat the site as an installable app (Chrome requires a
   fetch handler). To add offline support, cache assets in install/activate
   and respond from the cache in fetch. */
self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function () {
  // Intentionally empty — the default (network) response is used as-is.
});
