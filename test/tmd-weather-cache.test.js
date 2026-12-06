// Tests for apps-script/tmd-weather-cache.gs, the cache wrapped around the TMD weather proxy's doGet.
// The proxy's own code is not in this repository, so a stand-in doGetUncached_ plays its part.
// Run with: node --test test/tmd-weather-cache.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createEnv } = require("./helpers/apps-script-env.js");

const CACHE_FILE = path.join(__dirname, "..", "apps-script/tmd-weather-cache.gs");
const answer = (tc) => JSON.stringify({ WeatherForecasts: [{ location: { lat: 14.98, lon: 102.1 }, forecasts: [{ time: "2026-12-07T02:00:00+07:00", data: { tc, rh: 70, ws10m: 2.1, wd10m: 45, cond: 1, rain: 0 } }] }] });

// The proxy's existing code (renamed doGet -> doGetUncached_) followed by the cache file, as Apps Script loads them.
function proxy(opts = {}) {
  const t = createEnv();
  const calls = [];
  let reply = opts.reply || (() => answer(25));
  t.env.__proxyCalls = calls;
  t.env.__reply = (e) => reply(e);
  const existing = opts.notRenamed
    ? "function doGet(e) { __proxyCalls.push(e.parameter); return ContentService.createTextOutput(__reply(e)).setMimeType(ContentService.MimeType.JSON); }"
    : "function doGetUncached_(e) { __proxyCalls.push(e.parameter); return ContentService.createTextOutput(__reply(e)).setMimeType(ContentService.MimeType.JSON); }";
  const ctx = vm.createContext(t.env);
  const files = opts.cacheFirst ? [fs.readFileSync(CACHE_FILE, "utf8"), existing] : [existing, fs.readFileSync(CACHE_FILE, "utf8")];
  vm.runInContext(files.join("\n"), ctx, { filename: "proxy.gs" });
  return { ctx, calls, t, setReply: (fn) => { reply = fn; } };
}
const get = (ctx, parameter) => ctx.doGet({ parameter }).getContent();

test("the same place in the same hour is answered from the cache", () => {
  const { ctx, calls } = proxy();
  const a = get(ctx, { lat: "14.9799", lon: "102.0978" });
  const b = get(ctx, { lat: "14.9799", lon: "102.0978" });
  assert.equal(a, b);
  assert.equal(calls.length, 1);
  assert.equal(ctx.weatherCacheLastHit_, true);
});

test("coordinates written differently but equal to 4 decimals share one entry; other places do not", () => {
  const { ctx, calls } = proxy();
  get(ctx, { lat: "14.98", lon: "102.1" });
  get(ctx, { lon: "102.1000", lat: "14.98000" });
  assert.equal(calls.length, 1);
  get(ctx, { lat: "15.8", lon: "102.03" });
  assert.equal(calls.length, 2);
});

test("errors are passed through and not cached", () => {
  const { ctx, calls, setReply } = proxy({ reply: () => JSON.stringify({ error: "TMD 503" }) });
  assert.match(get(ctx, { lat: "14.98", lon: "102.1" }), /TMD 503/);
  assert.match(get(ctx, { lat: "14.98", lon: "102.1" }), /TMD 503/);
  assert.equal(calls.length, 2);
  setReply(() => "<html>oops</html>");
  get(ctx, { lat: "14.98", lon: "102.1" });
  setReply(() => JSON.stringify({ WeatherForecasts: [] }));
  get(ctx, { lat: "14.98", lon: "102.1" });
  assert.equal(calls.length, 4);
  setReply(() => answer(30));
  get(ctx, { lat: "14.98", lon: "102.1" });
  get(ctx, { lat: "14.98", lon: "102.1" });
  assert.equal(calls.length, 5, "a good answer is cached once it comes");
});

test("a new hour asks TMD again", () => {
  const { ctx, calls } = proxy();
  // the script runs in its own context, so set that context's clock
  vm.runInContext("Date.now = function () { return __now; };", ctx);
  const base = Math.floor(Date.now() / 3600000) * 3600000;
  ctx.__now = base + 59 * 60000 + 30000;
  get(ctx, { lat: "14.98", lon: "102.1" });
  assert.equal(ctx.weatherCacheSeconds_(), 60, "near the end of the hour: at least 60 s");
  get(ctx, { lat: "14.98", lon: "102.1" });
  assert.equal(calls.length, 1, "same hour: cached");
  ctx.__now = base + 60 * 60000 + 1000;
  get(ctx, { lat: "14.98", lon: "102.1" });
  assert.equal(calls.length, 2, "next hour: asks again");
  assert.equal(ctx.weatherCacheSeconds_(), 3599);
});

test("no parameters or an over-long key bypass the cache", () => {
  const { ctx, calls } = proxy();
  get(ctx, {});
  get(ctx, {});
  get(ctx, { lat: "14.98", lon: "102.1", note: "x".repeat(300) });
  get(ctx, { lat: "14.98", lon: "102.1", note: "x".repeat(300) });
  assert.equal(calls.length, 4);
});

test("installation mistakes are reported, not silently uncached", () => {
  // forgot to rename and the cache file loads last: doGet of the cache file has nothing to wrap
  const a = proxy({ notRenamed: true });
  assert.throws(() => get(a.ctx, { lat: "14.98", lon: "102.1" }), /doGetUncached_/);
  // forgot to rename and the old doGet loads last: it still answers, and the test function says the cache is not in use
  const b = proxy({ notRenamed: true, cacheFirst: true });
  assert.match(get(b.ctx, { lat: "14.98", lon: "102.1" }), /WeatherForecasts/);
  assert.throws(() => b.ctx.testWeatherCache(), /doGetUncached_|ไม่ใช่ของไฟล์ cache/);
});

test("testWeatherCache reports a hit after installation", () => {
  const { ctx, calls, t } = proxy();
  ctx.testWeatherCache();
  assert.equal(calls.length, 1);
  assert.match(t.logs.map((x) => x[1]).join("\n"), /ครั้งที่สอง \d+ ms ตอบจากแคช/);
});
