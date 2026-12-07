// Tests for apps-script/social-listening-relay.gs, the news relay of socialListening4.html,
// run against in-memory Apps Script services.
// Run with: node --test test/social-listening-relay.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { createEnv } = require("./helpers/apps-script-env.js");

const FILE = path.join(__dirname, "..", "apps-script", "social-listening-relay.gs");
const KEY = "3f9c1a7e5b2d8c4f6a0e9b1d7c3f5a2e8b6d4c0f1a3e5b7d";
const NEWS = "https://news.google.com/rss/search?q=%E0%B9%82%E0%B8%84%E0%B8%A3%E0%B8%B2%E0%B8%8A&hl=th&gl=TH&ceid=TH:th";
const AIR = "http://air4thai.pcd.go.th/services/getNewAQI_JSON.php";
const RSS = '<?xml version="1.0"?><rss><channel><item><title>ข่าว</title></item></channel></rss>';

function relay(opts = {}) {
  const t = createEnv({ props: "props" in opts ? opts.props : { RELAY_KEY: KEY }, fetch: opts.fetch || (() => ({ code: 200, body: RSS })) });
  const ctx = t.ctx = t.load(FILE);
  t.get = (params) => JSON.parse(ctx.doGet({ parameter: params }).getContent());
  t.post = (body) => JSON.parse(ctx.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }).getContent());
  return t;
}

test("refuses everything until RELAY_KEY is set", () => {
  for (const props of [{}, { RELAY_KEY: "" }]) {
    const t = relay({ props });
    const r = t.get({ url: NEWS, key: "" });
    assert.equal(r.status, "error");
    assert.equal(r.code, "not_configured");
    assert.equal(t.fetches.length, 0);
  }
});

test("a missing or wrong key is refused before anything is fetched", () => {
  const t = relay();
  for (const key of [undefined, "", "wrong", KEY.slice(0, -1), KEY + "0", KEY.toUpperCase(), " " + KEY]) {
    const r = t.get(key === undefined ? { url: NEWS } : { url: NEWS, key });
    assert.equal(r.status, "error", String(key));
    assert.equal(r.code, "unauthorized", String(key));
  }
  assert.equal(t.fetches.length, 0);
});

// incident.html checks a key this way before printing its report or saving and loading files.
test("a key check with no url: the right key gets bad_request, a wrong one unauthorized, nothing is fetched", () => {
  const t = relay();
  assert.equal(t.get({ key: KEY }).code, "bad_request");
  assert.equal(t.get({ key: "wrong" }).code, "unauthorized");
  assert.equal(t.get({}).code, "unauthorized");
  assert.equal(t.fetches.length, 0);
});

test("with the key, Google News RSS comes back in the shape the page reads", () => {
  const t = relay();
  const r = t.get({ url: NEWS, key: KEY });
  assert.deepEqual(r, { status: "success", type: "xml", content: RSS });
  assert.equal(t.fetches.length, 1);
  assert.equal(t.fetches[0].url, NEWS);
  assert.equal(t.fetches[0].opts.followRedirects, false);
  assert.equal(t.fetches[0].opts.muteHttpExceptions, true);
});

test("Air4Thai over http is allowed too", () => {
  const t = relay({ fetch: () => ({ code: 200, body: '{"stations":[]}' }) });
  const r = t.get({ url: AIR, key: KEY });
  assert.equal(r.status, "success");
  assert.equal(r.content, '{"stations":[]}');
});

test("only news.google.com and air4thai.pcd.go.th are fetched", () => {
  const t = relay();
  const refused = [
    "https://example.com/",
    "https://news.google.com.evil.example/rss",
    "https://news.google.com@evil.example/rss",
    "https://news.google.com\\@evil.example/rss",
    "https://evil.example/?u=https://news.google.com/",
    "https://google.com/",
    "ftp://news.google.com/rss",
    "javascript:alert(1)",
    "//news.google.com/rss",
  ];
  for (const url of refused) assert.equal(t.get({ url, key: KEY }).code, "url_not_allowed", url);
  assert.equal(t.get({ key: KEY }).code, "bad_request");
  assert.equal(t.fetches.length, 0);
  assert.equal(t.get({ url: "HTTPS://NEWS.GOOGLE.COM/rss?q=x", key: KEY }).status, "success");
  assert.equal(t.get({ url: "https://news.google.com:443/rss?q=x", key: KEY }).status, "success");
});

