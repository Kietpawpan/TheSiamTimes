/**
 * แจ้งเตือนทาง LINE และ/หรือห้องแชท fireChat.html เมื่อพบจุดความร้อนในรัศมี 500 เมตรรอบสถานที่กำจัดขยะ (ใช้คู่กับ fireRadar.html)
 *
 * สคริปต์ทำงานเองทุก 10 นาทีบนเซิร์ฟเวอร์ Google ไม่ต้องมีใครเปิดหน้าเว็บ:
 *   1. ดึงจุดความร้อนจากระบบส่วนกลางชุดเดียวกับ fireRadar.html (NASA FIRMS, VIIRS: NOAA-20 และ NOAA-21)
 *   2. ดึงรายชื่อสถานที่กำจัดขยะ สคพ. 1–16 (ไฟล์ JSON บนเว็บ + Google Sheet ชุดเดียวกับหน้าเว็บ)
 *   3. หาจุดความร้อนที่ห่างจากสถานที่กำจัดขยะไม่เกิน 500 ม. (เกณฑ์เดียวกับหน้าเว็บ)
 *   4. ส่งข้อความผ่าน LINE Messaging API (LINE Notify ปิดบริการแล้วตั้งแต่ 31 มี.ค. 2568)
 *      รวมทุกแห่งที่พบในรอบเดียวเป็นการส่งครั้งเดียว และไม่แจ้งจุดความร้อนเดิมซ้ำ
 *   ระบบส่วนกลางซิงก์ NASA ทุก 30 นาที แล้วเผยแพร่เป็นไฟล์บน GitHub Pages ชุดเดียวกับที่หน้าเว็บอ่าน
 *   สคริปต์นี้อ่านไฟล์นั้นก่อน (ไม่ใช้โควตา Apps Script ของระบบส่วนกลาง) ถ้าโหลดไม่ได้หรือไฟล์เก่าจึงถามเว็บแอประบบส่วนกลาง
 *   หน้าเว็บเห็นข้อมูลใหม่ทันทีที่เปิด ส่วนสคริปต์นี้เห็นในรอบตรวจถัดไป จึงตรวจทุก 10 นาที
 *   ให้ LINE ช้ากว่าหน้าเว็บไม่เกินราว 10 นาที รอบที่ข้อมูลยังเป็นชุดเดิมจะข้ามทันที (ใช้เวลาไม่กี่วินาที)
 *
 * บทความอธิบายระบบ วิธีติดตั้ง และวิธีแก้ปัญหาที่พบบ่อย:
 *   https://thesiamtimes.com/691127lineAlertTH.html (ภาษาไทย) · https://thesiamtimes.com/691127lineAlert.html (English)
 *
 * ==================== วิธีติดตั้ง ====================
 * ก. บัญชี LINE Official Account
 *   1. สร้างบัญชีที่ https://manager.line.biz (แผนฟรีส่งได้ 300 ข้อความ/เดือน ดู "โควตา" ด้านล่าง)
 *   2. LINE Official Account Manager > Settings > Messaging API > Enable Messaging API (สร้าง Provider ตามที่ระบบถาม)
 *   3. https://developers.line.biz/console > เลือก channel ของบัญชีนี้ > แท็บ Messaging API
 *      > Channel access token (long-lived) > Issue แล้วคัดลอกเก็บไว้
 *   4. ถ้าจะส่งเข้ากลุ่ม LINE: LINE OA Manager > Settings > Account settings
 *      > เปิด "Allow account to join groups and multi-person chats"
 *
 * ข. ติดตั้งสคริปต์
 *   5. https://script.google.com > New project > วางโค้ดไฟล์นี้ทั้งไฟล์ > Save
 *   6. Project Settings (รูปเฟือง) > Script properties > Add:
 *        LINE_CHANNEL_ACCESS_TOKEN  token จากข้อ 3
 *      ไม่ใส่ก็ได้:
 *        LINE_TO              รหัสผู้รับ คั่นด้วยจุลภาค: กลุ่ม (ขึ้นต้น C) หรือบุคคล (ขึ้นต้น U) หาได้จากส่วน ค.
 *                             ไม่ใส่ = ส่งถึงทุกคนที่เพิ่มบัญชีนี้เป็นเพื่อน (broadcast)
 *        ALERT_EPOS           สคพ. ที่ต้องการแจ้ง เช่น 11 หรือ 11,12 (ไม่ใส่ = ทั้ง 16 สคพ.)
 *        ALERT_SATELLITES     N20 หรือ N21 หรือ N20,N21 (ไม่ใส่ = ทุกดวง)
 *        ALERT_MAX_AGE_HOURS  แจ้งเฉพาะจุดที่ดาวเทียมตรวจพบภายในกี่ชั่วโมง (ค่าเริ่มต้น 24)
 *   7. เลือกฟังก์ชัน checkSetup > Run > อนุญาตสิทธิ์ > ดู Execution log (ไม่ส่งข้อความ ไม่ใช้โควตา)
 *   8. Run previewAlert: แสดงข้อความที่จะส่งจากข้อมูลขณะนี้ใน log (ไม่ส่ง LINE และไม่บันทึกว่าแจ้งแล้ว)
 *   9. Run sendTestMessage: ส่งข้อความทดสอบ 1 ครั้ง (ใช้โควตา 1 ข้อความต่อผู้รับ 1 คน)
 *  10. Run installTriggers ครั้งเดียว ให้ตรวจเองทุก 10 นาที (เลิกใช้: Run removeTriggers)
 *      เคยตั้งไว้ทุก 30 นาทีด้วยโค้ดรุ่นก่อน: Run installTriggers ซ้ำ ระบบจะลบของเดิมแล้วตั้งใหม่
 *      รอบแรกจะแจ้งจุดที่พบใน 24 ชม. ที่ผ่านมาทั้งหมด จากนั้นแจ้งเฉพาะจุดใหม่
 *
 * ค. หารหัสกลุ่ม (เฉพาะกรณีส่งเข้ากลุ่มหรือส่งถึงบางคน)
 *  11. Deploy > New deployment > Web app · Execute as: Me · Who has access: Anyone > คัดลอก URL ที่ลงท้าย /exec
 *  12. LINE Developers console > แท็บ Messaging API > Webhook URL ใส่ URL จากข้อ 11 > เปิด Use webhook
 *      (ปุ่ม Verify อาจขึ้น error เพราะ Apps Script ตอบกลับแบบ redirect ไม่เป็นไร ข้อความยังมาถึงสคริปต์)
 *      แนะนำปิด Auto-response ใน LINE OA Manager > Settings > Response settings ไม่ให้บอทตอบอัตโนมัติในกลุ่ม
 *  13. เชิญบัญชี LINE OA เข้ากลุ่ม บอทจะตอบรหัสกลุ่มในแชท (หรือพิมพ์ "รหัสกลุ่ม" ในกลุ่มภายหลัง
 *      ส่วนแชทส่วนตัวกับบอท พิมพ์ "รหัส" จะได้รหัสบุคคล) นำรหัสไปใส่ LINE_TO การตอบนี้ไม่ใช้โควตา
 *
 * โควตา: LINE นับ 1 ข้อความต่อผู้รับ 1 คน เช่น ส่งเข้ากลุ่มที่มีสมาชิก 10 คน = 10 ข้อความ
 *   สคริปต์รวมทุกแห่งที่พบในรอบเดียวเป็นการส่งครั้งเดียว (ยาวได้ถึง 5 กล่องข้อความโดยนับโควตาเท่าเดิม)
 *   แผนฟรี 300 ข้อความ/เดือน พอสำหรับราว 30 รอบแจ้งเตือนต่อเดือนถ้าส่งเข้ากลุ่ม 10 คน
 *   ฤดูเผา (ม.ค.–เม.ย.) อาจไม่พอ ดูยอดคงเหลือได้จาก checkSetup ถ้าโควตาหมด LINE จะปฏิเสธ
 *   สคริปต์จะไม่ถือว่าแจ้งแล้ว และลองใหม่รอบถัดไป (จุดที่เก่ากว่า ALERT_MAX_AGE_HOURS จะไม่แจ้ง)
 *
 * ข้อมูลจุดความร้อนส่วนกลางค้าง: ปกติระบบส่วนกลางซิงก์ NASA เองทุก 30 นาที ถ้าข้อมูลเก่ากว่า FEED_STALE_MINUTES
 *   สคริปต์จะสั่งซิงก์เอง (?action=force_sync_nasa) และถ้าโหลดไม่สำเร็จจะลองใหม่
 *   จึงไม่ต้องรอให้มีคนเปิดหน้าแผนที่ ถ้าใน log ขึ้น "ข้อมูลส่วนกลางค้าง" บ่อย ให้ตรวจทริกเกอร์ซิงก์ของระบบส่วนกลาง
 *
 * ไม่ได้รับแจ้งเตือนทั้งที่เห็นจุดความร้อนใกล้สถานที่กำจัดขยะบนแผนที่: Run diagnoseNoAlert แล้วดู Execution log
 *   จะบอกทีละจุด (ในระยะ 2 กม.) ว่าแจ้งแล้วเมื่อไร หรือไม่แจ้งเพราะอะไร (ไม่ส่ง LINE ไม่ใช้โควตา)
 *   และดูหน้า Executions ว่า checkLandfillFireRisk ทำงานทุก 10 นาทีและไม่ขึ้น Failed
 *
 * ง. ส่งเข้าห้องแชท fireChat (ไม่ใช้โควตา LINE) ใช้แทน LINE หรือใช้คู่กันก็ได้
 *  14. ติดตั้ง apps-script/fire-chat-backend.gs ตามวิธีในไฟล์นั้น แล้วใส่ Script properties ของโปรเจกต์นี้:
 *        CHAT_URL         URL /exec ของ fire-chat-backend
 *        CHAT_BOT_SECRET  ค่า BOT_SECRET ใน Script properties ของ fire-chat-backend
 *      ถ้าใช้ห้องแชทอย่างเดียว ไม่ต้องใส่ LINE_CHANNEL_ACCESS_TOKEN
 *  15. Run checkSetup ต้องขึ้น "OK ห้องแชท" แล้ว Run sendTestMessage (โพสต์ข้อความทดสอบเข้าห้อง ไม่เด้งแจ้งเตือน)
 *      บอทจะเด้งแจ้งเตือนทุกคนในห้อง และแจ้งตรงถึง อปท. ผู้ดำเนินการสถานที่นั้นถ้าลงทะเบียนในห้องแล้ว
 *      ส่งสำเร็จอย่างน้อยหนึ่งช่องทางถือว่าแจ้งแล้ว (เช่น โควตา LINE หมด แต่ห้องแชทได้รับ จะไม่ส่งซ้ำทุก 10 นาที)
 *
 * แก้โค้ดภายหลัง: วางโค้ดใหม่ > Save ทริกเกอร์ใช้โค้ดใหม่ทันที
 *   ถ้าใช้ webhook (ส่วน ค.) ต้อง Deploy > Manage deployments > แก้ (รูปดินสอ) > Version: New version ด้วย (URL คงเดิม)
 */

