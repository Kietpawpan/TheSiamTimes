/**
 * MAPS11 Backend: ระบบส่วนกลางของจุดความร้อน (Web App ที่ลิงก์ลงท้ายด้วย ...qosbxaUf/exec)
 * ดึงจุดความร้อน NASA FIRMS (VIIRS: NOAA-20 และ NOAA-21) ทั้งประเทศ → ระบุจังหวัด → เก็บลงชีต → ส่งให้หน้าเว็บ
 *
 * ผู้ใช้ข้อมูลชุดนี้: fireRadar.html, hotspotRadar.html, App Hotspot Radar / Fire Radar (iPhone, iPad)
 * และ landfill-fire-line-alert.gs (แจ้งเตือน LINE) ทั้งหมดอ่านชีต Hotspot_Map ชุดเดียวกันผ่าน ?action=hotspots
 *
 *   GET ?action=hotspots         จุดความร้อน 24 ชม. ล่าสุด { counts, points, updated }
 *   GET ?action=force_sync_nasa  ดึงจาก NASA ทันที (ปุ่ม "อัปเดตดาวเทียมเดี๋ยวนี้" ใน fireRadar)
 *                                ถ้าเพิ่งซิงก์ไม่ถึง 10 นาที จะข้ามไม่ดึงซ้ำ
 *   GET ?action=pm25             PM2.5 ทุกสถานีของ Air4Thai (โค้ดอยู่ในไฟล์ maps11-pm25.gs)
 * ทริกเกอร์อัตโนมัติ: scheduledSync ทุก 30 นาที
 *
 * โปรเจกต์ Apps Script นี้มี 2 ไฟล์ วางคู่กัน: maps11-backend.gs (ไฟล์นี้) และ maps11-pm25.gs
 *
 * ==================== Script properties ====================
 * Project Settings (รูปเฟือง) > Script properties
 *   NASA_API_KEY      MAP_KEY ของ NASA FIRMS
 *   HOTSPOT_SHEET_ID  รหัส Google Sheet ที่มีชีต Hotspot_Map
 *   BOUNDARY_FILE_ID  รหัสไฟล์ GeoJSON ขอบเขต 77 จังหวัด (ชื่ออังกฤษ) ใน Google Drive
 *                     (repo นี้เป็นสาธารณะ จึงไม่ใส่รหัสไฟล์ไว้ในโค้ด เดิมเป็นค่าคงที่ BOUNDARY_FILE_ID ในโค้ด)
 * สคริปต์ตั้งเอง: LAST_SYNC (เวลาซิงก์สำเร็จล่าสุด ส่งให้หน้าเว็บเป็นค่า updated)
 *
 * ==================== วิธีติดตั้ง / แก้โค้ด ====================
 *   1. ใส่ Script properties ข้างต้นให้ครบ (โดยเฉพาะ BOUNDARY_FILE_ID ถ้ายังไม่มี)
 *   2. วางโค้ดไฟล์นี้แทนไฟล์เดิมทั้งไฟล์ > Save (ทริกเกอร์ใช้โค้ดที่ Save ล่าสุดทันที)
 *   3. Deploy > Manage deployments > แก้ (รูปดินสอ) > Version: New version > Deploy
 *      (ลิงก์ /exec ใช้โค้ดตาม version ที่ deploy ต้องสร้าง New version ทุกครั้ง URL จะคงเดิม)
 *   4. โปรเจกต์ใหม่เท่านั้น: Run setupTrigger ครั้งเดียว แล้ว Deploy > New deployment > Web app
 *      Execute as: Me · Who has access: Anyone
 *   ตรวจหลังแก้: Run scheduledSync แล้วดู Execution log ว่า "บันทึกลงชีตแล้ว ... จุด"
 *   และเปิด <ลิงก์ /exec>?action=hotspots ต้องได้ JSON ที่มี "points": [...]
 *
 * ==================== สิ่งที่เปลี่ยนจากโค้ดที่ใช้อยู่ (3 ธ.ค. 2569) ====================
 *   - ดาวเทียมดวงหนึ่งดึงไม่สำเร็จ: คงจุดเดิมของดวงนั้นที่ยังอยู่ใน 24 ชม. ไว้
 *     (เดิมล้างชีตแล้วเขียนเฉพาะดวงที่สำเร็จ จุดของดวงที่ล้มเหลวหายจากทุกหน้า ทั้งที่เวลาอัปเดตขึ้นว่าเพิ่งซิงก์)
 *   - เขียนทับชีตก่อนแล้วค่อยล้างแถวที่เกิน แทนการล้างทั้งชีตก่อนเขียน (หน้าเว็บที่อ่านตรงจังหวะนั้นอาจได้ 0 จุด)
 *   - รหัสไฟล์ GeoJSON ย้ายไปไว้ใน Script property BOUNDARY_FILE_ID
 */