test("an HTTP error from the site is an error, not an empty search", () => {
  for (const code of [429, 503, 404]) {
    const t = relay({ fetch: () => ({ code, body: "<html>Too many requests</html>" }) });
    const r = t.get({ url: NEWS, key: KEY });
    assert.equal(r.status, "error");
    assert.equal(r.code, "upstream");
    assert.equal(r.message, "HTTP " + code);
  }
});

test("redirects are followed only to the allowed sites", () => {
  // http -> https on the same site
  let t = relay({ fetch: (url) => (url.startsWith("http:") ? { code: 301, headers: { Location: AIR.replace("http:", "https:") } } : { code: 200, body: "{}" }) });
  assert.equal(t.get({ url: AIR, key: KEY }).status, "success");
  assert.deepEqual(t.fetches.map((f) => f.url), [AIR, AIR.replace("http:", "https:")]);

  // a path on the same site, and a protocol-relative one
  for (const loc of ["/rss/search?q=x", "//news.google.com/rss/search?q=x"]) {
    t = relay({ fetch: (url) => (url === NEWS ? { code: 302, headers: { location: loc } } : { code: 200, body: RSS }) });
    assert.equal(t.get({ url: NEWS, key: KEY }).status, "success", loc);
    assert.equal(t.fetches[1].url, "https://news.google.com/rss/search?q=x");
  }

  // a Google News article link that redirects to the publisher is not followed
  t = relay({ fetch: () => ({ code: 302, headers: { Location: "https://www.example.co.th/news/1" } }) });
  assert.equal(t.get({ url: NEWS, key: KEY }).code, "url_not_allowed");
  assert.equal(t.fetches.length, 1);

  // a redirect with no Location, and a loop
  t = relay({ fetch: () => ({ code: 302 }) });
  assert.equal(t.get({ url: NEWS, key: KEY }).code, "url_not_allowed");
  t = relay({ fetch: () => ({ code: 302, headers: { Location: NEWS } }) });
  const r = t.get({ url: NEWS, key: KEY });
  assert.equal(r.code, "upstream");
  assert.equal(r.message, "too many redirects");
  assert.equal(t.fetches.length, 4);
});

test("a site that can't be reached is reported, not thrown", () => {
  const t = relay({ fetch: () => { throw new Error("DNS error: news.google.com"); } });
  const r = t.get({ url: NEWS, key: KEY });
  assert.equal(r.status, "error");
  assert.equal(r.code, "fetch_failed");
  assert.match(r.message, /DNS error/);
});

// ---------- names list for roman.html ----------

test("the names list can be read without a key, and starts empty", () => {
  const t = relay();
  assert.deepEqual(t.get({ action: "romanWords" }), { status: "success", words: {} });
  assert.deepEqual(t.get({ action: "romanWords", key: "wrong" }), { status: "success", words: {} });
  // Even before RELAY_KEY is set: the list holds nothing secret.
  assert.equal(relay({ props: {} }).get({ action: "romanWords" }).status, "success");
  assert.equal(t.fetches.length, 0);
});

test("reading the list never returns other script properties", () => {
  const t = relay();
  t.post({ action: "saveRomanWord", key: KEY, thai: "จีรวิชญ์", roman: "Chirawit" });
  const text = JSON.stringify(t.get({ action: "romanWords" }));
  assert.ok(!text.includes(KEY));
  assert.ok(!text.includes("ROMAN_WORDS"));
});