// ============================================================
// 0. ค่าตั้งต้น
// ============================================================
// แหล่งข้อมูลชุดเดียวกับ fireRadar.html และ hotspotRadar.html (FEED_BASE, gasWebappUrl, landfillStaticFile, landfillGasUrl)
// ไฟล์บน GitHub Pages: ระบบส่วนกลาง (apps-script/maps11-backend.gs) เผยแพร่ทุกรอบซิงก์ อ่านกี่ครั้งก็ไม่ใช้โควตา Apps Script
var FEED_BASE = 'https://kietpawpan.github.io/hotspot-feed/';
var HOTSPOT_FILE_URL = FEED_BASE + 'hotspots.json';
// เว็บแอประบบส่วนกลาง: ใช้เมื่อโหลดไฟล์ไม่ได้หรือไฟล์เก่ากว่า FILE_STALE_MINUTES
var HOTSPOT_FEED_URL = 'https://script.google.com/macros/s/AKfycbyJfWRJFtBwsIZecPHZYJda69wXoWdmp1fINaU8-qagZdI7sc8TvB5FzKpGqosbxaUf/exec?action=hotspots';
// สั่งระบบส่วนกลางซิงก์ NASA ทันที (ระบบส่วนกลางยอมให้สั่งไม่บ่อยกว่า 10 นาทีครั้ง)
var HOTSPOT_SYNC_URL = HOTSPOT_FEED_URL.replace('action=hotspots', 'action=force_sync_nasa');
var FILE_STALE_MINUTES = 45;      // ระบบส่วนกลางเผยแพร่ทุก 30 นาที ไฟล์เก่ากว่านี้ = รอบล่าสุดอาจซิงก์ได้แต่เผยแพร่ไม่สำเร็จ ถามเว็บแอปด้วยแล้วใช้ชุดที่ใหม่กว่า
var FEED_STALE_MINUTES = 75;      // ระบบส่วนกลางซิงก์ทุก 30 นาที (เวลาทริกเกอร์คลาดได้หลายนาที) เก่ากว่านี้ = พลาดอย่างน้อย 1 รอบ สคริปต์สั่งซิงก์เอง
var FEED_TRIES = 3;               // ถามเว็บแอปไม่สำเร็จ (เช่น รอนานเกินระหว่างระบบส่วนกลางซิงก์) ลองใหม่ได้อีก 2 ครั้ง (เมื่อไม่มีไฟล์ให้ใช้แทน)
var FEED_RETRY_WAIT_MS = 20000;
var CHECK_EVERY_MINUTES = 10;     // ถี่กว่ารอบซิงก์ของระบบส่วนกลาง (ทุก 30 นาที) LINE จึงช้ากว่าหน้าเว็บไม่เกินราว 10 นาที
var LAST_CHECK_PROP = 'LAST_CHECKED_FEED'; // ชุดข้อมูลที่ตรวจครบแล้ว (เวลาซิงก์ + จำนวนจุด + ขอบเขตการแจ้ง)
var LANDFILL_JSON_URLS = [
  'https://thesiamtimes.com/landfill_sites_epo1-16.json',
  'https://raw.githubusercontent.com/Kietpawpan/hotspot/refs/heads/main/landfill_sites_epo1-16.json'
];
// Google Sheet สถานที่กำจัดขยะ: สำเนาที่ระบบส่วนกลางเผยแพร่ทุกรอบซิงก์ก่อน แล้วจึงเว็บแอปของ Sheet (apps-script/landfill-sheet.gs)
var LANDFILL_SHEET_URLS = [
  FEED_BASE + 'landfill-sheet.json',
  'https://script.google.com/macros/s/AKfycbwWI0NvtyToeNBq5Y0Yu6VCKiJh27JDSDBZTJ0IbQ1mGsErkJfFdzYdkiVAw72GGWKZ/exec'
];
var FIRE_RADAR_URL = 'https://thesiamtimes.com/fireRadar.html';

var RISK_RADIUS_M = 500;          // เท่ากับ RISK_RADIUS_KM ใน fireRadar.html
var EARTH_RADIUS_M = 6371008.8;   // ค่าเดียวกับ turf.distance ที่หน้าเว็บใช้
var GRID_DEG = 0.01;              // ช่องละ ~1.1 กม. ตรวจเฉพาะช่องรอบ ๆ แทนการเทียบทุกคู่
var M_PER_DEG = 111195;           // ระยะ 1 องศาละติจูด (เมตร)
var SAME_SITE_M = 100;            // แถวที่ site ID หรือชื่อเดียวกันและห่างกันไม่เกินนี้ รวมเป็นสถานที่เดียวในข้อความ
var DEFAULT_MAX_AGE_HOURS = 24;
var SENT_EXTRA_KEEP_HOURS = 24;   // จำจุดที่แจ้งแล้วนานกว่าช่วงที่ตรวจอีก 1 วัน กันแจ้งซ้ำ
var SENT_PREFIX = 'SENT_HOTSPOTS_';
var SENT_CHUNK_CHARS = 8000;      // Script property เก็บได้ค่าละ 9 KB จึงแบ่งเป็นหลายค่า

var LINE_API = 'https://api.line.me/v2/bot';
var LINE_TEXT_LIMIT = 4800;       // LINE รับกล่องข้อความละไม่เกิน 5,000 ตัวอักษร
var LINE_MAX_MESSAGES = 5;        // ส่งได้ครั้งละ 5 กล่อง นับโควตาเท่ากับส่ง 1 กล่อง

// ค่า satellite จาก NASA FIRMS (ตารางเดียวกับ fireRadar.html)
var SATELLITE_NAMES = { N20: 'NOAA-20', J1: 'NOAA-20', N21: 'NOAA-21', J2: 'NOAA-21', N: 'Suomi NPP', NPP: 'Suomi NPP', SNPP: 'Suomi NPP' };
var TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

function props_() {
  return PropertiesService.getScriptProperties();
}

