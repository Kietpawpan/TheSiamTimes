/**
 * ห้องแชทเฝ้าระวังไฟไหม้บ่อขยะ สคพ.11 (backend ของ fireChat.html)
 *
 * ผู้ใช้: ผู้แทน อปท. ในนครราชสีมา ชัยภูมิ บุรีรัมย์ สุรินทร์ และเจ้าหน้าที่ สคพ.11
 *   - เข้าสู่ระบบด้วยบัญชี Google แล้วกรอกข้อมูล อปท. ผู้ดูแล (สคพ.11) อนุมัติในแอป
 *   - แชทเป็นกลุ่มแบบ LINE: ข้อความ รูปภาพ ตอบกลับ ประกาศ (ผู้ดูแล)
 *   - บอทแจ้งเตือน (landfill-fire-line-alert.gs) โพสต์จุดความร้อนใกล้สถานที่กำจัดขยะเข้าห้องนี้
 *     และเด้งแจ้งเตือนตรงถึง อปท. ผู้ดำเนินการสถานที่นั้น (จับคู่ชื่อ อปท. + จังหวัด)
 *   - เด้งแจ้งเตือนผ่าน Firebase Cloud Messaging (ฟรี ไม่มีโควตาต่อข้อความแบบ LINE)
 *
 * ข้อมูลเก็บใน Google Sheet 3 ชีต: สมาชิก · ข้อความ · อุปกรณ์ (รูปภาพเก็บใน Google Drive)
 *   ชีต "สมาชิก" แก้ด้วยมือได้: status = pending | active | rejected | blocked | left, role = member | admin
 *   (left = สมาชิกกด "ออกจากห้องถาวร" เอง ข้อมูลยังอยู่ ถ้าเขาขอให้ลบ ใช้ปุ่ม "ลบผู้ใช้" ในหน้าสมาชิกของแอป)
 *   ลบผู้ใช้ในแอป: ลบแถวสมาชิกและเครื่อง และเปลี่ยนชื่อในข้อความที่เขาเคยส่งเป็น "ผู้ใช้ที่ถูกลบ" ในทุกเครื่อง
 *   ผู้ดูแลมี 2 แบบ:
 *     - ผู้ดูแลหลัก = อีเมลใน ADMIN_EMAILS ทำได้ทุกอย่าง (ตั้ง/ถอนผู้ดูแล ระงับ ลบผู้ใช้ ลบข้อความ ประกาศ)
 *       ถูกระงับ ถอน หรือลบจากแอปไม่ได้ ต้องแก้ ADMIN_EMAILS แล้ว Run clearCache
 *     - ผู้ดูแลที่ผู้ดูแลหลักตั้งในแอป อนุมัติผู้สมัครได้อย่างเดียว (เห็นอีเมลและเบอร์โทรของสมาชิกและผู้สมัคร)
 *   (แก้แล้ว Run clearCache ให้มีผลทันที ไม่อย่างนั้นมีผลภายใน 10 นาที
 *    ระงับสมาชิกด้วยปุ่ม "ระงับ" ในแอปจะดีที่สุด ถ้าแก้ status ในชีตเอง ต้อง Run clearCache
 *    เพื่อหยุดการแจ้งเตือนที่เด้งถึงเครื่องของเขาด้วย)
 *   ชีต "ข้อความ" ห้ามลบแถว แทรกแถว หรือเรียงลำดับ (เลขข้อความ = เลขแถว - 1)
 *   ซ่อนข้อความ: ลบในแอป หรือใส่ TRUE ในคอลัมน์ deleted แล้ว Run clearCache
 *   (ลบเนื้อหาออกจริง: ล้างช่อง text และ image ของแถวนั้นด้วย ถ้ามีรูป ลบไฟล์ตามรหัสในช่อง image จากโฟลเดอร์รูป)
 *
 * ==================== วิธีติดตั้ง ====================
 * ก. สคริปต์และฐานข้อมูล
 *   1. https://script.google.com > New project > วางโค้ดไฟล์นี้ทั้งไฟล์ > Save
 *   2. Project Settings (รูปเฟือง) > Script properties > Add:
 *        ADMIN_EMAILS   อีเมล Google ของผู้ดูแล (สคพ.11) คั่นด้วยจุลภาค เป็นผู้ดูแลทันทีโดยไม่ต้องอนุมัติ
 *   3. เลือกฟังก์ชัน setup > Run > อนุญาตสิทธิ์
 *      ระบบสร้าง Google Sheet + โฟลเดอร์รูปภาพใน Drive + รหัสลับ แล้วแสดง BOT_SECRET ใน Execution log
 *
 * ข. Firebase และ Google Sign-In (ใช้บัญชี Google ของหน่วยงาน)
 *   4. https://console.firebase.google.com > Create a project (เช่น firechat-epo11) ไม่ต้องเปิด Google Analytics
 *   5. Project settings (รูปเฟือง) > General > Your apps > ปุ่ม </> (Web) > ตั้งชื่อ > Register app
 *      คัดลอกก้อน firebaseConfig = { ... } ทั้งก้อน > Script property FIREBASE_CONFIG (วางทั้งก้อนได้เลย)
 *   6. Project settings > Cloud Messaging > Web Push certificates > Generate key pair
 *      คัดลอก Key pair > Script property FIREBASE_VAPID_KEY
 *      (หัวข้อ Firebase Cloud Messaging API (V1) ในหน้าเดียวกันต้องขึ้น Enabled)
 *   7. Project settings > Service accounts > Generate new private key > เปิดไฟล์ JSON ที่ได้
 *      คัดลอกข้อความทั้งไฟล์ > Script property FIREBASE_SERVICE_ACCOUNT (เป็นรหัสลับ ห้ามเผยแพร่)
 *   8. https://console.cloud.google.com > เลือกโปรเจกต์เดียวกับข้อ 4
 *      > APIs & Services > OAuth consent screen (Google Auth Platform) > ตั้งชื่อแอป อีเมลติดต่อ
 *        Audience: External > Publish app (ขอแค่ชื่อและอีเมล จึงไม่ต้องรอ Google ตรวจ)
 *      > Clients (Credentials) > Create client > Web application
 *        Authorized JavaScript origins: https://thesiamtimes.com
 *        Authorized redirect URIs:      https://thesiamtimes.com/fireChat.html
 *      คัดลอก Client ID > Script property GOOGLE_CLIENT_ID
 *
 * ค. เปิดใช้งาน
 *   9. Deploy > New deployment > Web app · Execute as: Me · Who has access: Anyone > Deploy
 *      คัดลอก URL ที่ลงท้าย /exec ไปใส่ BACKEND_URL ใน fireChat.html
 *  10. Run checkSetup ดูว่าทุกข้อขึ้น OK
 *  11. เชื่อมบอท: ในโปรเจกต์ Apps Script ของ landfill-fire-line-alert.gs > Script properties:
 *        CHAT_URL         URL /exec จากข้อ 9
 *        CHAT_BOT_SECRET  ค่า BOT_SECRET ของโปรเจกต์นี้ (ดูใน Script properties)
 *  12. ส่งลิงก์ https://thesiamtimes.com/fireChat.html ให้ อปท. ลงทะเบียน แล้วอนุมัติในแอป (ปุ่มรูปคน)
 *      iPhone ต้อง "เพิ่มไปยังหน้าจอโฮม" ก่อนจึงจะเด้งแจ้งเตือนได้ (iOS 16.4 ขึ้นไป)
 *
 * ง. สิทธิ์เปิดแผนที่ MAPS 11-K (Maps11-K.html) ใช้บัญชี Google ชุดเดียวกับห้องแชท ไม่ใช้แผนที่นี้ข้ามได้
 *  13. Script properties:
 *        MAP11K_KEY     กุญแจถอดรหัสเนื้อหาแผนที่ (เป็นรหัสลับ ห้ามเผยแพร่) เนื้อหาในไฟล์ Maps11-K.html เข้ารหัสไว้ทั้งหมด
 *        MAP11K_EMAILS  อีเมล Google ที่ให้เปิดแผนที่ได้ คั่นด้วยจุลภาค (ผู้ดูแลใน ADMIN_EMAILS เปิดได้โดยไม่ต้องใส่)
 *      สมาชิกห้องแชทคนอื่นเปิดแผนที่ไม่ได้ แก้ MAP11K_EMAILS แล้วมีผลทันที ไม่ต้อง Deploy ใหม่
 *      เครื่องที่เคยเปิดแล้วเปิดต่อแบบไม่มีสัญญาณได้ไม่เกิน 7 วัน จากนั้นต้องต่อเน็ตเพื่อตรวจสิทธิ์อีกครั้ง
 *
 * แก้โค้ดภายหลัง: วางโค้ดใหม่ > Save > Deploy > Manage deployments > แก้ (รูปดินสอ) > Version: New version
 *   (URL คงเดิม ถ้าไม่ทำขั้นนี้ เว็บยังใช้โค้ดเก่า)
 *
 * การแจ้งเตือน (ไม่ให้ 800+ คนถูกรบกวนทุกข้อความ):
 *   - ทุกคน: บอทแจ้งไฟไหม้ และข้อความ "ประกาศ" ของผู้ดูแล
 *   - อปท. ผู้ดำเนินการสถานที่ที่พบจุดความร้อน: แจ้งตรงถึงตัว
 *   - ข้อความที่มีคนตอบกลับเรา
 *   - ทุกข้อความในห้อง: เฉพาะคนที่เปิด "แจ้งเตือนทุกข้อความ" ในหน้าตั้งค่า
 *
 * ขีดจำกัด: สมาชิกและผู้รับการแจ้งเตือนไม่จำกัด ที่มีเพดานคือคนที่เปิดแอปค้างไว้พร้อมกัน
 *   Apps Script รับคำขอพร้อมกันได้ราว 30 รายการ หน้าเว็บที่เปิดอยู่ถามข้อความใหม่ทุก 5 วินาทีเมื่อมีคนคุยกัน
 *   15 วินาทีเมื่อเงียบ 30 วินาทีเมื่อเปิดทิ้งไว้เกิน 20 นาที และถามห่างขึ้นเอง (ถึง 1 นาที) เมื่อเซิร์ฟเวอร์ตอบช้าหรือไม่ว่าง
 *   การถามข้อความใหม่ไม่ล็อกระบบ และส่วนใหญ่ตอบจาก cache โดยไม่เปิดชีต
 *   ประมาณการ (ยังไม่ได้ทดสอบโหลดจริง): เปิดพร้อมกันราว 150–300 คน ข้อความใหม่ขึ้นภายในไม่กี่วินาที
 *   มากกว่านั้นแอปถามห่างขึ้นเอง ข้อความใหม่ช้าลงเป็นหลักสิบวินาทีแต่ไม่หาย ปิดแอปแล้วยังได้รับการแจ้งเตือนตามปกติ
 *
 * โควตารายวันของ Apps Script (ไม่เสียเงิน แต่เกินแล้วใช้ไม่ได้จนครบ 24 ชม.) นับรวมทุกคำขอของทุกคนในบัญชีเจ้าของสคริปต์
 *   ที่ใกล้เพดานที่สุดคือการอ่าน Script properties: บัญชี Gmail วันละ 50,000 ครั้ง (Google Workspace 500,000)
 *   ระบบจึงเก็บค่าใน Script properties ไว้ใน cache 10 นาที การถามข้อความใหม่ไม่ต้องอ่าน properties
 *   แก้ค่าใน Script properties (เช่น ADMIN_EMAILS) แล้ว Run clearCache หรือ checkSetup ให้มีผลทันที ไม่อย่างนั้นมีผลภายใน 10 นาที
 */