test("saving a word needs the key, and the key is checked before anything else", () => {
  const t = relay();
  for (const key of [undefined, "", "wrong", KEY.slice(0, -1), KEY.toUpperCase()]) {
    const r = t.post({ action: "saveRomanWord", key, thai: "จีรวิชญ์", roman: "Chirawit" });
    assert.equal(r.code, "unauthorized", String(key));
  }
  assert.equal(t.post({ action: "saveRomanWord", key: "wrong", thai: "", roman: "" }).code, "unauthorized");
  assert.equal(relay({ props: {} }).post({ action: "saveRomanWord", key: "", thai: "จีรวิชญ์", roman: "Chirawit" }).code, "not_configured");
  assert.deepEqual(t.get({ action: "romanWords" }).words, {});
});

test("a saved word is in the list, upper case, and saving it again changes it", () => {
  const t = relay();
  let r = t.post({ action: "saveRomanWord", key: KEY, thai: " จีรวิชญ์ ", roman: " Chirawit " });
  assert.deepEqual(r, { status: "success", words: { "จีรวิชญ์": "CHIRAWIT" } });
  t.post({ action: "saveRomanWord", key: KEY, thai: "สมศรี", roman: "Som  Si" });
  r = t.post({ action: "saveRomanWord", key: KEY, thai: "จีรวิชญ์", roman: "Jirawit" });
  assert.deepEqual(r.words, { "จีรวิชญ์": "JIRAWIT", "สมศรี": "SOM SI" });
  assert.deepEqual(t.get({ action: "romanWords" }).words, r.words);
});

test("deleting a word needs the key and removes it", () => {
  const t = relay();
  t.post({ action: "saveRomanWord", key: KEY, thai: "จีรวิชญ์", roman: "Chirawit" });
  assert.equal(t.post({ action: "deleteRomanWord", key: "wrong", thai: "จีรวิชญ์" }).code, "unauthorized");
  assert.deepEqual(t.get({ action: "romanWords" }).words, { "จีรวิชญ์": "CHIRAWIT" });
  assert.deepEqual(t.post({ action: "deleteRomanWord", key: KEY, thai: "จีรวิชญ์" }), { status: "success", words: {} });
  assert.deepEqual(t.get({ action: "romanWords" }).words, {});
  // Deleting a word that isn't there is not an error.
  assert.equal(t.post({ action: "deleteRomanWord", key: KEY, thai: "สมศรี" }).status, "success");
});

test("words that the page couldn't use are refused", () => {
  const t = relay();
  const thai = ["", "ก", "abc", "จีร วิชญ์", "จีรวิชญ์1", "๑๒๓", "ต่างๆ", "กรุงเทพฯ", "่่่", "ก".repeat(41), "<script>"];
  for (const w of thai) assert.equal(t.post({ action: "saveRomanWord", key: KEY, thai: w, roman: "Name" }).code, "invalid_word", w);
  const roman = ["", "Chirawit1", "จีรวิชญ์", "Chi<b>", "-Chi", "Chi-", "Chi  -Ra", "x".repeat(61), "Chi'rawit"];
  for (const w of roman) assert.equal(t.post({ action: "saveRomanWord", key: KEY, thai: "จีรวิชญ์", roman: w }).code, "invalid_word", w);
  assert.equal(t.post({ action: "saveRomanWord", key: KEY, thai: "จีรวิชญ์", roman: "Chi-ra Wit" }).status, "success");
  assert.equal(t.post({ action: "renameRomanWord", key: KEY, thai: "จีรวิชญ์" }).code, "bad_request");
  assert.equal(t.post("not json").code, "bad_request");
});

test("a long list is split across several properties and read back whole", () => {
  const t = relay();
  const thai = (i) => "ทดสอบ" + Array.from(String(i), (d) => "กขคงจฉชซญด"[d]).join("");
  for (let i = 0; i < 400; i++) assert.equal(t.post({ action: "saveRomanWord", key: KEY, thai: thai(i), roman: "Test Name" }).status, "success");
  const parts = Number(t.props.ROMAN_WORDS_PARTS);
  assert.ok(parts > 1, "parts: " + parts);
  for (let i = 0; i < parts; i++) assert.ok(Buffer.byteLength(t.props["ROMAN_WORDS_" + i], "utf8") <= 9 * 1024);
  assert.equal(Object.keys(t.get({ action: "romanWords" }).words).length, 400);
  // Shrinking the list removes the properties it no longer needs.
  for (let i = 0; i < 399; i++) t.post({ action: "deleteRomanWord", key: KEY, thai: thai(i) });
  assert.equal(t.props.ROMAN_WORDS_PARTS, "1");
  assert.ok(!("ROMAN_WORDS_1" in t.props));
  assert.deepEqual(t.get({ action: "romanWords" }).words, { [thai(399)]: "TEST NAME" });
});