function settings_() {
  var p = props_();
  var list = function (key) {
    return String(p.getProperty(key) || '').split(/[\s,]+/).filter(Boolean);
  };
  var maxAge = Number(p.getProperty('ALERT_MAX_AGE_HOURS'));
  return {
    token: String(p.getProperty('LINE_CHANNEL_ACCESS_TOKEN') || '').trim(),
    to: list('LINE_TO'),
    chatUrl: String(p.getProperty('CHAT_URL') || '').trim(),
    chatSecret: String(p.getProperty('CHAT_BOT_SECRET') || '').trim(),
    epos: list('ALERT_EPOS').map(epoOf_).filter(Boolean),        // ว่าง (หรือ all) = ทุก สคพ.
    sats: list('ALERT_SATELLITES').map(satelliteName_).filter(Boolean), // ว่าง = ทุกดวง
    maxAgeHours: maxAge > 0 ? maxAge : DEFAULT_MAX_AGE_HOURS
  };
}

// ============================================================
// 1. ตรวจและแจ้งเตือน (ทริกเกอร์เรียกทุก CHECK_EVERY_MINUTES นาที)
// ============================================================
function checkLandfillFireRisk() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) {
    console.log('รอบก่อนหน้ายังทำงานอยู่ ข้ามรอบนี้');
    return;
  }
  try {
    var cfg = settings_();
    if (!cfg.token && !cfg.chatUrl) throw new Error('ยังไม่ได้ใส่ LINE_CHANNEL_ACCESS_TOKEN หรือ CHAT_URL ใน Script properties');

    var feed = loadHotspots_();
    // ระบบส่วนกลางยังไม่ซิงก์รอบใหม่ (ซิงก์ทุก 30 นาที แต่สคริปต์ตรวจทุก 10 นาที) และรอบก่อนตรวจชุดนี้ครบแล้ว
    // ไม่ต้องโหลดรายชื่อสถานที่กำจัดขยะซ้ำ ถ้ารอบก่อนส่งไม่สำเร็จ จะยังไม่ถูกบันทึก รอบนี้จึงลองใหม่
    var checkKey = checkKey_(feed, cfg);
    if (checkKey && props_().getProperty(LAST_CHECK_PROP) === checkKey) {
      console.log('ข้อมูลยังเป็นชุดเดิมที่ตรวจแล้ว (' + feedSyncText_(feed) + ') รอระบบส่วนกลางซิงก์รอบใหม่');
      return;
    }

    var sent = loadSent_();
    var found = findNewRisks_(cfg, sent, feed);
    console.log(runSummary_(found));
    if (!found.sites.length) {
      saveSent_(sent, cfg.maxAgeHours); // ล้างรายการเก่าที่หมดอายุ
      markChecked_(checkKey);
      return;
    }

    var result = deliver_(cfg, found);
    if (!result.ok) throw new Error('ส่งแจ้งเตือนไม่สำเร็จ: ' + result.errors.join(' | '));
    if (result.errors.length) console.error('ส่งไม่ถึงบางช่องทาง/ผู้รับ: ' + result.errors.join(' | '));

    var nowH = hoursNow_();
    found.newKeys.forEach(function (k) { sent[k] = nowH; });
    saveSent_(sent, cfg.maxAgeHours);
    markChecked_(checkKey);
    console.log('ส่งแจ้งเตือนแล้ว ' + found.sites.length + ' แห่ง: ' + result.okText);
  } finally {
    lock.releaseLock();
  }
}

// รหัสของชุดข้อมูลที่ตรวจ: เปลี่ยนเมื่อระบบส่วนกลางซิงก์ใหม่ หรือแก้ขอบเขตการแจ้งใน Script properties
function checkKey_(feed, cfg) {
  if (!feed.updated) return null; // ไม่รู้เวลาซิงก์ ตรวจทุกรอบ
  return [feed.updated, feed.points.length, cfg.epos.join(','), cfg.sats.join(','), cfg.maxAgeHours, cfg.to.join(','),
    cfg.token ? 'line' : '', cfg.chatUrl ? 'chat' : ''].join('|');
}

function markChecked_(checkKey) {
  if (checkKey) props_().setProperty(LAST_CHECK_PROP, checkKey);
}

// หาจุดความร้อนที่ยังไม่เคยแจ้ง ซึ่งอยู่ในรัศมี 500 ม. จากสถานที่กำจัดขยะ แล้วจัดกลุ่มตามสถานที่
function findNewRisks_(cfg, sent, feed) {
  feed = feed || loadHotspots_();
  var sites = loadLandfills_().filter(function (s) {
    return !cfg.epos.length || cfg.epos.indexOf(s.epo) >= 0;
  });

  var grid = siteGrid_(sites);

  var cutoff = Date.now() - cfg.maxAgeHours * 3600 * 1000;
  var bySite = {};
  var seen = {};
  var newKeys = [];
  var alreadySent = 0;

  feed.points.forEach(function (pt) {
    var lat = parseFloat(pt.lat);
    var lon = parseFloat(pt.lon);
    if (!isFinite(lat) || !isFinite(lon)) return;
    var sat = satelliteName_(pt.satellite);
    if (cfg.sats.length && cfg.sats.indexOf(sat) < 0) return;
    var t = acqTime_(pt.date, pt.time);
    if (!t || t < cutoff) return;

    var near = nearbySites_(grid, lat, lon, RISK_RADIUS_M);
    if (!near.length) return;

    var key = hotspotKey_(pt, lat, lon);
    if (seen[key]) return;
    seen[key] = true;
    if (sent[key]) { alreadySent++; return; }
    newKeys.push(key);

    // แถวของสถานที่เดียวกัน (group เดียวกัน) นับจุดนี้ครั้งเดียวด้วยระยะที่ใกล้ที่สุด
    var byGroup = {};
    near.forEach(function (n) {
      var g = n.site.group;
      if (!byGroup[g] || n.dist < byGroup[g].dist) byGroup[g] = n;
    });
    Object.keys(byGroup).forEach(function (g) {
      var n = byGroup[g];
      var e = bySite[g] || (bySite[g] = { site: n.site, hotspots: [] });
      e.hotspots.push({ lat: lat, lon: lon, dist: n.dist, time: t, sat: sat });
    });
  });

  var list = Object.keys(bySite).map(function (k) {
    var e = bySite[k];
    e.nearest = Math.min.apply(null, e.hotspots.map(function (h) { return h.dist; }));
    e.latest = e.hotspots.reduce(function (a, h) { return h.time > a.time ? h : a; });
    return e;
  });
  list.sort(function (a, b) {
    return (Number(a.site.epo) || 99) - (Number(b.site.epo) || 99) ||
      a.site.province.localeCompare(b.site.province, 'th') ||
      a.nearest - b.nearest;
  });

  return {
    sites: list,
    newKeys: newKeys,
    alreadySent: alreadySent,
    hotspotCount: feed.points.length,
    feed: feed,
    siteCount: siteCount_(sites)
  };
}

function siteCount_(sites) {
  var groups = {};
  sites.forEach(function (s) { groups[s.group] = true; });
  return Object.keys(groups).length;
}

function siteGrid_(sites) {
  var grid = {};
  sites.forEach(function (s) {
    var k = cellKey_(Math.floor(s.lat / GRID_DEG), Math.floor(s.lon / GRID_DEG));
    (grid[k] = grid[k] || []).push(s);
  });
  return grid;
}

// สถานที่ที่ห่างจากพิกัดนี้ไม่เกิน radiusM (ตรวจช่องรอบ ๆ ให้พอกับรัศมี: 500 ม. = 1 ช่อง, 2 กม. = 2 ช่อง)
function nearbySites_(grid, lat, lon, radiusM) {
  var ci = Math.floor(lat / GRID_DEG);
  var cj = Math.floor(lon / GRID_DEG);
  var reachI = Math.ceil(radiusM / (GRID_DEG * M_PER_DEG));
  var reachJ = Math.ceil(radiusM / (GRID_DEG * M_PER_DEG * Math.cos(lat * Math.PI / 180)));
  var out = [];
  for (var di = -reachI; di <= reachI; di++) {
    for (var dj = -reachJ; dj <= reachJ; dj++) {
      (grid[cellKey_(ci + di, cj + dj)] || []).forEach(function (s) {
        var d = distanceM_(lat, lon, s.lat, s.lon);
        if (d <= radiusM) out.push({ site: s, dist: d });
      });
    }
  }
  return out;
}

function cellKey_(i, j) {
  return i + ':' + j;
}