// ---------- 1. ค่าตั้งต้น ----------
var HOTSPOT_SHEET_NAME = 'Hotspot_Map';
var THAI_BBOX          = '97.0,5.0,106.0,21.0';               // west,south,east,north
var SOURCES            = ['VIIRS_NOAA20_NRT', 'VIIRS_NOAA21_NRT'];
// ค่าคอลัมน์ satellite ที่ NASA FIRMS ใช้กับแต่ละแหล่งข้อมูล (คอลัมน์ G ของชีต Hotspot_Map)
var SOURCE_SATS = {
  VIIRS_NOAA20_NRT: ['N20', 'J1'],
  VIIRS_NOAA21_NRT: ['N21', 'J2'],
  VIIRS_SNPP_NRT:   ['N', 'NPP', 'SNPP']
};
var DAY_RANGE          = 2;   // ขอข้อมูลย้อนหลังจาก NASA (วัน)
var HOURS_BACK         = 24;  // เก็บเฉพาะจุดใน 24 ชม. ล่าสุด
var SYNC_EVERY_MINUTES = 30;  // ความถี่ของ trigger อัตโนมัติ

// ชื่อจังหวัดอังกฤษ (ตัดช่องว่าง/อักขระพิเศษ ตัวพิมพ์เล็ก) → ชื่อไทย
var EN_TH = {
  bangkok:'กรุงเทพมหานคร', bangkokmetropolis:'กรุงเทพมหานคร', krungthepmahanakhon:'กรุงเทพมหานคร',
  krabi:'กระบี่', kanchanaburi:'กาญจนบุรี', kalasin:'กาฬสินธุ์', kamphaengphet:'กำแพงเพชร',
  khonkaen:'ขอนแก่น', chanthaburi:'จันทบุรี', chachoengsao:'ฉะเชิงเทรา', chonburi:'ชลบุรี',
  chainat:'ชัยนาท', chaiyaphum:'ชัยภูมิ', chumphon:'ชุมพร', chiangrai:'เชียงราย', chiangmai:'เชียงใหม่',
  trang:'ตรัง', trat:'ตราด', tak:'ตาก', nakhonnayok:'นครนายก', nakhonpathom:'นครปฐม',
  nakhonphanom:'นครพนม', nakhonratchasima:'นครราชสีมา', korat:'นครราชสีมา',
  nakhonsithammarat:'นครศรีธรรมราช', nakhonsawan:'นครสวรรค์', nonthaburi:'นนทบุรี',
  narathiwat:'นราธิวาส', nan:'น่าน', buengkan:'บึงกาฬ', bungkan:'บึงกาฬ', buriram:'บุรีรัมย์',
  pathumthani:'ปทุมธานี', prachuapkhirikhan:'ประจวบคีรีขันธ์', prachinburi:'ปราจีนบุรี',
  pattani:'ปัตตานี', phranakhonsiayutthaya:'พระนครศรีอยุธยา', ayutthaya:'พระนครศรีอยุธยา',
  phayao:'พะเยา', phangnga:'พังงา', phatthalung:'พัทลุง', phichit:'พิจิตร', phitsanulok:'พิษณุโลก',
  phetchaburi:'เพชรบุรี', phetchabun:'เพชรบูรณ์', phrae:'แพร่', phuket:'ภูเก็ต',
  mahasarakham:'มหาสารคาม', mukdahan:'มุกดาหาร', maehongson:'แม่ฮ่องสอน', yasothon:'ยโสธร',
  yala:'ยะลา', roiet:'ร้อยเอ็ด', ranong:'ระนอง', rayong:'ระยอง', ratchaburi:'ราชบุรี',
  lopburi:'ลพบุรี', lampang:'ลำปาง', lamphun:'ลำพูน', loei:'เลย', sisaket:'ศรีสะเกษ',
  sakonnakhon:'สกลนคร', songkhla:'สงขลา', satun:'สตูล', samutprakan:'สมุทรปราการ',
  samutprakarn:'สมุทรปราการ', samutsongkhram:'สมุทรสงคราม', samutsakhon:'สมุทรสาคร',
  sakaeo:'สระแก้ว', saraburi:'สระบุรี', singburi:'สิงห์บุรี', sukhothai:'สุโขทัย',
  suphanburi:'สุพรรณบุรี', suratthani:'สุราษฎร์ธานี', surin:'สุรินทร์', nongkhai:'หนองคาย',
  nongbualamphu:'หนองบัวลำภู', angthong:'อ่างทอง', amnatcharoen:'อำนาจเจริญ',
  udonthani:'อุดรธานี', uttaradit:'อุตรดิตถ์', uthaithani:'อุทัยธานี', ubonratchathani:'อุบลราชธานี'
};


