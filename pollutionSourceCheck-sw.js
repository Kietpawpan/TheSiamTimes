/* Service worker ของ pollutionSourceCheck.html: ให้เปิดแบบจำแนกได้แม้ไม่มีอินเทอร์เน็ต
 * ลงทะเบียนด้วย scope "./pollutionSourceCheck" จึงควบคุมเฉพาะหน้านี้ (ทั้ง /pollutionSourceCheck.html และ
 * /pollutionSourceCheck) ไม่ไปแทน fireChat-sw.js ซึ่งใช้ scope "/" และไม่ยุ่งกับหน้าอื่นของเว็บ
 * ตัวหน้าและ standards.json: ใช้จากเครือข่ายก่อน (ออนไลน์จะได้ประกาศล่าสุดเสมอ) ใช้สำเนาในเครื่องเมื่อโหลดไม่ได้
 * ฟอนต์ Sarabun: ใช้สำเนาในเครื่องก่อน
 * ลบเฉพาะแคชของตัวเอง (ชื่อขึ้นต้นด้วย "psc-") */
'use strict';

const CACHE = 'psc-v1';
const here = path => new URL(path, self.location).href;
const PAGE = here('pollutionSourceCheck.html');
const PRECACHE = [
  'pollutionSourceCheck.html',
  'standards.json',
  'pollutionSourceCheck-manifest.json',
  'img/pollutionSourceCheck-192.png',
  'img/pollutionSourceCheck-512.png',
].map(here);
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&display=swap';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

// Thai and Latin subsets of the page's font, so the first visit is enough to work offline.
async function cacheFonts(cache) {
  try {
    const res = await fetch(FONT_CSS);
    if (!res.ok) return;
    const css = await res.clone().text();
    await cache.put(FONT_CSS, res);
    const urls = css.split('/*').filter(block => /^\s*(thai|latin)\s*\*\//.test(block))
      .flatMap(block => [...block.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]));
    await Promise.all(urls.map(async url => {
      const font = await fetch(url);
      if (font.ok) await cache.put(url, font);
    }));
  } catch (e) { /* fonts are optional: the page falls back to system fonts */ }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PRECACHE.map(url => new Request(url, { cache: 'reload' })));
    await cacheFonts(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('psc-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok && res.type === 'basic') await cache.put(request, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(request, { ignoreSearch: true })
      || (request.mode === 'navigate' ? await cache.match(PAGE) : undefined);
    if (!hit) throw e;
    // Tell the page it got the saved copy, so it can say it is offline.
    const headers = new Headers(hit.headers);
    headers.set('X-PSC-From-Cache', '1');
    return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) await cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) event.respondWith(networkFirst(request));
  else if (FONT_HOSTS.includes(url.hostname)) event.respondWith(cacheFirst(request));
});