// ============================================================
// 0. ค่าตั้งต้น
// ============================================================
var APP_NAME = 'ห้องเฝ้าระวังไฟบ่อขยะ สคพ.11';
var APP_URL = 'https://thesiamtimes.com/fireChat.html';
var BOT_NAME = 'บอทแจ้งเตือนไฟบ่อขยะ';
var DELETED_NAME = 'ผู้ใช้ที่ถูกลบ';
var BOT_ORG = 'ระบบอัตโนมัติ · NASA FIRMS';
var PROVINCES = ['นครราชสีมา', 'ชัยภูมิ', 'บุรีรัมย์', 'สุรินทร์'];

var SHEET_NAMES = { members: 'สมาชิก', messages: 'ข้อความ', devices: 'อุปกรณ์' };
var COLS = {
  members: ['email', 'name', 'position', 'org', 'orgKey', 'province', 'phone', 'role', 'status', 'notifyAll', 'createdAt', 'updatedAt', 'lastSeen'],
  messages: ['id', 'ts', 'time', 'type', 'email', 'name', 'org', 'text', 'image', 'replyTo', 'meta', 'deleted'],
  devices: ['token', 'email', 'platform', 'topics', 'createdAt', 'updatedAt']
};

var SESSION_DAYS = 120;           // เข้าสู่ระบบครั้งเดียวใช้ได้ 4 เดือน
var TAIL_SIZE = 120;              // ข้อความล่าสุดที่เก็บใน cache ให้หน้าเว็บถามได้เร็วโดยไม่เปิดชีต
var PAGE_SIZE = 50;               // จำนวนข้อความต่อการโหลดหนึ่งครั้ง
var MAX_CATCHUP = 300;            // หายไปนานกว่านี้ โหลดเฉพาะ PAGE_SIZE ข้อความล่าสุด
var MAX_TEXT = 3000;
var MAX_BOT_TEXT = 6000;         // หน้าเว็บแสดงรายการสถานที่จาก sites อยู่แล้ว ข้อความนี้ใช้ในชีตและการแจ้งเตือน
var MAX_IMAGE_BYTES = 5 * 1024 * 1024;
var MAX_DEVICES_PER_USER = 5;
var MAX_SENDS_PER_MINUTE = 20;
var MEMBER_CACHE_SEC = 600;
var CACHE_SEC = 21600;            // สูงสุดที่ CacheService เก็บได้ (6 ชม.)
var CACHE_MAX_BYTES = 95000;      // CacheService เก็บได้ค่าละไม่เกิน 100 KB
var SEEN_EVERY_SEC = 900;         // บันทึกเวลาใช้งานล่าสุดไม่ถี่กว่านี้
var PAIR_CODE_SEC = 600;

var TOPIC_ALERTS = 'alerts';      // ทุกคน: บอทแจ้งไฟไหม้ + ประกาศ
var TOPIC_CHAT = 'chat';          // คนที่เปิด "แจ้งเตือนทุกข้อความ"

// ============================================================
// 1. รับคำขอจากหน้าเว็บ
// ============================================================
// หน้าเว็บส่ง POST แบบ text/plain (ไม่ต้องผ่าน CORS preflight) เนื้อหาเป็น JSON { action, session, ... }
var PUBLIC_ACTIONS = {
  config: apiConfig_, login: apiLogin_, pairStart: apiPairStart_, pairCheck: apiPairCheck_,
  bot: apiBot_, botPing: apiBotPing_
};
var SESSION_ACTIONS = { me: apiMe_, register: apiRegister_, device: apiDevice_, pairApprove: apiPairApprove_, map11k: apiMap11k_ };
var MEMBER_ACTIONS = {
  sync: apiSync_, history: apiHistory_, send: apiSend_, remove: apiRemove_, members: apiMembers_,
  admin: apiAdmin_, prefs: apiPrefs_, testPush: apiTestPush_, leave: apiLeave_, deleteMember: apiDeleteMember_
};

function doPost(e) {
  propsMemo_ = null;  // Apps Script เริ่มค่าใหม่ทุกคำขออยู่แล้ว บรรทัดนี้ให้ผลเหมือนกันในชุดทดสอบ
  var req;
  try {
    req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, code: 'input', error: 'คำขอไม่ถูกต้อง' });
  }
  var action = String(req.action || '');
  try {
    var out;
    if (PUBLIC_ACTIONS.hasOwnProperty(action)) out = PUBLIC_ACTIONS[action](req);
    else if (SESSION_ACTIONS.hasOwnProperty(action)) out = SESSION_ACTIONS[action](req, sessionEmail_(req));
    else if (MEMBER_ACTIONS.hasOwnProperty(action)) out = MEMBER_ACTIONS[action](req, activeMember_(req));
    else throw fail_('input', 'ไม่รู้จักคำสั่ง ' + action);
    out = out || {};
    out.ok = true;
    return json_(out);
  } catch (err) {
    if (!err.code) console.error(action + ': ' + (err.stack || err));
    return json_({ ok: false, code: err.code || 'server', error: err.code ? err.message : 'ระบบขัดข้อง: ' + (err.message || err) });
  }
}

function doGet() {
  return json_({ ok: true, app: APP_NAME, use: APP_URL });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function fail_(code, message) {
  var err = new Error(message);
  err.code = code;
  return err;
}

function props_() {
  return PropertiesService.getScriptProperties();
}

// ค่าที่ใช้แทบทุกคำขอ เก็บใน cache ของสคริปต์ 10 นาที (ดู "โควตารายวัน" ด้านบน)
// CHAT_REV และ FIREBASE_SERVICE_ACCOUNT ไม่อยู่ในนี้: อ่านไม่บ่อย และไม่ควรเก็บกุญแจส่วนตัวของ Firebase ไว้ใน cache
var CACHED_PROPS = ['SESSION_SECRET', 'BOT_SECRET', 'ADMIN_EMAILS', 'SHEET_ID', 'DRIVE_FOLDER_ID',
  'GOOGLE_CLIENT_ID', 'FIREBASE_CONFIG', 'FIREBASE_VAPID_KEY'];
var PROPS_CACHE_KEY = 'props';
var propsMemo_ = null;  // ค่าที่อ่านแล้วในคำขอนี้ แต่ละค่าอ่านไม่เกินครั้งเดียวต่อคำขอ

function prop_(key) {
  if (!propsMemo_) propsMemo_ = {};
  if (!propsMemo_.hasOwnProperty(key) && CACHED_PROPS.indexOf(key) >= 0) {
    var shared = sharedProps_();
    CACHED_PROPS.forEach(function (k) {
      if (!propsMemo_.hasOwnProperty(k)) propsMemo_[k] = shared[k] || '';
    });
  }
  if (!propsMemo_.hasOwnProperty(key)) propsMemo_[key] = String(props_().getProperty(key) || '').trim();
  return propsMemo_[key];
}

function sharedProps_() {
  var raw = cache_().get(PROPS_CACHE_KEY);
  if (raw) {
    try { return JSON.parse(raw); } catch (err) { /* อ่านจาก Script properties ใหม่ */ }
  }
  var all = props_().getProperties();
  var o = {};
  CACHED_PROPS.forEach(function (k) { o[k] = String(all[k] || '').trim(); });
  if (o.SESSION_SECRET) cache_().put(PROPS_CACHE_KEY, JSON.stringify(o), MEMBER_CACHE_SEC);  // ยังไม่ได้ Run setup ไม่ต้องจำ
  return o;
}

function setProp_(key, value) {
  props_().setProperty(key, String(value));
  if (propsMemo_) propsMemo_[key] = String(value);
  if (CACHED_PROPS.indexOf(key) >= 0) cache_().remove(PROPS_CACHE_KEY);
}

// อ่าน Script properties ใหม่ทั้งหมด (ใช้ใน setup checkSetup clearCache หลังผู้ดูแลแก้ค่าเอง)
function refreshProps_() {
  propsMemo_ = null;
  cache_().remove(PROPS_CACHE_KEY);
}

function cache_() {
  return CacheService.getScriptCache();
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw fail_('busy', 'ระบบมีผู้ใช้งานพร้อมกันมาก ลองใหม่อีกครั้ง');
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

// ============================================================
// 2. การเข้าสู่ระบบ
// ============================================================
function apiConfig_() {
  return {
    appName: APP_NAME,
    botName: BOT_NAME,
    provinces: PROVINCES,
    clientId: prop_('GOOGLE_CLIENT_ID'),
    firebase: firebaseConfig_(),
    vapidKey: prop_('FIREBASE_VAPID_KEY')
  };
}

// วางก้อน firebaseConfig = { apiKey: "...", ... } จากหน้า Firebase ได้ทั้งก้อน (ไม่ต้องแปลงเป็น JSON)
function firebaseConfig_() {
  var raw = prop_('FIREBASE_CONFIG');
  if (!raw) return null;
  var out = {};
  var re = /["']?(\w+)["']?\s*:\s*["']([^"']*)["']/g;
  var m;
  while ((m = re.exec(raw))) out[m[1]] = m[2];
  if (!out.apiKey || !out.projectId || !out.messagingSenderId || !out.appId) return null;
  return { apiKey: out.apiKey, projectId: out.projectId, messagingSenderId: out.messagingSenderId, appId: out.appId };
}

// หน้าเว็บส่ง id_token ที่ได้จาก Google มา ตรวจกับ Google แล้วออกรหัสเข้าใช้ (session) ของระบบเอง
function apiLogin_(req) {
  var info = verifyIdToken_(String(req.idToken || ''), String(req.nonce || ''));
  var email = normEmail_(info.email);
  var m = getMember_(email);
  if (m) touchMember_(m, true);
  return {
    session: makeSession_(email),
    email: email,
    profile: { name: String(info.name || ''), picture: String(info.picture || '') },
    me: meOut_(m)
  };
}

function verifyIdToken_(idToken, nonce) {
  var clientId = prop_('GOOGLE_CLIENT_ID');
  if (!clientId) throw fail_('setup', 'ผู้ดูแลยังไม่ได้ใส่ GOOGLE_CLIENT_ID');
  if (!idToken) throw fail_('auth', 'ไม่ได้รับข้อมูลจาก Google ลองเข้าสู่ระบบใหม่');
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw fail_('auth', 'Google ไม่ยืนยันการเข้าสู่ระบบนี้ (อาจหมดอายุ) ลองเข้าสู่ระบบใหม่');
  var t = JSON.parse(res.getContentText());
  if (t.aud !== clientId) throw fail_('auth', 'การเข้าสู่ระบบนี้ไม่ได้ออกให้แอปนี้');
  if (t.iss !== 'accounts.google.com' && t.iss !== 'https://accounts.google.com') throw fail_('auth', 'ผู้ออกบัตรไม่ใช่ Google');
  if (String(t.email_verified) !== 'true' || !t.email) throw fail_('auth', 'บัญชี Google นี้ยังไม่ได้ยืนยันอีเมล');
  if (Number(t.exp) * 1000 < Date.now()) throw fail_('auth', 'การเข้าสู่ระบบหมดอายุ ลองใหม่');
  // หน้าเว็บตรวจ nonce กับค่าที่สุ่มไว้แล้ว ฝั่งนี้ตรวจซ้ำเมื่อ Google ส่ง nonce กลับมาด้วย
  if (nonce && t.nonce && t.nonce !== nonce) throw fail_('auth', 'การเข้าสู่ระบบไม่ตรงกับคำขอ ลองใหม่');
  return t;
}

// session = ข้อมูล (อีเมล + วันหมดอายุ) + ลายเซ็น HMAC ด้วย SESSION_SECRET ไม่ต้องเก็บในฐานข้อมูล
// เปลี่ยน SESSION_SECRET = ทุกคนต้องเข้าสู่ระบบใหม่
function makeSession_(email) {
  var body = Utilities.base64EncodeWebSafe(JSON.stringify({ e: email, x: Date.now() + SESSION_DAYS * 86400000 }), Utilities.Charset.UTF_8);
  return body + '.' + hmac_(body);
}

function sessionEmail_(req) {
  var tok = String(req.session || '');
  var dot = tok.lastIndexOf('.');
  if (dot < 1 || hmac_(tok.slice(0, dot)) !== tok.slice(dot + 1)) throw fail_('auth', 'กรุณาเข้าสู่ระบบ');
  var data;
  try {
    data = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(tok.slice(0, dot))).getDataAsString('UTF-8'));
  } catch (err) {
    throw fail_('auth', 'กรุณาเข้าสู่ระบบ');
  }
  if (!data.e || !(data.x > Date.now())) throw fail_('auth', 'การเข้าสู่ระบบหมดอายุ กรุณาเข้าสู่ระบบใหม่');
  return normEmail_(data.e);
}

function hmac_(text) {
  var secret = prop_('SESSION_SECRET');
  if (!secret) throw fail_('setup', 'ระบบยังไม่ได้ติดตั้ง (ผู้ดูแลต้อง Run setup)');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, secret)).replace(/=+$/, '');
}

