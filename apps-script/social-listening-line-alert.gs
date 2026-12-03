/**
 * ส่งแจ้งเตือนและรายงานจาก socialListening4.html เข้า LINE (ระบบเฝ้าระวังข่าวสิ่งแวดล้อม สคพ.11)
 *
 * หน้าเว็บส่ง LINE เองไม่ได้ (LINE ไม่อนุญาตให้เบราว์เซอร์เรียก API และ token ต้องเป็นความลับ)
 * สคริปต์นี้จึงเป็นตัวกลาง: หน้าเว็บส่งข้อความมาที่ Web app นี้ แล้วสคริปต์ส่งต่อผ่าน LINE Messaging API
 * (LINE Notify ปิดบริการแล้วตั้งแต่ 31 มี.ค. 2568) ใช้บัญชี LINE OA เดียวกับ landfill-fire-line-alert.gs ได้
 *
 * หน้าเว็บส่งมา 2 แบบ:
 *   - แจ้งเตือนข่าว "เร่งด่วนมาก" อัตโนมัติ เมื่อค้นข่าว/วางข่าวแล้วพบข่าวเร่งด่วนใหม่
 *     สคริปต์จำข่าวที่แจ้งแล้ว 7 วัน หลายคนเปิดหน้าเว็บพร้อมกันก็ไม่แจ้งข่าวเดิมซ้ำ
 *   - รายงานสรุป จากปุ่ม "ส่งเข้า LINE" ในหน้าต่างสร้างรายงาน
 *
 * ==================== วิธีติดตั้ง ====================
 * ก. บัญชี LINE Official Account (ข้ามได้ถ้ามีแล้วจากระบบแจ้งเตือนจุดความร้อน)
 *   1. สร้างบัญชีที่ https://manager.line.biz (แผนฟรีส่งได้ 300 ข้อความ/เดือน)
 *   2. LINE Official Account Manager > Settings > Messaging API > Enable Messaging API
 *   3. https://developers.line.biz/console > channel ของบัญชีนี้ > แท็บ Messaging API
 *      > Channel access token (long-lived) > Issue แล้วคัดลอกเก็บไว้
 *   4. ถ้าจะส่งเข้ากลุ่ม: LINE OA Manager > Settings > Account settings
 *      > เปิด "Allow account to join groups and multi-person chats"
 *
 * ข. ติดตั้งสคริปต์
 *   5. https://script.google.com > New project > วางโค้ดไฟล์นี้ทั้งไฟล์ > Save
 *   6. Project Settings (รูปเฟือง) > Script properties > Add:
 *        LINE_CHANNEL_ACCESS_TOKEN  token จากข้อ 3
 *        PAGE_KEY                   รหัสผ่านที่ตั้งเอง (อย่างน้อย 12 ตัวอักษร) ใช้ใส่ในหน้าเว็บ
 *                                   กันคนอื่นที่รู้ URL ส่งข้อความเข้ากลุ่ม
 *      ไม่ใส่ก็ได้:
 *        LINE_TO              รหัสผู้รับ คั่นด้วยจุลภาค: กลุ่ม (ขึ้นต้น C) หรือบุคคล (ขึ้นต้น U) หาได้จากส่วน ง.
 *                             ไม่ใส่ = ส่งถึงทุกคนที่เพิ่มบัญชีนี้เป็นเพื่อน (broadcast)
 *        MAX_SENDS_PER_HOUR   ส่งได้กี่ครั้งต่อชั่วโมง กันโควตาหมดจากการกดซ้ำ (ค่าเริ่มต้น 10)
 *   7. เลือกฟังก์ชัน checkSetup > Run > อนุญาตสิทธิ์ > ดู Execution log (ไม่ส่งข้อความ)
 *   8. Run sendTestMessage: ส่งข้อความทดสอบ 1 ครั้ง
 *
 * ค. เปิดให้หน้าเว็บเรียกใช้
 *   9. Deploy > New deployment > Select type: Web app
 *      Execute as: Me · Who has access: Anyone > Deploy > คัดลอก URL ที่ลงท้าย /exec
 *  10. เปิด socialListening4.html > ปุ่ม "แจ้งเตือน LINE" > วาง URL จากข้อ 9 และ PAGE_KEY จากข้อ 6
 *      > กด "ทดสอบการเชื่อมต่อ" แล้ว "บันทึก" (ตั้งค่าแยกแต่ละเครื่อง/เบราว์เซอร์)
 *
 * ง. หารหัสกลุ่ม (เฉพาะกรณีส่งเข้ากลุ่มหรือส่งถึงบางคน)
 *  11. LINE Developers console > แท็บ Messaging API > Webhook URL ใส่ URL จากข้อ 9 > เปิด Use webhook
 *      (ปุ่ม Verify อาจขึ้น error เพราะ Apps Script ตอบแบบ redirect ไม่เป็นไร)
 *      ถ้าบัญชีนี้ใช้ webhook ของระบบจุดความร้อนอยู่แล้ว ไม่ต้องเปลี่ยน ใช้รหัสกลุ่มที่ได้จากระบบนั้นได้เลย
 *  12. เชิญบัญชี LINE OA เข้ากลุ่ม บอทจะตอบรหัสกลุ่ม (หรือพิมพ์ "รหัสกลุ่ม" ในกลุ่มภายหลัง)
 *      นำรหัสไปใส่ LINE_TO
 *
 * โควตา: LINE นับ 1 ข้อความต่อผู้รับ 1 คน เช่น ส่งเข้ากลุ่ม 10 คน = 10 ข้อความ (ข้อความยาวหลายกล่องในครั้งเดียวนับเท่าเดิม)
 *
 * แก้โค้ดภายหลัง: วางโค้ดใหม่ > Save > Deploy > Manage deployments > แก้ (รูปดินสอ)
 *   > Version: New version > Deploy (URL คงเดิม ไม่ต้องแก้ในหน้าเว็บ)
 */