// ---------- 2. ฟังก์ชันหลัก: ดึง NASA และบันทึกลงชีต ----------
function fetchAndCacheNasaHotspots() {
  var props = PropertiesService.getScriptProperties();
  var nasaApiKey = props.getProperty('NASA_API_KEY');
  var sheetId = props.getProperty('HOTSPOT_SHEET_ID');
  if (!nasaApiKey) throw new Error('Missing NASA_API_KEY');
  if (!sheetId) throw new Error('Missing HOTSPOT_SHEET_ID');

  var boundaries = loadBoundaries();
  if (boundaries.length === 0) {
    throw new Error('จับคู่ขอบเขตจังหวัดไม่ได้เลย ตรวจสอบไฟล์ GeoJSON (ไม่ล้างข้อมูลเดิม)');
  }

  var rows = [['Lat', 'Lon', 'Province', 'Date', 'Time', 'Confidence', 'Satellite']];
  var cutoff = Date.now() - HOURS_BACK * 60 * 60 * 1000;
  var failed = [];     // ข้อความผิดพลาด
  var failedSrc = [];  // ชื่อแหล่งข้อมูลที่ดึงไม่สำเร็จ
  var stats = {};

  SOURCES.forEach(function (src) {
    var url = 'https://firms.modaps.eosdis.nasa.gov/api/area/csv/' + nasaApiKey + '/' + src + '/' + THAI_BBOX + '/' + DAY_RANGE;

    var res;
    try {
      res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    } catch (err) {
      failed.push(src + ': ' + err);
      failedSrc.push(src);
      return;
    }

    // NASA ตอบ 200 แม้ key ผิด/เกินโควตา จึงต้องเช็คว่าขึ้นต้นด้วย header จริง
    var text = res.getContentText().trim();
    if (res.getResponseCode() !== 200 || text.indexOf('latitude') !== 0) {
      failed.push(src + ': HTTP ' + res.getResponseCode() + ' ' + text.slice(0, 150));
      failedSrc.push(src);
      return;
    }

    var lines = text.split(/\r?\n/);
    var h = lines[0].split(',');
    var iLat = h.indexOf('latitude'), iLon = h.indexOf('longitude');
    var iDate = h.indexOf('acq_date'), iTime = h.indexOf('acq_time');
    var iConf = h.indexOf('confidence'), iSat = h.indexOf('satellite');
    var kept = 0;

    for (var j = 1; j < lines.length; j++) {
      var v = lines[j].split(',');
      if (v.length < h.length) continue;

      var lat = parseFloat(v[iLat]);
      var lon = parseFloat(v[iLon]);
      if (isNaN(lat) || isNaN(lon)) continue;

      var dateStr = v[iDate];
      var d = dateStr.split('-');
      var tStr = ('0000' + v[iTime]).slice(-4);
      var acqT = Date.UTC(+d[0], +d[1] - 1, +d[2], +tStr.substring(0, 2), +tStr.substring(2, 4));
      if (isNaN(acqT) || acqT < cutoff) continue;

      var prov = findProvince(lon, lat, boundaries);
      if (!prov) continue;

      rows.push([lat, lon, prov, "'" + dateStr, "'" + tStr, v[iConf], v[iSat]]);
      kept++;
    }
    stats[src] = 'ดิบ ' + (lines.length - 1) + ' จุด / ในไทย 24 ชม. ' + kept + ' จุด';
  });

  console.log('ผลการดึงข้อมูล: ' + JSON.stringify(stats));
  if (failed.length) console.error('แหล่งที่ล้มเหลว: ' + failed.join(' | '));

  // ถ้าล้มเหลวทุกดวง ห้ามแตะชีต เพื่อคงข้อมูลชุดล่าสุดไว้
  if (failedSrc.length === SOURCES.length) {
    throw new Error('ดึงข้อมูล NASA ไม่สำเร็จทุกดวง (ไม่ล้างข้อมูลเดิม): ' + failed.join(' | '));
  }

  var ss = SpreadsheetApp.openById(sheetId);
  var sheet = ss.getSheetByName(HOTSPOT_SHEET_NAME) || ss.insertSheet(HOTSPOT_SHEET_NAME);

  // บางดวงล้มเหลว: คงจุดเดิมของดวงนั้น (ที่ยังอยู่ใน 24 ชม.) ไว้
  // เดิมล้างชีตแล้วเขียนเฉพาะดวงที่สำเร็จ จุดของดวงที่ล้มเหลวจึงหายจากทุกหน้าจนกว่าจะซิงก์รอบหน้าสำเร็จ
  // ทั้งที่เวลาอัปเดตขึ้นว่าเพิ่งซิงก์
  if (failedSrc.length) {
    var carried = carryOverRows_(ss, sheet, failedSrc, cutoff);
    rows = rows.concat(carried);
    stats.carriedOver = 'คงจุดเดิมของ ' + failedSrc.join(', ') + ' ' + carried.length + ' จุด';
    console.warn(stats.carriedOver);
  }

  // เขียนทับก่อนแล้วค่อยล้างแถวที่เกิน (เดิมล้างทั้งชีตก่อนเขียน หน้าเว็บที่อ่านตรงจังหวะนั้นอาจได้ 0 จุด)
  sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  var extra = sheet.getLastRow() - rows.length;
  if (extra > 0) sheet.getRange(rows.length + 1, 1, extra, Math.max(sheet.getLastColumn(), rows[0].length)).clearContent();
  SpreadsheetApp.flush();

  props.setProperty('LAST_SYNC', new Date().toISOString());
  console.log('บันทึกลงชีตแล้ว ' + (rows.length - 1) + ' จุด');

  return { total: rows.length - 1, stats: stats, failed: failed };
}

