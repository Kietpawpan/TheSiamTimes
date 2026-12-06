// ==========================================
// MAPS11 Backend (Google Apps Script)
// ดึงจุดความร้อน NASA FIRMS (VIIRS NOAA-20, NOAA-21) ทั้งประเทศ → ระบุจังหวัด → เก็บลงชีต → ส่งให้หน้าเว็บ
//
// ผู้ใช้: hotspotRadar.html และ fireRadar.html อ่านไฟล์ที่สคริปต์นี้เผยแพร่ขึ้น GitHub Pages (ข้อ 7)
//   และเรียก Web App นี้ (ลิงก์ลงท้าย ...qosbxaUf/exec) เฉพาะเมื่อไฟล์ใช้ไม่ได้ ส่วน fireRadar เรียกตรงเมื่อเปิดชั้น PM2.5
//   apps-script/landfill-fire-line-alert.gs อ่านไฟล์เดียวกัน เรียก Web App เมื่อไฟล์ใช้ไม่ได้หรือเก่า และสั่ง force_sync_nasa เมื่อข้อมูลค้าง
//
// GET ?action=hotspots         จุดความร้อน 24 ชม. { counts, points, updated } ตอบจากแคช (ดูข้อ 3)
// GET ?action=pm25             PM2.5 ทุกสถานี Air4Thai (ฟังก์ชัน getPm25Stations อยู่ในไฟล์ PM2.5 อีกไฟล์ของโปรเจกต์นี้)
// GET ?action=force_sync_nasa  ซิงก์ NASA ทันที (เว้นอย่างน้อย 10 นาที)
// ทริกเกอร์: scheduledSync ทุก SYNC_EVERY_MINUTES นาที (ตั้งด้วย setupTrigger)
//
// Script properties: NASA_API_KEY, HOTSPOT_SHEET_ID (LAST_SYNC สคริปต์เขียนเอง)
//   และ GITHUB_TOKEN, GITHUB_REPO สำหรับเผยแพร่ไฟล์ให้ hotspotRadar (ดูข้อ 7)
//
// อัปเดตโค้ด: วางไฟล์นี้ทับไฟล์หลักของโปรเจกต์ (ไม่ต้องแตะไฟล์ PM2.5) > Save
//   > Deploy > Manage deployments > ✏️ > Version: New version > Deploy (ลิงก์ /exec เดิมใช้ต่อได้)
// ==========================================

