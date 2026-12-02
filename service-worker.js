importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");

const CACHE_NAME = "ped-talk-v97";
const OFFLINE_AUDIO_CACHE = "ped-talk-offline-audio-v1";
const BASE = new URL("./", self.registration.scope).pathname;
const NOTIFICATION_SETTINGS_CACHE = "ped-talk-notification-settings-v1";
const NOTIFICATION_SETTINGS_URL = new URL("__pedtalk-notification-settings__", self.registration.scope).href;

const FILES_TO_CACHE = [
  `${BASE}app/privacy.html`,
  `${BASE}app/privacy.css`,
  BASE,
  `${BASE}index.html`,
  `${BASE}app/index.html`,
  `${BASE}app/onboarding.html`,
  `${BASE}app/assets/onboarding/together_j0gj.svg`,
  `${BASE}app/assets/onboarding/questions_75e0.svg`,
  `${BASE}app/assets/onboarding/grades_j6jn.svg`,
  `${BASE}app/app.js?v=212`,
  `${BASE}app/player-overhaul.js?v=1`,
  `${BASE}app/app.css?v=2241`,
  `${BASE}app/player-final.css?v=11`,
  `${BASE}episodes.json`,
  `${BASE}upcoming.json`,
  `${BASE}manifest.json`,
  `${BASE}assets/ped-talk-healing-story.jpg?v=showhero`,
  `${BASE}assets/voice-of-healing.jpg`,
  `${BASE}assets/across-every-room-blue.jpg`,
  `${BASE}assets/up-next-template.jpg`,
  `${BASE}data/web-bible.json`,
  `${BASE}app/home-experience.js?v=14`,
  `${BASE}app/now-playing.css?v=5`,
  `${BASE}app/player-refinement.css?v=13`,
  
  `${BASE}app/world-post-sheet.js?v=7`,
  `${BASE}app/home-experience.css?v=23`,
  `${BASE}app/episode.html`,
  `${BASE}app/episode-detail.css?v=2`,
  `${BASE}app/episode-detail.js?v=2`,
  `${BASE}app/assets/home-studio-audio.jpg`,
  `${BASE}app/gear-picker.js?v=3`,
  `${BASE}app/gear-picker.css?v=3`,
  `${BASE}app/gear-picker.js?v=28`,
  `${BASE}app/gear-picker.css?v=11`,
  `${BASE}app/level-progression.js?v=9`,
  `${BASE}app/models/level-zero/sprouting_seed.glb`,
  `${BASE}app/assets/user-streak-flame.jpg`,
  `${BASE}app/profile-streak.js?v=1`,
  `${BASE}app/world-post-sheet.css?v=4`
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES_TO_CACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME && key !== NOTIFICATION_SETTINGS_CACHE && key !== OFFLINE_AUDIO_CACHE).map(key => caches.delete(key))))
      .then(() => self.registration.navigationPreload ? self.registration.navigationPreload.enable() : undefined)
  );
  self.clients.claim();
});

async function respondWithOfflineAudio(request) {
  const url = new URL(request.url);
  const cache = await caches.open(OFFLINE_AUDIO_CACHE);
  const key = new Request(url.href, { method: "GET" });
  const saved = await cache.match(key);
  if (!saved) {
    // Normal playback streams directly from the podcast host; only explicit downloads use the proxy.
    if (url.searchParams.get("download") !== "1") {
      let source;
      try { source = new URL(url.searchParams.get("src") || ""); } catch (_) { source = null; }
      if (!source || source.protocol !== "https:" || source.hostname !== "anchor.fm") {
        return new Response("Audio source is not permitted", { status: 403 });
      }
      return Response.redirect(source.href, 302);
    }
    return fetch(request);
  }

  const headers = new Headers(saved.headers);
  headers.set("Accept-Ranges", "bytes");
  const body = await saved.arrayBuffer();
  const total = body.byteLength;
  const range = request.headers.get("Range");
  if (request.method === "HEAD") {
    headers.set("Content-Length", String(total));
    return new Response(null, { status: 200, headers });
  }
  if (!range) {
    headers.set("Content-Length", String(total));
    return new Response(body, { status: 200, headers });
  }

  const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if (!match || (!match[1] && !match[2])) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  }
  let start, end;
  if (!match[1]) {
    const suffix = Number(match[2]);
    start = Math.max(0, total - suffix);
    end = total - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  }
  if (!Number.isSafeInteger(start) || start < 0 || start >= total || end < start) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  }
  const partial = body.slice(start, end + 1);
  headers.set("Content-Range", `bytes ${start}-${end}/${total}`);
  headers.set("Content-Length", String(partial.byteLength));
  return new Response(partial, { status: 206, headers });
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" && event.request.method !== "HEAD") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/api/audio") {
    event.respondWith(respondWithOfflineAudio(event.request));
    return;
  }

  const isNavigation = event.request.mode === "navigate" || url.pathname.endsWith("/index.html");
  event.respondWith(
    (isNavigation && event.preloadResponse ? event.preloadResponse : fetch(event.request, isNavigation ? { cache: "no-store" } : undefined))
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});


async function getPedTalkNotificationSettings() {
  try {
    const cache = await caches.open(NOTIFICATION_SETTINGS_CACHE);
    const response = await cache.match(NOTIFICATION_SETTINGS_URL);
    if (!response) return { enabled: true, soundEnabled: true };
    const settings = await response.json();
    return { enabled: settings.enabled !== false, soundEnabled: settings.soundEnabled !== false };
  } catch (error) {
    return { enabled: true, soundEnabled: true };
  }
}
self.addEventListener("push", event => {
  event.waitUntil((async () => {
    const settings = await getPedTalkNotificationSettings();
    if (!settings.enabled) return;
    let payload = {};
    try { payload = event.data ? event.data.json() : {}; }
    catch { payload = { body: event.data ? event.data.text() : "" }; }
    // OneSignal pushes are displayed by the OneSignal worker script; showing them here too would duplicate them.
    if (payload.custom) return;
    const title = payload.title || "PED-Talk";
    const options = {
      body: payload.body || "There’s something new waiting for you.",
      icon: new URL("icons/ped-talk-icon-192.png", self.registration.scope).href,
      badge: new URL("icons/ped-talk-icon-192.png", self.registration.scope).href,
      tag: payload.tag || "ped-talk-update",
      data: { pedtalk: true, url: payload.url || new URL("app/", self.registration.scope).href },
      renotify: true,
      silent: settings.soundEnabled === false
    };
    await self.registration.showNotification(title, options);
  })());
});
self.addEventListener("notificationclick", event => {
  if (!event.notification.data?.pedtalk) return;
  event.notification.close();
  const target = new URL(event.notification.data?.url || "app/", self.registration.scope).href;
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const client of list) if ("focus" in client) { client.navigate(target); return client.focus(); }
    return clients.openWindow(target);
  }));
});
