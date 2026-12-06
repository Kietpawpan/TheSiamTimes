// Minimal in-memory stand-ins for the Apps Script services used by apps-script/*.gs,
// so the real .gs files can run under Node for tests (see test/fire-chat-backend.test.js).
// Behaviour copied from Apps Script where tests depend on it:
//  - Sheets turn numeric-looking strings into numbers and drop a leading apostrophe
//  - CacheService refuses values over 100 KB
//  - Utilities returns signed byte arrays like Java
"use strict";
const crypto = require("node:crypto");
const fs = require("node:fs");
const vm = require("node:vm");

const isDate = (v) => Object.prototype.toString.call(v) === "[object Date]";
const toSigned = (buf) => Array.from(buf, (b) => (b > 127 ? b - 256 : b));
const toBuf = (data) => (typeof data === "string" ? Buffer.from(data, "utf8") : Buffer.from(data.map((b) => b & 255)));

// ---------- Sheets ----------
function sheetValue(v) {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string") return v;
  if (v.startsWith("'")) return v.slice(1);
  if (v.startsWith("=")) throw new Error("test: formula written to sheet: " + v);
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v === "TRUE" || v === "FALSE") return v === "TRUE";
  return v;
}

class Range {
  constructor(sheet, row, col, rows, cols) { Object.assign(this, { sheet, row, col, rows, cols }); }
  getValues() {
    const out = [];
    for (let r = 0; r < this.rows; r++) {
      const line = this.sheet.data[this.row - 1 + r] || [];
      const vals = [];
      for (let c = 0; c < this.cols; c++) {
        const v = line[this.col - 1 + c];
        vals.push(v === undefined ? "" : isDate(v) ? new Date(v.getTime()) : v);
      }
      out.push(vals);
    }
    return out;
  }
  getValue() { return this.getValues()[0][0]; }
  setValues(values) {
    if (values.length !== this.rows || values.some((r) => r.length !== this.cols)) throw new Error("test: setValues size mismatch");
    values.forEach((line, r) => {
      const target = (this.sheet.data[this.row - 1 + r] = this.sheet.data[this.row - 1 + r] || []);
      line.forEach((v, c) => { target[this.col - 1 + c] = sheetValue(v); });
    });
    return this;
  }
  setValue(v) { return this.setValues([[v]]); }
  setFontWeight() { return this; }
  setNumberFormat() { return this; }
}

class Sheet {
  constructor(name) { this.name = name; this.data = []; }
  getName() { return this.name; }
  getLastRow() {
    for (let i = this.data.length - 1; i >= 0; i--) {
      if ((this.data[i] || []).some((v) => v !== "" && v !== undefined && v !== null)) return i + 1;
    }
    return 0;
  }
  getRange(row, col, rows, cols) {
    if (typeof row === "string") throw new Error("test: A1 ranges not supported");
    if (row < 1 || col < 1) throw new Error("test: bad range");
    return new Range(this, row, col, rows || 1, cols || 1);
  }
  setFrozenRows() {}
  deleteRow(r) { this.data.splice(r - 1, 1); }
}

class Spreadsheet {
  constructor(id, name) { this.id = id; this.name = name; this.sheets = [new Sheet("Sheet1")]; }
  getId() { return this.id; }
  getUrl() { return "https://docs.google.com/spreadsheets/d/" + this.id; }
  getSheetByName(n) { return this.sheets.find((s) => s.name === n) || null; }
  insertSheet(n) { const s = new Sheet(n); this.sheets.push(s); return s; }
  getSheets() { return this.sheets.slice(); }
  deleteSheet(s) { this.sheets = this.sheets.filter((x) => x !== s); }
}