// อ่านแถวเดิมในชีตของดาวเทียมที่ดึงไม่สำเร็จ ที่ยังอยู่ในช่วง HOURS_BACK
function carryOverRows_(ss, sheet, failedSrc, cutoff) {
  var keep = {};
  failedSrc.forEach(function (src) {
    (SOURCE_SATS[src] || []).forEach(function (code) { keep[code] = true; });
  });
  var out = [];
  if (sheet.getLastRow() < 2) return out;

  var tz = ss.getSpreadsheetTimeZone();
  sheet.getRange(2, 1, sheet.getLastRow() - 1, 7).getValues().forEach(function (r) {
    if (!r[2] || !keep[String(r[6]).trim().toUpperCase()]) return;
    var ds = (r[3] instanceof Date) ? Utilities.formatDate(r[3], tz, 'yyyy-MM-dd') : String(r[3]);
    var ts = ('0000' + r[4]).slice(-4);
    var d = ds.split('-');
    var at = Date.UTC(+d[0], +d[1] - 1, +d[2], +ts.substring(0, 2), +ts.substring(2, 4));
    if (!isNaN(at) && at >= cutoff) out.push([r[0], r[1], r[2], "'" + ds, "'" + ts, r[5], r[6]]);
  });
  return out;
}


// ---------- 3. ส่งข้อมูลให้หน้าเว็บ ----------
function getCachedHotspots() {
  var props = PropertiesService.getScriptProperties();
  var sheetId = props.getProperty('HOTSPOT_SHEET_ID');
  var points = [];
  var counts = {};

  if (sheetId) {
    var ss = SpreadsheetApp.openById(sheetId);
    var tz = ss.getSpreadsheetTimeZone();
    var sheet = ss.getSheetByName(HOTSPOT_SHEET_NAME);

    if (sheet && sheet.getLastRow() > 1) {
      var data = sheet.getDataRange().getValues();
      for (var i = 1; i < data.length; i++) {
        var prov = data[i][2];
        if (!prov) continue;

        // กันกรณีชีตแปลงวันที่เป็น Date object
        var dateVal = data[i][3];
        var dateStr = (dateVal instanceof Date) ? Utilities.formatDate(dateVal, tz, 'yyyy-MM-dd') : String(dateVal);

        counts[prov] = (counts[prov] || 0) + 1;
        points.push({
          lat: data[i][0],
          lon: data[i][1],
          prov: prov,
          date: dateStr,
          time: String(data[i][4]).padStart(4, '0'),
          confidence: data[i][5],
          satellite: data[i][6]
        });
      }
    }
  }

  return jsonOut({
    counts: counts,
    points: points,
    updated: props.getProperty('LAST_SYNC') || null
  });
}