// ---------- 1. ค่าตั้งต้น ----------
var HOTSPOT_SHEET_NAME = 'Hotspot_Map';
var BOUNDARY_FILE_ID   = '1AGXM9PAFLH-J9GiV0RM0nYvqIC-u9JdR'; // GeoJSON ขอบเขต 77 จังหวัด (ชื่ออังกฤษ)
var THAI_BBOX          = '97.0,5.0,106.0,21.0';               // west,south,east,north
var SOURCES            = ['VIIRS_NOAA20_NRT', 'VIIRS_NOAA21_NRT'];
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
// ค่าคอลัมน์ satellite ที่ NASA FIRMS ใช้กับแต่ละแหล่งข้อมูล (คอลัมน์ G ของชีต Hotspot_Map)
// ใช้คงจุดเดิมของดาวเทียมที่ดึงไม่สำเร็จในรอบนั้น
var SOURCE_SATS = {
  VIIRS_NOAA20_NRT: ['N20', 'J1'],
  VIIRS_NOAA21_NRT: ['N21', 'J2'],
  VIIRS_SNPP_NRT:   ['N', 'NPP', 'SNPP']
};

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
      failed.push(src + ': ' + String(err).split(nasaApiKey).join('***'));
      failedSrc.push(src);
      return;
    }

    // NASA ตอบ 200 แม้ key ผิด/เกินโควตา จึงต้องเช็คว่าขึ้นต้นด้วย header จริง
    var text = res.getContentText().trim();
    if (res.getResponseCode() !== 200 || text.indexOf('latitude') !== 0) {
      failed.push(src + ': HTTP ' + res.getResponseCode() + ' ' + text.slice(0, 150).split(nasaApiKey).join('***'));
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

  // เตรียมคำตอบของ ?action=hotspots ชุดใหม่ไว้ในแคช ผู้ใช้คนถัดไปจึงได้ข้อมูลใหม่ทันทีโดยไม่ต้องเปิดชีต
  var body = null;
  try {
    body = rebuildHotspotCache_();
  } catch (err) {
    console.error('สร้างแคชจุดความร้อนไม่สำเร็จ (คำขอถัดไปจะอ่านจากชีตแทน): ' + err);
  }

  // เผยแพร่เป็นไฟล์บนเว็บ (ข้อ 7) ไม่สำเร็จก็ไม่กระทบข้อมูลในชีตและแคช
  var result = { total: rows.length - 1, stats: stats, failed: failed };
  try {
    if (body === null) throw new Error('ไม่มีข้อมูลจุดความร้อนให้เผยแพร่');
    publishFeed_(body);
  } catch (err) {
    result.publishError = String(err && err.message ? err.message : err);
    console.error('เผยแพร่ไฟล์จุดความร้อนขึ้น GitHub ไม่สำเร็จ: ' + result.publishError);
  }
  return result;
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
// ?action=hotspots ถูกเรียกบ่อยมาก: hotspotRadar ถามทุก 10 นาทีต่อเครื่องที่เปิดจออยู่ และสคริปต์แจ้งไฟบ่อขยะถามทุก 10 นาที
// แต่ข้อมูลเปลี่ยนเฉพาะตอนซิงก์ เดิมทุกคำขอเปิดชีตอ่านทั้งชีต (ช้า กินช่องรันพร้อมกันที่บัญชีมีแค่ 30 ช่อง)
// และอ่าน Script properties 2 ครั้ง (โควต้าอ่าน/เขียน Properties ต่อวันของบัญชีมีจำกัด ใช้ร่วมกับทุกสคริปต์
// ถ้าหมด การซิงก์ NASA ก็หยุดด้วย เพราะต้องอ่าน NASA_API_KEY)
// ตอนนี้สร้างคำตอบครั้งเดียวหลังซิงก์แล้วเก็บใน CacheService คำขอที่ตอบจากแคชไม่เปิดชีตและไม่อ่าน Properties
// CacheService เก็บได้ค่าละไม่เกิน 100 KB แต่ช่วงเผาหนักคำตอบยาวหลาย MB จึงแบ่งเก็บเป็นหลายก้อน
var HOTSPOT_CACHE_META    = 'hotspots:meta';
var HOTSPOT_CACHE_SECONDS = 21600;   // 6 ชม. (นานสุดที่ CacheService เก็บได้) ซิงก์รอบใหม่เขียนทับก่อนหมดอายุ
var HOTSPOT_CHUNK_CHARS   = 30000;   // อักษรไทย 1 ตัว = 3 ไบต์ ก้อนละ 30,000 ตัวอักษรจึงไม่เกิน 90 KB แน่นอน

function getCachedHotspots() {
  var body = readHotspotCache_();
  if (body === null) body = rebuildHotspotCache_(); // แคชหมดอายุหรือถูกลบบางก้อน: อ่านชีตแล้วเก็บใหม่
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

// ข้อความ JSON ที่เก็บไว้ หรือ null ถ้าไม่มีหรือมีไม่ครบทุกก้อน
function readHotspotCache_() {
  var cache = CacheService.getScriptCache();
  var meta;
  try { meta = JSON.parse(cache.get(HOTSPOT_CACHE_META) || 'null'); } catch (err) { meta = null; }
  if (!meta || !meta.v || !(meta.n > 0)) return null;
  var keys = hotspotChunkKeys_(meta);
  var got = cache.getAll(keys);
  var parts = [];
  for (var i = 0; i < keys.length; i++) {
    if (typeof got[keys[i]] !== 'string') return null;
    parts.push(got[keys[i]]);
  }
  return parts.join('');
}

// อ่านชีตแล้วเก็บคำตอบลงแคช คืนข้อความ JSON (เก็บแคชไม่ได้ก็ยังคืนคำตอบตามปกติ)
function rebuildHotspotCache_() {
  var body = JSON.stringify(readHotspotsFromSheet_());
  try {
    var cache = CacheService.getScriptCache();
    var old;
    try { old = JSON.parse(cache.get(HOTSPOT_CACHE_META) || 'null'); } catch (err) { old = null; }
    // ชื่อก้อนมีรหัสชุด คนที่กำลังอ่านชุดเก่าจึงไม่ได้ก้อนของชุดใหม่ปนมา
    var meta = { v: Utilities.getUuid().slice(0, 8), n: Math.ceil(body.length / HOTSPOT_CHUNK_CHARS) };
    var keys = hotspotChunkKeys_(meta);
    var chunks = {};
    keys.forEach(function (k, i) { chunks[k] = body.substr(i * HOTSPOT_CHUNK_CHARS, HOTSPOT_CHUNK_CHARS); });
    cache.putAll(chunks, HOTSPOT_CACHE_SECONDS);
    cache.put(HOTSPOT_CACHE_META, JSON.stringify(meta), HOTSPOT_CACHE_SECONDS); // ชี้ไปชุดใหม่หลังเก็บครบทุกก้อนแล้ว
    if (old && old.v && old.n > 0 && old.v !== meta.v) cache.removeAll(hotspotChunkKeys_(old));
  } catch (err) {
    console.warn('เก็บแคชจุดความร้อนไม่ได้ (ยังตอบได้ตามปกติ): ' + err);
  }
  return body;
}

function hotspotChunkKeys_(meta) {
  var keys = [];
  for (var i = 0; i < meta.n; i++) keys.push('hotspots:' + meta.v + ':' + i);
  return keys;
}

// คำตอบของ ?action=hotspots จากชีต Hotspot_Map: { counts, points, updated }
function readHotspotsFromSheet_() {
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

  return {
    counts: counts,
    points: points,
    updated: props.getProperty('LAST_SYNC') || null
  };
}


// ---------- 4. ฟังก์ชันช่วยด้านพื้นที่ ----------
function loadBoundaries() {
  var geojson = JSON.parse(DriveApp.getFileById(BOUNDARY_FILE_ID).getBlob().getDataAsString());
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
    // ทุกหน้าที่เรียกตรวจ data.error อยู่แล้ว (เดิมถ้าอ่านชีตไม่ได้ Google ตอบเป็นหน้า HTML แทน JSON)
    try {
      return getCachedHotspots();
    } catch (err) {
      console.error('hotspots: ' + err);
      return jsonOut({ error: 'อ่านข้อมูลจุดความร้อนไม่สำเร็จ: ' + String(err && err.message ? err.message : err) });
    }
  }
  if (action === 'pm25') return getPm25Stations();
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
      return jsonOut({ success: true, total: r.total, stats: r.stats, failed: r.failed, publishError: r.publishError });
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
  var r;
  try {
    r = fetchAndCacheNasaHotspots();
  } finally {
    lock.releaseLock();
  }
  // ซิงก์สำเร็จแต่เผยแพร่ไม่สำเร็จ (เช่น GitHub token หมดอายุ): แจ้งเป็น error ให้ Google ส่งอีเมลบอกเจ้าของ
  // ระหว่างนั้น hotspotRadar ยังใช้ได้ เพราะเมื่อเห็นว่าไฟล์บนเว็บเก่า จะถาม ?action=hotspots แทน
  if (r && r.publishError) throw new Error('ซิงก์ NASA สำเร็จ แต่เผยแพร่ไฟล์ขึ้น GitHub ไม่สำเร็จ: ' + r.publishError);
}


// ---------- 7. เผยแพร่เป็นไฟล์บนเว็บ (GitHub Pages) ----------
// hotspotRadar อ่าน hotspots.json และ landfill-sheet.json จาก GitHub Pages แทนการเรียก Apps Script
// คนเปิดกี่คนก็ไม่ใช้โควต้าของบัญชีนี้ ใช้แค่ URL Fetch ราว 5 ครั้งต่อรอบซิงก์
// แต่ละรอบสร้าง commit ที่ไม่มี commit ก่อนหน้า แล้วเขียนทับ branch (force) ประวัติใน repo จึงไม่โตขึ้นทุกรอบ
// Script properties (ไม่ตั้ง = ไม่เผยแพร่ ระบบทำงานแบบเดิม):
//   GITHUB_TOKEN  fine-grained token เลือกเฉพาะ repo ข้อมูล สิทธิ์ Contents: Read and write อย่างเดียว
//   GITHUB_REPO   เช่น Kietpawpan/hotspot-feed (repo สาธารณะ เปิด GitHub Pages จาก branch main)
//   GITHUB_BRANCH ไม่ใส่ = main
var LANDFILL_SHEET_SOURCE = 'https://script.google.com/macros/s/AKfycbwWI0NvtyToeNBq5Y0Yu6VCKiJh27JDSDBZTJ0IbQ1mGsErkJfFdzYdkiVAw72GGWKZ/exec'; // โค้ดอยู่ใน apps-script/landfill-sheet.gs
var GITHUB_API = 'https://api.github.com/repos/';

// คืน true เมื่อเผยแพร่แล้ว false เมื่อยังไม่ได้ตั้งค่า ผิดพลาดจะ throw
function publishFeed_(hotspotsBody) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('GITHUB_TOKEN');
  var repo = props.getProperty('GITHUB_REPO');
  if (!token || !repo) return false;
  var branch = props.getProperty('GITHUB_BRANCH') || 'main';
  var git = GITHUB_API + repo + '/git/';

  var files = { '.nojekyll': '', 'hotspots.json': hotspotsBody };
  var landfill = fetchLandfillSheet_();
  if (landfill !== null) files['landfill-sheet.json'] = landfill; // โหลดไม่ได้: ไฟล์เดิมบนเว็บยังอยู่ (มาจาก base_tree)

  var base = github_(token, 'get', git + 'trees/' + branch);
  var tree = github_(token, 'post', git + 'trees', {
    base_tree: base.sha,
    tree: Object.keys(files).map(function (path) {
      return { path: path, mode: '100644', type: 'blob', content: files[path] };
    })
  });
  var commit = github_(token, 'post', git + 'commits', {
    message: 'Hotspot feed ' + new Date().toISOString(),
    tree: tree.sha,
    parents: []
  });
  github_(token, 'patch', git + 'refs/heads/' + branch, { sha: commit.sha, force: true });
  console.log('เผยแพร่ขึ้น ' + repo + ' แล้ว: ' + Object.keys(files).join(', '));
  return true;
}