function distanceM_(lat1, lon1, lat2, lon2) {
  var rad = Math.PI / 180;
  var dLat = (lat2 - lat1) * rad;
  var dLon = (lon2 - lon1) * rad;
  var a = Math.pow(Math.sin(dLat / 2), 2) +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.pow(Math.sin(dLon / 2), 2);
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function hotspotKey_(pt, lat, lon) {
  return [satelliteName_(pt.satellite) || '-', pt.date, String(pt.time).padStart(4, '0'), lat.toFixed(4), lon.toFixed(4)].join('|');
}

// วันที่ YYYY-MM-DD และเวลา HHMM ของ FIRMS เป็นเวลา UTC
function acqTime_(date, time) {
  var d = String(date || '').split('-').map(Number);
  var hm = String(time || '').padStart(4, '0');
  if (d.length !== 3 || d.some(isNaN)) return null;
  var t = Date.UTC(d[0], d[1] - 1, d[2], Number(hm.slice(0, 2)), Number(hm.slice(2, 4)));
  return isNaN(t) ? null : t;
}

function satelliteName_(code) {
  var k = String(code || '').trim().toUpperCase();
  return k ? (SATELLITE_NAMES[k] || k) : null;
}

function epoOf_(v) {
  var m = String(v || '').match(/\d+/);
  return m ? String(Number(m[0])) : null;
}

function runSummary_(found) {
  return 'จุดความร้อนในระบบ ' + found.hotspotCount + ' จุด (' + feedSyncText_(found.feed) + ')' +
    ' · สถานที่กำจัดขยะที่เฝ้าระวัง ' + found.siteCount + ' แห่ง' +
    ' · พบใหม่ใกล้ ' + found.sites.length + ' แห่ง (' + found.newKeys.length + ' จุด)' +
    ' · แจ้งไปแล้วก่อนหน้า ' + found.alreadySent + ' จุด';
}

// ============================================================
// 2. โหลดข้อมูล
// ============================================================
function fetchJson_(url) {
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { 'Cache-Control': 'no-cache' } });
  if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode() + ' จาก ' + url.split('?')[0]);
  var text = res.getContentText();
  if (/^\s*</.test(text)) throw new Error('ได้หน้าเว็บ (HTML) แทนข้อมูล JSON จาก ' + url.split('?')[0]);
  return JSON.parse(text);
}

// จุดความร้อนจากระบบส่วนกลาง ถ้าข้อมูลค้างเกิน FEED_STALE_MINUTES ให้สั่งซิงก์ NASA แล้วโหลดใหม่
// ไม่ต้องพึ่งให้มีคนเปิด fireRadar
function loadHotspots_() {
  var feed = readFeed_();
  var age = feedAgeMinutes_(feed);
  if (age === null || age <= FEED_STALE_MINUTES) return feed;

  console.warn('ข้อมูลส่วนกลางค้าง: ' + feedSyncText_(feed) + ' (เกิน ' + FEED_STALE_MINUTES + ' นาที) ' +
    'สั่งซิงก์ NASA');
  try {
    var r = fetchJson_(HOTSPOT_SYNC_URL);
    if (r && r.error) console.warn('ระบบส่วนกลางตอบ: ' + r.error);
  } catch (err) {
    console.warn('สั่งซิงก์แล้วไม่ได้คำตอบ (' + err + ') ระบบส่วนกลางอาจยังซิงก์อยู่ จะโหลดข้อมูลใหม่');
  }
  try {
    var fresh = readFeed_();
    fresh.staleMinutes = age;
    console.log('หลังสั่งซิงก์: ' + feedSyncText_(fresh));
    return fresh;
  } catch (err) {
    console.warn('โหลดข้อมูลหลังสั่งซิงก์ไม่สำเร็จ ใช้ข้อมูลเดิม: ' + err);
    feed.staleMinutes = age;
    return feed;
  }
}

// จุดความร้อนชุดล่าสุด: อ่านไฟล์บน GitHub Pages ก่อน ถ้าโหลดไม่ได้ ไฟล์แจ้งข้อผิดพลาด หรือไฟล์เก่ากว่า FILE_STALE_MINUTES
// จึงถามเว็บแอประบบส่วนกลาง แล้วใช้ชุดที่ซิงก์ล่าสุด (ถามเว็บแอปไม่ได้แต่มีไฟล์: ใช้ไฟล์)
function readFeed_() {
  var file = null;
  try {
    // ?t= ทำให้ได้ไฟล์ล่าสุดทันทีที่เผยแพร่ ไม่ต้องรอสำเนาในแคชของ GitHub Pages (เก็บไว้ราว 10 นาที) หมดอายุ
    file = feedFrom_(fetchJson_(HOTSPOT_FILE_URL + '?t=' + Date.now()), 'ไฟล์บน GitHub');
    var age = feedAgeMinutes_(file);
    if (age !== null && age <= FILE_STALE_MINUTES) return file;
    console.warn('ไฟล์จุดความร้อนบน GitHub ' + (age === null ? 'ไม่มีเวลาซิงก์' : 'เก่า ' + age + ' นาที') + ' ถามเว็บแอประบบส่วนกลางด้วย');
  } catch (err) {
    console.warn('โหลดไฟล์จุดความร้อนบน GitHub ไม่สำเร็จ ถามเว็บแอประบบส่วนกลางแทน: ' + (err && err.message || err));
  }
  try {
    return newerFeed_(file, readGasFeed_(file ? 1 : FEED_TRIES));
  } catch (err) {
    if (!file) throw err;
    console.warn('ถามเว็บแอประบบส่วนกลางไม่สำเร็จ ใช้ไฟล์บน GitHub: ' + (err && err.message || err));
    return file;
  }
}

function readGasFeed_(tries) {
  var lastErr = null;
  for (var i = 0; i < tries; i++) {
    if (i) Utilities.sleep(FEED_RETRY_WAIT_MS);
    try {
      return feedFrom_(fetchJson_(HOTSPOT_FEED_URL), 'เว็บแอประบบส่วนกลาง');
    } catch (err) {
      lastErr = err;
      console.warn('ถามเว็บแอประบบส่วนกลางครั้งที่ ' + (i + 1) + '/' + tries + ' ไม่สำเร็จ: ' + err);
    }
  }
  throw new Error('โหลดจุดความร้อนจากระบบส่วนกลางไม่สำเร็จ ' + tries + ' ครั้ง: ' + (lastErr && lastErr.message || lastErr));
}

function feedFrom_(data, source) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(source + ' ตอบผิดรูปแบบ');
  if (data.error) throw new Error(source + ' แจ้งข้อผิดพลาด: ' + data.error);
  return { points: Array.isArray(data.points) ? data.points : [], updated: data.updated || null, source: source };
}

// ชุดที่ซิงก์ทีหลัง (เวลาเท่ากันหรือไม่ทราบเวลา: ใช้ชุดแรก)
function newerFeed_(a, b) {
  if (!a) return b;
  if (!b) return a;
  var ta = Date.parse(a.updated), tb = Date.parse(b.updated);
  return !isNaN(tb) && (isNaN(ta) || tb > ta) ? b : a;
}

function staleFeedText_(feed) {
  return 'ก่อนรอบนี้ข้อมูลจุดความร้อนส่วนกลางไม่ได้ซิงก์มา ' + feed.staleMinutes + ' นาที (ปกติทุก 30 นาที) ' +
    'สคริปต์นี้สั่งซิงก์เองแล้ว แต่ควรตรวจทริกเกอร์ scheduledSync ของโปรเจกต์ระบบส่วนกลาง (ระหว่างนั้นหน้าเว็บก็เห็นข้อมูลเก่า)';
}

function feedAgeMinutes_(feed) {
  var t = Date.parse(feed && feed.updated);
  return isNaN(t) ? null : Math.max(0, Math.round((Date.now() - t) / 60000));
}

// "ซิงก์ 2 ธ.ค. 15:30 น. (12 นาทีก่อน) · อ่านจากไฟล์บน GitHub" และบอกถ้าก่อนหน้านี้ข้อมูลค้างจนสคริปต์ต้องสั่งซิงก์เอง
function feedSyncText_(feed) {
  var age = feedAgeMinutes_(feed);
  var txt = age === null ? 'ไม่ทราบเวลาซิงก์' : 'ซิงก์ ' + thaiTime_(Date.parse(feed.updated)) + ' (' + age + ' นาทีก่อน)';
  if (feed && feed.source) txt += ' · อ่านจาก' + feed.source;
  if (feed && feed.staleMinutes) txt += ' · ก่อนหน้านี้ข้อมูลค้าง ' + feed.staleMinutes + ' นาที สคริปต์สั่งซิงก์เอง';
  return txt;
}

