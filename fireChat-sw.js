/* Service worker ของ fireChat.html: รับการแจ้งเตือนจาก Firebase Cloud Messaging แล้วแสดงบนเครื่อง
 * ไม่มี fetch handler จึงไม่กระทบการโหลดหน้าอื่นของเว็บ
 * หน้าเว็บส่งค่า firebaseConfig มาทาง query string (?config=...) จึงไม่ต้องแก้ไฟล์นี้เมื่อเปลี่ยนโปรเจกต์ */
'use strict';

const APP_PAGE = 'fireChat.html';
const DEFAULT_TITLE = 'ห้องเฝ้าระวังไฟบ่อขยะ สคพ.11';

// ต้องลงทะเบียนก่อน importScripts ของ Firebase เพื่อให้จัดการการแตะการแจ้งเตือนเอง
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = new URL(data.url || APP_PAGE, self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of wins) {
      if (c.url.indexOf(APP_PAGE) >= 0 && 'focus' in c) {
        c.postMessage({ type: 'open', url, id: data.id || '' });
        return c.focus();
      }
    }
    return self.clients.openWindow(url);
  })());
});

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

let config = null;
try {
  config = JSON.parse(new URL(self.location.href).searchParams.get('config') || 'null');
} catch (e) {
  config = null;
}

async function myUid() {
  try {
    const c = await caches.open('firechat');
    const r = await c.match('me');
    return r ? await r.text() : '';
  } catch (e) {
    return '';
  }
}

if (config && config.apiKey) {
  importScripts(
    'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js'
  );
  firebase.initializeApp(config);
  // Firebase เรียกฟังก์ชันนี้เฉพาะตอนที่ไม่ได้เปิดแอปอยู่ (ถ้าเปิดอยู่ หน้าเว็บโหลดข้อความใหม่เอง)
  firebase.messaging().onBackgroundMessage(async payload => {
    const d = payload.data || {};
    if (d.uid && d.uid !== 'bot' && d.uid === await myUid()) return; // ข้อความของเราเองจากอีกเครื่อง
    return self.registration.showNotification(d.title || DEFAULT_TITLE, {
      body: d.body || '',
      tag: d.tag || undefined,
      renotify: !!d.tag,
      icon: 'img/fireChat-192.png',
      badge: 'img/EPO11App.png',
      requireInteraction: d.kind === 'alert',
      data: { url: d.url || APP_PAGE, id: d.id || '' }
    });
  });
}