// ข้อความ JSON ของ Sheet สถานที่กำจัดขยะ หรือ null ถ้าโหลดไม่ได้/ผิดรูปแบบ (จะไม่ทับไฟล์เดิมบนเว็บ)
function fetchLandfillSheet_() {
  try {
    var res = UrlFetchApp.fetch(LANDFILL_SHEET_SOURCE, { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
    var text = res.getContentText();
    var data = JSON.parse(text);
    var ok = Array.isArray(data) ? data.length > 0
      : !!(data && Array.isArray(data.columns) && Array.isArray(data.rows) && data.rows.length);
    if (!ok) throw new Error(data && data.error ? data.error : 'ไม่มีแถวข้อมูล');
    return text;
  } catch (err) {
    console.warn('โหลด Sheet สถานที่กำจัดขยะไม่สำเร็จ คงไฟล์เดิมบนเว็บไว้: ' + err);
    return null;
  }
}

function github_(token, method, url, payload) {
  var opt = {
    method: method,
    muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
  };
  if (payload) {
    opt.contentType = 'application/json';
    opt.payload = JSON.stringify(payload);
  }
  var res = UrlFetchApp.fetch(url, opt);
  var code = res.getResponseCode();
  var text = res.getContentText();
  if (code < 200 || code >= 300) {
    var msg;
    try { msg = JSON.parse(text).message; } catch (err) { msg = text.slice(0, 150); }
    throw new Error('GitHub ' + method.toUpperCase() + ' ' + url.replace(GITHUB_API, '') + ' ตอบ HTTP ' + code + (msg ? ': ' + msg : ''));
  }
  return JSON.parse(text);
}

// กด Run เพื่อทดสอบการเผยแพร่ด้วยข้อมูลชุดล่าสุด (ไม่ดึง NASA ใหม่)
function publishFeedNow() {
  var body = readHotspotCache_();
  if (body === null) body = rebuildHotspotCache_();
  if (!publishFeed_(body)) throw new Error('ยังไม่ได้ตั้ง GITHUB_TOKEN หรือ GITHUB_REPO ใน Script properties');
}
