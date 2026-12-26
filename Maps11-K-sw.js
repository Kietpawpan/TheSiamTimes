/* Service worker ของ Maps11-K.html: ให้เปิดหน้าได้แม้หน้างานไม่มีสัญญาณ
 * ลงทะเบียนด้วย scope "./Maps11-K" จึงควบคุมเฉพาะหน้านี้ ไม่ไปแทน fireChat-sw.js ซึ่งใช้ scope "/"
 * เก็บเฉพาะตัวหน้า (เนื้อหาในไฟล์เข้ารหัสอยู่) และรูปไอคอน ไม่เก็บภาพแผนที่และไม่เก็บกุญแจ
 * ใช้จากเครือข่ายก่อน ถ้าโหลดไม่ได้หรือช้าเกิน 6 วินาที ใช้สำเนาในเครื่อง
 * ลบเฉพาะแคชของตัวเอง (ชื่อขึ้นต้นด้วย "m11k-") */
'use strict';

const CACHE = 'm11k-v1';
const PAGE = new URL('Maps11-K.html', self.location).href;
const ICON = new URL('img/EPO11App.png', self.location).href;
const SLOW = 6000;

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll([PAGE, ICON].map(url => new Request(url, { cache: 'reload' })));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith('m11k-') && k !== CACHE).map(k => caches.delete(k)));
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  const isPage = request.mode === 'navigate';
  if (request.method !== 'GET' || !(isPage || request.url === ICON)) return;
  const key = isPage ? PAGE : ICON;
  const fresh = fetch(request).then(async res => {
    if (res.ok && !res.redirected) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(key);
    if (!saved) return fresh;
    const slow = new Promise(resolve => setTimeout(resolve, SLOW, saved));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
