// ==========================================
// แคชของเว็บแอปสภาพอากาศกรมอุตุนิยมวิทยา (TMD weather proxy, ลิงก์ลงท้าย ...RtDuw/exec)
//
// ผู้ใช้:
//   fireRadar.html     ชั้นอัตราการระบายอากาศ เมื่อเลือกเขต สคพ. (TMD_WEATHER_PROXY) ถามทุกจังหวัดในเขตพร้อมกัน
//   PM2570.html        js/maps11v70.js (GAS_WEATHER_PROXY) ถามเมื่อเลือกจังหวัด
//   ทั้งสองถาม ?lat=..&lon=.. ของจังหวัด ซึ่งเป็นพิกัดคงที่ ผู้ใช้ทุกคนจึงถามพิกัดชุดเดิมซ้ำ ๆ
//
// ไฟล์นี้ไม่แทนโค้ดเดิม แต่ครอบ doGet เดิมไว้ ถามพิกัดเดิมในชั่วโมงเดิมจะตอบจากแคช
//   ไม่ถาม TMD ซ้ำ จึงเรียก TMD ไม่เกินชั่วโมงละครั้งต่อพิกัด (ราว 77 จังหวัด) ไม่ว่ามีผู้ใช้กี่คน
//   คำขอที่ตอบจากแคชจบในเสี้ยววินาที (เดิมต้องรอ TMD ทุกครั้ง) งานที่ค้างพร้อมกันจึงน้อยลงด้วย
//
// วิธีติดตั้ง (ไม่ต้องแก้ token หรือส่วนอื่นของโค้ดเดิม):
//   1. เปิดโปรเจกต์ Apps Script ของ TMD proxy
//   2. ในไฟล์โค้ดเดิม เปลี่ยนชื่อ  function doGet(e)  เป็น  function doGetUncached_(e)  แก้แค่ชื่อเท่านั้น
//   3. Files ＋ > Script > ตั้งชื่อ cache > วางไฟล์นี้ทั้งไฟล์ > Save
//   4. เลือกฟังก์ชัน testWeatherCache > Run แล้วดู Execution log ต้องขึ้น "ครั้งที่สอง ... ตอบจากแคช"
//   5. Deploy > Manage deployments > ✏️ > Version: New version > Deploy (ลิงก์ /exec เดิมใช้ต่อได้)
//      ไม่ทำข้อนี้ เว็บแอปจะยังรันเวอร์ชันเดิมที่ไม่มีแคช
//   ยกเลิก: ลบไฟล์ cache แล้วเปลี่ยนชื่อ doGetUncached_ กลับเป็น doGet แล้ว Deploy เวอร์ชันใหม่
//
// แคช: เก็บเฉพาะคำตอบที่มี WeatherForecasts ไว้จนหมดชั่วโมงนั้น (พยากรณ์รายชั่วโมงไม่เปลี่ยนระหว่างชั่วโมง)
//   ชั่วโมงใหม่ใช้คีย์ใหม่ ผู้ใช้จึงได้พยากรณ์ของชั่วโมงปัจจุบันเสมอ คำตอบผิดพลาดไม่เก็บ ครั้งหน้าถาม TMD ใหม่
// ==========================================

var WEATHER_CACHE_MIN_SECONDS = 60;     // ใกล้หมดชั่วโมง: เก็บอย่างน้อยเท่านี้
var WEATHER_CACHE_MAX_CHARS = 90000;    // CacheService เก็บได้ราว 100 KB ต่อค่า
var weatherCacheLastHit_ = null;        // ผลของ doGet ครั้งล่าสุด (true = ตอบจากแคช) ให้ testWeatherCache ตรวจ

function doGet(e) {
  if (typeof doGetUncached_ !== 'function') {
    throw new Error('ยังไม่ได้เปลี่ยนชื่อ doGet ในโค้ดเดิมเป็น doGetUncached_ (ดูวิธีติดตั้งในไฟล์ cache)');
  }
  var key = weatherCacheKey_(e);
  var cache = null;
  if (key) {
    try { cache = CacheService.getScriptCache(); } catch (err) { /* ไม่มีแคช: ถาม TMD ตามเดิม */ }
  }
  if (cache) {
    var hit = null;
    try { hit = cache.get(key); } catch (err) { console.warn('อ่านแคชไม่สำเร็จ: ' + err); }
    if (hit) {
      weatherCacheLastHit_ = true;
      return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    }
  }

  weatherCacheLastHit_ = false;
  var out = doGetUncached_(e);
  if (cache && out && typeof out.getContent === 'function') {
    try {
      var text = out.getContent();
      if (isWeatherAnswer_(text)) cache.put(key, text, weatherCacheSeconds_());
    } catch (err) {
      console.warn('เก็บแคชไม่สำเร็จ: ' + err);
    }
  }
  return out;
}