// ไฟล์ JSON มี 2 รูปแบบ: อาร์เรย์ของแถว หรือ { columns, rows }
function tableRows_(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.columns) && Array.isArray(data.rows)) {
    return data.rows.map(function (r) {
      var o = {};
      data.columns.forEach(function (c, i) { o[c] = r[i]; });
      return o;
    });
  }
  return [];
}

// รวมไฟล์ JSON (ทั้ง 16 สคพ.) กับ Google Sheet ทีละสถานที่: แถวใน Sheet แทนแถวในไฟล์ที่เป็นสถานที่เดียวกัน
// (จังหวัด + site ID หรือชื่อสถานที่ถ้าไม่มี ID) สถานที่ที่มีเฉพาะในไฟล์ยังเฝ้าระวังต่อ
// แถวที่ site ID ซ้ำกันภายในแหล่งเดียวกัน (เช่น site ID 678 จ.อุตรดิตถ์ ใช้กับทั้ง อบต.บ้านหม้อ และ ทต.บ้านโคก)
// เฝ้าระวังทุกพิกัดเหมือนหน้าเว็บ ไม่ให้แถวหลังทับแถวแรก ส่วนแถวที่ site ID หรือชื่อเดียวกันและห่างกันไม่เกิน
// SAME_SITE_M เป็นสถานที่เดียวกัน (group เดียวกัน) ข้อความจึงไม่แสดงซ้ำ แถวที่พิกัดตรงกันทุกตำแหน่งตัดทิ้ง
function loadLandfills_() {
  var staticRows = [];
  for (var i = 0; i < LANDFILL_JSON_URLS.length && !staticRows.length; i++) {
    try {
      staticRows = tableRows_(fetchJson_(LANDFILL_JSON_URLS[i]));
    } catch (err) {
      console.warn('โหลดไฟล์สถานที่กำจัดขยะไม่สำเร็จ ' + LANDFILL_JSON_URLS[i] + ': ' + err);
    }
  }
  var sheetRows = [];
  for (var j = 0; j < LANDFILL_SHEET_URLS.length && !sheetRows.length; j++) {
    try {
      sheetRows = tableRows_(fetchJson_(LANDFILL_SHEET_URLS[j]));
    } catch (err) {
      console.warn('โหลดสถานที่กำจัดขยะจาก Google Sheet ไม่สำเร็จ ' + LANDFILL_SHEET_URLS[j].split('?')[0] + ': ' + err);
    }
  }
  if (!staticRows.length && !sheetRows.length) throw new Error('โหลดรายชื่อสถานที่กำจัดขยะไม่สำเร็จทั้งไฟล์และ Sheet');

  // จังหวัด → สคพ. จากไฟล์ทั้งประเทศ (ใช้แทนคอลัมน์ สคพ. ของแต่ละแถว ให้ตรงกับที่หน้าเว็บจัดจังหวัด)
  var provinceEpo = {};
  staticRows.forEach(function (r) {
    var p = text_(r['จังหวัด']);
    var e = epoOf_(r['สคพ.']);
    if (p && e && !provinceEpo[p]) provinceEpo[p] = e;
  });

  var byKey = {};
  var order = [];
  [staticRows, sheetRows].forEach(function (rows) {
    var here = {}; // key หรือ จังหวัด|ชื่อ → สถานที่ที่รับจากแหล่งนี้แล้ว
    rows.forEach(function (r) {
      var s = toSite_(r, provinceEpo);
      if (!s) return;
      var base = s.key;
      var nameKey = s.province + '|name:' + s.name;
      var kin = (here[base] || []).concat(here[nameKey] || []);
      if (kin.some(function (o) { return o.lat === s.lat && o.lon === s.lon; })) return;
      var twin = kin.filter(function (o) { return distanceM_(o.lat, o.lon, s.lat, s.lon) <= SAME_SITE_M; })[0];
      var same = here[base] || (here[base] = []);
      if (same.length) s.key = base + '#' + (same.length + 1);
      s.group = twin ? twin.group : s.key;
      same.push(s);
      if (nameKey !== base) (here[nameKey] = here[nameKey] || []).push(s);
      if (!byKey[s.key]) order.push(s.key);
      byKey[s.key] = s;
    });
  });
  return order.map(function (k) { return byKey[k]; });
}

function toSite_(r, provinceEpo) {
  var lat = parseFloat(r['ละติจูด']);
  var lon = parseFloat(r['ลองจิจูด']);
  if (!isFinite(lat) || !isFinite(lon)) return null;
  var province = text_(r['จังหวัด']);
  var name = text_(r['ชื่อสถานที่']) || 'ไม่ระบุชื่อ';
  var id = text_(r['site ID']);
  return {
    key: province + '|' + (id ? 'id:' + id : 'name:' + name),
    name: name,
    operator: text_(r['ชื่อผู้ดำเนินการ']),
    province: province,
    epo: provinceEpo[province] || epoOf_(r['สคพ.']) || '',
    status: text_(r['สถานะการดำเนินงานในปัจจุบัน']),
    lat: lat,
    lon: lon
  };
}

function text_(v) {
  return String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim();
}

// ============================================================
// 3. ข้อความ LINE
// ============================================================
function buildMessages_(found) {
  var hotspotTotal = found.newKeys.length;
  var header = '🔥 พบจุดความร้อนใกล้สถานที่กำจัดขยะ\n' +
    'ในรัศมี 500 ม. · ' + found.sites.length + ' แห่ง · จุดความร้อนใหม่ ' + hotspotTotal + ' จุด';

  var footer = alertFooter_(found);

  var blocks = found.sites.map(function (e, i) { return siteBlock_(e, i + 1); });

  // แบ่งเป็นกล่องข้อความ กล่องละไม่เกิน LINE_TEXT_LIMIT ตัวอักษร ไม่เกิน LINE_MAX_MESSAGES กล่อง
  var messages = [];
  var cur = header;
  var shown = 0;
  for (var i = 0; i < blocks.length; i++) {
    var rest = blocks.length - i;
    var isLastBox = messages.length === LINE_MAX_MESSAGES - 1;
    // กล่องสุดท้ายเผื่อที่ให้ท้ายข้อความ และบรรทัด "และอีก N แห่ง" ถ้ายังมีเหลือ
    var reserve = isLastBox ? footer.length + 80 : 0;
    if ((cur + '\n\n' + blocks[i]).length + reserve <= LINE_TEXT_LIMIT) {
      cur += '\n\n' + blocks[i];
      shown++;
      continue;
    }
    if (isLastBox) {
      cur += '\n\n…และอีก ' + rest + ' แห่ง ดูทั้งหมดบนแผนที่';
      break;
    }
    messages.push(cur);
    cur = blocks[i];
    shown++;
  }
  if ((cur + '\n\n' + footer).length <= LINE_TEXT_LIMIT) {
    cur += '\n\n' + footer;
    messages.push(cur);
  } else {
    messages.push(cur);
    if (messages.length < LINE_MAX_MESSAGES) messages.push(footer);
  }
  return messages;
}

function mapUrl_(found) {
  var epos = {};
  found.sites.forEach(function (e) { epos[e.site.epo || '?'] = true; });
  var epoList = Object.keys(epos);
  return FIRE_RADAR_URL + '?epo=' + (epoList.length === 1 && epoList[0] !== '?' ? epoList[0] : 'all') + '&sat=all';
}

function alertFooter_(found) {
  return 'ℹ️ จุดความร้อนจากดาวเทียม NASA FIRMS (VIIRS) ตำแหน่งคลาดเคลื่อนได้ราว 375 ม. ควรตรวจสอบในพื้นที่\n' +
    '🗺️ ' + mapUrl_(found);
}

function siteBlock_(e, n) {
  var s = e.site;
  var lines = ['📍 ' + n + ') ' + s.name];
  var where = [];
  if (s.operator && s.name.indexOf(s.operator) < 0) where.push(s.operator);
  if (s.province) where.push('จ.' + s.province + (s.epo ? ' (สคพ.' + s.epo + ')' : ''));
  if (where.length) lines.push(where.join(' · '));
  var sats = {};
  e.hotspots.forEach(function (h) { if (h.sat) sats[h.sat] = true; });
  lines.push('🔥 ' + e.hotspots.length + ' จุด · ใกล้สุด ' + Math.round(e.nearest) + ' ม. · ล่าสุด ' +
    thaiTime_(e.latest.time) + (Object.keys(sats).length ? ' (' + Object.keys(sats).join(', ') + ')' : ''));
  if (s.status && s.status !== 'เปิดดำเนินงาน') lines.push('สถานะ: ' + s.status);
  lines.push('https://www.google.com/maps?q=' + s.lat + ',' + s.lon);
  return lines.join('\n');
}

