// Tests for where apps-script/landfill-fire-line-alert.gs gets its data: the files the central system
// publishes on GitHub Pages first, the Apps Script web apps only when a file is missing, broken or old.
// Run with: node --test test/landfill-fire-line-alert.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createEnv } = require("./helpers/apps-script-env.js");

const ROOT = path.join(__dirname, "..");
const SCRIPT = path.join(ROOT, "apps-script/landfill-fire-line-alert.gs");
const FILE = "https://kietpawpan.github.io/hotspot-feed/hotspots.json";
const SHEET_FILE = "https://kietpawpan.github.io/hotspot-feed/landfill-sheet.json";
const GAS = "https://script.google.com/macros/s/AKfycbyJfWRJFtBwsIZecPHZYJda69wXoWdmp1fINaU8-qagZdI7sc8TvB5FzKpGqosbxaUf/exec";
const SHEET_GAS = "https://script.google.com/macros/s/AKfycbwWI0NvtyToeNBq5Y0Yu6VCKiJh27JDSDBZTJ0IbQ1mGsErkJfFdzYdkiVAw72GGWKZ/exec";
const LANDFILLS = JSON.parse(fs.readFileSync(path.join(ROOT, "landfill_sites_epo1-16.json"), "utf8"));

const minutesAgo = (m) => new Date(Date.now() - m * 60000).toISOString();
const feed = (updatedMinutesAgo, n = 1) => ({
  counts: {},
  points: Array.from({ length: n }, () => ({ lat: 14.98, lon: 102.1, prov: "นครราชสีมา", date: "2026-12-06", time: "0612", confidence: "n", satellite: "N20" })),
  updated: minutesAgo(updatedMinutesAgo),
});
const notFound = { code: 404, body: "<!DOCTYPE html><title>404</title>" };

// routes: { file, gas, sheetFile, sheetGas, sync } each a function returning a fetch-stub response, or absent = 404
function alertWith(routes) {
  const l = createEnv({ props: { CHAT_URL: "https://script.google.com/macros/s/CHAT/exec", CHAT_BOT_SECRET: "x" } });
  const hits = { file: [], gas: 0, sync: 0, sheetFile: 0, sheetGas: 0 };
  l.setFetch((url) => {
    if (url.startsWith(FILE)) { hits.file.push(url); return routes.file ? routes.file() : notFound; }
    if (url === GAS + "?action=hotspots") { hits.gas++; return routes.gas ? routes.gas() : notFound; }
    if (url === GAS + "?action=force_sync_nasa") { hits.sync++; return routes.sync ? routes.sync() : { body: { success: true } }; }
    if (url === SHEET_FILE) { hits.sheetFile++; return routes.sheetFile ? routes.sheetFile() : notFound; }
    if (url === SHEET_GAS) { hits.sheetGas++; return routes.sheetGas ? routes.sheetGas() : notFound; }
    if (url.endsWith("landfill_sites_epo1-16.json")) return { body: LANDFILLS };
    return { code: 404, body: "unexpected " + url };
  });
  return { alert: l.load(SCRIPT), hits, l, log: () => l.logs.map((x) => x[1]).join("\n") };
}

test("a fresh file on GitHub Pages is used without calling Apps Script", () => {
  const { alert, hits } = alertWith({ file: () => ({ body: feed(10, 3) }), gas: () => ({ body: feed(5, 9) }) });
  const f = alert.loadHotspots_();
  assert.equal(f.points.length, 3);
  assert.equal(f.source, "ไฟล์บน GitHub");
  assert.equal(hits.gas, 0);
  assert.equal(hits.sync, 0);
  assert.match(hits.file[0], /\/hotspots\.json\?t=\d+$/, "skips the GitHub Pages cache");
  assert.match(alert.feedSyncText_(f), /อ่านจากไฟล์บน GitHub$/);
});

test("no file yet: falls back to the web app", () => {
  const { alert, hits } = alertWith({ gas: () => ({ body: feed(5, 2) }) });
  const f = alert.loadHotspots_();
  assert.equal(f.points.length, 2);
  assert.equal(f.source, "เว็บแอประบบส่วนกลาง");
  assert.equal(hits.gas, 1);
});

test("a file holding an error or the wrong shape falls back to the web app", () => {
  for (const body of [{ error: "x" }, [1, 2]]) {
    const { alert, hits } = alertWith({ file: () => ({ body }), gas: () => ({ body: feed(5, 2) }) });
    assert.equal(alert.loadHotspots_().points.length, 2);
    assert.equal(hits.gas, 1);
  }
});

test("an old file (sync worked, publish failed): the newer web app data wins", () => {
  const { alert, hits } = alertWith({ file: () => ({ body: feed(60, 1) }), gas: () => ({ body: feed(5, 4) }) });
  const f = alert.loadHotspots_();
  assert.equal(f.points.length, 4);
  assert.equal(hits.gas, 1);
  assert.equal(hits.sync, 0);
});

