// Tests for apps-script/fire-chat-backend.gs (backend of fireChat.html) and its hand-off from
// apps-script/landfill-fire-line-alert.gs, run against in-memory Apps Script services.
// Run with: node --test test/fire-chat-backend.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { createEnv } = require("./helpers/apps-script-env.js");

const ROOT = path.join(__dirname, "..");
const CLIENT_ID = "test-client.apps.googleusercontent.com";
const ADMIN = "admin@example.go.th";
const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const b64url = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const fakeIdToken = (claims) => b64url({ alg: "RS256" }) + "." + b64url(claims) + ".sig";

// Firebase console shows the web config as a JS object literal; the backend must accept it pasted as-is.
const PASTED_FIREBASE_CONFIG = `const firebaseConfig = {
  apiKey: "AIzaTestKey",
  authDomain: "firechat-test.firebaseapp.com",
  projectId: "firechat-test",
  storageBucket: "firechat-test.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};`;

function chatBackend() {
  const t = createEnv({
    props: {
      ADMIN_EMAILS: ADMIN,
      GOOGLE_CLIENT_ID: CLIENT_ID,
      FIREBASE_CONFIG: PASTED_FIREBASE_CONFIG,
      FIREBASE_VAPID_KEY: "BTestVapidKey",
      FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
        project_id: "firechat-test", client_email: "sa@firechat-test.iam.gserviceaccount.com", private_key: privateKey,
      }),
    },
  });
  t.push = { topics: [], tokens: [], iid: [] };
  t.deadTokens = new Set();
  t.setFetch((url, o) => {
    if (url.startsWith("https://oauth2.googleapis.com/tokeninfo?id_token=")) {
      const claims = JSON.parse(Buffer.from(decodeURIComponent(url.split("id_token=")[1]).split(".")[1], "base64url"));
      if (claims.invalid) return { code: 400, body: { error: "invalid_token" } };
      return {
        body: Object.assign({
          aud: CLIENT_ID, iss: "https://accounts.google.com", email_verified: "true",
          exp: String(Math.floor(Date.now() / 1000) + 3600),
        }, claims),
      };
    }
    if (url === "https://oauth2.googleapis.com/token") {
      const [h, c, sig] = o.payload.assertion.split(".");
      assert.ok(crypto.verify("sha256", Buffer.from(h + "." + c), publicKey, Buffer.from(sig, "base64url")), "JWT signature");
      const claims = JSON.parse(Buffer.from(c, "base64url"));
      assert.equal(claims.iss, "sa@firechat-test.iam.gserviceaccount.com");
      assert.match(claims.scope, /firebase\.messaging/);
      return { body: { access_token: "ACCESS", expires_in: 3600 } };
    }
    if (url === "https://fcm.googleapis.com/v1/projects/firechat-test/messages:send") {
      assert.equal(o.headers.Authorization, "Bearer ACCESS");
      const m = JSON.parse(o.payload).message;
      Object.values(m.data).forEach((v) => assert.equal(typeof v, "string", "FCM data values must be strings"));
      if (m.topic) t.push.topics.push(m);
      else if (t.deadTokens.has(m.token)) return { code: 404, body: { error: { status: "NOT_FOUND", details: [{ errorCode: "UNREGISTERED" }] } } };
      else t.push.tokens.push(m);
      return { body: { name: "projects/firechat-test/messages/1" } };
    }
    if (url.startsWith("https://iid.googleapis.com/iid/v1:")) {
      assert.equal(o.headers.access_token_auth, "true");
      const b = JSON.parse(o.payload);
      t.push.iid.push({ op: url.split(":").pop(), to: b.to, tokens: b.registration_tokens });
      return { body: { results: b.registration_tokens.map(() => ({})) } };
    }
    return { code: 404, body: "unexpected fetch " + url };
  });
  t.ctx = t.load(path.join(ROOT, "apps-script/fire-chat-backend.gs"));
  t.ctx.setup();
  t.call = (action, data) => JSON.parse(t.ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ action }, data || {})) } }).getContent());
  t.ok = (action, data) => {
    const r = t.call(action, data);
    assert.equal(r.ok, true, action + ": " + r.error);
    return r;
  };
  t.login = (email, name) => t.ok("login", { idToken: fakeIdToken({ email, nonce: "n-" + email, name: name || email }), nonce: "n-" + email }).session;
  t.sheet = (name) => Object.values(t.books)[0].getSheetByName(name);
  return t;
}

const USER = { email: "somchai@example.com", name: "นายสมชาย ใจดี", position: "นักวิชาการสิ่งแวดล้อม", province: "ชัยภูมิ", org: "เทศบาลตำบลบ้านเดื่อ", phone: "0812345678" };

// สมาชิกผู้ดูแล 1 คน + ผู้แทน อปท. ที่อนุมัติแล้ว 1 คน
function withMembers() {
  const t = chatBackend();
  const admin = t.login(ADMIN, "ผู้ดูแล สคพ.11");
  t.ok("register", { session: admin, name: "นางสาวผู้ดูแล ระบบ", position: "ผอ.", province: "นครราชสีมา", org: "สคพ.11", phone: "044-123-456" });
  const user = t.login(USER.email, USER.name);
  t.ok("register", Object.assign({ session: user }, USER));
  t.ok("admin", { session: admin, email: USER.email, op: "approve" });
  return { t, admin, user };
}

test("setup creates the sheets, photo folder and secrets, and checkSetup passes", () => {
  const t = chatBackend();
  const book = Object.values(t.books)[0];
  assert.deepEqual(book.getSheets().map((s) => s.getName()), ["สมาชิก", "ข้อความ", "อุปกรณ์"]);
  assert.ok(t.props.SESSION_SECRET && t.props.BOT_SECRET && t.props.DRIVE_FOLDER_ID);
  const report = t.logs.map((l) => l[1]).join("\n");
  assert.doesNotMatch(report, /ผิดพลาด/, report);
  assert.match(report, /OK {3}ส่งการแจ้งเตือน/);
  // Run ซ้ำได้ ไม่สร้างซ้อน
  const secret = t.props.SESSION_SECRET;
  t.ctx.setup();
  assert.equal(Object.keys(t.books).length, 1);
  assert.equal(t.props.SESSION_SECRET, secret);
});

test("config accepts the firebaseConfig snippet pasted from the Firebase console", () => {
  const t = chatBackend();
  const r = t.ok("config");
  assert.deepEqual(r.firebase, { apiKey: "AIzaTestKey", projectId: "firechat-test", messagingSenderId: "1234567890", appId: "1:1234567890:web:abcdef" });
  assert.equal(r.clientId, CLIENT_ID);
  assert.equal(r.vapidKey, "BTestVapidKey");
  assert.equal(JSON.stringify(r).includes("private_key"), false);
});