// รหัสสมาชิกที่ส่งให้หน้าเว็บแทนอีเมล (สมาชิกทั่วไปไม่เห็นอีเมลกันและกัน)
function uid_(email) {
  if (email === 'bot') return 'bot';
  return hmac_('uid:' + email).slice(0, 12);
}

function activeMember_(req) {
  var m = getMember_(sessionEmail_(req));
  if (!m) throw fail_('register', 'ยังไม่ได้ลงทะเบียน');
  if (m.status === 'pending') throw fail_('pending', 'รอผู้ดูแล สคพ.11 อนุมัติ');
  if (m.status === 'left') throw fail_('register', 'คุณออกจากห้องแล้ว ลงทะเบียนอีกครั้งเพื่อขอกลับเข้าห้อง');
  if (m.status !== 'active') throw fail_('blocked', 'บัญชีนี้ถูกระงับการใช้งาน ติดต่อ สคพ.11');
  return m;
}

// ---------- เชื่อมเครื่องด้วยรหัส ----------
// สำหรับเครื่องที่เข้าสู่ระบบด้วย Google ไม่ได้ (เช่น แอปบนหน้าจอโฮมของ iPhone บางรุ่น)
// เครื่องใหม่ขอรหัส 6 หลัก > เครื่องที่เข้าสู่ระบบแล้วกรอกรหัส > เครื่องใหม่ได้ session ของบัญชีนั้น
function apiPairStart_() {
  var code;
  for (var i = 0; i < 5; i++) {
    code = String(100000 + Math.floor(Math.random() * 900000));
    if (!cache_().get('pair:' + code)) break;
  }
  var secret = randomSecret_();
  cache_().put('pair:' + code, JSON.stringify({ s: secret }), PAIR_CODE_SEC);
  return { code: code, pairSecret: secret, expiresIn: PAIR_CODE_SEC };
}

function apiPairApprove_(req, email) {
  var m = getMember_(email);
  if (m && (m.status === 'blocked' || m.status === 'rejected')) throw fail_('blocked', 'บัญชีนี้ถูกระงับการใช้งาน');
  var code = String(req.code || '').replace(/\D/g, '');
  var raw = cache_().get('pair:' + code);
  if (!raw) throw fail_('input', 'ไม่พบรหัสนี้ หรือรหัสหมดอายุแล้ว (รหัสใช้ได้ 10 นาที)');
  var p = JSON.parse(raw);
  p.e = email;
  cache_().put('pair:' + code, JSON.stringify(p), PAIR_CODE_SEC);
  return {};
}

function apiPairCheck_(req) {
  var code = String(req.code || '').replace(/\D/g, '');
  var raw = cache_().get('pair:' + code);
  if (!raw) throw fail_('expired', 'รหัสหมดอายุ ขอรหัสใหม่');
  var p = JSON.parse(raw);
  if (p.s !== req.pairSecret) throw fail_('expired', 'รหัสหมดอายุ ขอรหัสใหม่');
  if (!p.e) return { waiting: true };
  cache_().remove('pair:' + code);
  return { session: makeSession_(p.e), email: p.e, me: meOut_(getMember_(p.e)) };
}

// ---------- สิทธิ์เปิดแผนที่ MAPS 11-K ----------
// ให้กุญแจถอดรหัสเฉพาะผู้ดูแลใน ADMIN_EMAILS และอีเมลใน MAP11K_EMAILS (ไม่ต้องเป็นสมาชิกห้องแชท)
function apiMap11k_(req, email) {
  var m = getMember_(email);
  if (m && (m.status === 'blocked' || m.status === 'rejected')) throw fail_('blocked', 'บัญชีนี้ถูกระงับการใช้งาน ติดต่อ สคพ.11');
  if (adminEmails_().concat(emailList_(prop_('MAP11K_EMAILS'))).indexOf(email) < 0) {
    throw fail_('forbidden', 'บัญชี ' + email + ' ยังไม่ได้รับสิทธิ์เปิดแผนที่นี้ ติดต่อผู้ดูแล สคพ.11');
  }
  var key = prop_('MAP11K_KEY');
  if (!key) throw fail_('setup', 'ผู้ดูแลยังไม่ได้ใส่ MAP11K_KEY');
  return { email: email, key: key };
}

// ============================================================
// 3. สมาชิก
// ============================================================
function apiMe_(req, email) {
  var m = getMember_(email);
  if (m) touchMember_(m, false);
  // ถูกระงับโดยแก้ชีตแล้วไม่ได้ Run clearCache: หยุดการแจ้งเตือนเมื่อเขาเปิดแอป
  if (m && ['blocked', 'rejected', 'left'].indexOf(m.status) >= 0) safePush_(function () { syncTopics_(m.email); });
  return { email: email, me: meOut_(m), pending: m && m.role === 'admin' && m.status === 'active' ? pendingCount_() : undefined };
}

function apiRegister_(req, email) {
  var f = {
    name: cleanLine_(req.name, 80),
    position: cleanLine_(req.position, 80),
    org: cleanLine_(req.org, 120),
    province: cleanLine_(req.province, 40),
    phone: cleanLine_(req.phone, 30)
  };
  if (f.name.length < 4) throw fail_('input', 'กรอกชื่อ-นามสกุล');
  if (f.org.length < 3) throw fail_('input', 'กรอกชื่อ อปท. หรือหน่วยงาน');
  if (PROVINCES.indexOf(f.province) < 0) throw fail_('input', 'เลือกจังหวัด');
  if (!/^[0-9+\-\s()]{9,20}$/.test(f.phone)) throw fail_('input', 'กรอกเบอร์โทรศัพท์ที่ติดต่อได้');

  var isAdmin = adminEmails_().indexOf(email) >= 0;
  var result = withLock_(function () {
    var m = findMember_(email);
    var isNew = !m;
    var now = new Date();
    if (m && m.status === 'blocked') throw fail_('blocked', 'บัญชีนี้ถูกระงับการใช้งาน ติดต่อ สคพ.11');
    m = m || { email: email, role: isAdmin ? 'admin' : 'member', notifyAll: false, createdAt: now };
    var wasActive = m.status === 'active';
    Object.keys(f).forEach(function (k) { m[k] = f[k]; });
    m.orgKey = orgKey_(f.org);
    m.status = wasActive || isAdmin ? 'active' : 'pending';  // ลงทะเบียนใหม่หรือถูกปฏิเสธแล้วยื่นใหม่ ต้องรออนุมัติ
    m.updatedAt = now;
    m.lastSeen = now;
    saveMember_(m);
    return { member: m, notifyAdmins: m.status === 'pending' && (isNew || !wasActive) };
  });
  cache_().remove('pending');
  var m = result.member;
  if (result.notifyAdmins) {
    safePush_(function () {
      pushToEmails_(adminList_(), {
        kind: 'join', tag: 'join', url: APP_URL + '#members',
        title: '👤 มีผู้ขอเข้าร่วมห้อง',
        body: m.name + ' · ' + m.org + ' จ.' + m.province
      });
    });
  }
  if (m.status === 'active') safePush_(function () { refreshMemberTopics_(m); });
  return { me: meOut_(m) };
}

function apiMembers_(req, me) {
  var isAdmin = me.role === 'admin';
  var isMain = isMainAdmin_(me);
  var all = readRows_('members').map(fixMember_);
  var active = all.filter(function (m) { return m.status === 'active'; });
  // ผู้ดูแลทั้ง 2 แบบเห็นอีเมลและเบอร์โทร กลุ่มที่ถูกระงับ/ไม่อนุมัติ/ออกไปแล้ว เห็นเฉพาะผู้ดูแลหลัก
  var out = { members: active.map(function (m) { return memberOut_(m, isAdmin); }) };
  if (isAdmin) {
    var byOrg = {};
    active.forEach(function (m) {
      var k = m.province + '|' + m.orgKey;
      (byOrg[k] = byOrg[k] || []).push(m.name);
    });
    out.pending = all.filter(function (m) { return m.status === 'pending'; }).map(function (m) {
      var o = memberOut_(m, true);
      o.sameOrg = byOrg[m.province + '|' + m.orgKey] || [];
      return o;
    });
    if (isMain) {
      out.inactive = all.filter(function (m) { return ['blocked', 'rejected', 'left'].indexOf(m.status) >= 0; })
        .map(function (m) { return memberOut_(m, true); });
    }
  }
  return out;
}

// ผู้ดูแล: อนุมัติ ปฏิเสธ ระงับ คืนสิทธิ์ ตั้ง/ยกเลิกผู้ดูแล
function apiAdmin_(req, me) {
  if (me.role !== 'admin') throw fail_('forbidden', 'เฉพาะผู้ดูแล');
  var email = normEmail_(req.email);
  var op = String(req.op || '');
  var ops = {
    approve: { status: 'active' }, reject: { status: 'rejected' }, block: { status: 'blocked' },
    unblock: { status: 'active' }, makeAdmin: { role: 'admin' }, removeAdmin: { role: 'member' }
  };
  if (!ops[op]) throw fail_('input', 'ไม่รู้จักคำสั่ง');
  if (op !== 'approve') requireMainAdmin_(me);
  if (email === me.email && op !== 'approve') throw fail_('input', 'ทำกับบัญชีของตัวเองไม่ได้');
  if (['reject', 'block', 'removeAdmin'].indexOf(op) >= 0 && adminEmails_().indexOf(email) >= 0) {
    throw fail_('input', 'บัญชีนี้เป็นผู้ดูแลหลักตาม ADMIN_EMAILS ใน Script properties ต้องแก้ที่นั่น');
  }
  var before;
  var m = withLock_(function () {
    var x = findMember_(email);
    if (!x) throw fail_('input', 'ไม่พบสมาชิก ' + email);
    if (op === 'approve' && x.status !== 'pending') throw fail_('input', x.name + ' ไม่ได้รออนุมัติ');
    before = x.status;
    Object.keys(ops[op]).forEach(function (k) { x[k] = ops[op][k]; });
    x.updatedAt = new Date();
    saveMember_(x);
    return x;
  });
  cache_().remove('pending');
  safePush_(function () {
    if (before !== m.status) refreshMemberTopics_(m);
    if (op === 'approve' || (op === 'unblock' && before !== 'active')) {
      pushToEmails_([m.email], {
        kind: 'approved', tag: 'approved', url: APP_URL,
        title: '✅ เข้าร่วมห้องได้แล้ว', body: 'ผู้ดูแลอนุมัติ ' + m.name + ' (' + m.org + ') เข้าร่วม ' + APP_NAME
      });
    }
  });
  return { member: memberOut_(m, true) };
}