var LINE_API = 'https://api.line.me/v2/bot';
var LINE_TEXT_LIMIT = 4800;       // LINE รับกล่องข้อความละไม่เกิน 5,000 ตัวอักษร
var LINE_MAX_MESSAGES = 5;        // ส่งได้ครั้งละ 5 กล่อง นับโควตาเท่ากับส่ง 1 กล่อง
var PAGE_URL = 'https://thesiamtimes.com/socialListening4.html';
var DEFAULT_MAX_SENDS_PER_HOUR = 10;
var MAX_URGENT_ITEMS = 30;        // ข่าวเร่งด่วนต่อการแจ้ง 1 ครั้ง
var SENT_PROP = 'SENT_NEWS';      // ข่าวที่แจ้งแล้ว { รหัสข่าว: ชั่วโมงที่แจ้ง }
var SENT_KEEP_HOURS = 24 * 7;
var SENT_MAX_KEYS = 300;          // Script property เก็บได้ค่าละ 9 KB
var TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

function props_() {
  return PropertiesService.getScriptProperties();
}

function settings_() {
  var p = props_();
  var maxSends = Number(p.getProperty('MAX_SENDS_PER_HOUR'));
  return {
    token: String(p.getProperty('LINE_CHANNEL_ACCESS_TOKEN') || '').trim(),
    pageKey: String(p.getProperty('PAGE_KEY') || '').trim(),
    to: String(p.getProperty('LINE_TO') || '').split(/[\s,]+/).filter(Boolean),
    maxSendsPerHour: maxSends > 0 ? maxSends : DEFAULT_MAX_SENDS_PER_HOUR
  };
}