test("login checks the Google token's audience, nonce and validity", () => {
  const t = chatBackend();
  assert.equal(t.call("login", { idToken: fakeIdToken({ email: "a@x.com", nonce: "n", aud: "other-app" }), nonce: "n" }).code, "auth");
  assert.equal(t.call("login", { idToken: fakeIdToken({ email: "a@x.com", nonce: "n" }), nonce: "different" }).code, "auth");
  assert.equal(t.call("login", { idToken: fakeIdToken({ email: "a@x.com", invalid: true }) }).code, "auth");
  const r = t.ok("login", { idToken: fakeIdToken({ email: "A@X.com", nonce: "n", name: "เอ" }), nonce: "n" });
  assert.equal(r.email, "a@x.com");
  assert.equal(r.me, null);
  assert.equal(t.ok("me", { session: r.session }).email, "a@x.com");
});

test("a tampered or expired session is refused", () => {
  const t = chatBackend();
  const s = t.login("a@x.com");
  const [body, sig] = s.split(".");
  const forged = Buffer.from(JSON.stringify({ e: ADMIN, x: Date.now() + 1e9 })).toString("base64").replace(/\+/g, "-").replace(/\//g, "_");
  assert.equal(t.call("me", { session: forged + "." + sig }).code, "auth");
  assert.equal(t.call("me", { session: body + ".x" + sig }).code, "auth");
  assert.equal(t.call("sync", {}).code, "auth");
  const expired = t.ctx.Utilities.base64EncodeWebSafe(JSON.stringify({ e: "a@x.com", x: Date.now() - 1000 }));
  assert.equal(t.call("me", { session: expired + "." + t.ctx.hmac_(expired) }).code, "auth");
});

test("registration waits for an admin; admins see contact details, members do not", () => {
  const t = chatBackend();
  const user = t.login(USER.email);
  assert.equal(t.call("register", { session: user, name: USER.name, province: "ชัยภูมิ", org: USER.org }).code, "input");
  assert.equal(t.call("register", Object.assign({ session: user }, USER, { province: "เชียงใหม่" })).code, "input");
  const reg = t.ok("register", Object.assign({ session: user }, USER));
  assert.equal(reg.me.status, "pending");
  assert.equal(reg.me.phone, "0812345678", "leading zero kept");
  assert.equal(t.call("sync", { session: user }).code, "pending");
  assert.equal(t.call("send", { session: user, text: "hi" }).code, "pending");

  const admin = t.login(ADMIN);
  const a = t.ok("register", { session: admin, name: "ผู้ดูแล ระบบ", province: "นครราชสีมา", org: "สคพ.11", phone: "044123456" });
  assert.equal(a.me.status, "active");
  assert.equal(a.me.role, "admin");
  assert.equal(t.ok("me", { session: admin }).pending, 1);

  const list = t.ok("members", { session: admin });
  assert.equal(list.pending.length, 1);
  assert.equal(list.pending[0].email, USER.email);
  assert.equal(list.pending[0].phone, "0812345678");
  assert.equal(t.call("admin", { session: user, email: USER.email, op: "approve" }).code, "pending");
  t.ok("admin", { session: admin, email: USER.email, op: "approve" });
  assert.equal(t.ok("me", { session: user }).me.status, "active");

  const seen = t.ok("members", { session: user });
  assert.equal(seen.members.length, 2);
  assert.equal(seen.pending, undefined);
  const json = JSON.stringify(seen);
  assert.ok(!json.includes("@") && !json.includes("0812345678"), "members do not see emails or phones");
  assert.equal(t.call("admin", { session: user, email: ADMIN, op: "block" }).code, "forbidden");
  assert.equal(t.call("admin", { session: admin, email: ADMIN, op: "block" }).code, "input", "admin cannot block self");
  assert.equal(t.call("admin", { session: admin, email: ADMIN, op: "removeAdmin" }).code, "input");
});

test("admins appointed in the app can only approve; only ADMIN_EMAILS admins manage the rest", () => {
  const { t, admin, user } = withMembers();
  t.ok("admin", { session: admin, email: USER.email, op: "makeAdmin" });
  const helper = user; // ผู้ดูแลที่ตั้งในแอป
  assert.equal(t.ok("me", { session: helper }).me.role, "admin");
  assert.equal(t.ok("me", { session: helper }).me.mainAdmin, false);
  assert.equal(t.ok("me", { session: admin }).me.mainAdmin, true);

  const applicant = t.login("applicant@example.com");
  t.ok("register", { session: applicant, name: "นายผู้สมัคร ใหม่", position: "ปลัด", province: "บุรีรัมย์", org: "อบต.ทดสอบ", phone: "0899999999" });
  // เห็นอีเมลและเบอร์โทรของผู้สมัครและสมาชิก แต่ไม่เห็นกลุ่มที่ถูกระงับ
  const seen = t.ok("members", { session: helper });
  assert.equal(seen.pending[0].phone, "0899999999");
  assert.equal(seen.members.find((m) => m.name === "นางสาวผู้ดูแล ระบบ").email, ADMIN);
  assert.equal(seen.members.find((m) => m.name === "นางสาวผู้ดูแล ระบบ").phone, "044-123-456");
  assert.equal(seen.inactive, undefined);
  assert.equal(t.ok("me", { session: helper }).pending, 1);

  for (const op of ["reject", "block", "makeAdmin", "removeAdmin", "unblock"]) {
    assert.equal(t.call("admin", { session: helper, email: "applicant@example.com", op }).code, "forbidden", op);
  }
  assert.equal(t.call("deleteMember", { session: helper, email: "applicant@example.com" }).code, "forbidden");
  t.ok("admin", { session: helper, email: "applicant@example.com", op: "approve" });
  assert.equal(t.ok("me", { session: applicant }).me.status, "active");
  assert.equal(t.call("admin", { session: helper, email: "applicant@example.com", op: "approve" }).code, "input", "approve is for pending applicants only");

  // ลบข้อความคนอื่นและประกาศไม่ได้
  const adminMsg = t.ok("send", { session: admin, text: "ข้อความผู้ดูแลหลัก" }).message;
  assert.equal(t.call("remove", { session: helper, id: adminMsg.id }).code, "forbidden");
  assert.equal(t.ok("send", { session: helper, text: "ประกาศ?", announce: true }).message.type, "text");
  const own = t.ok("send", { session: helper, text: "ของตัวเอง" }).message;
  t.ok("remove", { session: helper, id: own.id });

  // ผู้ดูแลหลักคนอื่นถูกระงับ ถอน หรือลบจากแอปไม่ได้ แม้โดยผู้ดูแลหลักด้วยกัน
  t.props.ADMIN_EMAILS = ADMIN + ", boss2@example.go.th";
  t.ctx.clearCache();  // วิธีที่คู่มือบอก: แก้ ADMIN_EMAILS แล้ว Run clearCache
  const boss2 = t.login("boss2@example.go.th");
  t.ok("register", { session: boss2, name: "นายหัวหน้า สอง", position: "ผอ.ส่วน", province: "นครราชสีมา", org: "สคพ.11", phone: "044000000" });
  assert.equal(t.ok("me", { session: boss2 }).me.mainAdmin, true);
  for (const op of ["block", "reject", "removeAdmin"]) {
    assert.equal(t.call("admin", { session: admin, email: "boss2@example.go.th", op }).code, "input", op);
  }
  assert.equal(t.call("deleteMember", { session: admin, email: "boss2@example.go.th" }).code, "input");
  const full = t.ok("members", { session: admin }).members;
  assert.equal(full.find((m) => m.email === "boss2@example.go.th").mainAdmin, true);
  assert.equal(full.find((m) => m.email === USER.email).mainAdmin, false);

  // ผู้ดูแลหลักถอนผู้ดูแลที่ตั้งในแอปได้
  t.ok("admin", { session: admin, email: USER.email, op: "removeAdmin" });
  assert.equal(t.ok("me", { session: helper }).me.role, "member");
});

test("a second application from the same อปท. is flagged for the admin", () => {
  const { t, admin } = withMembers();
  const other = t.login("other@example.com");
  t.ok("register", Object.assign({ session: other }, USER, { email: undefined, name: "นางสาวอีกคน ทดสอบ", org: "ทต.บ้านเดื่อ" }));
  const p = t.ok("members", { session: admin }).pending;
  assert.deepEqual(p[0].sameOrg, [USER.name]);
});

test("send, sync, reply and delete messages without exposing emails", () => {
  const { t, admin, user } = withMembers();
  const first = t.ok("send", { session: user, text: "=1+1 ไฟไหม้ที่บ่อขยะหมู่ 3 ควบคุมได้แล้ว" }).message;
  assert.equal(first.id, 1);
  assert.equal(t.sheet("ข้อความ").getRange(2, 8).getValue(), "=1+1 ไฟไหม้ที่บ่อขยะหมู่ 3 ควบคุมได้แล้ว", "text not run as a formula");
  t.ok("send", { session: user, text: "'อ้างคำพูด'" });

  const s = t.ok("sync", { session: admin });
  assert.equal(s.reset, true);
  assert.equal(s.last, 2);
  assert.equal(s.messages[1].text, "'อ้างคำพูด'", "leading apostrophe kept");
  assert.equal(s.messages[0].name, USER.name);
  assert.ok(!JSON.stringify(s).includes(USER.email));
  assert.deepEqual(t.ok("sync", { session: admin, after: 2 }).messages, []);

  const reply = t.ok("send", { session: admin, text: "รับทราบ ขอบคุณครับ", replyTo: 1 }).message;
  assert.deepEqual(reply.reply, { id: 1, uid: first.uid, name: USER.name, text: "=1+1 ไฟไหม้ที่บ่อขยะหมู่ 3 ควบคุมได้แล้ว" });
  const next = t.ok("sync", { session: user, after: 2 });
  assert.deepEqual(next.messages.map((m) => m.id), [3]);

  assert.equal(t.call("remove", { session: user, id: 3 }).code, "forbidden");
  t.ok("remove", { session: user, id: 2 });
  t.ok("remove", { session: admin, id: 1 }, "admin may delete any message");
  const after = t.ok("sync", { session: admin, after: 3 });
  assert.deepEqual(after.deleted.sort(), [1, 2]);
  const full = t.ok("sync", { session: admin });
  assert.equal(full.messages[0].deleted, true);
  assert.equal(full.messages[0].text, undefined);
  assert.equal(t.call("send", { session: user, text: "   " }).code, "input");
});

test("deleting a message also removes its text from the replies that quote it", () => {
  const { t, admin, user } = withMembers();
  const msgs = t.sheet("ข้อความ");
  const META = 11; // คอลัมน์ meta (นับจาก 1)
  const a = t.ok("send", { session: user, text: "ข้อความที่จะถูกลบ เบอร์ 081-111-1111" }).message;
  const b = t.ok("send", { session: admin, text: "รับทราบ", replyTo: a.id }).message;
  assert.equal(b.reply.text, "ข้อความที่จะถูกลบ เบอร์ 081-111-1111");
  t.ok("sync", { session: user }); // สร้าง cache ข้อความล่าสุดก่อนลบ

  t.ok("remove", { session: user, id: a.id });
  const gone = { id: a.id, uid: a.uid, name: USER.name, deleted: true };
  const cached = t.ok("sync", { session: admin }).messages.find((m) => m.id === b.id);
  assert.deepEqual(cached.reply, gone, "recent-message cache scrubbed");
  assert.ok(!String(msgs.getRange(b.id + 1, META).getValue()).includes("081"), "sheet scrubbed");
  t.cache.delete("tail");
  assert.deepEqual(t.ok("sync", { session: admin }).messages.find((m) => m.id === b.id).reply, gone);
  assert.deepEqual(t.ok("history", { session: admin, before: b.id + 1 }).messages.find((m) => m.id === b.id).reply, gone);
  assert.equal(b.text, "รับทราบ");

  // ผู้ดูแลใส่ TRUE ในคอลัมน์ deleted เองแล้วรัน clearCache
  const c = t.ok("send", { session: user, text: "ส่งผิดห้อง" }).message;
  const d = t.ok("send", { session: admin, text: "ห้องไหนครับ", replyTo: c.id }).message;
  msgs.getRange(c.id + 1, 12).setValue(true);
  t.ctx.clearCache();
  const s = t.ok("sync", { session: admin });
  assert.equal(s.messages.find((m) => m.id === c.id).deleted, true);
  assert.deepEqual(s.messages.find((m) => m.id === d.id).reply, { id: c.id, uid: c.uid, name: USER.name, deleted: true });
  assert.ok(!JSON.stringify(s).includes("ส่งผิดห้อง"));
  assert.ok(!JSON.stringify(s).includes("081"));
  t.ctx.clearCache(); // รันซ้ำได้ ไม่เปลี่ยนอะไรเพิ่ม
  assert.deepEqual(t.ok("sync", { session: admin }).messages.find((m) => m.id === d.id).reply.deleted, true);
});

test("only admins can post announcements", () => {
  const { t, admin, user } = withMembers();
  assert.equal(t.ok("send", { session: user, text: "x", announce: true }).message.type, "text");
  assert.equal(t.ok("send", { session: admin, text: "ประชุมพรุ่งนี้", announce: true }).message.type, "announce");
  assert.equal(t.push.topics.at(-1).topic, "alerts");
  assert.match(t.push.topics.at(-1).data.title, /ประกาศ/);
});

test("devices subscribe to topics, follow preferences and status, and dead tokens are pruned", () => {
  const { t, admin, user } = withMembers();
  const tok = "fcm-token-user-" + "x".repeat(40);
  assert.deepEqual(t.ok("device", { session: user, token: tok, platform: "Android (แอป)" }).topics, ["alerts"]);
  assert.deepEqual(t.push.iid.at(-1), { op: "batchAdd", to: "/topics/alerts", tokens: [tok] });

  t.ok("prefs", { session: user, notifyAll: true });
  assert.ok(t.push.iid.some((x) => x.op === "batchAdd" && x.to === "/topics/chat"));
  assert.equal(t.sheet("อุปกรณ์").getRange(2, 4).getValue(), "alerts,chat");
  t.ok("prefs", { session: user, notifyAll: false });
  assert.ok(t.push.iid.some((x) => x.op === "batchRemove" && x.to === "/topics/chat"));

  // ข้อความทั่วไปส่งเข้าหัวข้อ chat เท่านั้น ตอบกลับเด้งตรงถึงเจ้าของข้อความ
  t.ok("send", { session: user, text: "ขอความช่วยเหลือ" });
  assert.equal(t.push.topics.at(-1).topic, "chat");
  t.ok("send", { session: admin, text: "กำลังไป", replyTo: 1 });
  assert.equal(t.push.tokens.at(-1).token, tok);
  assert.match(t.push.tokens.at(-1).data.title, /ตอบกลับคุณ/);

  t.ok("testPush", { session: user });
  assert.equal(t.push.tokens.at(-1).data.kind, "test");

  t.ok("admin", { session: admin, email: USER.email, op: "block" });
  assert.ok(t.push.iid.some((x) => x.op === "batchRemove" && x.to === "/topics/alerts" && x.tokens[0] === tok));
  assert.equal(t.call("sync", { session: user }).code, "blocked");
  t.ok("admin", { session: admin, email: USER.email, op: "unblock" });

  t.deadTokens.add(tok);
  assert.deepEqual(t.ok("testPush", { session: user }), { ok: true, sent: 0, failed: 1 });
  assert.equal(t.sheet("อุปกรณ์").getLastRow(), 1, "unregistered token removed");

  // ไม่เกิน 5 เครื่องต่อคน
  for (let i = 0; i < 7; i++) t.ok("device", { session: user, token: "tok-" + i + "-" + "y".repeat(30) });
  assert.equal(t.sheet("อุปกรณ์").getLastRow() - 1, 5);
  t.ok("device", { session: user, token: "tok-6-" + "y".repeat(30), remove: true });
  assert.equal(t.sheet("อุปกรณ์").getLastRow() - 1, 4);
});

test("a member blocked by editing the sheet stops getting notifications", () => {
  const { t, admin, user } = withMembers();
  const members = t.sheet("สมาชิก");
  const devices = t.sheet("อุปกรณ์");
  const STATUS = 9; // คอลัมน์ status (นับจาก 1)
  const userRow = () => members.data.findIndex((r) => r && r[0] === USER.email) + 1;
  const tok = "fcm-token-user-" + "b".repeat(40);
  t.ok("device", { session: user, token: tok });
  const mine = t.ok("send", { session: user, text: "ขอความช่วยเหลือ" }).message;
  const iidCalls = () => t.push.iid.length;

  // ไม่มีอะไรเปลี่ยน: clearCache ไม่เรียก Firebase ซ้ำ
  let n = iidCalls();
  t.ctx.clearCache();
  assert.equal(iidCalls(), n, "nothing to fix");

  // ผู้ดูแลพิมพ์ blocked ในชีตเองแล้ว Run clearCache
  members.getRange(userRow(), STATUS).setValue("blocked");
  t.ctx.clearCache();
  assert.ok(t.push.iid.slice(n).some((x) => x.op === "batchRemove" && x.to === "/topics/alerts" && x.tokens.includes(tok)));
  assert.equal(devices.getRange(2, 4).getValue(), "", "device no longer subscribed");
  assert.equal(t.call("sync", { session: user }).code, "blocked");
  // แจ้งเตือนส่วนตัว (ตอบกลับคุณ) ไม่ส่งถึงผู้ถูกระงับ
  const before = t.push.tokens.length;
  t.ok("send", { session: admin, text: "รับทราบ", replyTo: mine.id });
  assert.equal(t.push.tokens.length, before, "no reply push to a blocked member");
  n = iidCalls();
  t.ctx.clearCache();
  assert.equal(iidCalls(), n, "running clearCache again changes nothing");

  // คืนสิทธิ์ในชีต แล้ว Run clearCache: ได้รับแจ้งเตือนอีกครั้ง
  members.getRange(userRow(), STATUS).setValue("active");
  t.ctx.clearCache();
  assert.equal(devices.getRange(2, 4).getValue(), "alerts");
  t.ok("send", { session: admin, text: "ตอบอีกครั้ง", replyTo: mine.id });
  assert.equal(t.push.tokens.at(-1).token, tok);

  // ลืม Run clearCache: เมื่อ cache สมาชิกหมดอายุแล้วเขาเปิดแอป ก็หยุดแจ้งเตือนให้เอง
  members.getRange(userRow(), STATUS).setValue("blocked");
  t.cache.delete("m:" + USER.email);
  assert.equal(t.ok("me", { session: user }).me.status, "blocked");
  assert.equal(devices.getRange(2, 4).getValue(), "");

  // ลบแถวสมาชิกทิ้งในชีต: เครื่องของเขาก็หยุดรับแจ้งเตือน
  members.getRange(userRow(), STATUS).setValue("active");
  t.ctx.clearCache();
  assert.equal(devices.getRange(2, 4).getValue(), "alerts");
  members.deleteRow(userRow());
  t.ctx.clearCache();
  assert.equal(devices.getRange(2, 4).getValue(), "");
});

test("a member can leave the room for good and must be approved again to come back", () => {
  const { t, admin, user } = withMembers();
  const devices = t.sheet("อุปกรณ์");
  const tokA = "fcm-token-phone-" + "l".repeat(40);
  const tokB = "fcm-token-pc-" + "m".repeat(40);
  t.ok("device", { session: user, token: tokA });
  t.ok("device", { session: user, token: tokB });
  t.ok("prefs", { session: user, notifyAll: true });
  const mine = t.ok("send", { session: user, text: "ทต.บ้านเดื่อรับทราบ" }).message;
  // เคยได้เป็นผู้ดูแลในแอป
  t.ok("admin", { session: admin, email: USER.email, op: "makeAdmin" });
  assert.equal(t.ok("me", { session: user }).me.mainAdmin, false);

  t.ok("leave", { session: user });
  // ทุกเครื่องยกเลิกทั้งหัวข้อ alerts และ chat แล้วลบออกจากชีตอุปกรณ์
  for (const to of ["/topics/alerts", "/topics/chat"]) {
    assert.ok(t.push.iid.some((x) => x.op === "batchRemove" && x.to === to && x.tokens.includes(tokA) && x.tokens.includes(tokB)), to);
  }
  assert.equal(devices.getLastRow(), 1, "devices removed");
  const me = t.ok("me", { session: user }).me;
  assert.equal(me.status, "left");
  assert.equal(me.role, "member", "admin rights not kept");
  assert.equal(t.call("sync", { session: user }).code, "register");
  assert.equal(t.call("device", { session: user, token: tokA }).code, "register");
  // ชื่อหายจากรายชื่อ ผู้ดูแลเห็นในกลุ่มที่ออกไปแล้ว ข้อความเดิมยังอยู่
  const list = t.ok("members", { session: admin });
  assert.ok(!list.members.some((m) => m.name === USER.name));
  assert.equal(list.inactive.find((m) => m.email === USER.email).status, "left");
  assert.equal(t.ok("sync", { session: admin }).messages.find((m) => m.id === mine.id).text, "ทต.บ้านเดื่อรับทราบ");
  // ไม่ได้รับแจ้งเตือนส่วนตัวอีก
  const pushed = t.push.tokens.length;
  t.ok("send", { session: admin, text: "ขอบคุณครับ", replyTo: mine.id });
  assert.equal(t.push.tokens.length, pushed);

  // กลับมา: ลงทะเบียนใหม่ รอผู้ดูแลอนุมัติ ผู้ดูแลได้รับแจ้ง
  const before = t.push.tokens.length;
  const adminTok = "fcm-token-admin-" + "a".repeat(40);
  t.ok("device", { session: admin, token: adminTok });
  assert.equal(t.ok("register", Object.assign({ session: user }, USER)).me.status, "pending");
  assert.ok(t.push.tokens.slice(before).some((m) => m.token === adminTok && m.data.kind === "join"));
  t.ok("admin", { session: admin, email: USER.email, op: "approve" });
  assert.equal(t.ok("me", { session: user }).me.role, "member");
  assert.equal(t.ok("sync", { session: user }).ok, true);

  // ผู้ดูแลตาม ADMIN_EMAILS ออกไม่ได้ (ต้องลบใน Script properties)
  assert.equal(t.ok("me", { session: admin }).me.mainAdmin, true);
  assert.equal(t.call("leave", { session: admin }).code, "input");
  assert.equal(t.ok("me", { session: admin }).me.status, "active");
});

test("an admin can delete a member and their name disappears from the chat", () => {
  const { t, admin, user } = withMembers();
  const tok = "fcm-token-user-" + "d".repeat(40);
  t.ok("device", { session: user, token: tok });
  t.ok("prefs", { session: user, notifyAll: true });
  const a = t.ok("send", { session: user, text: "ไฟไหม้หมู่ 3 โทร 081-999-9999" }).message;
  const b = t.ok("send", { session: user, text: "ควบคุมได้แล้ว" }).message;
  t.ok("remove", { session: user, id: b.id });
  const reply = t.ok("send", { session: admin, text: "รับทราบ", replyTo: a.id }).message;
  const site = { name: "สถานที่กำจัดขยะมูลฝอย ทต.บ้านเดื่อ", operator: "ทต.บ้านเดื่อ", province: "ชัยภูมิ", epo: "11", lat: 15.9, lon: 101.9 };
  t.ok("bot", { secret: t.props.BOT_SECRET, title: "พบจุดความร้อน", text: "รายละเอียด", sites: [site] });
  const before = t.ok("sync", { session: admin });
  const rev0 = before.rev;
  const userUid = a.uid;

  // ทำได้เฉพาะผู้ดูแล ลบตัวเองหรือผู้ดูแลตาม ADMIN_EMAILS ไม่ได้
  assert.equal(t.call("deleteMember", { session: user, email: ADMIN }).code, "forbidden");
  assert.equal(t.call("deleteMember", { session: admin, email: ADMIN }).code, "input");
  assert.equal(t.call("deleteMember", { session: admin, email: "nobody@example.com" }).code, "input");
  assert.equal(t.ok("members", { session: admin }).members.find((m) => m.email === ADMIN).mainAdmin, true);

  // Firebase ไม่ตอบ: ไม่ลบอะไรเลย
  const fetch0 = t.env.UrlFetchApp.fetch;
  t.env.UrlFetchApp.fetch = (url, o) => (url.includes("iid.googleapis.com")
    ? { getResponseCode: () => 503, getContentText: () => "unavailable" } : fetch0(url, o));
  assert.equal(t.call("deleteMember", { session: admin, email: USER.email }).code, "server");
  assert.equal(t.sheet("อุปกรณ์").getLastRow(), 2);
  assert.ok(t.ok("members", { session: admin }).members.some((m) => m.email === USER.email));
  t.env.UrlFetchApp.fetch = fetch0;

  const r = t.ok("deleteMember", { session: admin, email: USER.email });
  assert.deepEqual([r.messages, r.hidden], [2, 0]);
  for (const to of ["/topics/alerts", "/topics/chat"]) {
    assert.ok(t.push.iid.some((x) => x.op === "batchRemove" && x.to === to && x.tokens.includes(tok)), to);
  }
  assert.equal(t.sheet("อุปกรณ์").getLastRow(), 1, "device row removed");
  const list = t.ok("members", { session: admin });
  assert.ok(!list.members.concat(list.inactive || []).some((m) => m.email === USER.email), "member row removed");
  assert.ok(!JSON.stringify(t.sheet("สมาชิก").data).includes(USER.email));
  assert.ok(!JSON.stringify(t.sheet("ข้อความ").data).includes(USER.email), "email gone from messages");
  assert.ok(!JSON.stringify(t.sheet("ข้อความ").data).includes(USER.name), "name gone from messages, quotes and alert tags");

  const after = t.ok("sync", { session: admin, after: before.last });
  assert.notEqual(after.rev, rev0, "every device reloads");
  const s = t.ok("sync", { session: admin });
  const msg = (id) => s.messages.find((m) => m.id === id);
  assert.equal(msg(a.id).name, "ผู้ใช้ที่ถูกลบ");
  assert.equal(msg(a.id).org, "");
  assert.notEqual(msg(a.id).uid, userUid);
  assert.equal(msg(a.id).text, "ไฟไหม้หมู่ 3 โทร 081-999-9999", "content kept as a record");
  assert.equal(msg(b.id).deleted, true);
  assert.equal(msg(b.id).name, "ผู้ใช้ที่ถูกลบ");
  assert.deepEqual(msg(reply.id).reply, { id: a.id, uid: msg(a.id).uid, name: "ผู้ใช้ที่ถูกลบ", text: "ไฟไหม้หมู่ 3 โทร 081-999-9999" });
  assert.deepEqual(s.messages.at(-1).sites[0].members, [], "alert card no longer tags them");
  assert.ok(!JSON.stringify(s).includes(USER.name));

  // เข้าสู่ระบบใหม่ได้ แต่เป็นคนใหม่ ต้องรออนุมัติ
  assert.equal(t.ok("me", { session: user }).me, null);
  assert.equal(t.ok("register", Object.assign({ session: user }, USER)).me.status, "pending");
});

test("deleting a member can also hide everything they sent", () => {
  const { t, admin, user } = withMembers();
  const a = t.ok("send", { session: user, text: "ข้อความที่ 1" }).message;
  t.ok("send", { session: user, text: "ข้อความที่ 2" });
  const reply = t.ok("send", { session: admin, text: "รับทราบ", replyTo: a.id }).message;
  assert.deepEqual(t.ok("deleteMember", { session: admin, email: USER.email, hideMessages: true }), { ok: true, messages: 2, hidden: 2 });
  const s = t.ok("sync", { session: admin });
  assert.ok(!JSON.stringify(s).includes("ข้อความที่"), "no content shown");
  assert.equal(s.messages.filter((m) => m.deleted).length, 2);
  assert.deepEqual(s.messages.find((m) => m.id === reply.id).reply, { id: a.id, uid: s.messages[0].uid, name: "ผู้ใช้ที่ถูกลบ", deleted: true });
  assert.equal(s.messages.find((m) => m.id === reply.id).text, "รับทราบ");
});

test("clearCache makes every device reload so hand edits to old messages show up", () => {
  const { t, admin, user } = withMembers();
  const a = t.ok("send", { session: user, text: "เบอร์ส่วนตัว 089-000-0000" }).message;
  const s1 = t.ok("sync", { session: admin });
  t.sheet("ข้อความ").getRange(a.id + 1, 8).setValue("");
  t.ctx.clearCache();
  const s2 = t.ok("sync", { session: admin, after: s1.last });
  assert.notEqual(s2.rev, s1.rev);
  assert.equal(t.ok("sync", { session: admin }).messages.find((m) => m.id === a.id).text, "");
});

test("the bot alert tags the operating อปท. and pushes to everyone", () => {
  const { t, user } = withMembers();
  const tok = "fcm-token-user-" + "z".repeat(40);
  t.ok("device", { session: user, token: tok });
  assert.equal(t.call("bot", { secret: "wrong", text: "x" }).code, "forbidden");
  const site = { name: "สถานที่กำจัดขยะมูลฝอย ทต.บ้านเดื่อ", operator: "ทต.บ้านเดื่อ", province: "ชัยภูมิ", epo: "11", lat: 15.9, lon: 101.9, count: 2, nearest: 120, latest: "4 ธ.ค. 13:05 น.", sats: "NOAA-20" };
  const other = Object.assign({}, site, { name: "บ่อขยะ อบต.อื่น", operator: "อบต.อื่น" });
  const r = t.ok("bot", { secret: t.props.BOT_SECRET, title: "พบจุดความร้อน 2 แห่ง", text: "รายละเอียด", sites: [site, other], mapUrl: "https://thesiamtimes.com/fireRadar.html?epo=11" });
  assert.equal(r.tagged, 1);
  assert.equal(t.push.topics.at(-1).topic, "alerts");
  assert.equal(t.push.topics.at(-1).data.kind, "alert");
  assert.equal(t.push.tokens.at(-1).token, tok);
  assert.match(t.push.tokens.at(-1).data.title, /ทต\.บ้านเดื่อ/);

  const m = t.ok("sync", { session: user }).messages.at(-1);
  assert.equal(m.type, "alert");
  assert.equal(m.uid, "bot");
  assert.equal(m.sites[0].members[0].name, USER.name);
  assert.deepEqual(m.sites[1].members, []);

  const pushes = t.push.topics.length + t.push.tokens.length;
  t.ok("bot", { secret: t.props.BOT_SECRET, title: "ทดสอบ", text: "ทดสอบ", sites: [], quiet: true });
  assert.equal(t.push.topics.length + t.push.tokens.length, pushes, "quiet posts do not push");
  assert.equal(t.ok("botPing", { secret: t.props.BOT_SECRET }).members, 2);
});

test("orgKey matches full and short อปท. names", () => {
  const t = chatBackend();
  const k = t.ctx.orgKey_;
  assert.equal(k("เทศบาลตำบล บ้านเดื่อ"), k("ทต.บ้านเดื่อ"));
  assert.equal(k("องค์การบริหารส่วนตำบลหนองไผ่"), k("อบต. หนองไผ่"));
  assert.equal(k("ทม ชัยภูมิ"), k("เทศบาลเมืองชัยภูมิ"));
  assert.notEqual(k("อบต.หนองไผ่"), k("ทต.หนองไผ่"));
});

test("photos are stored in Drive and shared by link only", () => {
  const { t, user } = withMembers();
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==", "base64");
  const m = t.ok("send", { session: user, text: "ภาพหน้างาน", image: { data: png.toString("base64"), mime: "image/png" } }).message;
  assert.equal(m.type, "image");
  const f = t.files[m.image];
  assert.equal(f.sharing, "ANYONE_WITH_LINK:VIEW");
  assert.deepEqual(f.bytes, png);
  assert.equal(t.call("send", { session: user, image: { data: "AAAA", mime: "text/html" } }).code, "input");
});

test("pairing lets a second device sign in with an existing account", () => {
  const { t, user } = withMembers();
  const p = t.ok("pairStart");
  assert.match(p.code, /^\d{6}$/);
  assert.equal(t.ok("pairCheck", { code: p.code, pairSecret: p.pairSecret }).waiting, true);
  assert.equal(t.call("pairCheck", { code: p.code, pairSecret: "guess" }).code, "expired");
  assert.equal(t.call("pairApprove", { session: user, code: "000000" }).code, "input");
  t.ok("pairApprove", { session: user, code: p.code });
  const done = t.ok("pairCheck", { code: p.code, pairSecret: p.pairSecret });
  assert.equal(done.me.name, USER.name);
  assert.equal(t.ok("me", { session: done.session }).email, USER.email);
  assert.equal(t.call("pairCheck", { code: p.code, pairSecret: p.pairSecret }).code, "expired", "single use");
});

test("history pages back and the recent-message cache stays under the 100 KB limit", () => {
  const { t, user } = withMembers();
  const long = "ข้อความยาว ".repeat(270).slice(0, 2990);
  for (let i = 0; i < 260; i++) t.ctx.addMessage_({ type: "text", email: USER.email, name: USER.name, org: USER.org, text: i + " " + long });
  assert.ok(Buffer.byteLength(t.cache.get("tail"), "utf8") < 100 * 1024);
  const s = t.ok("sync", { session: user });
  assert.equal(s.reset, true);
  assert.equal(s.messages.length, 50);
  assert.equal(s.messages.at(-1).id, 260);
  assert.equal(t.ok("sync", { session: user, after: 255 }).messages.length, 5);
  assert.equal(t.ok("sync", { session: user, after: 150 }).messages.length, 110, "older than cache: read from sheet");
  const h = t.ok("history", { session: user, before: 211 });
  assert.deepEqual([h.messages[0].id, h.messages.at(-1).id, h.more], [161, 210, true]);
  assert.equal(t.ok("history", { session: user, before: 20 }).more, false);
  // cache หาย (CacheService ล้างได้ทุกเมื่อ) ยังตอบถูก
  t.cache.clear();
  assert.equal(t.ok("sync", { session: user, after: 258 }).messages.length, 2);
});

test("polling never takes the script lock and answers 'nothing new' from the small cache entry", () => {
  const { t, admin, user } = withMembers();
  const members = t.sheet("สมาชิก");
  const SEEN = 12; // คอลัมน์ lastSeen (นับจาก 0)
  const userRow = () => members.data.findIndex((r) => r && r[0] === USER.email);
  let locks = 0;
  const getLock = t.env.LockService.getScriptLock;
  t.env.LockService.getScriptLock = () => { locks++; return getLock(); };

  const id = t.ok("send", { session: admin, text: "ทดสอบ" }).message.id;
  locks = 0;
  t.cache.delete("seen:" + USER.email);
  members.data[userRow()][SEEN] = new Date(0);
  const first = t.ok("sync", { session: user });
  assert.equal(first.last, id);
  assert.ok(members.data[userRow()][SEEN].getTime() > Date.now() - 60000, "lastSeen written");
  assert.equal(t.ok("sync", { session: user, after: id }).messages.length, 0);
  assert.equal(locks, 0, "sync and lastSeen must not wait for senders");

  // ไม่มีข้อความใหม่: ตอบจาก tailMeta อย่างเดียว ยังบอกข้อความที่ถูกลบ
  t.ok("remove", { session: admin, id });
  t.cache.delete("tail");
  assert.deepEqual(t.ok("sync", { session: user, after: id }), { ok: true, last: id, rev: 0, messages: [], deleted: [id] });
  assert.equal(t.cache.has("tail"), false, "fast path does not rebuild the message cache");
  // tailMeta รุ่นเก่า (ไม่มี deleted) ใช้ทางปกติแทน
  t.cache.set("tailMeta", JSON.stringify({ last: id }));
  assert.deepEqual(t.ok("sync", { session: user, after: id }).deleted, [id]);
  assert.deepEqual(JSON.parse(t.cache.get("tailMeta")).deleted, [id]);

  // มีคนลบแถวในชีตเอง แถวของสมาชิกเลื่อน: หาแถวใหม่ ไม่เขียนทับแถวว่างหรือของคนอื่น
  members.deleteRow(2);
  const row = userRow();
  members.data[row][SEEN] = new Date(0);
  t.cache.delete("seen:" + USER.email);
  locks = 0;
  t.ok("sync", { session: user, after: id });
  assert.ok(members.data[row][SEEN].getTime() > 0, "lastSeen written to the moved row");
  assert.equal(members.getLastRow(), row + 1, "no stray row written at the old position");
  assert.equal(locks, 0);
  t.cache.delete("seen:" + USER.email);
  t.ok("sync", { session: user, after: id });
  assert.equal(members.getLastRow(), row + 1);
});

test("requests do not use up the daily Script properties quota", () => {
  const { t, admin, user } = withMembers();
  // Apps Script จำกัดการอ่าน Script properties วันละ 50,000 ครั้ง (บัญชี Gmail) นับรวมทุกคน
  t.ok("sync", { session: user, after: 0 });  // สร้าง cache ข้อความครั้งแรก (อ่าน CHAT_REV 1 ครั้งต่อการสร้าง)
  let reads = 0;
  const real = t.env.PropertiesService.getScriptProperties;
  t.env.PropertiesService.getScriptProperties = () => {
    const p = real();
    return Object.assign({}, p, {
      getProperty: (k) => { reads++; return p.getProperty(k); },
      getProperties: () => { reads++; return p.getProperties(); },
    });
  };
  for (let i = 0; i < 30; i++) t.ok("sync", { session: user, after: 0 });
  const last = t.ok("sync", { session: user, after: 0 }).last;
  for (let i = 0; i < 100; i++) t.ok("sync", { session: user, after: last });
  for (let i = 0; i < 20; i++) t.ok("sync", { session: admin, after: last });
  t.ok("members", { session: admin });
  t.ok("history", { session: user, before: last + 1 });
  assert.equal(reads, 0, "polling and member lists are answered from the cached properties");

  // cache หมดอายุ (10 นาที): อ่านใหม่ครั้งเดียวสำหรับทุกค่า
  t.cache.delete("props");
  for (let i = 0; i < 50; i++) t.ok("sync", { session: user, after: last });
  assert.equal(reads, 1);

  // แก้ ADMIN_EMAILS ในหน้า Script properties: มีผลเมื่อ Run clearCache (หรือเมื่อ cache หมดอายุ)
  t.props.ADMIN_EMAILS = ADMIN + "," + USER.email;
  assert.equal(t.ok("me", { session: user }).me.mainAdmin, false);
  t.ctx.clearCache();
  assert.equal(t.ok("me", { session: user }).me.mainAdmin, true);

  // ค่าที่เพิ่งใส่ระหว่างติดตั้ง: checkSetup เห็นทันที
  t.props.GOOGLE_CLIENT_ID = "new-client.apps.googleusercontent.com";
  t.ctx.checkSetup();
  assert.equal(t.ok("config").clientId, "new-client.apps.googleusercontent.com");
});

test("sending is rate limited per person", () => {
  const { t, user } = withMembers();
  for (let i = 0; i < 20; i++) t.ok("send", { session: user, text: "ข้อความ " + i });
  assert.equal(t.call("send", { session: user, text: "เกิน" }).code, "busy");
});

test("landfill-fire-line-alert posts a new hotspot into the chat room once", () => {
  const { t, user } = withMembers();
  const userTok = "fcm-token-user-" + "w".repeat(40);
  t.ok("device", { session: user, token: userTok });

  const landfills = JSON.parse(fs.readFileSync(path.join(ROOT, "landfill_sites_epo1-16.json"), "utf8"));
  const col = (n) => landfills.columns.indexOf(n);
  const row = landfills.rows.find((r) => String(r[col("สคพ.")]) === "11" && r[col("ชื่อผู้ดำเนินการ")] === "ทต.บ้านเดื่อ");
  assert.ok(row, "test site exists");
  assert.equal(row[col("จังหวัด")], USER.province);
  const when = new Date(Date.now() - 40 * 60000);
  const point = {
    lat: row[col("ละติจูด")] + 0.001, lon: row[col("ลองจิจูด")], satellite: "N20",
    date: when.toISOString().slice(0, 10), time: when.toISOString().slice(11, 16).replace(":", ""),
  };

  const l = createEnv({ props: { CHAT_URL: "https://script.google.com/macros/s/CHAT/exec", CHAT_BOT_SECRET: t.props.BOT_SECRET, ALERT_EPOS: "11" } });
  let chatCalls = 0;
  l.setFetch((url, o) => {
    if (url.includes("action=hotspots")) return { body: { points: [point], updated: new Date().toISOString() } };
    if (url.endsWith("landfill_sites_epo1-16.json")) return { body: landfills };
    if (url.startsWith("https://script.google.com/macros/s/AKfycbwWI0")) return { body: [] };
    if (url === "https://script.google.com/macros/s/CHAT/exec") {
      chatCalls++;
      assert.equal(o.method, "post");
      return { body: t.ctx.doPost({ postData: { contents: o.payload } }).getContent() };
    }
    return { code: 404, body: "unexpected " + url };
  });
  const alert = l.load(path.join(ROOT, "apps-script/landfill-fire-line-alert.gs"));

  alert.checkLandfillFireRisk();
  const msgs = t.ok("sync", { session: user }).messages;
  const a = msgs.at(-1);
  assert.equal(a.type, "alert");
  assert.equal(a.sites.length, 1);
  assert.equal(a.sites[0].operator, "ทต.บ้านเดื่อ");
  assert.ok(a.sites[0].nearest > 50 && a.sites[0].nearest < 200);
  assert.equal(a.sites[0].members[0].name, USER.name);
  assert.match(a.text, /ทต\.บ้านเดื่อ/);
  assert.equal(t.push.tokens.at(-1).token, userTok);
  assert.match(l.logs.map((x) => x[1]).join("\n"), /ห้องแชท \(แจ้งตรงถึง อปท\. ผู้ดำเนินการ 1 ราย\)/);

  // รอบถัดไปข้อมูลชุดเดิม ไม่ส่งซ้ำ แม้ระบบส่วนกลางซิงก์ใหม่โดยจุดเดิมยังอยู่
  alert.checkLandfillFireRisk();
  l.props.LAST_CHECKED_FEED = "";
  alert.checkLandfillFireRisk();
  assert.equal(chatCalls, 1);

  alert.checkSetup();
  assert.match(l.logs.map((x) => x[1]).join("\n"), /OK {3}ห้องแชท: ห้องเฝ้าระวังไฟบ่อขยะ สคพ\.11 · สมาชิก 2 คน/);
  const before = t.push.topics.length;
  alert.sendTestMessage();
  assert.equal(t.ok("sync", { session: user }).messages.at(-1).title, "ทดสอบระบบแจ้งเตือน");
  assert.equal(t.push.topics.length, before, "test message does not push");
});

test("the alert script reports a wrong chat secret without marking hotspots as sent", () => {
  const t = chatBackend();
  const l = createEnv({ props: { CHAT_URL: "https://script.google.com/macros/s/CHAT/exec", CHAT_BOT_SECRET: "wrong" } });
  l.setFetch((url, o) => ({ body: t.ctx.doPost({ postData: { contents: o.payload } }).getContent() }));
  const alert = l.load(path.join(ROOT, "apps-script/landfill-fire-line-alert.gs"));
  const found = { sites: [], newKeys: [] };
  const r = alert.deliver_(alert.settings_(), found);
  assert.equal(r.ok, false);
  assert.match(r.errors[0], /BOT_SECRET ไม่ถูกต้อง/);
});

test("map11k gives the key only to main admins and listed emails", () => {
  const { t, admin, user } = withMembers();
  assert.equal(t.call("map11k").code, "auth");
  assert.equal(t.call("map11k", { session: user + "x" }).code, "auth");
  assert.equal(t.call("map11k", { session: admin }).code, "setup");

  const key = crypto.randomBytes(32).toString("base64url");
  t.props.MAP11K_KEY = key;
  assert.deepEqual(t.ok("map11k", { session: admin }), { email: ADMIN, key, ok: true });

  // สมาชิกห้องแชทที่ไม่ได้อยู่ในรายชื่อเปิดไม่ได้ แม้เป็นผู้ดูแลที่ตั้งในแอป และคำตอบต้องไม่มีกุญแจ
  t.ok("admin", { session: admin, email: USER.email, op: "makeAdmin" });
  const no = t.call("map11k", { session: user });
  assert.equal(no.code, "forbidden");
  assert.match(no.error, /somchai@example\.com/);
  assert.equal(JSON.stringify(no).includes(key), false);
  assert.equal(JSON.stringify(t.ok("config")).includes(key), false);

  // เพิ่มรายชื่อแล้วมีผลทันที รวมถึงคนที่ไม่ได้ลงทะเบียนห้องแชท
  t.props.MAP11K_EMAILS = "Staff@Example.com, " + USER.email;
  assert.equal(t.ok("map11k", { session: user }).key, key);
  assert.equal(t.ok("map11k", { session: t.login("staff@example.com") }).key, key);
  assert.equal(t.call("map11k", { session: t.login("other@example.com") }).code, "forbidden");

  // ถูกระงับแล้วเปิดไม่ได้ แม้ยังอยู่ในรายชื่อ
  t.ok("admin", { session: admin, email: USER.email, op: "block" });
  assert.equal(t.call("map11k", { session: user }).code, "blocked");

  t.ctx.checkSetup();
  assert.match(t.logs.at(-1)[1], /OK {3}แผนที่ MAPS 11-K: เปิดได้: ผู้ดูแล, staff@example\.com/);
  t.props.MAP11K_KEY = key.slice(1);
  t.ctx.checkSetup();
  assert.match(t.logs.at(-1)[1], /ผิดพลาด แผนที่ MAPS 11-K/);
});