function thaiTime_(ms) {
  var d = new Date(ms + 7 * 3600 * 1000);
  var pad = function (x) { return String(x).padStart(2, '0'); };
  return d.getUTCDate() + ' ' + TH_MONTHS[d.getUTCMonth()] + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ' น.';
}

// ============================================================
// 4. ส่งแจ้งเตือน: LINE และ/หรือห้องแชท fireChat
// ============================================================
// สำเร็จอย่างน้อยหนึ่งช่องทาง = ถือว่าแจ้งแล้ว (ช่องทางที่ล้มเหลวบันทึกใน log ไม่ส่งซ้ำ)
function deliver_(cfg, found) {
  var done = [];
  var errors = [];
  if (cfg.token) {
    var line = sendLine_(cfg, buildMessages_(found));
    if (line.ok) done.push('LINE ' + line.okCount + ' ราย');
    line.errors.forEach(function (e) { errors.push('LINE ' + e); });
  }
  if (cfg.chatUrl) {
    var chat = sendChat_(cfg, found);
    if (chat.ok) done.push('ห้องแชท' + (chat.tagged ? ' (แจ้งตรงถึง อปท. ผู้ดำเนินการ ' + chat.tagged + ' ราย)' : ''));
    else errors.push('ห้องแชท: ' + chat.error);
  }
  return { ok: done.length > 0, okText: done.join(' · '), errors: errors };
}

// โพสต์เข้าห้องแชท: ส่งรายการสถานที่แบบมีโครงสร้าง ให้หน้าเว็บแสดงเป็นการ์ดและจับคู่ อปท. ผู้ดำเนินการ
function sendChat_(cfg, found) {
  var sites = found.sites.slice(0, 40).map(function (e) {
    var s = e.site;
    var sats = {};
    e.hotspots.forEach(function (h) { if (h.sat) sats[h.sat] = true; });
    return {
      name: s.name, operator: s.operator, province: s.province, epo: s.epo, status: s.status,
      lat: s.lat, lon: s.lon, count: e.hotspots.length, nearest: Math.round(e.nearest),
      latest: thaiTime_(e.latest.time), sats: Object.keys(sats).join(', ')
    };
  });
  var blocks = found.sites.slice(0, 40).map(function (e, i) { return siteBlock_(e, i + 1); });
  if (found.sites.length > 40) blocks.push('…และอีก ' + (found.sites.length - 40) + ' แห่ง ดูทั้งหมดบนแผนที่');
  var text = '🔥 พบจุดความร้อนใกล้สถานที่กำจัดขยะ\nในรัศมี 500 ม. · ' + found.sites.length + ' แห่ง · จุดความร้อนใหม่ ' +
    found.newKeys.length + ' จุด\n\n' + blocks.join('\n\n') + '\n\n' + alertFooter_(found);
  return chatFetch_(cfg, {
    action: 'bot',
    title: 'พบจุดความร้อนใกล้สถานที่กำจัดขยะ ' + found.sites.length + ' แห่ง',
    text: text.slice(0, 6000),
    mapUrl: mapUrl_(found),
    sites: sites
  });
}

function chatFetch_(cfg, body) {
  if (!cfg.chatSecret) return { ok: false, error: 'ยังไม่ได้ใส่ CHAT_BOT_SECRET' };
  body.secret = cfg.chatSecret;
  try {
    var res = UrlFetchApp.fetch(cfg.chatUrl, {
      method: 'post', contentType: 'text/plain', payload: JSON.stringify(body), muteHttpExceptions: true, followRedirects: true
    });
    var json = null;
    try { json = JSON.parse(res.getContentText()); } catch (err) { /* ไม่ใช่ JSON เช่น URL ผิด */ }
    if (json && json.ok) return json;
    return { ok: false, error: json && json.error ? json.error : 'HTTP ' + res.getResponseCode() + ' (ตรวจ CHAT_URL ว่าเป็น URL /exec ของ fire-chat-backend)' };
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
}

// ============================================================
// 4.1 LINE Messaging API
// ============================================================
// ส่งถึงทุกรหัสใน LINE_TO (push) หรือถึงเพื่อนทุกคนของบัญชี (broadcast) ถ้าไม่ได้ระบุ
function sendLine_(cfg, texts) {
  var messages = texts.map(function (t) { return { type: 'text', text: t }; });
  var targets = cfg.to.length ? cfg.to : [null];
  var okCount = 0;
  var errors = [];
  targets.forEach(function (to) {
    var res = to
      ? lineFetch_(cfg.token, '/message/push', { to: to, messages: messages })
      : lineFetch_(cfg.token, '/message/broadcast', { messages: messages });
    if (res.code === 200) okCount++;
    else errors.push((to || 'broadcast') + ': ' + lineError_(res));
  });
  return { ok: okCount > 0, okCount: okCount, errors: errors };
}

function lineFetch_(token, path, body) {
  var opt = { method: body ? 'post' : 'get', headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true };
  if (body) {
    opt.contentType = 'application/json';
    opt.payload = JSON.stringify(body);
  }
  var res = UrlFetchApp.fetch(LINE_API + path, opt);
  var text = res.getContentText();
  var json = null;
  try { json = JSON.parse(text); } catch (err) { /* บางคำตอบไม่ใช่ JSON */ }
  return { code: res.getResponseCode(), json: json, text: text };
}

function lineError_(res) {
  var msg = res.json && res.json.message ? res.json.message : String(res.text || '').slice(0, 200);
  var hint = res.code === 401 ? ' (token ไม่ถูกต้องหรือหมดอายุ)'
    : res.code === 429 ? ' (โควตาข้อความเดือนนี้หมด หรือส่งถี่เกินไป)'
    : res.code === 400 ? ' (รหัสผู้รับไม่ถูกต้อง หรือบอทไม่ได้อยู่ในกลุ่ม/ไม่ได้เป็นเพื่อน)'
    : '';
  return 'HTTP ' + res.code + ' ' + msg + hint;
}

function reply_(token, replyToken, text) {
  var res = lineFetch_(token, '/message/reply', { replyToken: replyToken, messages: [{ type: 'text', text: text }] });
  if (res.code !== 200) console.error('ตอบกลับ LINE ไม่สำเร็จ: ' + lineError_(res));
}

// Webhook จาก LINE (ส่วน ค. ในวิธีติดตั้ง): บอกรหัสกลุ่ม/บุคคลสำหรับใส่ LINE_TO เท่านั้น
// Apps Script อ่าน header X-Line-Signature ไม่ได้ จึงไม่เปลี่ยนการตั้งค่าใด ๆ จากคำขอนี้ แค่ตอบกลับด้วย replyToken
function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var token = settings_().token;
    if (token) (body.events || []).forEach(function (ev) { handleLineEvent_(token, ev); });
  } catch (err) {
    console.error('doPost: ' + err);
  }
  return ContentService.createTextOutput('OK');
}

function handleLineEvent_(token, ev) {
  var src = ev.source || {};
  var id = src.groupId || src.roomId || src.userId;
  if (!ev.replyToken || !id) return;
  var askedId = ev.type === 'message' && ev.message && ev.message.type === 'text' &&
    /^(รหัส|รหัสกลุ่ม|group ?id|id)$/i.test(String(ev.message.text || '').trim());
  if (ev.type !== 'join' && !askedId) return;

  var who = src.groupId ? 'กลุ่มนี้' : src.roomId ? 'ห้องแชทนี้' : 'คุณ';
  var subscribed = settings_().to.indexOf(id) >= 0;
  reply_(token, ev.replyToken,
    'ระบบแจ้งเตือนจุดความร้อนใกล้สถานที่กำจัดขยะ\nรหัสของ' + who + ':\n' + id + '\n\n' +
    (subscribed ? '✅ ' + who + 'รับการแจ้งเตือนอยู่แล้ว' : 'ให้ผู้ดูแลระบบนำรหัสนี้ไปใส่ใน LINE_TO เพื่อเริ่มรับการแจ้งเตือน'));
}

// ============================================================
// 5. บันทึกจุดที่แจ้งแล้ว (กันแจ้งซ้ำ)
// ============================================================
function hoursNow_() {
  return Math.floor(Date.now() / 3600000);
}

function loadSent_() {
  var all = props_().getProperties();
  var map = {};
  Object.keys(all).forEach(function (k) {
    if (k.indexOf(SENT_PREFIX) !== 0) return;
    try { Object.assign(map, JSON.parse(all[k])); } catch (err) { /* ข้ามค่าที่เสีย */ }
  });
  return map;
}