test("an old file and the web app down: keeps the file, asks the web app once only", () => {
  const { alert, hits, log } = alertWith({ file: () => ({ body: feed(60, 1) }) });
  const f = alert.loadHotspots_();
  assert.equal(f.points.length, 1);
  assert.equal(f.source, "ไฟล์บน GitHub");
  assert.equal(hits.gas, 1, "no retries while the file can stand in");
  assert.match(log(), /ใช้ไฟล์บน GitHub/);
});

test("both missing: retries the web app, then reports the failure", () => {
  const { alert, hits } = alertWith({});
  assert.throws(() => alert.loadHotspots_(), /โหลดจุดความร้อนจากระบบส่วนกลางไม่สำเร็จ 3 ครั้ง/);
  assert.equal(hits.gas, 3);
});

test("data older than FEED_STALE_MINUTES everywhere: forces a sync and uses the new data", () => {
  let synced = false;
  const { alert, hits } = alertWith({
    file: () => ({ body: feed(100, 1) }),
    gas: () => ({ body: synced ? feed(0, 6) : feed(100, 1) }),
    sync: () => { synced = true; return { body: { success: true } }; },
  });
  const f = alert.loadHotspots_();
  assert.equal(hits.sync, 1);
  assert.equal(f.points.length, 6);
  assert.equal(f.staleMinutes, 100);
  assert.match(alert.staleFeedText_(f), /ปกติทุก 30 นาที/);
});

test("an hour-old file does not force a sync while the web app has the same data", () => {
  const { alert, hits } = alertWith({ file: () => ({ body: feed(60, 1) }), gas: () => ({ body: feed(60, 1) }) });
  const f = alert.loadHotspots_();
  assert.equal(hits.sync, 0);
  assert.equal(f.source, "ไฟล์บน GitHub", "same sync time: keeps the file");
});

test("landfill sheet rows come from the published copy, the web app only when it is missing", () => {
  const row = { "จังหวัด": "นครราชสีมา", "สคพ.": "11", "ชื่อสถานที่": "สถานที่ทดสอบจากสำเนา", "ชื่อผู้ดำเนินการ": "ทต.ทดสอบ", "ละติจูด": "14.99", "ลองจิจูด": "102.2" };
  const gasRow = Object.assign({}, row, { "ชื่อสถานที่": "สถานที่ทดสอบจากเว็บแอป", "ละติจูด": "14.5" });
  const names = (sites) => sites.map((s) => s.name);

  const a = alertWith({ sheetFile: () => ({ body: [row] }), sheetGas: () => ({ body: [gasRow] }) });
  const sitesA = names(a.alert.loadLandfills_());
  assert.ok(sitesA.includes("สถานที่ทดสอบจากสำเนา"));
  assert.ok(!sitesA.includes("สถานที่ทดสอบจากเว็บแอป"));
  assert.equal(a.hits.sheetGas, 0);

  const b = alertWith({ sheetGas: () => ({ body: [gasRow] }) });
  assert.ok(names(b.alert.loadLandfills_()).includes("สถานที่ทดสอบจากเว็บแอป"));
  assert.equal(b.hits.sheetFile, 1);
  assert.equal(b.hits.sheetGas, 1);

  // the copy exists but is empty: still asks the web app
  const c = alertWith({ sheetFile: () => ({ body: [] }), sheetGas: () => ({ body: [gasRow] }) });
  assert.ok(names(c.alert.loadLandfills_()).includes("สถานที่ทดสอบจากเว็บแอป"));
});

test("a full preview runs on the GitHub files alone", () => {
  const col = (n) => LANDFILLS.columns.indexOf(n);
  const site = LANDFILLS.rows.find((r) => String(r[col("สคพ.")]) === "11" && r[col("ชื่อผู้ดำเนินการ")] === "ทต.บ้านเดื่อ");
  const when = new Date(Date.now() - 40 * 60000);
  const point = { lat: site[col("ละติจูด")] + 0.001, lon: site[col("ลองจิจูด")], prov: site[col("จังหวัด")], satellite: "N20", confidence: "n",
    date: when.toISOString().slice(0, 10), time: when.toISOString().slice(11, 16).replace(":", "") };
  const { alert, hits, log } = alertWith({
    file: () => ({ body: { counts: {}, points: [point], updated: minutesAgo(5) } }),
    sheetFile: () => ({ body: [] }),
  });
  alert.previewAlert();
  assert.match(log(), /ทต\.บ้านเดื่อ/);
  assert.match(log(), /อ่านจากไฟล์บน GitHub/);
  assert.equal(hits.gas, 0);
});