function apiPrefs_(req, me) {
  var notifyAll = req.notifyAll === true;
  var m = withLock_(function () {
    var x = findMember_(me.email);
    x.notifyAll = notifyAll;
    x.updatedAt = new Date();
    saveMember_(x);
    return x;
  });
  safePush_(function () { refreshMemberTopics_(m); });
  return { me: meOut_(m) };
}

// สมาชิกออกจากห้องถาวร: ทุกเครื่องหยุดรับแจ้งเตือน ชื่อหายจากรายชื่อ กลับมาต้องลงทะเบียนและรออนุมัติใหม่
// ข้อมูลสมาชิกยังอยู่ในชีต (status = left) ให้ผู้ดูแลเห็นว่าใครออกไป จนกว่าเจ้าตัวขอให้ลบ
function apiLeave_(req, me) {
  if (adminEmails_().indexOf(me.email) >= 0) {
    throw fail_('input', 'บัญชีนี้เป็นผู้ดูแลตาม ADMIN_EMAILS ใน Script properties ต้องลบที่นั่นก่อน');
  }
  var m = withLock_(function () {
    var x = findMember_(me.email);
    x.status = 'left';
    x.role = 'member';  // กลับมาใหม่ไม่ได้สิทธิ์ผู้ดูแลคืนเอง
    x.notifyAll = false;
    x.updatedAt = new Date();
    saveMember_(x);
    return x;
  });
  safePush_(function () {
    // ยกเลิกหัวข้อแจ้งเตือนทุกเครื่อง แล้วลบเครื่องที่ยกเลิกสำเร็จ (ที่ไม่สำเร็จเก็บไว้ให้ clearCache ลองใหม่)
    var topics = refreshMemberTopics_(m);
    var done = Object.keys(topics).filter(function (tok) { return !topics[tok].length; });
    if (done.length) removeDevices_(done);
  });
  return {};
}

// ผู้ดูแล: ลบผู้ใช้ออกทั้งหมด (เช่น เจ้าตัวขอลบข้อมูลตาม พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล)
// - ยกเลิกการแจ้งเตือนและลบทุกเครื่องของเขา แล้วลบแถวในชีตสมาชิก
// - ข้อความที่เขาเคยส่ง ข้อความที่ยกมาอ้าง และการ์ดแจ้งเตือนที่แท็กเขา เปลี่ยนเป็น "ผู้ใช้ที่ถูกลบ" (ไม่มีอีเมลและหน่วยงาน)
// - hideMessages = true: ซ่อนข้อความทั้งหมดของเขาด้วย (เนื้อหายังอยู่ในชีตเป็นหลักฐาน)
// - ทุกเครื่องโหลดข้อความชุดล่าสุดใหม่ ชื่อเดิมจึงหายจากจอทุกคน
// เขาเข้าสู่ระบบใหม่ได้ แต่ต้องลงทะเบียนและรออนุมัติเหมือนคนใหม่ (ไม่ให้กลับมา: ใช้ "ระงับ" แทน)
function apiDeleteMember_(req, me) {
  requireMainAdmin_(me);
  var email = normEmail_(req.email);
  if (email === me.email) throw fail_('input', 'ลบบัญชีของตัวเองไม่ได้');
  if (adminEmails_().indexOf(email) >= 0) {
    throw fail_('input', 'บัญชีนี้เป็นผู้ดูแลตาม ADMIN_EMAILS ใน Script properties ต้องลบที่นั่นก่อน');
  }
  if (!email || !findMember_(email)) throw fail_('input', 'ไม่พบสมาชิก ' + email);
  var hide = req.hideMessages === true;

  // ยกเลิกการแจ้งเตือนก่อน ถ้า Firebase ไม่ตอบให้หยุด ไม่อย่างนั้นเครื่องเขายังได้แจ้งเตือนไฟไหม้ต่อไปโดยไม่มีใครเห็น
  var tokens = readRows_('devices').filter(function (d) { return normEmail_(d.email) === email; })
    .map(function (d) { return String(d.token); });
  if (tokens.length && prop_('FIREBASE_SERVICE_ACCOUNT')) {
    [TOPIC_ALERTS, TOPIC_CHAT].forEach(function (topic) {
      if (topicOp_(topic, tokens, false).failed) {
        throw fail_('server', 'ยกเลิกการแจ้งเตือนของเครื่องเขาไม่สำเร็จ ยังไม่ได้ลบ ลองใหม่อีกครั้ง');
      }
    });
  }
  if (tokens.length) removeDevices_(tokens);

  var out = withLock_(function () {
    var x = findMember_(email);
    if (x) sheet_('members').deleteRow(x._row);
    var r = anonymizeMessages_(email, hide);
    SpreadsheetApp.flush();
    return r;
  });
  cache_().removeAll(['m:' + email, 'pending']);
  bumpChatRev_();
  return out;
}

// เปลี่ยนชื่อผู้ส่งเป็น "ผู้ใช้ที่ถูกลบ" ทุกที่ที่มีชื่อเขาในชีตข้อความ (ต้องเรียกภายใน withLock_)
function anonymizeMessages_(email, hide) {
  var sh = sheet_('messages');
  var n = sh.getLastRow() - 1;
  if (n < 1) return { messages: 0, hidden: 0 };
  var C = COLS.messages;
  var E = C.indexOf('email'), META = C.indexOf('meta'), DEL = C.indexOf('deleted');
  var rows = sh.getRange(2, 1, n, C.length).getValues();
  var oldUid = uid_(email);
  var newUid = uid_('');
  var theirs = {};
  var count = 0, hidden = 0;
  rows.forEach(function (r, i) {
    if (normEmail_(r[E]) !== email) return;
    theirs[Number(r[0])] = true;
    count++;
    sh.getRange(i + 2, E + 1, 1, 3).setValues([['', DELETED_NAME, '']]);  // email, name, org
    if (hide && !isTrue_(r[DEL])) {
      sh.getRange(i + 2, DEL + 1).setValue(true);
      hidden++;
    }
  });
  rows.forEach(function (r, i) {
    if (!r[META]) return;
    var meta;
    try { meta = JSON.parse(r[META]); } catch (err) { return; }
    var changed = false;
    var q = meta.reply;
    if (q && theirs[q.id]) {
      meta.reply = hide || q.deleted ? deletedQuote_({ id: q.id, uid: newUid, name: DELETED_NAME })
        : { id: q.id, uid: newUid, name: DELETED_NAME, text: q.text };
      changed = true;
    }
    (meta.sites || []).forEach(function (s) {
      var keep = (s.members || []).filter(function (p) { return p.uid !== oldUid; });
      if (s.members && keep.length !== s.members.length) {
        s.members = keep;
        changed = true;
      }
    });
    if (changed) sh.getRange(i + 2, META + 1).setValue(JSON.stringify(meta));
  });
  return { messages: count, hidden: hidden };
}

function normEmail_(e) {
  return String(e || '').trim().toLowerCase();
}

// ผู้ดูแลหลัก (อีเมลใน ADMIN_EMAILS) ทำได้ทุกอย่าง ผู้ดูแลที่ตั้งในแอปอนุมัติผู้สมัครได้อย่างเดียว
function isMainAdmin_(m) {
  return !!m && m.role === 'admin' && adminEmails_().indexOf(normEmail_(m.email)) >= 0;
}

function requireMainAdmin_(me) {
  if (me.role !== 'admin') throw fail_('forbidden', 'เฉพาะผู้ดูแล');
  if (!isMainAdmin_(me)) throw fail_('forbidden', 'เฉพาะผู้ดูแลหลัก ผู้ดูแลที่ตั้งในแอปอนุมัติผู้สมัครได้อย่างเดียว');
}

function adminEmails_() {
  return emailList_(prop_('ADMIN_EMAILS'));
}

function emailList_(text) {
  return text.toLowerCase().split(/[\s,;]+/).filter(Boolean);
}

function adminList_() {
  var list = adminEmails_();
  readRows_('members').map(fixMember_).forEach(function (m) {
    if (m.role === 'admin' && m.status === 'active' && list.indexOf(m.email) < 0) list.push(m.email);
  });
  return list;
}

// ชื่อ อปท. แบบย่อ ใช้จับคู่กับ "ชื่อผู้ดำเนินการ" ของสถานที่กำจัดขยะ (เช่น เทศบาลตำบลโนนสูง = ทต.โนนสูง)
function orgKey_(s) {
  s = String(s || '').replace(/\s+/g, '');
  var full = [
    [/^องค์การบริหารส่วนจังหวัด/, 'อบจ.'], [/^องค์การบริหารส่วนตำบล/, 'อบต.'],
    [/^เทศบาลนคร/, 'ทน.'], [/^เทศบาลเมือง/, 'ทม.'], [/^เทศบาลตำบล/, 'ทต.']
  ];
  for (var i = 0; i < full.length; i++) s = s.replace(full[i][0], full[i][1]);
  return s.replace(/^(อบจ|อบต|ทน|ทม|ทต)\.?/, '$1.').toLowerCase();
}

function findMember_(email) {
  email = normEmail_(email);
  var rows = readRows_('members');
  for (var i = 0; i < rows.length; i++) {
    if (normEmail_(rows[i].email) === email) return fixMember_(rows[i]);
  }
  return null;
}

function getMember_(email) {
  var key = 'm:' + email;
  var hit = cache_().get(key);
  if (hit) return hit === '-' ? null : JSON.parse(hit);
  var m = findMember_(email);
  cache_().put(key, m ? JSON.stringify(m) : '-', m ? MEMBER_CACHE_SEC : 30);
  return m;
}

function fixMember_(m) {
  m.email = normEmail_(m.email);
  m.status = String(m.status || 'pending').trim().toLowerCase();
  m.role = String(m.role || 'member').trim().toLowerCase();
  m.notifyAll = m.notifyAll === true || String(m.notifyAll).toUpperCase() === 'TRUE';
  ['name', 'position', 'org', 'province', 'phone'].forEach(function (k) { m[k] = String(m[k] || ''); });
  m.orgKey = orgKey_(m.org);  // คำนวณใหม่เสมอ เผื่อผู้ดูแลแก้ชื่อ อปท. ในชีต
  ['createdAt', 'updatedAt', 'lastSeen'].forEach(function (k) { m[k] = toMs_(m[k]); });
  if (adminEmails_().indexOf(m.email) >= 0) {
    m.role = 'admin';
    if (m.status === 'pending' || m.status === 'rejected') m.status = 'active';
  }
  return m;
}