// ---------- environment ----------
function createEnv(opts = {}) {
  const books = {};
  const props = Object.assign({}, opts.props || {});
  const cache = new Map();
  const files = {};
  const logs = [];
  const fetches = [];
  let lockHeld = false;
  let n = 0;
  const handler = { fn: opts.fetch || (() => ({ code: 404, body: "no handler" })) };

  const response = (r) => ({
    getResponseCode: () => r.code || 200,
    getContentText: () => (typeof r.body === "string" ? r.body : JSON.stringify(r.body)),
    getHeaders: () => Object.assign({}, r.headers || {}),
  });
  const doFetch = (url, o = {}) => {
    fetches.push({ url, opts: o });
    return response(handler.fn(url, o) || { code: 200, body: "" });
  };

  const env = {
    console: {
      log: (...a) => logs.push(["log", a.join(" ")]),
      warn: (...a) => logs.push(["warn", a.join(" ")]),
      error: (...a) => logs.push(["error", a.join(" ")]),
    },
    SpreadsheetApp: {
      create(name) { const id = "sheet" + ++n; books[id] = new Spreadsheet(id, name); return books[id]; },
      openById(id) { if (!books[id]) throw new Error("no spreadsheet " + id); return books[id]; },
      flush() {},
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in props ? props[k] : null),
        setProperty(k, v) { props[k] = String(v); return this; },
        setProperties(o) { Object.keys(o).forEach((k) => { props[k] = String(o[k]); }); return this; },
        getProperties: () => Object.assign({}, props),
        deleteProperty(k) { delete props[k]; return this; },
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => (cache.has(k) ? cache.get(k) : null),
        getAll: (keys) => { const o = {}; keys.forEach((k) => { if (cache.has(k)) o[k] = cache.get(k); }); return o; },
        put(k, v) {
          if (Buffer.byteLength(String(v), "utf8") > 100 * 1024) throw new Error("Argument too large: value");
          cache.set(k, String(v));
        },
        putAll(o) { Object.keys(o).forEach((k) => this.put(k, o[k])); },
        remove: (k) => cache.delete(k),
        removeAll: (keys) => keys.forEach((k) => cache.delete(k)),
      }),
    },
    LockService: {
      getScriptLock: () => ({
        tryLock() { if (lockHeld) throw new Error("test: nested script lock"); lockHeld = true; return true; },
        waitLock() { this.tryLock(); },
        releaseLock() { lockHeld = false; },
      }),
    },
    Utilities: {
      Charset: { UTF_8: "UTF-8" },
      base64EncodeWebSafe: (d) => toBuf(d).toString("base64").replace(/\+/g, "-").replace(/\//g, "_"),
      base64DecodeWebSafe: (s) => toSigned(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64")),
      base64Decode: (s) => toSigned(Buffer.from(s, "base64")),
      computeHmacSha256Signature: (v, key) => toSigned(crypto.createHmac("sha256", key).update(v, "utf8").digest()),
      computeRsaSha256Signature: (v, pem) => toSigned(crypto.sign("sha256", Buffer.from(v, "utf8"), pem)),
      getUuid: () => crypto.randomUUID(),
      newBlob: (data, mime, name) => ({
        getBytes: () => toSigned(toBuf(data)),
        getDataAsString: () => toBuf(data).toString("utf8"),
        getContentType: () => mime,
        getName: () => name,
      }),
      formatDate: (d) => d.toISOString().replace(/[-:T]/g, "").slice(0, 15),
      sleep: () => {},
    },
    UrlFetchApp: {
      fetch: doFetch,
      fetchAll: (reqs) => reqs.map((r) => doFetch(r.url, r)),
    },
    DriveApp: {
      Access: { ANYONE_WITH_LINK: "ANYONE_WITH_LINK" },
      Permission: { VIEW: "VIEW" },
      createFolder: (name) => ({ getId: () => "folder:" + name }),
      getFolderById: (id) => ({
        createFile(blob) {
          const fid = "file" + ++n;
          files[fid] = { folder: id, name: blob.getName(), mime: blob.getContentType(), bytes: toBuf(blob.getBytes()), sharing: null };
          return { getId: () => fid, setSharing: (a, p) => { files[fid].sharing = a + ":" + p; } };
        },
      }),
    },
    ContentService: {
      MimeType: { JSON: "json", TEXT: "text" },
      createTextOutput: (text) => ({ text, setMimeType() { return this; }, getContent() { return text; } }),
    },
    ScriptApp: {
      getService: () => ({ getUrl: () => "https://script.google.com/macros/s/TEST/exec" }),
      getProjectTriggers: () => [],
    },
  };

  return {
    env, books, props, cache, files, logs, fetches,
    setFetch(fn) { handler.fn = fn; },
    load(file) {
      const ctx = vm.createContext(env);
      vm.runInContext(fs.readFileSync(file, "utf8"), ctx, { filename: file });
      return ctx;
    },
  };
}

module.exports = { createEnv };