// ============================================================
// 1. รับคำขอ (หน้าเว็บ หรือ webhook จาก LINE)
// ============================================================
function doGet() {
  return json_({ ok: true, service: 'social-listening-line-alert' });
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'คำขอไม่ใช่ JSON' });
  }
  var cfg = settings_();

  // webhook จาก LINE: ตอบรหัสกลุ่ม/บุคคลเท่านั้น ไม่เปลี่ยนการตั้งค่าใด ๆ
  if (Array.isArray(body.events)) {
    try {
      if (cfg.token) body.events.forEach(function (ev) { handleLineEvent_(cfg, ev); });
    } catch (err) {
      console.error('webhook: ' + err);
    }
    return ContentService.createTextOutput('OK');
  }

  try {
    return json_(handlePageRequest_(cfg, body));
  } catch (err) {
    console.error('doPost: ' + (err && err.stack || err));
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function handlePageRequest_(cfg, body) {
  if (!cfg.token) return { ok: false, error: 'ผู้ดูแลยังไม่ได้ใส่ LINE_CHANNEL_ACCESS_TOKEN ใน Script properties' };
  if (cfg.pageKey.length < 12) return { ok: false, error: 'ผู้ดูแลยังไม่ได้ตั้ง PAGE_KEY (อย่างน้อย 12 ตัวอักษร) ใน Script properties' };
  if (!sameText_(String(body.key || ''), cfg.pageKey)) {
    Utilities.sleep(1000); // ชะลอการเดารหัส
    return { ok: false, error: 'รหัสเชื่อมต่อ (PAGE_KEY) ไม่ถูกต้อง' };
  }

  switch (body.action) {
    case 'status':
      return status_(cfg);
    case 'test':
      return send_(cfg, ['✅ ทดสอบระบบแจ้งเตือนข่าวสิ่งแวดล้อม สคพ.11\nถ้าเห็นข้อความนี้ แปลว่าการแจ้งเตือนจาก Social Listening จะส่งมาที่นี่\n🖥️ ' + PAGE_URL]);
    case 'report':
      var text = String(body.text || '').trim();
      if (!text) return { ok: false, error: 'ไม่มีข้อความรายงาน' };
      return send_(cfg, splitText_(text));
    case 'urgent':
      return sendUrgent_(cfg, body);
    default:
      return { ok: false, error: 'ไม่รู้จักคำสั่ง ' + body.action };
  }
}

// เทียบรหัสโดยใช้เวลาเท่ากันทุกครั้ง
function sameText_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// 2. แจ้งเตือนข่าวเร่งด่วน (ไม่แจ้งข่าวเดิมซ้ำ)
// ============================================================
function sendUrgent_(cfg, body) {
  var items = (Array.isArray(body.items) ? body.items : []).slice(0, 100).map(cleanItem_).filter(function (x) { return x.title; });
  if (!items.length) return { ok: true, sent: 0, skipped: 0 };

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'ระบบกำลังส่งแจ้งเตือนจากเครื่องอื่นอยู่ ลองใหม่อีกครั้ง' };
  try {
    var sent = loadSent_();
    var seen = {};
    var fresh = items.filter(function (it) {
      if (sent[it.key] || seen[it.key]) return false;
      seen[it.key] = true;
      return true;
    });
    var skipped = items.length - fresh.length;
    if (!fresh.length) return { ok: true, sent: 0, skipped: skipped };

    var shown = fresh.slice(0, MAX_URGENT_ITEMS);
    var result = send_(cfg, urgentMessages_(shown, fresh.length, String(body.context || '')));
    if (!result.ok) return result;

    var nowH = hoursNow_();
    shown.forEach(function (it) { sent[it.key] = nowH; });
    saveSent_(sent);
    result.sent = shown.length;
    result.skipped = skipped;
    return result;
  } finally {
    lock.releaseLock();
  }
}

function cleanItem_(raw) {
  raw = raw || {};
  var str = function (v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); };
  var link = str(raw.link, 600);
  if (!/^https?:\/\//i.test(link)) link = '';
  var title = str(raw.title, 300);
  return {
    title: title,
    link: link,
    province: str(raw.province, 40),
    category: str(raw.category, 60),
    source: str(raw.source, 80),
    pubDate: str(raw.pubDate, 40),
    key: newsKey_(title)
  };
}