// บันทึกสมาชิก (ต้องเรียกภายใน withLock_) แถวเดิมถ้ามี ไม่มีต่อท้าย
function saveMember_(m) {
  var sh = sheet_('members');
  var row = m._row;
  if (row) {
    var at = sh.getRange(row, 1).getValue();
    if (normEmail_(at) !== m.email) row = null;  // มีคนแก้ชีต แถวเลื่อน
  }
  if (!row) {
    var found = findMember_(m.email);
    row = found ? found._row : sh.getLastRow() + 1;
  }
  m._row = row;
  var o = {};
  COLS.members.forEach(function (k) { o[k] = m[k]; });
  ['createdAt', 'updatedAt', 'lastSeen'].forEach(function (k) { o[k] = m[k] ? new Date(m[k]) : ''; });
  sh.getRange(row, 1, 1, COLS.members.length).setValues([toRow_(COLS.members, o)]);
  SpreadsheetApp.flush();
  cache_().put('m:' + m.email, JSON.stringify(fixMember_(JSON.parse(JSON.stringify(m)))), MEMBER_CACHE_SEC);
}

// บันทึกเวลาใช้งานล่าสุด (ไม่ถี่กว่า SEEN_EVERY_SEC ต่อคน)
// เขียนช่องเดียวในแถวของสมาชิกโดยไม่ล็อกระบบ คนที่กำลังส่งข้อความจึงไม่ต้องรอ
// ถ้าชนกับการบันทึกทั้งแถวพร้อมกัน เวลาใช้งานล่าสุดคลาดไปไม่เกิน 15 นาที ไม่กระทบอย่างอื่น
function touchMember_(m, force) {
  var key = 'seen:' + m.email;
  if (!force && cache_().get(key)) return;
  cache_().put(key, '1', SEEN_EVERY_SEC);
  try {
    var sh = sheet_('members');
    var row = m._row;
    if (!row || normEmail_(sh.getRange(row, 1).getValue()) !== m.email) {
      // แถวเลื่อน (มีคนแทรกหรือลบแถวในชีต) หาแถวใหม่ แล้วล้าง cache ให้ครั้งหน้าจำแถวที่ถูก
      var x = findMember_(m.email);
      if (!x) return;
      row = x._row;
      cache_().remove('m:' + m.email);
    }
    sh.getRange(row, COLS.members.indexOf('lastSeen') + 1).setValue(new Date());
  } catch (err) {
    console.warn('บันทึกเวลาใช้งานไม่สำเร็จ: ' + err);
  }
}

function pendingCount_() {
  var hit = cache_().get('pending');
  if (hit !== null && hit !== undefined) return Number(hit);
  var n = readRows_('members').map(fixMember_).filter(function (m) { return m.status === 'pending'; }).length;
  cache_().put('pending', String(n), MEMBER_CACHE_SEC);
  return n;
}

function meOut_(m) {
  if (!m) return null;
  return {
    uid: uid_(m.email), email: m.email, name: m.name, position: m.position, org: m.org, province: m.province,
    phone: m.phone, role: m.role, status: m.status, notifyAll: !!m.notifyAll,
    mainAdmin: adminEmails_().indexOf(m.email) >= 0
  };
}

function memberOut_(m, full) {
  var o = {
    uid: uid_(m.email), name: m.name, position: m.position, org: m.org, province: m.province,
    role: m.role, status: m.status, lastSeen: m.lastSeen || null
  };
  if (full) {
    o.email = m.email;
    o.phone = m.phone;
    o.createdAt = m.createdAt || null;
    o.mainAdmin = adminEmails_().indexOf(m.email) >= 0;
  }
  return o;
}

// ============================================================
// 4. ข้อความ
// ============================================================
function apiSync_(req, me) {
  touchMember_(me, false);
  var after = Math.max(0, Math.floor(Number(req.after) || 0));
  // ทางลัดของคำขอส่วนใหญ่ (ไม่มีข้อความใหม่): อ่านแค่เลขข้อความล่าสุด ไม่ต้องโหลดข้อความทั้งก้อน
  var quick = tailMeta_();
  if (quick && after && after === quick.last) {
    var o = { last: quick.last, rev: quick.rev || 0, messages: [], deleted: quick.deleted };
    if (me.role === 'admin') o.pending = pendingCount_();
    return o;
  }
  var t = loadTail_();
  var out = { last: t.meta.last, rev: t.meta.rev || 0 };
  if (!after || after > t.meta.last || t.meta.last - after > MAX_CATCHUP) {
    out.reset = true;
    // cache ตัดข้อความเก่าออกเมื่อข้อความยาวมาก ถ้าเหลือไม่ถึงหนึ่งหน้า อ่านจากชีต
    var fromCache = t.list.length >= PAGE_SIZE || !t.list.length || t.list[0].id <= 1;
    out.messages = fromCache ? t.list.slice(-PAGE_SIZE) : readMessages_(Math.max(1, t.meta.last - PAGE_SIZE + 1), t.meta.last);
  } else if (after === t.meta.last) {
    out.messages = [];
  } else if (t.list.length && after >= t.list[0].id - 1) {
    out.messages = t.list.filter(function (m) { return m.id > after; });
  } else {
    out.messages = readMessages_(after + 1, t.meta.last);
  }
  out.deleted = deletedIds_(t.list);
  if (me.role === 'admin') out.pending = pendingCount_();
  return out;
}

function apiHistory_(req) {
  var before = Math.floor(Number(req.before) || 0);
  if (before <= 1) return { messages: [] };
  var from = Math.max(1, before - PAGE_SIZE);
  return { messages: readMessages_(from, before - 1), more: from > 1 };
}

function apiSend_(req, me) {
  rateLimit_(me.email);
  var text = cleanText_(req.text, MAX_TEXT);
  var announce = req.announce === true && isMainAdmin_(me);
  var replyTo = Math.floor(Number(req.replyTo) || 0);
  if (!text && !req.image) throw fail_('input', 'ยังไม่ได้พิมพ์ข้อความ');
  var image = req.image ? saveImage_(req.image) : '';

  var meta = {};
  var replyEmail = '';
  if (replyTo > 0) {
    var r = rawMessage_(replyTo);
    if (r && !isTrue_(r.deleted)) {
      meta.reply = { id: replyTo, uid: uid_(r.email), name: String(r.name), text: snippet_(r) };
      replyEmail = String(r.email);
    }
  }
  var msg = addMessage_({
    type: announce ? 'announce' : image ? 'image' : 'text',
    email: me.email, name: me.name, org: me.org, text: text, image: image,
    replyTo: meta.reply ? replyTo : '', meta: meta
  });

  safePush_(function () {
    var data = {
      kind: msg.type, id: msg.id, uid: msg.uid, tag: 'm' + msg.id, url: APP_URL,
      title: (announce ? '📢 ประกาศ · ' : '') + me.name + ' · ' + me.org,
      body: previewText_(msg)
    };
    pushTopic_(announce ? TOPIC_ALERTS : TOPIC_CHAT, data);
    if (replyEmail && replyEmail !== me.email && replyEmail !== 'bot' && !announce) {
      data.kind = 'reply';
      data.title = '↩️ ' + me.name + ' (' + me.org + ') ตอบกลับคุณ';
      pushToEmails_([replyEmail], data);
    }
  });
  return { message: msg };
}

// ลบข้อความ: เจ้าของหรือผู้ดูแล (ข้อความยังอยู่ในชีตเป็นหลักฐาน แค่ไม่แสดง)
function apiRemove_(req, me) {
  var id = Math.floor(Number(req.id) || 0);
  withLock_(function () {
    var r = rawMessage_(id);
    if (!r) throw fail_('input', 'ไม่พบข้อความ');
    if (normEmail_(r.email) !== me.email && !isMainAdmin_(me)) throw fail_('forbidden', 'ลบได้เฉพาะข้อความของตัวเอง');
    sheet_('messages').getRange(id + 1, COLS.messages.indexOf('deleted') + 1).setValue(true);
    scrubQuotes_([id]);
    SpreadsheetApp.flush();
    var t = loadTail_();
    t.list.forEach(function (m, i) {
      if (m.id === id) t.list[i] = deletedOut_(m);
      else if (m.reply && m.reply.id === id) m.reply = deletedQuote_(m.reply);
    });
    saveTail_(t.list, t.meta);
  });
  return { id: id };
}

// ข้อความที่ตอบกลับข้อความที่ถูกลบ: ลบข้อความต้นฉบับที่ยกมาอ้าง (เก็บแค่ว่าตอบใคร) ไม่ให้เห็นเนื้อหาที่ลบไปแล้ว
// ต้องเรียกภายใน withLock_ คืนจำนวนข้อความที่แก้
function scrubQuotes_(ids) {
  if (!ids.length) return 0;
  var sh = sheet_('messages');
  var n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  var want = {};
  ids.forEach(function (id) { want[id] = true; });
  var col = COLS.messages.indexOf('replyTo') + 1;  // replyTo กับ meta อยู่ติดกัน
  var rows = sh.getRange(2, col, n, 2).getValues();
  var changed = 0;
  rows.forEach(function (r, i) {
    if (!want[Number(r[0])] || !r[1]) return;
    var meta;
    try { meta = JSON.parse(r[1]); } catch (err) { return; }
    if (!meta.reply || meta.reply.deleted) return;
    meta.reply = deletedQuote_(meta.reply);
    sh.getRange(i + 2, col + 1).setValue(JSON.stringify(meta));
    changed++;
  });
  return changed;
}

function deletedQuote_(q) {
  return { id: q.id, uid: q.uid, name: q.name, deleted: true };
}

// เพิ่มข้อความ (เลขข้อความ = เลขแถว - 1) แล้วอัปเดต cache ข้อความล่าสุด
function addMessage_(m) {
  return withLock_(function () {
    var sh = sheet_('messages');
    var id = Math.max(1, sh.getLastRow());
    var now = Date.now();
    var row = {
      id: id, ts: now, time: new Date(now), type: m.type, email: m.email, name: m.name, org: m.org,
      text: m.text || '', image: m.image || '', replyTo: m.replyTo || '',
      meta: m.meta && Object.keys(m.meta).length ? JSON.stringify(m.meta) : '', deleted: false
    };
    sh.getRange(id + 1, 1, 1, COLS.messages.length).setValues([toRow_(COLS.messages, row)]);
    SpreadsheetApp.flush();
    var out = messageOut_(row);
    var t = loadTail_();
    t.list = t.list.filter(function (x) { return x.id < id; });
    t.list.push(out);
    if (t.list.length > TAIL_SIZE) t.list = t.list.slice(-TAIL_SIZE);
    t.meta.last = id;
    saveTail_(t.list, t.meta);
    return out;
  });
}

function rawMessage_(id) {
  if (!(id >= 1)) return null;
  var sh = sheet_('messages');
  if (id + 1 > sh.getLastRow()) return null;
  var o = toObj_(COLS.messages, sh.getRange(id + 1, 1, 1, COLS.messages.length).getValues()[0]);
  return Number(o.id) === id ? o : null;
}

function readMessages_(fromId, toId) {
  var sh = sheet_('messages');
  var last = sh.getLastRow() - 1;
  toId = Math.min(toId, last);
  if (fromId > toId) return [];
  return sh.getRange(fromId + 1, 1, toId - fromId + 1, COLS.messages.length).getValues()
    .map(function (r) { return messageOut_(toObj_(COLS.messages, r)); })
    .filter(function (m) { return m.id > 0; });
}

