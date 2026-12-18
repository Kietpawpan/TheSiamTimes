// ==========================================
// เว็บแอป Sheet สถานที่กำจัดขยะ (Google Apps Script ผูกกับไฟล์ Google Sheet)
// ส่งแถวของหน้าชีตเป็น JSON: [{ "ชื่อคอลัมน์": "ค่า", ... }, ...] เฉพาะแถวที่มีละติจูดและลองจิจูด
//
// ผู้ใช้ (ลิงก์ลงท้าย ...GWKZ/exec):
//   apps-script/maps11-backend.gs            รอบละครั้งตอนซิงก์ เพื่อเผยแพร่สำเนา landfill-sheet.json
//                                            ขึ้น GitHub Pages ให้ hotspotRadar, fireRadar และการแจ้งเตือน LINE อ่าน
//   hotspotRadar.html, fireRadar.html,       เฉพาะเมื่อโหลดสำเนาบน GitHub Pages ไม่ได้
//   apps-script/landfill-fire-line-alert.gs
//
// GET (ไม่มีพารามิเตอร์)   หน้าชีต DEFAULT_SHEET
// GET ?sheet=ชื่อหน้าชีต     เฉพาะหน้าชีตที่อยู่ใน PUBLIC_SHEETS ชื่ออื่นจะตอบ {"error": "ไม่เปิดให้อ่านหน้าชีต: ..."}
//   ลิงก์นี้เปิดให้ทุกคนเรียกได้ จึงต้องไม่ส่งหน้าชีตที่ไม่ได้ตั้งใจเผยแพร่ (เช่น หน้าที่มีชื่อหรือเบอร์โทรผู้ติดต่อ)
//   จะเปิดหน้าชีตใหม่ เช่น ปีถัดไป ให้เพิ่มชื่อใน PUBLIC_SHEETS หรือเปลี่ยน DEFAULT_SHEET
//
// แคช: คำตอบของแต่ละหน้าชีตเก็บใน CacheService CACHE_SECONDS วินาที ระหว่างนั้นไม่อ่านชีตซ้ำ
//   ไม่ว่าจะมีคนเรียกกี่ครั้ง ถ้ามีคนพิมพ์แก้ในชีต onEdit จะล้างแคชของหน้านั้นทันที
//   การเปลี่ยนแปลงที่ onEdit มองไม่เห็น เช่น ลบหรือแทรกแถว หรือสูตรคำนวณใหม่
//   จะเห็นภายใน CACHE_SECONDS
//
// อัปเดตโค้ด: เปิด Google Sheet > ส่วนขยาย > Apps Script > วางไฟล์นี้ทับโค้ดเดิม > บันทึก
//   > Deploy > Manage deployments > ✏️ > Version: New version > Deploy (ลิงก์ /exec เดิมใช้ต่อได้)
//   ถ้าโปรเจกต์มีฟังก์ชัน onEdit อยู่แล้วในไฟล์อื่น ให้ย้ายบรรทัดในฟังก์ชัน onEdit ด้านล่างไปรวมไว้ในฟังก์ชันเดิม
//   เพราะ Apps Script ใช้ onEdit ได้ตัวเดียว
// ==========================================

var DEFAULT_SHEET = '2568';
var PUBLIC_SHEETS = [DEFAULT_SHEET]; // หน้าชีตที่คนนอกอ่านได้ทาง ?sheet= (ทุกหน้าในรายการนี้เป็นข้อมูลสาธารณะ)
var CACHE_SECONDS = 600;     // 10 นาที
var CHUNK_CHARS = 30000;     // CacheService เก็บได้ราว 100KB ต่อค่า อักษรไทยใช้ 3 ไบต์ จึงแบ่งก้อนละ 30,000 ตัวอักษร
var MAX_NAME_CHARS = 100;    // ชื่อหน้าชีตยาวกว่านี้ไม่ใช้แคช (คีย์ของแคชยาวได้ไม่เกิน 250 ตัวอักษร)