// รหัสข่าวจากพาดหัว (ตัดช่องว่างและเครื่องหมาย) ข่าวเดียวกันจากหลายเครื่องได้รหัสเดียวกัน
function newsKey_(title) {
  var norm = String(title).toLowerCase().replace(/[\s\-_—–:'"“”‘’.,!?()[\]|·•]/g, '');
  if (!norm) return '';
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, norm, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(digest).slice(0, 12);
}

function urgentMessages_(items, total, context) {
  var header = '🚨 แจ้งเตือนข่าวสิ่งแวดล้อมเร่งด่วน (สคพ.11)\n' +
    'พบข่าว "เร่งด่วนมาก" ใหม่ ' + total + ' ข่าว · ' + thaiTime_(Date.now()) +
    (context ? '\n' + context.slice(0, 200) : '');
  var blocks = items.map(function (it, i) {
    var lines = [(i + 1) + ') ' + (it.province ? '[' + it.province + '] ' : '') + it.title];
    var meta = [it.category, it.source, it.pubDate].filter(Boolean);
    if (meta.length) lines.push('   ' + meta.join(' · '));
    if (it.link) lines.push('   ' + it.link);
    return lines.join('\n');
  });
  var footer = (total > items.length ? '…และอีก ' + (total - items.length) + ' ข่าว\n' : '') +
    'ℹ️ จัดระดับความเร่งด่วนอัตโนมัติจากคำในข่าว ควรตรวจสอบข้อเท็จจริงก่อนดำเนินการ\n🖥️ ' + PAGE_URL;
  return splitText_([header].concat(blocks, [footer]).join('\n\n'));
}

// ============================================================
// 3. LINE Messaging API
// ============================================================
// แบ่งข้อความยาวเป็นกล่อง กล่องละไม่เกิน LINE_TEXT_LIMIT ตัวอักษร ไม่เกิน LINE_MAX_MESSAGES กล่อง (ตัดที่ขึ้นบรรทัดใหม่)
function splitText_(text) {
  text = String(text).replace(/\r\n?/g, '\n');
  var boxes = [];
  while (text.length && boxes.length < LINE_MAX_MESSAGES) {
    if (text.length <= LINE_TEXT_LIMIT) {
      boxes.push(text);
      text = '';
      break;
    }
    var cut = text.lastIndexOf('\n', LINE_TEXT_LIMIT);
    if (cut < LINE_TEXT_LIMIT / 2) cut = LINE_TEXT_LIMIT;
    boxes.push(text.slice(0, cut));
    text = text.slice(cut).replace(/^\n+/, '');
  }
  if (text.length) {
    var note = '\n…(ข้อความยาวเกินที่ LINE รับได้ ตัดส่วนที่เหลือออก)';
    var last = boxes[boxes.length - 1];
    boxes[boxes.length - 1] = last.slice(0, LINE_TEXT_LIMIT - note.length) + note;
  }
  return boxes;
}

// จำกัดจำนวนครั้งที่ส่งต่อชั่วโมง แล้วส่งถึงทุกรหัสใน LINE_TO (push) หรือเพื่อนทุกคนของบัญชี (broadcast)
function send_(cfg, texts) {
  var cache = CacheService.getScriptCache();
  var slot = 'SENDS_' + hoursNow_();
  var used = Number(cache.get(slot)) || 0;
  if (used >= cfg.maxSendsPerHour) {
    return { ok: false, error: 'ส่งครบ ' + cfg.maxSendsPerHour + ' ครั้งในชั่วโมงนี้แล้ว (ตั้งค่า MAX_SENDS_PER_HOUR) ลองใหม่ชั่วโมงถัดไป' };
  }
  cache.put(slot, String(used + 1), 3700);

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
  if (errors.length) console.error('ส่ง LINE ไม่สำเร็จบางราย: ' + errors.join(' | '));
  return okCount
    ? { ok: true, recipients: okCount, boxes: messages.length, errors: errors }
    : { ok: false, error: 'ส่ง LINE ไม่สำเร็จ: ' + errors.join(' | ') };
}

function lineFetch_(token, path, body) {
  var opt = { method: body ? 'post' : 'get', headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true };
  if (body) {
    opt.contentType = 'application/json';
    opt.payload = JSON.stringify(body);
  }
  var res = UrlFetchApp.fetch(LINE_API + path, opt);
  var text = res.getContentText();
  var parsed = null;
  try { parsed = JSON.parse(text); } catch (err) { /* บางคำตอบไม่ใช่ JSON */ }
  return { code: res.getResponseCode(), json: parsed, text: text };
}

function lineError_(res) {
  var msg = res.json && res.json.message ? res.json.message : String(res.text || '').slice(0, 200);
  var hint = res.code === 401 ? ' (token ไม่ถูกต้องหรือหมดอายุ)'
    : res.code === 429 ? ' (โควตาข้อความเดือนนี้หมด หรือส่งถี่เกินไป)'
    : res.code === 400 ? ' (รหัสผู้รับไม่ถูกต้อง หรือบอทไม่ได้อยู่ในกลุ่ม/ไม่ได้เป็นเพื่อน)'
    : '';
  return 'HTTP ' + res.code + ' ' + msg + hint;
}

// สถานะสำหรับปุ่ม "ทดสอบการเชื่อมต่อ" ในหน้าเว็บ (ไม่ส่งข้อความ)
function status_(cfg) {
  var info = lineFetch_(cfg.token, '/info');
  if (info.code !== 200) return { ok: false, error: 'LINE token: ' + lineError_(info) };
  var out = {
    ok: true,
    account: info.json.displayName + (info.json.basicId ? ' (' + info.json.basicId + ')' : ''),
    recipients: cfg.to.length ? cfg.to.length + ' ปลายทาง' : 'เพื่อนทุกคนของบัญชี (broadcast)'
  };
  var quota = lineFetch_(cfg.token, '/message/quota');
  var used = lineFetch_(cfg.token, '/message/quota/consumption');
  if (quota.code === 200 && used.code === 200) {
    out.quota = quota.json.type === 'limited'
      ? 'ใช้ไป ' + used.json.totalUsage + ' จาก ' + quota.json.value + ' ข้อความ'
      : 'ไม่จำกัด (ใช้ไป ' + used.json.totalUsage + ')';
  }
  return out;
}

function handleLineEvent_(cfg, ev) {
  var src = ev.source || {};
  var id = src.groupId || src.roomId || src.userId;
  if (!ev.replyToken || !id) return;
  var askedId = ev.type === 'message' && ev.message && ev.message.type === 'text' &&
    /^(รหัส|รหัสกลุ่ม|group ?id|id)$/i.test(String(ev.message.text || '').trim());
  if (ev.type !== 'join' && !askedId) return;

  var who = src.groupId ? 'กลุ่มนี้' : src.roomId ? 'ห้องแชทนี้' : 'คุณ';
  var subscribed = cfg.to.indexOf(id) >= 0;
  var text = 'ระบบแจ้งเตือนข่าวสิ่งแวดล้อม สคพ.11\nรหัสของ' + who + ':\n' + id + '\n\n' +
    (subscribed ? '✅ ' + who + 'รับการแจ้งเตือนอยู่แล้ว' : 'ให้ผู้ดูแลระบบนำรหัสนี้ไปใส่ใน LINE_TO เพื่อเริ่มรับการแจ้งเตือน');
  var res = lineFetch_(cfg.token, '/message/reply', { replyToken: ev.replyToken, messages: [{ type: 'text', text: text }] });
  if (res.code !== 200) console.error('ตอบกลับ LINE ไม่สำเร็จ: ' + lineError_(res));
}

// ============================================================
// 4. บันทึกข่าวที่แจ้งแล้ว
// ============================================================
function hoursNow_() {
  return Math.floor(Date.now() / 3600000);
}

function loadSent_() {
  try {
    return JSON.parse(props_().getProperty(SENT_PROP) || '{}') || {};
  } catch (err) {
    return {};
  }
}

function saveSent_(map) {
  var oldest = hoursNow_() - SENT_KEEP_HOURS;
  var keys = Object.keys(map).filter(function (k) { return map[k] >= oldest; });
  keys.sort(function (a, b) { return map[b] - map[a]; });
  var keep = {};
  keys.slice(0, SENT_MAX_KEYS).forEach(function (k) { keep[k] = map[k]; });
  props_().setProperty(SENT_PROP, JSON.stringify(keep));
}

function thaiTime_(ms) {
  var d = new Date(ms + 7 * 3600 * 1000);
  var pad = function (x) { return String(x).padStart(2, '0'); };
  return d.getUTCDate() + ' ' + TH_MONTHS[d.getUTCMonth()] + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ' น.';
}

// ============================================================
// 5. ฟังก์ชันสำหรับกด Run ในหน้า Apps Script
// ============================================================
// ตรวจ token ผู้รับ และโควตา (ไม่ส่งข้อความ ไม่ใช้โควตา)
function checkSetup() {
  var cfg = settings_();
  var out = [];
  if (!cfg.token) out.push('ผิดพลาด LINE token: ยังไม่ได้ใส่ LINE_CHANNEL_ACCESS_TOKEN');
  if (cfg.pageKey.length < 12) out.push('ผิดพลาด PAGE_KEY: ยังไม่ได้ตั้ง หรือสั้นกว่า 12 ตัวอักษร');
  else out.push('OK   PAGE_KEY: ตั้งแล้ว (' + cfg.pageKey.length + ' ตัวอักษร)');
  if (cfg.token) {
    var st = status_(cfg);
    if (!st.ok) out.push('ผิดพลาด ' + st.error);
    else {
      out.push('OK   บัญชี LINE: ' + st.account);
      out.push('OK   ผู้รับ: ' + st.recipients + (cfg.to.length ? ' — ' + cfg.to.join(', ') : ''));
      if (st.quota) out.push('OK   โควตาเดือนนี้: ' + st.quota);
    }
  }
  out.push('OK   จำกัดการส่ง: ' + cfg.maxSendsPerHour + ' ครั้ง/ชั่วโมง · ข่าวที่จำว่าแจ้งแล้ว ' + Object.keys(loadSent_()).length + ' ข่าว');
  console.log(out.join('\n'));
}

// ส่งข้อความทดสอบ 1 ครั้ง (ใช้โควตา 1 ข้อความต่อผู้รับ 1 คน)
function sendTestMessage() {
  var cfg = settings_();
  if (!cfg.token) throw new Error('ยังไม่ได้ใส่ LINE_CHANNEL_ACCESS_TOKEN ใน Script properties');
  var res = handlePageRequest_(cfg, { key: cfg.pageKey, action: 'test' });
  console.log(res.ok ? 'ส่งแล้ว ' + res.recipients + ' ราย' : res.error);
}

// ล้างรายการข่าวที่แจ้งแล้ว (ข่าวเร่งด่วนเดิมจะถูกแจ้งอีกครั้งเมื่อหน้าเว็บส่งมา)
function resetSentHistory() {
  props_().deleteProperty(SENT_PROP);
  console.log('ล้างรายการข่าวที่แจ้งแล้ว');
}