// รูปแบบข้อความที่ส่งให้หน้าเว็บ (ไม่มีอีเมล)
function messageOut_(o) {
  var meta = {};
  try { meta = o.meta ? JSON.parse(o.meta) : {}; } catch (err) { meta = {}; }
  var m = {
    id: Number(o.id), ts: Number(o.ts) || toMs_(o.time), type: String(o.type || 'text'),
    uid: uid_(normEmail_(o.email)), name: String(o.name || ''), org: String(o.org || '')
  };
  if (isTrue_(o.deleted)) return deletedOut_(m);
  m.text = String(o.text || '');
  if (o.image) m.image = String(o.image);
  if (meta.reply) m.reply = meta.reply;
  if (meta.title) m.title = meta.title;
  if (meta.sites) m.sites = meta.sites;
  if (meta.mapUrl) m.mapUrl = meta.mapUrl;
  return m;
}

function deletedOut_(m) {
  return { id: m.id, ts: m.ts, type: m.type, uid: m.uid, name: m.name, org: m.org, deleted: true };
}

// ---------- cache ข้อความล่าสุด ----------
// หน้าเว็บถามข้อความใหม่ทุกไม่กี่วินาที ตอบจาก cache โดยไม่เปิดชีต
function loadTail_() {
  var c = cache_().getAll(['tail', 'tailMeta']);
  if (c.tail && c.tailMeta) {
    try {
      return { list: JSON.parse(c.tail), meta: JSON.parse(c.tailMeta) };
    } catch (err) { /* cache เสีย สร้างใหม่ */ }
  }
  var last = Math.max(0, sheet_('messages').getLastRow() - 1);
  var list = last ? readMessages_(Math.max(1, last - TAIL_SIZE + 1), last) : [];
  var meta = { last: last, rev: chatRev_() };
  saveTail_(list, meta);
  return { list: list, meta: meta };
}

// รุ่นของข้อความย้อนหลัง: เปลี่ยนเมื่อผู้ดูแลแก้ข้อความเก่า (ลบผู้ใช้ หรือแก้ชีตแล้ว Run clearCache)
// หน้าเว็บเห็นรุ่นเปลี่ยน จะโหลดข้อความชุดล่าสุดใหม่ทั้งหมดแทนข้อความที่จำไว้ในเครื่อง
function chatRev_() {
  return Number(prop_('CHAT_REV')) || 0;
}

function bumpChatRev_() {
  setProp_('CHAT_REV', Date.now());
  cache_().removeAll(['tail', 'tailMeta']);
}

// เลขข้อความล่าสุดและข้อความที่ถูกลบ (ค่าเล็ก อ่านได้เร็ว) ค่าจากโค้ดรุ่นก่อนที่ไม่มี deleted ถือว่าไม่มี
function tailMeta_() {
  var raw = cache_().get('tailMeta');
  if (!raw) return null;
  try {
    var meta = JSON.parse(raw);
    return Array.isArray(meta.deleted) ? meta : null;
  } catch (err) {
    return null;
  }
}

function deletedIds_(list) {
  return list.filter(function (m) { return m.deleted; }).map(function (m) { return m.id; });
}

function saveTail_(list, meta) {
  var s = JSON.stringify(list);
  while (utf8Bytes_(s) > CACHE_MAX_BYTES && list.length > 1) {
    list = list.slice(Math.ceil(list.length / 4));
    s = JSON.stringify(list);
  }
  meta.deleted = deletedIds_(list);
  try {
    cache_().putAll({ tail: s, tailMeta: JSON.stringify(meta) }, CACHE_SEC);
  } catch (err) {
    // ข้อความเดียวใหญ่เกิน cache: ไม่เก็บ รอบถัดไปอ่านจากชีตแทน (ช้ากว่าแต่ถูกต้อง)
    console.warn('เก็บ cache ข้อความล่าสุดไม่ได้: ' + err);
    cache_().removeAll(['tail', 'tailMeta']);
  }
}

// ---------- รูปภาพ ----------
function saveImage_(img) {
  var mime = String(img && img.mime || '');
  if (!/^image\/(jpeg|png|webp)$/.test(mime)) throw fail_('input', 'รองรับเฉพาะรูป JPEG PNG WEBP');
  var data = String(img.data || '');
  if (data.length > MAX_IMAGE_BYTES * 1.4) throw fail_('input', 'รูปใหญ่เกินไป');
  var bytes = Utilities.base64Decode(data);
  if (bytes.length > MAX_IMAGE_BYTES) throw fail_('input', 'รูปใหญ่เกินไป');
  var folderId = prop_('DRIVE_FOLDER_ID');
  if (!folderId) throw fail_('setup', 'ยังไม่ได้ติดตั้งโฟลเดอร์รูปภาพ (ผู้ดูแลต้อง Run setup)');
  var name = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd-HHmmss') + '-' + randomSecret_().slice(0, 6) + '.' + mime.split('/')[1];
  var file = DriveApp.getFolderById(folderId).createFile(Utilities.newBlob(bytes, mime, name));
  // เปิดดูได้เฉพาะผู้ที่มีลิงก์ (รหัสไฟล์สุ่ม เดาไม่ได้) หน้าเว็บจึงแสดงรูปได้โดยไม่ต้องล็อกอิน Google Drive
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}

// ---------- ข้อความช่วย ----------
function cleanText_(v, max) {
  return String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/\n{4,}/g, '\n\n\n').trim().slice(0, max);
}

function cleanLine_(v, max) {
  return cleanText_(v, max * 2).replace(/\s+/g, ' ').slice(0, max);
}

function snippet_(r) {
  var t = String(r.text || '').replace(/\s+/g, ' ');
  if (!t) t = r.image ? '[รูปภาพ]' : String(r.type) === 'alert' ? '[แจ้งเตือนไฟไหม้]' : '';
  return t.length > 90 ? t.slice(0, 90) + '…' : t;
}

function previewText_(m) {
  var t = String(m.text || '').replace(/\s+/g, ' ');
  if (m.image) t = '📷 รูปภาพ' + (t ? ' · ' + t : '');
  return t.length > 160 ? t.slice(0, 160) + '…' : t;
}

function rateLimit_(email) {
  var key = 'rate:' + email;
  var n = Number(cache_().get(key) || 0) + 1;
  if (n > MAX_SENDS_PER_MINUTE) throw fail_('busy', 'ส่งข้อความถี่เกินไป รอสักครู่');
  cache_().put(key, String(n), 60);
}

// ============================================================
// 5. บอทแจ้งเตือน (เรียกจาก landfill-fire-line-alert.gs)
// ============================================================
function checkBot_(req) {
  var secret = prop_('BOT_SECRET');
  if (!secret || String(req.secret || '') !== secret) throw fail_('forbidden', 'BOT_SECRET ไม่ถูกต้อง');
}

function apiBotPing_(req) {
  checkBot_(req);
  var members = readRows_('members').map(fixMember_).filter(function (m) { return m.status === 'active'; });
  return { app: APP_NAME, members: members.length, push: !!prop_('FIREBASE_SERVICE_ACCOUNT') };
}

// req: { secret, title, text, mapUrl, sites: [{ name, operator, province, epo, status, lat, lon, count, nearest, latest, sats }], quiet }
// quiet = โพสต์อย่างเดียวไม่เด้งแจ้งเตือน (ใช้ทดสอบ)
function apiBot_(req) {
  checkBot_(req);
  var title = cleanLine_(req.title, 200) || 'พบจุดความร้อนใกล้สถานที่กำจัดขยะ';
  var text = cleanText_(req.text, MAX_BOT_TEXT);
  var sites = (Array.isArray(req.sites) ? req.sites : []).slice(0, 40).map(function (s) {
    var num = function (v) { var n = Number(v); return isFinite(n) ? n : null; };
    return {
      name: cleanLine_(s.name, 200), operator: cleanLine_(s.operator, 120), province: cleanLine_(s.province, 60),
      epo: cleanLine_(s.epo, 5), status: cleanLine_(s.status, 100), lat: num(s.lat), lon: num(s.lon),
      count: num(s.count), nearest: num(s.nearest), latest: cleanLine_(s.latest, 60), sats: cleanLine_(s.sats, 60)
    };
  });

  // จับคู่ "ชื่อผู้ดำเนินการ" ของสถานที่กับ อปท. ที่ลงทะเบียน (ชื่อย่อ + จังหวัดเดียวกัน)
  var byOrg = {};
  readRows_('members').map(fixMember_).forEach(function (m) {
    if (m.status !== 'active') return;
    var k = m.province + '|' + m.orgKey;
    (byOrg[k] = byOrg[k] || []).push(m);
  });
  var tagged = {};
  sites.forEach(function (s) {
    var ms = s.operator ? byOrg[s.province + '|' + orgKey_(s.operator)] || [] : [];
    s.members = ms.map(function (m) { return { uid: uid_(m.email), name: m.name, org: m.org }; });
    ms.forEach(function (m) { if (!tagged[m.email]) tagged[m.email] = s; });
  });

  var msg = addMessage_({
    type: 'alert', email: 'bot', name: BOT_NAME, org: BOT_ORG, text: text,
    meta: { title: title, sites: sites, mapUrl: cleanLine_(req.mapUrl, 400) }
  });

  if (req.quiet !== true) {
    safePush_(function () {
      var names = sites.slice(0, 3).map(function (s) { return s.name + (s.province ? ' จ.' + s.province : ''); });
      var body = names.join(' · ') + (sites.length > 3 ? ' และอีก ' + (sites.length - 3) + ' แห่ง' : '');
      var base = { kind: 'alert', id: msg.id, uid: 'bot', tag: 'm' + msg.id, url: APP_URL };
      pushTopic_(TOPIC_ALERTS, Object.assign({}, base, { title: '🔥 ' + title, body: body || text.slice(0, 160) }));
      Object.keys(tagged).forEach(function (email) {
        var s = tagged[email];
        pushToEmails_([email], Object.assign({}, base, {
          title: '🔥 พบจุดความร้อนใกล้สถานที่กำจัดขยะของ ' + (s.operator || 'หน่วยงานคุณ'),
          body: s.name + (s.count ? ' · ' + s.count + ' จุด' : '') + (s.nearest != null ? ' ใกล้สุด ' + Math.round(s.nearest) + ' ม.' : '') +
            ' · โปรดตรวจสอบพื้นที่'
        }));
      });
    });
  }
  return { id: msg.id, tagged: Object.keys(tagged).length };
}

// ============================================================
// 6. การแจ้งเตือน (Firebase Cloud Messaging)
// ============================================================
function safePush_(fn) {
  if (!prop_('FIREBASE_SERVICE_ACCOUNT')) return;
  try {
    fn();
  } catch (err) {
    console.error('ส่งการแจ้งเตือนไม่สำเร็จ: ' + (err.stack || err));
  }
}

function serviceAccount_() {
  var raw = prop_('FIREBASE_SERVICE_ACCOUNT');
  if (!raw) throw fail_('setup', 'ยังไม่ได้ใส่ FIREBASE_SERVICE_ACCOUNT');
  try {
    var sa = JSON.parse(raw);
    if (!sa.client_email || !sa.private_key || !sa.project_id) throw new Error('missing');
    return sa;
  } catch (err) {
    throw fail_('setup', 'FIREBASE_SERVICE_ACCOUNT ต้องเป็นข้อความทั้งไฟล์ JSON ของ service account');
  }
}