function saveSent_(map, maxAgeHours) {
  var p = props_();
  var oldest = hoursNow_() - maxAgeHours - SENT_EXTRA_KEEP_HOURS;
  var chunks = [];
  var cur = {};
  var size = 2;
  Object.keys(map).forEach(function (k) {
    if (map[k] < oldest) return;
    var add = k.length + 12;
    if (size + add > SENT_CHUNK_CHARS && Object.keys(cur).length) {
      chunks.push(cur);
      cur = {};
      size = 2;
    }
    cur[k] = map[k];
    size += add;
  });
  if (Object.keys(cur).length) chunks.push(cur);

  var updates = {};
  chunks.forEach(function (c, i) { updates[SENT_PREFIX + i] = JSON.stringify(c); });
  var before = p.getProperties();
  if (chunks.length) p.setProperties(updates);
  Object.keys(before).forEach(function (k) {
    if (k.indexOf(SENT_PREFIX) === 0 && !Object.prototype.hasOwnProperty.call(updates, k)) p.deleteProperty(k);
  });
}

// ============================================================
// 6. ฟังก์ชันสำหรับกด Run ในหน้า Apps Script
// ============================================================
// ตรวจการตั้งค่า token ผู้รับ โควตา และแหล่งข้อมูล (ไม่ส่งข้อความ ไม่ใช้โควตา)
function checkSetup() {
  var cfg = settings_();
  var out = [];
  var ok = function (label, msg) { out.push('OK   ' + label + ': ' + msg); };
  var bad = function (label, msg) { out.push('ผิดพลาด ' + label + ': ' + msg); };

  if (!cfg.token && !cfg.chatUrl) {
    bad('ช่องทางแจ้งเตือน', 'ยังไม่ได้ใส่ LINE_CHANNEL_ACCESS_TOKEN หรือ CHAT_URL (ใส่อย่างน้อยหนึ่งอย่าง)');
  } else if (!cfg.token) {
    ok('LINE', 'ไม่ได้ใช้ (ไม่ได้ใส่ LINE_CHANNEL_ACCESS_TOKEN)');
  } else {
    var info = lineFetch_(cfg.token, '/info');
    if (info.code !== 200) {
      bad('LINE token', lineError_(info));
    } else {
      ok('LINE token', 'บัญชี ' + info.json.displayName + ' (' + (info.json.basicId || '-') + ')');
      var quota = lineFetch_(cfg.token, '/message/quota');
      var used = lineFetch_(cfg.token, '/message/quota/consumption');
      if (quota.code === 200 && used.code === 200) {
        ok('โควตาเดือนนี้', quota.json.type === 'limited'
          ? 'ใช้ไป ' + used.json.totalUsage + ' จาก ' + quota.json.value + ' ข้อความ'
          : 'ไม่จำกัด (ใช้ไป ' + used.json.totalUsage + ')');
      } else {
        bad('โควตาเดือนนี้', lineError_(quota.code !== 200 ? quota : used));
      }
      if (!cfg.to.length) ok('ผู้รับ', 'ไม่ได้ใส่ LINE_TO จะส่งถึงทุกคนที่เพิ่มบัญชีนี้เป็นเพื่อน (นับโควตาตามจำนวนเพื่อน)');
      cfg.to.forEach(function (id) { describeRecipient_(cfg.token, id, ok, bad); });
    }
  }
  if (cfg.chatUrl) {
    var ping = chatFetch_(cfg, { action: 'botPing' });
    if (ping.ok) ok('ห้องแชท', ping.app + ' · สมาชิก ' + ping.members + ' คน' + (ping.push ? '' : ' (ห้องแชทยังไม่ได้ตั้งค่าการเด้งแจ้งเตือน)'));
    else bad('ห้องแชท', ping.error);
  } else {
    ok('ห้องแชท', 'ไม่ได้ใช้ (ไม่ได้ใส่ CHAT_URL)');
  }

  try {
    var found = findNewRisks_(cfg, loadSent_());
    ok('ข้อมูล', runSummary_(found));
    if (found.feed.staleMinutes) bad('ข้อมูลส่วนกลาง', staleFeedText_(found.feed));
  } catch (err) {
    bad('ข้อมูล', String(err.message || err));
  }
  ok('ขอบเขต', 'สคพ. ' + (cfg.epos.length ? cfg.epos.join(', ') : 'ทั้งหมด') +
    ' · ดาวเทียม ' + (cfg.sats.length ? cfg.sats.join(', ') : 'ทุกดวง') + ' · จุดที่ตรวจพบภายใน ' + cfg.maxAgeHours + ' ชม.');

  var hasTrigger = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'checkLandfillFireRisk'; });
  (hasTrigger ? ok : bad)('ทริกเกอร์', hasTrigger
    ? 'ตั้งแล้ว (installTriggers ตั้งให้ตรวจทุก ' + CHECK_EVERY_MINUTES + ' นาที ถ้าเคยตั้งด้วยโค้ดรุ่นเก่าซึ่งตรวจทุก 30 นาที ให้ Run installTriggers ซ้ำ)'
    : 'ยังไม่ได้ตั้ง (Run installTriggers)');
  console.log(out.join('\n'));
}

function describeRecipient_(token, id, ok, bad) {
  var kind = id.charAt(0);
  if (kind === 'C' || kind === 'R') {
    var base = kind === 'C' ? '/group/' : '/room/';
    var count = lineFetch_(token, base + id + '/members/count');
    if (count.code !== 200) return bad('ผู้รับ ' + id, lineError_(count));
    var name = '';
    if (kind === 'C') {
      var summary = lineFetch_(token, '/group/' + id + '/summary');
      if (summary.code === 200) name = 'กลุ่ม "' + summary.json.groupName + '" ';
    }
    ok('ผู้รับ ' + id, (name || (kind === 'C' ? 'กลุ่ม ' : 'ห้องแชท ')) + 'สมาชิก ' + count.json.count +
      ' คน (แจ้งเตือน 1 ครั้งใช้โควตา ' + count.json.count + ' ข้อความ)');
  } else if (kind === 'U') {
    var profile = lineFetch_(token, '/profile/' + id);
    if (profile.code !== 200) return bad('ผู้รับ ' + id, lineError_(profile) + ' ผู้รับต้องเพิ่มบัญชีนี้เป็นเพื่อนก่อน');
    ok('ผู้รับ ' + id, profile.json.displayName);
  } else {
    bad('ผู้รับ ' + id, 'รหัสต้องขึ้นต้นด้วย C (กลุ่ม) R (ห้องแชท) หรือ U (บุคคล)');
  }
}

// แสดงข้อความที่จะส่งจากข้อมูลขณะนี้ (ไม่ส่ง LINE และไม่บันทึกว่าแจ้งแล้ว)
function previewAlert() {
  var cfg = settings_();
  var found = findNewRisks_(cfg, loadSent_());
  console.log(runSummary_(found));
  if (!found.sites.length) {
    console.log('ไม่มีจุดความร้อนใหม่ในรัศมี 500 ม. จากสถานที่กำจัดขยะ จึงไม่มีข้อความที่จะส่ง');
    return;
  }
  buildMessages_(found).forEach(function (t, i, all) {
    console.log('----- กล่องข้อความ ' + (i + 1) + '/' + all.length + ' (' + t.length + ' ตัวอักษร) -----\n' + t);
  });
}

// ส่งข้อความทดสอบ 1 ครั้ง: LINE ใช้โควตา 1 ข้อความต่อผู้รับ 1 คน · ห้องแชทโพสต์โดยไม่เด้งแจ้งเตือน
function sendTestMessage() {
  var cfg = settings_();
  if (!cfg.token && !cfg.chatUrl) throw new Error('ยังไม่ได้ใส่ LINE_CHANNEL_ACCESS_TOKEN หรือ CHAT_URL ใน Script properties');
  var text = '✅ ทดสอบระบบแจ้งเตือนจุดความร้อนใกล้สถานที่กำจัดขยะ (รัศมี 500 ม.)\n' +
    'ถ้าเห็นข้อความนี้ แปลว่าการแจ้งเตือนจะส่งมาที่นี่\n🗺️ ' + FIRE_RADAR_URL;
  if (cfg.token) {
    var result = sendLine_(cfg, [text]);
    console.log(result.ok ? 'LINE: ส่งแล้ว ' + result.okCount + ' ราย' : 'LINE: ส่งไม่สำเร็จ');
    if (result.errors.length) console.error(result.errors.join('\n'));
  }
  if (cfg.chatUrl) {
    var chat = chatFetch_(cfg, { action: 'bot', title: 'ทดสอบระบบแจ้งเตือน', text: text, mapUrl: FIRE_RADAR_URL, sites: [], quiet: true });
    if (chat.ok) console.log('ห้องแชท: โพสต์ข้อความทดสอบแล้ว (ข้อความที่ ' + chat.id + ')');
    else console.error('ห้องแชท: ' + chat.error);
  }
}