// คีย์ = ชั่วโมง + พารามิเตอร์ทั้งหมดเรียงตามชื่อ (lat/lon ปัดเป็นทศนิยม 4 ตำแหน่ง ราว 11 ม.)
// ไม่มีพารามิเตอร์ หรือคีย์ยาวเกินที่ CacheService รับ (250 ตัวอักษร): ไม่ใช้แคช
function weatherCacheKey_(e) {
  var p = (e && e.parameter) || {};
  var names = Object.keys(p).sort();
  if (!names.length) return null;
  var parts = names.map(function (n) {
    var v = String(p[n]).trim();
    if ((n === 'lat' || n === 'lon') && v !== '' && isFinite(Number(v))) v = Number(v).toFixed(4);
    return n + '=' + v;
  });
  // เวลาไทย (UTC+7) เปลี่ยนชั่วโมงพร้อม UTC จึงนับชั่วโมงจากเวลา UTC ได้ตรง
  var key = 'tmd:' + Math.floor(Date.now() / 3600000) + ':' + parts.join('&');
  return key.length <= 250 ? key : null;
}

// เก็บถึงต้นชั่วโมงถัดไป
function weatherCacheSeconds_() {
  var left = 3600 - Math.floor(Date.now() / 1000) % 3600;
  return Math.max(WEATHER_CACHE_MIN_SECONDS, left);
}

// คำตอบพยากรณ์ที่ใช้ได้: { WeatherForecasts: [ { forecasts: [ ... ] } ] }
function isWeatherAnswer_(text) {
  if (typeof text !== 'string' || !text || text.length > WEATHER_CACHE_MAX_CHARS) return false;
  try {
    var d = JSON.parse(text);
    var w = d && Array.isArray(d.WeatherForecasts) ? d.WeatherForecasts[0] : null;
    return !!(w && Array.isArray(w.forecasts) && w.forecasts.length);
  } catch (err) {
    return false;
  }
}

// กด Run หลังติดตั้ง: ถามพิกัดเดียวกันสองครั้ง ครั้งที่สองต้องตอบจากแคช (ใช้คำขอ TMD 1 ครั้ง)
function testWeatherCache() {
  var e = { parameter: { lat: '14.9799', lon: '102.0978' } }; // จ.นครราชสีมา
  var key = weatherCacheKey_(e);
  CacheService.getScriptCache().remove(key);

  weatherCacheLastHit_ = null;
  var t0 = Date.now();
  var first = doGet(e).getContent();
  var t1 = Date.now();
  if (weatherCacheLastHit_ === null) {
    throw new Error('doGet ที่ทำงานอยู่ไม่ใช่ของไฟล์ cache: ตรวจว่าเปลี่ยนชื่อ doGet ในโค้ดเดิมเป็น doGetUncached_ แล้ว');
  }
  if (!isWeatherAnswer_(first)) {
    console.warn('ครั้งแรก ' + (t1 - t0) + ' ms: TMD ไม่ได้ตอบพยากรณ์ จึงไม่เก็บแคช คำตอบ: ' + String(first).slice(0, 300));
    return;
  }
  var second = doGet(e).getContent();
  var t2 = Date.now();
  console.log('ครั้งแรก ถาม TMD ' + (t1 - t0) + ' ms · ครั้งที่สอง ' + (t2 - t1) + ' ms ' +
    (weatherCacheLastHit_ ? 'ตอบจากแคช' : 'ไม่ได้ตอบจากแคช (ตรวจ log ว่าเก็บแคชไม่สำเร็จหรือไม่)') +
    ' · เก็บถึงต้นชั่วโมงถัดไป (' + weatherCacheSeconds_() + ' วินาที)');
  if (weatherCacheLastHit_ && second !== first) console.warn('คำตอบจากแคชไม่ตรงกับครั้งแรก');
}