// access token ของ service account (JWT ลงนามด้วย private key) เก็บใน cache 50 นาที
function googleAccessToken_() {
  var hit = cache_().get('fcmAccess');
  if (hit) return hit;
  var sa = serviceAccount_();
  var now = Math.floor(Date.now() / 1000);
  var b64 = function (o) { return Utilities.base64EncodeWebSafe(JSON.stringify(o), Utilities.Charset.UTF_8).replace(/=+$/, ''); };
  var input = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  });
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(input, sa.private_key)).replace(/=+$/, '');
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post', muteHttpExceptions: true,
    payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: input + '.' + sig }
  });
  if (res.getResponseCode() !== 200) throw new Error('ขอ access token ไม่สำเร็จ: HTTP ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 200));
  var token = JSON.parse(res.getContentText()).access_token;
  cache_().put('fcmAccess', token, 3000);
  return token;
}

// ข้อความแบบ data ล้วน ให้ service worker ของหน้าเว็บแสดงเอง (ไม่เด้งซ้ำถ้าเปิดแอปอยู่)
function fcmBody_(target, data) {
  var d = {};
  Object.keys(data).forEach(function (k) { d[k] = String(data[k] == null ? '' : data[k]).slice(0, 1000); });
  var msg = { data: d, webpush: { headers: { Urgency: 'high', TTL: '86400' } } };
  Object.keys(target).forEach(function (k) { msg[k] = target[k]; });
  return JSON.stringify({ message: msg });
}

function fcmRequest_(target, data, access) {
  return {
    url: 'https://fcm.googleapis.com/v1/projects/' + serviceAccount_().project_id + '/messages:send',
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + access },
    payload: fcmBody_(target, data)
  };
}

