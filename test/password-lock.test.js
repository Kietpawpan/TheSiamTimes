// Tests for js/password-lock.js, the 5-wrong-tries / 5-hour lock on the site's password boxes,
// and for the copy of it in Promise/GA-promise-*.html, which must keep the same record.
// Run with: node --test test/password-lock.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const HOUR = 3600 * 1000;
const T0 = new Date(2026, 11, 19, 9, 0).getTime();

function fakeStorage() {
  const data = new Map();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
  };
}

// A browser-like context with a clock we move by hand.
function load({ storage = fakeStorage(), blocked = false } = {}) {
  const window = {};
  Object.defineProperty(window, "localStorage", {
    get() { if (blocked) throw new Error("SecurityError"); return storage; },
  });
  const ctx = vm.createContext({ window, setTimeout, clearTimeout, __now: T0 });
  vm.runInContext("Date.now = () => __now;", ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/password-lock.js"), "utf8"), ctx);
  return { lock: window.PasswordLock, storage, ctx, at: (ms) => { ctx.__now = ms; } };
}

test("allows 4 wrong tries, warns how many are left, and locks on the 5th for 5 hours", () => {
  const { lock } = load();
  assert.deepEqual({ ...lock.state("relay") }, { locked: false, until: 0, left: 5 });
  assert.equal(lock.message(lock.state("relay"), "th"), "");
  for (let i = 1; i <= 4; i++) assert.equal(lock.fail("relay").left, 5 - i);
  assert.equal(lock.message(lock.state("relay"), "th"), "ใส่ผิดได้อีก 1 ครั้ง ก่อนถูกล็อก 5 ชั่วโมง");
  assert.equal(lock.message(lock.state("relay"), "en"), "1 more wrong try and it locks for 5 hours.");
  const st = lock.fail("relay");
  assert.equal(st.locked, true);
  assert.equal(st.until, T0 + 5 * HOUR);
  assert.equal(st.left, 0);
  assert.equal(lock.message(st, "th"), "ใส่รหัสผิดครบ 5 ครั้ง ระบบล็อกไว้ 5 ชั่วโมง ลองใหม่ได้เวลา 14.00 น.");
  assert.equal(lock.message(st, "en"), "5 wrong tries: locked for 5 hours. Try again after 14:00.");
});

test("a try while locked doesn't stretch the lock, and the lock ends after 5 hours", () => {
  const { lock, storage, at } = load();
  for (let i = 0; i < 5; i++) lock.fail("pali");
  at(T0 + 2 * HOUR);
  assert.equal(lock.fail("pali").until, T0 + 5 * HOUR);
  at(T0 + 5 * HOUR - 1);
  assert.equal(lock.state("pali").locked, true);
  at(T0 + 5 * HOUR);
  assert.deepEqual({ ...lock.state("pali") }, { locked: false, until: 0, left: 5 });
  assert.equal(storage.data.has("tst-pw-lock:pali"), false);
  assert.equal(lock.fail("pali").left, 4, "the count starts again after a lock");
});

test("a right password clears the count", () => {
  const { lock } = load();
  lock.fail("calendar"); lock.fail("calendar"); lock.fail("calendar");
  lock.pass("calendar");
  assert.equal(lock.state("calendar").left, 5);
  for (let i = 0; i < 4; i++) lock.fail("calendar");
  assert.equal(lock.state("calendar").locked, false);
});

test("each password has its own count", () => {
  const { lock } = load();
  for (let i = 0; i < 5; i++) lock.fail("calendar");
  assert.equal(lock.state("calendar").locked, true);
  assert.equal(lock.state("calendar-passkey").locked, false);
  assert.equal(lock.state("relay").left, 5);
});

test("a lock day other than today shows the date", () => {
  const { lock, at } = load();
  at(new Date(2026, 11, 19, 22, 30).getTime());
  for (let i = 0; i < 5; i++) lock.fail("relay");
  assert.equal(lock.message(lock.state("relay"), "th"), "ใส่รหัสผิดครบ 5 ครั้ง ระบบล็อกไว้ 5 ชั่วโมง ลองใหม่ได้วันที่ 20 ธ.ค. เวลา 03.30 น.");
  assert.equal(lock.message(lock.state("relay"), "en"), "5 wrong tries: locked for 5 hours. Try again after 20 Dec, 03:30.");
});

test("a clock set back doesn't make the lock longer than 5 hours", () => {
  const { lock, at } = load();
  for (let i = 0; i < 5; i++) lock.fail("relay");
  at(T0 - 24 * HOUR);
  assert.equal(lock.state("relay").until, T0 - 24 * HOUR + 5 * HOUR);
});

test("pages in the same browser share the count", () => {
  const storage = fakeStorage();
  const a = load({ storage }).lock, b = load({ storage }).lock;
  a.fail("relay"); a.fail("relay");
  b.fail("relay"); b.fail("relay");
  assert.equal(a.fail("relay").locked, true);
  assert.equal(b.state("relay").locked, true);
});

test("still locks for the page's lifetime when localStorage is blocked", () => {
  const { lock } = load({ blocked: true });
  for (let i = 0; i < 5; i++) lock.fail("relay");
  assert.equal(lock.state("relay").locked, true);
});

test("a broken record counts as no wrong tries", () => {
  const storage = fakeStorage();
  storage.setItem("tst-pw-lock:relay", "{not json");
  assert.equal(load({ storage }).lock.state("relay").left, 5);
});

// Promise/GA-promise-*.html carry their own keyLock(); it must read and write the same record.
for (const page of ["Promise/GA-promise-th.html", "Promise/GA-promise-en.html"]) {
  test(`${page} keeps the same Relay key count as js/password-lock.js`, () => {
    const html = fs.readFileSync(path.join(__dirname, "..", page), "utf8");
    const code = html.match(/const KEY_LOCK = [\s\S]*?\nfunction keyLock\(update\) \{[\s\S]*?\n\}\n/);
    assert.ok(code, "keyLock() not found");
    const { lock, ctx, at } = load();
    ctx.localStorage = ctx.window.localStorage;
    vm.runInContext(code[0] + "this.keyLock = keyLock;", ctx);
    const keyLock = ctx.keyLock;

    lock.fail("relay"); lock.fail("relay");
    assert.equal(keyLock().left, 3);
    keyLock("fail"); keyLock("fail");
    assert.equal(lock.state("relay").left, 1);
    const st = keyLock("fail");
    assert.equal(st.until, T0 + 5 * HOUR);
    assert.equal(lock.state("relay").locked, true);
    assert.equal(keyLock("fail").until, T0 + 5 * HOUR, "no longer lock for a try while locked");

    at(T0 + 5 * HOUR);
    assert.deepEqual({ ...keyLock() }, { until: 0, left: 5 });
    keyLock("fail"); keyLock("fail");
    assert.equal(lock.state("relay").left, 3);
    keyLock("pass");
    assert.equal(lock.state("relay").left, 5);
  });
}