// ตั้งให้ตรวจเองทุก CHECK_EVERY_MINUTES นาที (Run ครั้งเดียว รันซ้ำได้ ไม่สร้างซ้อน)
function installTriggers() {
  removeTriggers();
  ScriptApp.newTrigger('checkLandfillFireRisk').timeBased().everyMinutes(CHECK_EVERY_MINUTES).create();
  console.log('ตั้งทริกเกอร์แล้ว: ตรวจทุก ' + CHECK_EVERY_MINUTES + ' นาที');
}

function removeTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'checkLandfillFireRisk') ScriptApp.deleteTrigger(t);
  });
}

// หาสาเหตุที่ไม่ได้รับแจ้งเตือน: ไล่ทุกจุดความร้อนในระบบที่ห่างสถานที่กำจัดขยะไม่เกิน 2 กม. (ทุก สคพ.)
// แล้วบอกทีละจุดว่าแจ้งแล้ว รอแจ้งรอบถัดไป หรือไม่แจ้งเพราะอะไร
// (ไม่ส่ง LINE ไม่ใช้โควตา และไม่บันทึกว่าแจ้งแล้ว) จุดที่ไม่อยู่ในรายการ = ห่างเกิน 2 กม. หรือหลุดจากระบบส่วนกลางแล้ว
var DIAG_RADIUS_M = 2000;
var DIAG_MAX_LINES = 80;

function diagnoseNoAlert() {
  var cfg = settings_();
  var sent = loadSent_();
  var feed = loadHotspots_();
  var sites = loadLandfills_();
  var grid = siteGrid_(sites);
  var cutoff = Date.now() - cfg.maxAgeHours * 3600 * 1000;

  var reasons = [
    'รอแจ้งรอบถัดไป',
    'ห่างเกิน 500 ม. (หน้าเว็บก็ไม่นับ)',
    'สถานที่อยู่นอก ALERT_EPOS',
    'ดาวเทียมไม่อยู่ใน ALERT_SATELLITES',
    'ตรวจพบนานกว่า ' + cfg.maxAgeHours + ' ชม. (ALERT_MAX_AGE_HOURS)',
    'แจ้งแล้ว'
  ];
  var counts = reasons.map(function () { return 0; });
  var rows = [];
  var seen = {};

  feed.points.forEach(function (pt) {
    var lat = parseFloat(pt.lat);
    var lon = parseFloat(pt.lon);
    if (!isFinite(lat) || !isFinite(lon)) return;
    var near = nearbySites_(grid, lat, lon, DIAG_RADIUS_M);
    if (!near.length) return;
    var key = hotspotKey_(pt, lat, lon);
    if (seen[key]) return;
    seen[key] = true;

    var sat = satelliteName_(pt.satellite);
    var t = acqTime_(pt.date, pt.time);
    var nearest = function (list) { return list.reduce(function (a, b) { return b.dist < a.dist ? b : a; }); };
    var within = near.filter(function (x) { return x.dist <= RISK_RADIUS_M; });
    var inScope = within.filter(function (x) { return !cfg.epos.length || cfg.epos.indexOf(x.site.epo) >= 0; });
    var n = nearest(inScope.length ? inScope : within.length ? within : near);

    var r;
    if (!within.length) r = 1;
    else if (sent[key]) r = 5;
    else if (!inScope.length) r = 2;
    else if (cfg.sats.length && cfg.sats.indexOf(sat) < 0) r = 3;
    else if (!t || t < cutoff) r = 4;
    else r = 0;
    counts[r]++;

    // บันทึกเป็นรายชั่วโมง: "แจ้งแล้ว 2 ธ.ค. 14:00–14:59 น."
    var label = r === 5 ? 'แจ้งแล้ว ' + thaiTime_(sent[key] * 3600000).replace(/(\d\d):00 น\.$/, '$1:00–$1:59 น.') : reasons[r];
    rows.push({
      dist: n.dist,
      text: '[' + label + '] ' + Math.round(n.dist) + ' ม. · ' + n.site.name +
        (n.site.province ? ' จ.' + n.site.province : '') + ' (สคพ.' + (n.site.epo || '?') + ')' +
        ' · ' + (sat || '-') + ' ' + (t ? thaiTime_(t) : String(pt.date) + ' ' + String(pt.time)) +
        ' · จุดความร้อน ' + lat.toFixed(5) + ',' + lon.toFixed(5)
    });
  });

  // จุดที่ควรแจ้ง (ในรัศมี 500 ม.) ขึ้นก่อน เรียงตามระยะ
  rows.sort(function (a, b) { return (a.dist > RISK_RADIUS_M) - (b.dist > RISK_RADIUS_M) || a.dist - b.dist; });

  var hasTrigger = ScriptApp.getProjectTriggers().some(function (tr) { return tr.getHandlerFunction() === 'checkLandfillFireRisk'; });
  var out = [
    'จุดความร้อนในระบบ ' + feed.points.length + ' จุด (' + feedSyncText_(feed) + ') · สถานที่กำจัดขยะ ' + siteCount_(sites) + ' แห่ง',
    'ขอบเขตการแจ้ง: สคพ. ' + (cfg.epos.length ? cfg.epos.join(', ') : 'ทั้งหมด') +
      ' · ดาวเทียม ' + (cfg.sats.length ? cfg.sats.join(', ') : 'ทุกดวง') + ' · ภายใน ' + cfg.maxAgeHours + ' ชม.' +
      ' · ผู้รับ ' + [cfg.token ? 'LINE ' + (cfg.to.length ? cfg.to.join(', ') : 'broadcast (ทุกคนที่เป็นเพื่อนกับบัญชี)') : '',
        cfg.chatUrl ? 'ห้องแชท fireChat' : ''].filter(Boolean).join(' + '),
    'ทริกเกอร์: ' + (hasTrigger ? 'ตั้งแล้ว (ดูหน้า Executions ว่า checkLandfillFireRisk ทำงานทุก ' + CHECK_EVERY_MINUTES + ' นาทีและไม่ Failed)'
      : 'ยังไม่ได้ตั้งในบัญชีนี้ ระบบจะไม่ตรวจเอง (Run installTriggers)'),
    'จุดความร้อนที่ห่างสถานที่กำจัดขยะไม่เกิน ' + (DIAG_RADIUS_M / 1000) + ' กม.: ' + rows.length + ' จุด · ' +
      reasons.map(function (x, i) { return x.replace(/ \(.*\)$/, '') + ' ' + counts[i]; }).join(' · ')
  ];
  if (feed.staleMinutes) out.push('⚠️ ' + staleFeedText_(feed));
  if (counts[0]) {
    out.push('⚠️ มีจุดที่ควรแจ้งแต่ยังไม่ได้แจ้ง ' + counts[0] + ' จุด: ถ้าข้อมูลซิงก์มานานกว่า ' + CHECK_EVERY_MINUTES + ' นาทีแล้ว แปลว่ารอบตรวจไม่ได้ทำงาน' +
      'หรือส่งแจ้งเตือนไม่สำเร็จ ดูข้อความ error ในหน้า Executions และ Run checkSetup');
  }
  out.push('-----');
  rows.slice(0, DIAG_MAX_LINES).forEach(function (x) { out.push(x.text); });
  if (rows.length > DIAG_MAX_LINES) out.push('…และอีก ' + (rows.length - DIAG_MAX_LINES) + ' จุดที่ไกลกว่านี้');
  if (!rows.length) out.push('ไม่มีจุดความร้อนในระบบที่ห่างสถานที่กำจัดขยะไม่เกิน ' + (DIAG_RADIUS_M / 1000) + ' กม.');
  console.log(out.join('\n'));
}

// ล้างรายการจุดที่แจ้งแล้ว (รอบถัดไปจะแจ้งจุดใน ALERT_MAX_AGE_HOURS ที่ผ่านมาอีกครั้ง)
function resetSentHistory() {
  var p = props_();
  Object.keys(p.getProperties()).forEach(function (k) {
    if (k.indexOf(SENT_PREFIX) === 0) p.deleteProperty(k);
  });
  p.deleteProperty(LAST_CHECK_PROP);
  console.log('ล้างรายการจุดที่แจ้งแล้ว');
}