function pushTopic_(topic, data) {
  var req = fcmRequest_({ topic: topic }, data, googleAccessToken_());
  var res = UrlFetchApp.fetch(req.url, req);
  if (res.getResponseCode() !== 200) {
    console.error('ส่งแจ้งเตือนหัวข้อ ' + topic + ' ไม่สำเร็จ: HTTP ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
    return false;
  }
  return true;
}

// แจ้งเตือนส่วนตัว (ตอบกลับคุณ แท็ก อปท. ฯลฯ) ส่งถึงเฉพาะสมาชิกที่ใช้งานได้ ผู้ถูกระงับไม่ได้รับ
function pushToEmails_(emails, data) {
  var want = {};
  emails.forEach(function (e) {
    var m = getMember_(normEmail_(e));
    if (m && m.status === 'active') want[m.email] = true;
  });
  var devices = readRows_('devices').filter(function (d) { return want[normEmail_(d.email)]; });
  return pushToDevices_(devices, data);
}

function pushToDevices_(devices, data) {
  if (!devices.length) return { sent: 0, failed: 0 };
  var access = googleAccessToken_();
  var sent = 0;
  var dead = [];
  for (var i = 0; i < devices.length; i += 50) {
    var chunk = devices.slice(i, i + 50);
    var responses = UrlFetchApp.fetchAll(chunk.map(function (d) { return fcmRequest_({ token: String(d.token) }, data, access); }));
    responses.forEach(function (r, j) {
      var code = r.getResponseCode();
      if (code === 200) sent++;
      else if (code === 404 || /UNREGISTERED|not a valid FCM registration token/i.test(r.getContentText())) dead.push(String(chunk[j].token));
      else console.error('ส่งแจ้งเตือนถึงอุปกรณ์ไม่สำเร็จ: HTTP ' + code + ' ' + r.getContentText().slice(0, 200));
    });
  }
  if (dead.length) removeDevices_(dead);
  return { sent: sent, failed: devices.length - sent };
}

// สมัคร/ยกเลิกหัวข้อแจ้งเตือนของอุปกรณ์ (คืนค่า true ต่ออุปกรณ์ที่สำเร็จ)
function topicOp_(topic, tokens, add) {
  if (!tokens.length) return [];
  var res = UrlFetchApp.fetch('https://iid.googleapis.com/iid/v1:' + (add ? 'batchAdd' : 'batchRemove'), {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + googleAccessToken_(), access_token_auth: 'true' },
    payload: JSON.stringify({ to: '/topics/' + topic, registration_tokens: tokens })
  });
  if (res.getResponseCode() !== 200) {
    console.error((add ? 'สมัคร' : 'ยกเลิก') + 'หัวข้อ ' + topic + ' ไม่สำเร็จ: HTTP ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
    var none = tokens.map(function () { return false; });
    none.failed = true;  // Firebase ไม่ตอบทั้งคำขอ (ต่างจากรหัสเครื่องบางเครื่องใช้ไม่ได้แล้ว)
    return none;
  }
  var results = (JSON.parse(res.getContentText() || '{}').results) || [];
  return tokens.map(function (t, i) { return !(results[i] && results[i].error); });
}

function wantedTopics_(m) {
  if (!m || m.status !== 'active') return [];
  return m.notifyAll ? [TOPIC_ALERTS, TOPIC_CHAT] : [TOPIC_ALERTS];
}

// ให้ทุกอุปกรณ์ของสมาชิกรับหัวข้อตามสถานะและการตั้งค่าปัจจุบัน คืนค่า { token: [หัวข้อที่สมัครสำเร็จ] }
function refreshMemberTopics_(m) {
  var devices = readRows_('devices').filter(function (d) { return normEmail_(d.email) === m.email; });
  if (!devices.length) return {};
  var want = wantedTopics_(m);
  var topicsOf = {};
  devices.forEach(function (d) { topicsOf[d.token] = splitList_(d.topics); });
  [TOPIC_ALERTS, TOPIC_CHAT].forEach(function (topic) {
    var add = want.indexOf(topic) >= 0;
    var tokens = add ? devices.map(function (d) { return String(d.token); })
      : devices.filter(function (d) { return topicsOf[d.token].indexOf(topic) >= 0; }).map(function (d) { return String(d.token); });
    var ok = topicOp_(topic, tokens, add);
    tokens.forEach(function (tok, i) {
      if (!ok[i]) return;
      var list = topicsOf[tok].filter(function (x) { return x !== topic; });
      if (add) list.push(topic);
      topicsOf[tok] = list;
    });
  });
  withLock_(function () {
    var sh = sheet_('devices');
    readRows_('devices').forEach(function (d) {
      if (topicsOf[d.token]) sh.getRange(d._row, COLS.devices.indexOf('topics') + 1).setValue(topicsOf[d.token].join(','));
    });
    SpreadsheetApp.flush();
  });
  return topicsOf;
}

// ให้หัวข้อแจ้งเตือนของทุกอุปกรณ์ตรงกับสถานะในชีตสมาชิก (เช่น ผู้ดูแลแก้ status เป็น blocked ในชีตเอง
// หรือลบแถวสมาชิกทิ้ง) แก้เฉพาะสมาชิกที่ไม่ตรง เรียกนอก withLock_ คืนจำนวนสมาชิกที่แก้
function syncTopics_(onlyEmail) {
  var members = {};
  readRows_('members').map(fixMember_).forEach(function (m) { members[m.email] = m; });
  var byEmail = {};
  readRows_('devices').forEach(function (d) {
    var e = normEmail_(d.email);
    if (!onlyEmail || e === onlyEmail) (byEmail[e] = byEmail[e] || []).push(d);
  });
  var fixed = 0;
  Object.keys(byEmail).forEach(function (e) {
    var m = members[e] || { email: e, status: 'removed' };
    var want = wantedTopics_(m).slice().sort().join(',');
    var stale = byEmail[e].some(function (d) { return splitList_(d.topics).sort().join(',') !== want; });
    if (!stale) return;
    try {
      refreshMemberTopics_(m);
      fixed++;
    } catch (err) {
      console.error('ปรับการแจ้งเตือนของ ' + e + ' ไม่สำเร็จ: ' + err);
    }
  });
  return fixed;
}

// ลงทะเบียนอุปกรณ์รับการแจ้งเตือน (หรือยกเลิกเมื่อออกจากระบบ: remove = true)
function apiDevice_(req, email) {
  var token = String(req.token || '');
  if (!/^[\w:\-.]{20,4096}$/.test(token)) throw fail_('input', 'รหัสอุปกรณ์ไม่ถูกต้อง');
  if (!prop_('FIREBASE_SERVICE_ACCOUNT')) throw fail_('setup', 'ผู้ดูแลยังไม่ได้ตั้งค่าการแจ้งเตือน (FIREBASE_SERVICE_ACCOUNT)');
  if (req.remove === true) {
    var old = readRows_('devices').filter(function (d) { return String(d.token) === token && normEmail_(d.email) === email; })[0];
    if (old) {
      splitList_(old.topics).forEach(function (t) { topicOp_(t, [token], false); });
      removeDevices_([token]);
    }
    return { removed: !!old };
  }
  var m = getMember_(email);
  if (!m) throw fail_('register', 'ลงทะเบียนก่อนเปิดการแจ้งเตือน');
  if (m.status === 'blocked' || m.status === 'rejected') throw fail_('blocked', 'บัญชีนี้ถูกระงับการใช้งาน');
  if (m.status === 'left') throw fail_('register', 'คุณออกจากห้องแล้ว');

  var platform = cleanLine_(req.platform, 80);
  var removed = withLock_(function () {
    var sh = sheet_('devices');
    var rows = readRows_('devices');
    var now = new Date();
    var mine = rows.filter(function (d) { return String(d.token) === token; })[0];
    if (mine) {
      // เครื่องเดิมเปลี่ยนบัญชี ล้างหัวข้อของบัญชีเดิม
      var topics = normEmail_(mine.email) === email ? mine.topics : '';
      sh.getRange(mine._row, 1, 1, COLS.devices.length).setValues([toRow_(COLS.devices, {
        token: token, email: email, platform: platform, topics: topics, createdAt: mine.createdAt, updatedAt: now
      })]);
    } else {
      sh.getRange(sh.getLastRow() + 1, 1, 1, COLS.devices.length).setValues([toRow_(COLS.devices, {
        token: token, email: email, platform: platform, topics: '', createdAt: now, updatedAt: now
      })]);
    }
    SpreadsheetApp.flush();
    // เก็บไม่เกิน MAX_DEVICES_PER_USER เครื่องต่อคน (ลบเครื่องที่ไม่ได้ใช้นานที่สุด)
    var own = readRows_('devices').filter(function (d) { return normEmail_(d.email) === email && String(d.token) !== token; })
      .sort(function (a, b) { return toMs_(b.updatedAt) - toMs_(a.updatedAt) || b._row - a._row; });
    return own.slice(MAX_DEVICES_PER_USER - 1).map(function (d) { return String(d.token); });
  });
  if (removed.length) removeDevices_(removed);
  var topics = refreshMemberTopics_(m)[token] || [];
  var missing = wantedTopics_(m).filter(function (t) { return topics.indexOf(t) < 0; });
  if (missing.length) throw fail_('push', 'ลงทะเบียนรับการแจ้งเตือนไม่สำเร็จ ลองใหม่ หรือแจ้งผู้ดูแลให้ Run checkSetup');
  return { topics: topics };
}

function removeDevices_(tokens) {
  var drop = {};
  tokens.forEach(function (t) { drop[t] = true; });
  withLock_(function () {
    var sh = sheet_('devices');
    readRows_('devices').filter(function (d) { return drop[String(d.token)]; })
      .sort(function (a, b) { return b._row - a._row; })
      .forEach(function (d) { sh.deleteRow(d._row); });
    SpreadsheetApp.flush();
  });
}

function apiTestPush_(req, me) {
  if (!prop_('FIREBASE_SERVICE_ACCOUNT')) throw fail_('setup', 'ผู้ดูแลยังไม่ได้ตั้งค่าการแจ้งเตือน');
  var r = pushToEmails_([me.email], {
    kind: 'test', tag: 'test', url: APP_URL,
    title: '🔔 ทดสอบการแจ้งเตือน', body: 'ถ้าเห็นข้อความนี้ แปลว่าเครื่องนี้รับการแจ้งเตือนจาก' + APP_NAME + 'ได้แล้ว'
  });
  return r;
}

// ============================================================
// 7. Google Sheet
// ============================================================
var book__ = null;

function book_() {
  if (!book__) {
    var id = prop_('SHEET_ID');
    if (!id) throw fail_('setup', 'ระบบยังไม่ได้ติดตั้ง (ผู้ดูแลต้อง Run setup)');
    book__ = SpreadsheetApp.openById(id);
  }
  return book__;
}

function sheet_(name) {
  var sh = book_().getSheetByName(SHEET_NAMES[name]);
  if (!sh) throw fail_('setup', 'ไม่พบชีต "' + SHEET_NAMES[name] + '" (ผู้ดูแลต้อง Run setup)');
  return sh;
}

function readRows_(name) {
  var sh = sheet_(name);
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  var cols = COLS[name];
  return sh.getRange(2, 1, n, cols.length).getValues().map(function (r, i) {
    var o = toObj_(cols, r);
    o._row = i + 2;
    return o;
  }).filter(function (o) { return o[cols[0]] !== '' && o[cols[0]] !== null; });
}

function toObj_(cols, r) {
  var o = {};
  cols.forEach(function (c, i) { o[c] = r[i]; });
  return o;
}

function toRow_(cols, o) {
  return cols.map(function (c) { return cell_(o[c]); });
}

// ข้อความที่ขึ้นต้นด้วย = + - @ ' หรือตัวเลข ใส่ ' นำหน้า ไม่ให้ชีตตีความเป็นสูตรหรือตัวเลข (เบอร์โทรไม่หาย 0)
function cell_(v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'string' && /^[=+\-@0-9']/.test(v)) return "'" + v;
  return v;
}

function toMs_(v) {
  if (!v) return 0;
  if (v instanceof Date) return v.getTime();
  var n = Number(v);
  if (isFinite(n)) return n;
  var t = Date.parse(v);
  return isFinite(t) ? t : 0;
}

function isTrue_(v) {
  return v === true || String(v).toUpperCase() === 'TRUE';
}

function splitList_(v) {
  return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
}

function utf8Bytes_(s) {
  return unescape(encodeURIComponent(s)).length;
}

function randomSecret_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
}

// ============================================================
// 8. ฟังก์ชันสำหรับกด Run ในหน้า Apps Script
// ============================================================
// ติดตั้งครั้งแรก (Run ซ้ำได้ ไม่สร้างซ้อน): สร้างชีต โฟลเดอร์รูป และรหัสลับ
function setup() {
  refreshProps_();
  var log = [];
  var ss;
  if (prop_('SHEET_ID')) {
    ss = SpreadsheetApp.openById(prop_('SHEET_ID'));
  } else {
    ss = SpreadsheetApp.create('ฐานข้อมูล ' + APP_NAME);
    setProp_('SHEET_ID', ss.getId());
    log.push('สร้าง Google Sheet แล้ว');
  }
  var names = Object.keys(SHEET_NAMES).map(function (k) { return SHEET_NAMES[k]; });
  Object.keys(SHEET_NAMES).forEach(function (k) {
    var sh = ss.getSheetByName(SHEET_NAMES[k]) || ss.insertSheet(SHEET_NAMES[k]);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, COLS[k].length).setValues([COLS[k]]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
  });
  ss.getSheets().forEach(function (sh) {
    if (names.indexOf(sh.getName()) < 0 && sh.getLastRow() === 0 && ss.getSheets().length > names.length) ss.deleteSheet(sh);
  });
  if (!prop_('DRIVE_FOLDER_ID')) {
    setProp_('DRIVE_FOLDER_ID', DriveApp.createFolder('รูปภาพ ' + APP_NAME).getId());
    log.push('สร้างโฟลเดอร์รูปภาพใน Google Drive แล้ว');
  }
  ['SESSION_SECRET', 'BOT_SECRET'].forEach(function (k) {
    if (!prop_(k)) {
      setProp_(k, randomSecret_());
      log.push('สร้าง ' + k + ' แล้ว');
    }
  });
  log.push('Google Sheet: ' + ss.getUrl());
  log.push('BOT_SECRET (ใส่เป็น CHAT_BOT_SECRET ในโปรเจกต์ landfill-fire-line-alert): ' + prop_('BOT_SECRET'));
  console.log(log.join('\n'));
  checkSetup();
}

// ตรวจการตั้งค่าทั้งหมด (ไม่ส่งข้อความ ไม่เด้งแจ้งเตือน)
function checkSetup() {
  refreshProps_();  // เห็นค่าที่เพิ่งใส่ใน Script properties ทันที
  var out = [];
  var ok = function (label, msg) { out.push('OK   ' + label + ': ' + msg); };
  var bad = function (label, msg) { out.push('ผิดพลาด ' + label + ': ' + msg); };

  try {
    var ss = book_();
    var counts = Object.keys(SHEET_NAMES).map(function (k) { return SHEET_NAMES[k] + ' ' + readRows_(k).length; });
    ok('Google Sheet', counts.join(' · ') + ' · ' + ss.getUrl());
  } catch (err) {
    bad('Google Sheet', String(err.message || err));
  }
  (prop_('DRIVE_FOLDER_ID') ? ok : bad)('โฟลเดอร์รูปภาพ', prop_('DRIVE_FOLDER_ID') ? 'ตั้งแล้ว' : 'ยังไม่ได้สร้าง (Run setup)');
  (prop_('SESSION_SECRET') && prop_('BOT_SECRET') ? ok : bad)('รหัสลับ', prop_('SESSION_SECRET') && prop_('BOT_SECRET') ? 'ตั้งแล้ว' : 'ยังไม่ได้สร้าง (Run setup)');
  (adminEmails_().length ? ok : bad)('ผู้ดูแล', adminEmails_().length ? adminEmails_().join(', ') : 'ยังไม่ได้ใส่ ADMIN_EMAILS');
  (prop_('GOOGLE_CLIENT_ID') ? ok : bad)('เข้าสู่ระบบด้วย Google', prop_('GOOGLE_CLIENT_ID') ? prop_('GOOGLE_CLIENT_ID') : 'ยังไม่ได้ใส่ GOOGLE_CLIENT_ID (ข้อ 8)');
  var fb = firebaseConfig_();
  (fb ? ok : bad)('Firebase (หน้าเว็บ)', fb ? 'โปรเจกต์ ' + fb.projectId : 'FIREBASE_CONFIG ยังไม่ได้ใส่ หรือไม่มี apiKey/projectId/messagingSenderId/appId (ข้อ 5)');
  (prop_('FIREBASE_VAPID_KEY') ? ok : bad)('Web Push key', prop_('FIREBASE_VAPID_KEY') ? 'ตั้งแล้ว' : 'ยังไม่ได้ใส่ FIREBASE_VAPID_KEY (ข้อ 6)');
  if (prop_('FIREBASE_SERVICE_ACCOUNT')) {
    try {
      var sa = serviceAccount_();
      cache_().remove('fcmAccess');
      googleAccessToken_();
      ok('ส่งการแจ้งเตือน', 'service account ' + sa.client_email + ' ขอสิทธิ์ส่งได้');
      if (fb && fb.projectId !== sa.project_id) bad('ส่งการแจ้งเตือน', 'service account เป็นของโปรเจกต์ ' + sa.project_id + ' แต่ FIREBASE_CONFIG เป็น ' + fb.projectId);
    } catch (err) {
      bad('ส่งการแจ้งเตือน', String(err.message || err));
    }
  } else {
    bad('ส่งการแจ้งเตือน', 'ยังไม่ได้ใส่ FIREBASE_SERVICE_ACCOUNT (ข้อ 7) ห้องแชทใช้ได้แต่ไม่เด้งแจ้งเตือน');
  }
  if (prop_('MAP11K_KEY')) {
    var mapKeyOk = /^[A-Za-z0-9_-]{43}$/.test(prop_('MAP11K_KEY'));
    (mapKeyOk ? ok : bad)('แผนที่ MAPS 11-K', mapKeyOk
      ? 'เปิดได้: ผู้ดูแล' + emailList_(prop_('MAP11K_EMAILS')).map(function (e) { return ', ' + e; }).join('')
      : 'MAP11K_KEY ไม่ครบ ต้องยาว 43 ตัวอักษร คัดลอกใหม่ทั้งบรรทัด');
  }
  var url = '';
  try { url = ScriptApp.getService().getUrl(); } catch (err) { /* ยังไม่ deploy */ }
  (url ? ok : bad)('Web app', url ? url + ' (ใส่ใน BACKEND_URL ของ fireChat.html และ CHAT_URL ของสคริปต์แจ้งเตือน)' : 'ยังไม่ได้ Deploy เป็น Web app (ข้อ 9)');
  console.log(out.join('\n'));
}

// ส่งการแจ้งเตือนทดสอบถึงทุกอุปกรณ์ของผู้ดูแลใน ADMIN_EMAILS
function testPushToAdmins() {
  console.log(JSON.stringify(pushToEmails_(adminEmails_(), {
    kind: 'test', tag: 'test', url: APP_URL, title: '🔔 ทดสอบการแจ้งเตือน', body: 'ส่งจาก checkSetup ของ ' + APP_NAME
  })));
}

// Run หลังแก้ชีตด้วยมือ (เช่น ใส่ TRUE ในคอลัมน์ deleted ล้างช่องข้อความ หรือแก้ status) ให้มีผลทันทีในทุกเครื่อง
// - ลบข้อความต้นฉบับที่ยกมาอ้างในข้อความที่ตอบกลับข้อความที่ถูกซ่อน
// - ปรับการแจ้งเตือนให้ตรงกับ status (ผู้ถูกระงับในชีตหยุดได้รับแจ้งเตือน คืนสิทธิ์แล้วได้รับอีกครั้ง)
function clearCache() {
  refreshProps_();  // ผู้ดูแลอาจเพิ่งแก้ ADMIN_EMAILS หรือค่าอื่นใน Script properties
  var keys = ['tail', 'tailMeta', 'pending', 'fcmAccess', PROPS_CACHE_KEY];
  var scrubbed = 0;
  var synced = 0;
  try {
    readRows_('members').forEach(function (m) { keys.push('m:' + normEmail_(m.email)); });
    var hidden = readRows_('messages').filter(function (m) { return isTrue_(m.deleted); })
      .map(function (m) { return Number(m.id); });
    scrubbed = withLock_(function () { return scrubQuotes_(hidden); });
  } catch (err) {
    if (err.code !== 'setup') throw err;  // ยังไม่ได้ setup ก็แค่ล้าง cache
  } finally {
    setProp_('CHAT_REV', Date.now());  // ทุกเครื่องโหลดข้อความใหม่ (ตั้งก่อนล้าง cache)
    cache_().removeAll(keys);
    propsMemo_ = null;
  }
  if (prop_('FIREBASE_SERVICE_ACCOUNT')) {
    try { synced = syncTopics_(); } catch (err) { if (err.code !== 'setup') throw err; }
  }
  console.log('ล้าง cache แล้ว' +
    (scrubbed ? ' · ลบข้อความที่ยกมาอ้างจากข้อความที่ถูกลบแล้ว ' + scrubbed + ' รายการ' : '') +
    (synced ? ' · ปรับการแจ้งเตือนตามสถานะสมาชิก ' + synced + ' คน' : ''));
}