function doGet(e) {
  var sheetName = DEFAULT_SHEET;
  if (e && e.parameter && e.parameter.sheet) {
    sheetName = e.parameter.sheet;
  }
  if (PUBLIC_SHEETS.indexOf(sheetName) === -1) {
    return json_(JSON.stringify({ "error": "ไม่เปิดให้อ่านหน้าชีต: " + String(sheetName).slice(0, MAX_NAME_CHARS) }));
  }

  var cache = null;
  try { cache = CacheService.getScriptCache(); } catch (err) { /* ไม่มีแคช: อ่านชีตตรง */ }
  var key = cacheKey_(sheetName);

  if (cache && key) {
    var hit = readCache_(cache, key);
    if (hit !== null) return json_(hit);
  }

  var result = readSheet_(sheetName);
  if (result.ok && cache && key) {
    try { writeCache_(cache, key, result.body); } catch (err) { console.warn('เก็บแคชไม่สำเร็จ: ' + err); }
  }
  return json_(result.body);
}

// อ่านหน้าชีตเป็น JSON (ตรรกะเดิมของเว็บแอป) ok = false เมื่อไม่พบหน้าชีต และจะไม่เก็บคำตอบนั้นในแคช
function readSheet_(sheetName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    return { ok: false, body: JSON.stringify({ "error": "ไม่พบหน้าชีต: " + sheetName }) };
  }

  var data = sheet.getDataRange().getDisplayValues();
  var headers = data[0];
  var jsonData = [];

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var record = {};
    for (var j = 0; j < headers.length; j++) {
      record[headers[j]] = row[j];
    }
    if (record["ละติจูด"] !== "" && record["ลองจิจูด"] !== "") {
      jsonData.push(record);
    }
  }

  return { ok: true, body: JSON.stringify(jsonData) };
}

// ---------- แคช ----------
// คีย์หลักเก็บ {v: รหัสชุด, n: จำนวนก้อน} ส่วนเนื้อหาอยู่ในคีย์ "<คีย์หลัก>:<รหัสชุด>:<ลำดับ>"
// เขียนคีย์หลักเป็นอย่างสุดท้าย ผู้อ่านจึงไม่มีทางได้ชุดที่เขียนไม่ครบ

function cacheKey_(sheetName) {
  var name = String(sheetName);
  return name.length <= MAX_NAME_CHARS ? 'landfill:' + name : null;
}

function readCache_(cache, key) {
  try {
    var metaText = cache.get(key);
    if (!metaText) return null;
    var meta = JSON.parse(metaText);
    var keys = [];
    for (var i = 0; i < meta.n; i++) keys.push(key + ':' + meta.v + ':' + i);
    var parts = cache.getAll(keys);
    var out = [];
    for (var k = 0; k < keys.length; k++) {
      if (typeof parts[keys[k]] !== 'string') return null; // ก้อนใดหายไป: อ่านชีตใหม่
      out.push(parts[keys[k]]);
    }
    return out.join('');
  } catch (err) {
    console.warn('อ่านแคชไม่สำเร็จ: ' + err);
    return null;
  }
}

function writeCache_(cache, key, body) {
  var v = Utilities.getUuid().slice(0, 8);
  var chunks = {};
  var n = 0;
  for (var i = 0; i < body.length || n === 0; i += CHUNK_CHARS) {
    chunks[key + ':' + v + ':' + n] = body.slice(i, i + CHUNK_CHARS);
    n++;
  }
  cache.putAll(chunks, CACHE_SECONDS);
  cache.put(key, JSON.stringify({ v: v, n: n }), CACHE_SECONDS); // ชี้ไปชุดใหม่หลังเก็บครบทุกก้อนแล้ว
}

// ทริกเกอร์อย่างง่าย: ทำงานเองทุกครั้งที่มีคนพิมพ์แก้ในชีต ไม่ต้องตั้งค่า
// ล้างแคชของหน้าที่ถูกแก้ ผู้เรียกครั้งถัดไปจึงได้ข้อมูลใหม่ทันที (ก้อนเนื้อหาเดิมจะหมดอายุเอง)
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    var key = cacheKey_(e.range.getSheet().getName());
    if (key) CacheService.getScriptCache().remove(key);
  } catch (err) {
    // ล้างไม่ได้: ข้อมูลใหม่จะขึ้นเมื่อแคชหมดอายุ (CACHE_SECONDS)
  }
}

// กด Run เพื่อล้างแคชเองหลังแก้ชีตแบบที่ onEdit มองไม่เห็น เช่น ลบแถว
function clearCacheNow() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var keys = ss.getSheets().map(function (s) { return cacheKey_(s.getName()); }).filter(Boolean);
  CacheService.getScriptCache().removeAll(keys);
  console.log('ล้างแคชแล้ว: ' + keys.join(', '));
}

function json_(s) {
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}