test("the list is cached for readers and the cache is cleared by every change", () => {
  const t = relay();
  t.get({ action: "romanWords" });
  assert.ok(t.cache.size > 0);
  t.post({ action: "saveRomanWord", key: KEY, thai: "จีรวิชญ์", roman: "Chirawit" });
  assert.deepEqual(t.get({ action: "romanWords" }).words, { "จีรวิชญ์": "CHIRAWIT" });
  t.post({ action: "deleteRomanWord", key: KEY, thai: "จีรวิชญ์" });
  assert.deepEqual(t.get({ action: "romanWords" }).words, {});
});

test("the list has a limit, but a word already in it can still be changed", () => {
  const t = relay();
  const ctx = t.load(FILE);
  ctx.ROMAN_WORDS_MAX = 2;
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).getContent());
  assert.equal(post({ action: "saveRomanWord", key: KEY, thai: "จีรวิชญ์", roman: "Chirawit" }).status, "success");
  assert.equal(post({ action: "saveRomanWord", key: KEY, thai: "สมศรี", roman: "Somsi" }).status, "success");
  assert.equal(post({ action: "saveRomanWord", key: KEY, thai: "สมชาย", roman: "Somchai" }).code, "too_many_words");
  assert.equal(post({ action: "saveRomanWord", key: KEY, thai: "สมศรี", roman: "Som Si" }).status, "success");
});

test("the news relay and the key check work as before alongside the names list", () => {
  const t = relay();
  t.post({ action: "saveRomanWord", key: KEY, thai: "จีรวิชญ์", roman: "Chirawit" });
  assert.equal(t.get({ key: KEY }).code, "bad_request");
  assert.equal(t.get({ key: "wrong" }).code, "unauthorized");
  assert.equal(t.get({ url: NEWS }).code, "unauthorized");
  assert.equal(t.get({ url: NEWS, key: KEY }).status, "success");
});

test("checkSetup reports what the project holds, never the key", () => {
  const report = relay().ctx.checkSetup();
  assert.match(report, /RELAY_KEY is set in this project \(48 characters\)/);
  assert.ok(!report.includes(KEY));
  const missing = relay({ props: { "RELAY_KEY ": KEY } }).ctx.checkSetup();
  assert.match(missing, /RELAY_KEY is NOT set/);
  assert.match(missing, /"RELAY_KEY " must be named exactly RELAY_KEY/);
  assert.match(relay({ props: { RELAY_KEY: KEY + " " } }).ctx.checkSetup(), /starts or ends with a space/);
});

test("makeRelayKey sets a random key once, and never replaces one", () => {
  const t = relay({ props: {} });
  assert.equal(t.get({ action: "romanWords" }).status, "success");
  assert.equal(t.post({ action: "saveRomanWord", key: "", thai: "พริษฐ์", roman: "Pharit" }).code, "not_configured");
  const key = t.ctx.makeRelayKey();
  assert.match(key, /^[0-9a-f]{48}$/);
  assert.equal(t.props.RELAY_KEY, key);
  assert.ok(t.logs.some((l) => l[1].includes(key)));
  assert.equal(t.post({ action: "saveRomanWord", key, thai: "พริษฐ์", roman: "Pharit" }).words["พริษฐ์"], "PHARIT");
  assert.equal(t.ctx.makeRelayKey(), "");
  assert.equal(t.props.RELAY_KEY, key);
  assert.notEqual(relay({ props: {} }).ctx.makeRelayKey(), key);
});

