/*
 * Opens ShotLab without a connection, from the first visit on.
 * A page load asks the network first, so a new version shows the next time the app is opened online. The saved copy
 * answers when there is no connection, or when the network takes longer than three seconds.
 */
const APP = '/shotlab/';
const PREFIX = 'shotlab-app-';
const WAIT_MS = 3000;
// Raise this number when the files in models/ or mediapipe/ change.
const ENGINE = 'shotlab-engine-1';

const pathOf = (value, base) => new URL(value, base).pathname;
const isBuilt = (path) => path.startsWith(`${APP}_next/`);

/** The scripts, styles and icons the page names. */
function filesIn(html) {
  const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => new URL(match[1], self.location.origin));
  return [...new Set(urls
    .filter((url) => url.origin === self.location.origin && url.pathname.startsWith(APP) && !url.pathname.endsWith('/'))
    .map((url) => url.pathname + url.search))];
}

/** Save the fonts the stylesheets name. One that fails is fetched again when it is needed. */
async function saveFonts(cache, files) {
  for (const path of files.filter((file) => file.endsWith('.css'))) {
    const css = await (await cache.match(path)).text();
    const fonts = [...css.matchAll(/url\(["']?([^"')]+\.woff2)["']?\)/g)].map((match) => pathOf(match[1], self.location.origin + path));
    await Promise.all([...new Set(fonts)].map((font) => cache.add(font).catch(() => undefined)));
  }
}

/** Save a version whole, then drop the ones before it. A version is named by its hashed files. */
async function save(response) {
  const html = await response.text();
  const files = filesIn(html);
  const name = PREFIX + files.filter(isBuilt).map((path) => path.split('/').pop()).join('+');
  if (await caches.has(name)) return;
  const cache = await caches.open(name);
  try {
    await cache.addAll(files);
    await cache.put(APP, new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
  const old = (await caches.keys()).filter((key) => [PREFIX, 'shotlab-shell-', 'shotlab-engine-'].some((prefix) => key.startsWith(prefix)) && key !== ENGINE && key !== name);
  await Promise.all(old.map((key) => caches.delete(key)));
  await saveFonts(cache, files);
}

async function keep(request, response) {
  const name = (await caches.keys()).filter((key) => key.startsWith(PREFIX)).pop();
  if (name) await (await caches.open(name)).put(request, response);
}

self.addEventListener('install', (event) => {
  event.waitUntil(fetch(APP, { cache: 'no-cache' }).then(save).then(async () => {
    const engine = await caches.open(ENGINE);
    const model = `${APP}models/pose_landmarker_lite.task`;
    if (!(await engine.match(model))) await engine.add(model).catch(() => undefined);
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(APP) || url.pathname.startsWith(`${APP}api/`)) return;
  // Video files are read in pieces, which a saved copy can't answer.
  if (/\.(?:mp4|mov|webm|m4v)$/i.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    // Only the app itself is saved. Help and any other page needs the network.
    if (url.pathname !== APP) return;
    const saved = () => caches.match(APP);
    const fresh = fetch(request);
    event.waitUntil(fresh.then((response) => (response.ok ? save(response.clone()) : undefined)).catch(() => undefined));
    const slow = new Promise((resolve) => { setTimeout(resolve, WAIT_MS); }).then(saved).then((hit) => hit ?? fresh);
    event.respondWith(Promise.race([fresh.catch(async () => (await saved()) ?? Response.error()), slow.catch(() => Response.error())]));
    return;
  }

  // The pose model and the code that runs it are large and only change with their folder, so a saved copy is used first.
  if (url.pathname.startsWith(`${APP}models/`) || url.pathname.startsWith(`${APP}mediapipe/`)) {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((response) => {
      if (response.status === 200) {
        const copy = response.clone();
        event.waitUntil(caches.open(ENGINE).then((cache) => cache.put(request, copy)));
      }
      return response;
    })));
    return;
  }

  // Built files carry a hash in their name, so a saved one never goes out of date.
  if (isBuilt(url.pathname)) {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((response) => {
      if (response.ok) event.waitUntil(keep(request, response.clone()));
      return response;
    })));
    return;
  }

  event.respondWith(fetch(request).then((response) => {
    if (response.status === 200) event.waitUntil(keep(request, response.clone()));
    return response;
  }).catch(async () => (await caches.match(request)) ?? Response.error()));
});