// ---------- 4. ฟังก์ชันช่วยด้านพื้นที่ ----------
function loadBoundaries() {
  var fileId = PropertiesService.getScriptProperties().getProperty('BOUNDARY_FILE_ID');
  if (!fileId) throw new Error('ยังไม่ได้ตั้ง BOUNDARY_FILE_ID ใน Script properties (รหัสไฟล์ GeoJSON ขอบเขตจังหวัด)');
  var geojson = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString());
  var list = [];
  var unmatched = [];

  geojson.features.forEach(function (f) {
    if (!f.geometry || !/Polygon/.test(f.geometry.type)) return;
    var p = f.properties || {};
    var th = matchProvince(p);
    if (th) {
      list.push({ name: th, geometry: f.geometry, bbox: getBbox(f.geometry) });
    } else {
      unmatched.push(p.name || JSON.stringify(p).slice(0, 80));
    }
  });

  console.log('จับคู่ขอบเขตได้ ' + list.length + ' รายการ' +
    (unmatched.length ? ' | ไม่ตรง: ' + unmatched.join(', ') : ''));
  return list;
}

function matchProvince(p) {
  var raw = String(p['name:en'] || p.name_en || p.name || '').toLowerCase();
  var key = raw.replace(/[^a-z]/g, '').replace(/^changwat/, '').replace(/province$/, '');
  if (EN_TH[key]) return EN_TH[key];

  // สำรอง: กรณี properties มีชื่อไทยอยู่แล้ว
  var s = JSON.stringify(p);
  for (var k in EN_TH) {
    if (s.indexOf(EN_TH[k]) !== -1) return EN_TH[k];
  }
  return null;
}

function getBbox(geom) {
  var b = [180, 90, -180, -90];
  var polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  polys.forEach(function (poly) {
    poly[0].forEach(function (c) {
      if (c[0] < b[0]) b[0] = c[0];
      if (c[1] < b[1]) b[1] = c[1];
      if (c[0] > b[2]) b[2] = c[0];
      if (c[1] > b[3]) b[3] = c[1];
    });
  });
  return b;
}

function findProvince(lon, lat, boundaries) {
  for (var i = 0; i < boundaries.length; i++) {
    var bb = boundaries[i].bbox;
    if (lon < bb[0] || lon > bb[2] || lat < bb[1] || lat > bb[3]) continue;
    if (isPointInGeometry([lon, lat], boundaries[i].geometry)) return boundaries[i].name;
  }
  return '';
}

function isPointInGeometry(pt, geom) {
  if (geom.type === 'Polygon') return isPointInPolygon(pt, geom.coordinates);
  if (geom.type === 'MultiPolygon') return geom.coordinates.some(function (poly) { return isPointInPolygon(pt, poly); });
  return false;
}

// อยู่ในวงนอก และไม่อยู่ในรู (holes)
function isPointInPolygon(pt, rings) {
  if (!isPointInRing(pt, rings[0])) return false;
  for (var i = 1; i < rings.length; i++) {
    if (isPointInRing(pt, rings[i])) return false;
  }
  return true;
}

function isPointInRing(pt, ring) {
  var inside = false;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}


// ---------- 5. Web App ----------
function doGet(e) {
  var action = (e && e.parameter) ? e.parameter.action : null;

  if (action === 'hotspots') {
    return getCachedHotspots();
  }
  if (action === 'pm25') {
    return getPm25Stations(); // อยู่ในไฟล์ maps11-pm25.gs
  }
  if (action === 'force_sync_nasa') {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) {
      return jsonOut({ error: 'ระบบกำลังซิงก์ข้อมูลอยู่ กรุณารอสักครู่แล้วลองใหม่' });
    }
    try {
      // ข้อมูลเพิ่งซิงก์ไม่ถึง 10 นาที: ไม่ดึงจาก NASA ซ้ำ (กันการกดหรือเรียกลิงก์ถี่ ๆ)
      var last = Date.parse(PropertiesService.getScriptProperties().getProperty('LAST_SYNC') || '');
      var ageMin = isNaN(last) ? Infinity : Math.floor((Date.now() - last) / 60000);
      if (ageMin < 10) {
        return jsonOut({ success: true, skipped: true, minutesAgo: ageMin,
          message: 'ข้อมูลเพิ่งอัปเดตเมื่อ ' + ageMin + ' นาทีที่แล้ว' });
      }
      var r = fetchAndCacheNasaHotspots();
      return jsonOut({ success: true, total: r.total, stats: r.stats, failed: r.failed });
    } catch (err) {
      return jsonOut({ error: String(err && err.message ? err.message : err) });
    } finally {
      lock.releaseLock();
    }
  }

  return ContentService.createTextOutput('MAPS11 Backend is running').setMimeType(ContentService.MimeType.TEXT);
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}


// ---------- 6. ตั้งเวลาอัตโนมัติ ----------
// รัน setupTrigger() ครั้งเดียว เพื่อให้ซิงก์ทุก SYNC_EVERY_MINUTES นาที
function setupTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var fn = t.getHandlerFunction();
    if (fn === 'fetchAndCacheNasaHotspots' || fn === 'scheduledSync') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('scheduledSync').timeBased().everyMinutes(SYNC_EVERY_MINUTES).create();
  console.log('ตั้ง trigger ทุก ' + SYNC_EVERY_MINUTES + ' นาทีแล้ว');
}

function scheduledSync() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return; // มีรอบอื่นกำลังทำงานอยู่
  try {
    fetchAndCacheNasaHotspots();
  } finally {
    lock.releaseLock();
  }
}
