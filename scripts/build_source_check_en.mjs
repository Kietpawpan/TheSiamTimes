#!/usr/bin/env node
// Builds pollutionSourceCheckEN.html, the English edition of pollutionSourceCheck.html.
//
//   node scripts/build_source_check_en.mjs               write pollutionSourceCheckEN.html and report
//   node scripts/build_source_check_en.mjs --check       also exit 1 if interface text has no translation
//   node scripts/build_source_check_en.mjs --list=FILE   write every string still in Thai to FILE (JSON)
//
// The English page runs the same code as the Thai page: this script copies the Thai page and
// swaps its Thai text for the English in i18n/pollutionSourceCheck.en.json. So a change to the
// rules, the questions or the standards on the Thai page reaches the English page the next time
// this runs (.github/workflows/build-source-check-en.yml runs it when the Thai page changes).
// Text with no translation yet stays in Thai and is listed in the report.
//
// What is translated, and how the dictionary is keyed:
// - HTML text and attribute values outside <script>/<style>: the text as written, trimmed.
// - JavaScript string literals ('…' and "…"): the string's value.
// - Template literals (`…`): the text with each ${…} replaced by ${0}, ${1}, … in order. The English
//   may put the placeholders in any order but must use each one exactly once.
// The dictionary has three parts: "ui" (page text, questions, results, duties), "tables" (the
// standards tables in STD and STDX) and "law" (the statute text in LAW). Strings in a table or in
// the statute are looked up in their own part first, then in the others.
// Announcement titles, dates and gazette references come from standards.json and standards-en.json,
// as on pollutionStandardsEN.html.
//
// A few lines of code need more than a swap of text (section-number links, dates, the app install);
// PATCHES below replaces them. If the Thai page changes so that a patch no longer matches, the build
// stops with the patch's name instead of writing a page that may be wrong.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'pollutionSourceCheck.html');
const OUT = path.join(ROOT, 'pollutionSourceCheckEN.html');
const DICT = path.join(ROOT, 'i18n', 'pollutionSourceCheck.en.json');
const STANDARDS = path.join(ROOT, 'standards.json');
const STANDARDS_EN = path.join(ROOT, 'standards-en.json');

const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const LIST = (args.find(a => a.startsWith('--list=')) || '').slice(7);

const TH = /[฀-๿]/;
const THD = '๐๑๒๓๔๕๖๗๘๙';
const arab = s => String(s).replace(/[๐-๙]/g, d => THD.indexOf(d));

/* ------------------------------------------------------------------ */
/* Dates and gazette references (same rules as pollutionStandardsEN.html) */
/* ------------------------------------------------------------------ */
const MONTHS_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const GAZETTE_SECTION = { 'ก': 'Kor', 'ข': 'Khor', 'ค': 'Khor', 'ง': 'Ngor' };
// The same two functions are added to the English page (EN_HELPERS) for the copy loaded at run time.
const EN_HELPERS = `
/* English edition: dates and Royal Gazette references from standards.json in English */
const MONTHS_TH = ${JSON.stringify(MONTHS_TH)};
const MONTHS_EN = ${JSON.stringify(MONTHS_EN)};
const enDate = s => {
  const p = arab(s).trim().split(/\\s+/);
  if (p.length !== 3) return s;
  const m = MONTHS_TH.indexOf(p[1]);
  if (m < 0 || !/^\\d{4}$/.test(p[2])) return s;
  return \`\${/^\\d+$/.test(p[0]) ? +p[0] + ' ' : ''}\${MONTHS_EN[m]} \${+p[2] - 543}\`;
};
const GAZETTE_SECTION = ${JSON.stringify(GAZETTE_SECTION)};
const enRef = ref => {
  const r = arab(ref).trim();
  const m = r.match(/^เล่ม\\s*(\\d+)\\s*(ตอนพิเศษ|ตอนที่)\\s*(\\d+)\\s*([ก-ฮ])(?:\\s*หน้า\\s*(\\d+))?$/);
  if (!m) return ref;
  return \`Royal Gazette Vol. \${m[1]}, \${m[2] === 'ตอนพิเศษ' ? 'Special Part' : 'Part'} \${m[3]} \${GAZETTE_SECTION[m[4]] || m[4]}\${m[5] ? \`, p. \${m[5]}\` : ''}\`;
};
`;
const enHelpers = new vm.Script(EN_HELPERS + '({enDate, enRef})').runInNewContext({ arab });
// EN_HELPERS is inserted into the page verbatim, so its Thai (month names, the reference pattern)
// must not be translated: it is skipped by the translation pass (see KEEP_MARK).
const KEEP_MARK = '/*EN-KEEP*/';

/* ------------------------------------------------------------------ */
/* Code that needs more than a swap of text                              */
/* ------------------------------------------------------------------ */
const PATCHES = [
  ['English page language', 'html', '<html lang="th">', '<html lang="en">'],
  ['No app install on the English page (the app and its offline copy are the Thai page)', 'html',
    '<link rel="manifest" href="pollutionSourceCheck-manifest.json">\n', ''],
  ['Link to the Thai edition in place of the link to this one', 'html',
    '<a class="home" href="pollutionSourceCheckEN.html" lang="en" hreflang="en">Read in English</a>',
    '<a class="home" href="pollutionSourceCheck.html" lang="th" hreflang="th">อ่านภาษาไทย</a>'],
  ['Empty step 3 (text set in CSS)', 'html',
    'content:"ยังไม่ได้เลือกประเภทกิจการ — เลือกจากขั้นที่ 2 แล้วกรอกขนาดที่นี่"',
    'content:"No business type chosen yet. Choose one in step 2, then enter its size here."'],
  ['Alternate-language link points at the Thai page', 'html',
    '<link rel="alternate" hreflang="en" href="https://thesiamtimes.com/pollutionSourceCheckEN.html">',
    '<link rel="alternate" hreflang="th" href="https://thesiamtimes.com/pollutionSourceCheck.html">'],
  ['Say that this is an unofficial translation', 'html',
    '\n  </header>',
    '\n    <p class="src"><b>Unofficial translation</b> of the Thai edition, made for this site. The statute text and the standards are translated from the Thai; where the two differ, the Thai text in the Royal Gazette prevails.</p>\n  </header>'],
  ['Links to the standards database open its English edition', 'html',
    'href="pollutionStandards.html"', 'href="pollutionStandardsEN.html"', 'all'],
  ['Dates in English', 'js', "'th-TH'", "'en-GB'", 'all'],
  ['Class letters: the code turns ก/ข/ค into A/B/C, which in English they already are', 'js',
    "{ก:'A', ข:'B', ค:'C'}", "{ก:'A', ข:'B', ค:'C', A:'A', B:'B', C:'C'}", 'all'],
  ['Date and gazette helpers', 'js',
    "const arab = s => String(s ?? '').replace(/[๐-๙]/g, d => THD.indexOf(d));",
    "const arab = s => String(s ?? '').replace(/[๐-๙]/g, d => THD.indexOf(d));" + KEEP_MARK + EN_HELPERS + KEEP_MARK],
  ['Announcements from standards.json with English titles, dates and references', 'js',
    "(j.entries || []).forEach(e => { if (DOCS[e.id]) { Object.assign(DOCS[e.id], {title:e.title, date:e.date || '', ref:e.ref || '',",
    "const en = await fetch('standards-en.json', {cache:'no-cache'}).then(x => x.ok ? x.json() : {}).catch(() => ({})), TT = en.titles || {};\n" +
    "    (j.entries || []).forEach(e => { if (DOCS[e.id]) { Object.assign(DOCS[e.id], {title:TT[e.id] || e.title, date:enDate(e.date || ''), ref:enRef(e.ref || ''),"],
  ['No offline app on the English page', 'js',
    "if ('serviceWorker' in navigator) navigator.serviceWorker.register('pollutionSourceCheck-sw.js', {scope: './pollutionSourceCheck'}).catch(() => {});",
    "/* The English page is not installed as an app: the installable app is the Thai page. */"],
  ['No install button on the English page', 'js',
    "if (!standalone) {", "if (false) {"],
  ['Section titles: "Section 70" (the statute text itself stays in Thai)', 'js',
    "const secTitle = r => r.d === 'neqa' ? 'มาตรา ' + thaiNum(r.n) : 'ข้อ ' + r.n;",
    "const secTitle = r => r.d === 'neqa' ? 'Section ' + r.n : 'Clause ' + r.n;"],
  ['Section links: find "section 70" in English text as well as "มาตรา ๗๐" in the Thai statute', 'js',
    "const SECRE = new RegExp(`มาตรา\\\\s?${SNUM}(?:(?:\\\\s?[–,-]\\\\s?|\\\\s(?:และ|หรือ)\\\\s?(?:มาตรา\\\\s?)?)${SNUM})*`, 'g');",
    KEEP_MARK + "const SECRE = new RegExp(`(?:มาตรา|[Ss]ections?)\\\\s?${SNUM}(?:(?:\\\\s?[–,-]\\\\s?|\\\\s(?:และ|หรือ|and|or)\\\\s?(?:(?:มาตรา|[Ss]ections?)\\\\s?)?)${SNUM})*`, 'g');" + KEEP_MARK],
  ['Section links: the word before the number', 'js',
    "const SECTOK = new RegExp(`(^มาตรา\\\\s?|[^(/0-9๐-๙])(${SD}+(?:/${SD}+)?)`, 'g');",
    KEEP_MARK + "const SECTOK = new RegExp(`(^(?:มาตรา|[Ss]ections?)\\\\s?|[^(/0-9๐-๙])(${SD}+(?:/${SD}+)?)`, 'g');" + KEEP_MARK],
  ['Section links: button around "section 70"', 'js',
    "return pre.startsWith('มาตรา') ?", KEEP_MARK + "return /^(?:มาตรา|[Ss]ection)/.test(pre) ?" + KEEP_MARK],
  ['Section links: which text nodes to look at', 'js',
    "if (n.data.includes('มาตรา') && !n.parentElement.closest('a,button,[data-other]')) hits.push(n);",
    KEEP_MARK + "if (/มาตรา|[Ss]ection/.test(n.data) && !n.parentElement.closest('a,button,[data-other]')) hits.push(n);" + KEEP_MARK],
  ['Statute search: "section 80" or "s. 80" finds section 80', 'js',
    "const n = q.replace(/^(มาตรา|ม\\.)\\s*/, '');",
    KEEP_MARK + "const n = q.replace(/^(มาตรา|ม\\.|sections?|s\\.)\\s*/, '');" + KEEP_MARK],
  ['Odour table: the row for sources outside industrial zones', 'js',
    "r.concat([(r[0].includes('นอก') ? !inZ : inZ)])",
    "r.concat([(/นอก|[Oo]utside/.test(r[0]) ? !inZ : inZ)])"],
  ['The statute data keeps its Thai numerals ("๓" is clause 3 of the ministerial regulation)', 'js',
    "r.d === 'reg' && r.n === '๓'", KEEP_MARK + "r.d === 'reg' && r.n === '๓'" + KEEP_MARK],
  ['Thai digits in the arab() helper stay as they are', 'js',
    "const THD = '๐๑๒๓๔๕๖๗๘๙';", KEEP_MARK + "const THD = '๐๑๒๓๔๕๖๗๘๙';" + KEEP_MARK],
];

function applyPatches(text, part) {
  for (const [name, where, find, replace, all] of PATCHES) {
    if (where !== part) continue;
    const n = text.split(find).length - 1;
    if (n === 0 || (n > 1 && all !== 'all')) {
      throw new Error(`Patch "${name}" ${n ? 'matches ' + n + ' places' : 'no longer matches'} the Thai page. ` +
        'Update PATCHES in scripts/build_source_check_en.mjs to follow the change.');
    }
    text = text.split(find).join(replace);
  }
  return text;
}

/* ------------------------------------------------------------------ */
/* JavaScript tokens: strings, templates (with their expressions),       */
/* comments and regular expressions                                      */
/* ------------------------------------------------------------------ */
function tokenize(src, from = 0, to = src.length) {
  const out = [];
  let i = from, prev = '';
  const regexAllowed = () => !prev || /^[=(,:[!&|?{};+\-*%<>~^]$/.test(prev) ||
    /^(return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/.test(prev);
  function str(q) {
    const s = i; i++;
    while (i < to && src[i] !== q) { if (src[i] === '\\') i++; i++; }
    i++;
    return { type: q === '"' ? 'dq' : 'sq', start: s, end: i };
  }
  function tpl() {
    const s = i; i++;
    const quasis = [], exprs = [];
    let qs = i;
    while (i < to) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { quasis.push([qs, i]); i++; break; }
      if (c === '$' && src[i + 1] === '{') {
        quasis.push([qs, i]);
        i += 2;
        const es = i, inner = [];
        let depth = 1;
        while (i < to) {
          const d = src[i];
          if (d === '{') { depth++; i++; }
          else if (d === '}') { if (--depth === 0) break; i++; }
          else if (d === '"' || d === "'") inner.push(str(d));
          else if (d === '`') inner.push(tpl());
          else if (d === '/' && src[i + 1] === '*') i = src.indexOf('*/', i + 2) + 2;
          else i++;
        }
        exprs.push({ start: es, end: i, inner });
        i++; qs = i;
        continue;
      }
      i++;
    }
    return { type: 'tpl', start: s, end: i, quasis, exprs };
  }
  while (i < to) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { const e = src.indexOf('\n', i); i = e < 0 || e > to ? to : e; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2) + 2; out.push({ type: 'cm', start: i, end: e }); i = e; continue; }
    if (c === '"' || c === "'") { out.push(str(c)); prev = 'str'; continue; }
    if (c === '`') { out.push(tpl()); prev = 'str'; continue; }
    if (c === '/' && regexAllowed()) {
      const s = i; i++;
      let cls = false;
      while (i < to) {
        const d = src[i];
        if (d === '\\') { i += 2; continue; }
        if (d === '[') cls = true; else if (d === ']') cls = false; else if ((d === '/' && !cls) || d === '\n') break;
        i++;
      }
      i++;
      while (/[a-z]/.test(src[i])) i++;
      out.push({ type: 're', start: s, end: i }); prev = 're';
      continue;
    }
    if (/\s/.test(c)) { i++; continue; }
    if (/[A-Za-z_$0-9]/.test(c)) { const s = i; while (i < to && /[A-Za-z_$0-9]/.test(src[i])) i++; prev = src.slice(s, i); continue; }
    prev = c; i++;
  }
  return out;
}

const ESC = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };
function decodeString(raw) {
  const body = raw.slice(1, -1);
  return body.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r?\n|.)/g, (m, e) => {
    if (e[0] === 'u') return String.fromCodePoint(parseInt(e[1] === '{' ? e.slice(2, -1) : e.slice(1), 16));
    if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    if (e === '\n' || e === '\r\n') return '';
    return e in ESC ? ESC[e] : e;
  });
}
const encodeString = (s, q) => q + s.replace(/\\/g, '\\\\').replace(new RegExp(q, 'g'), '\\' + q)
  .replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
  .replace(/<\/(script)/gi, '<\\/$1') + q;

/* ------------------------------------------------------------------ */
/* Dictionary                                                            */
/* ------------------------------------------------------------------ */
const dict = JSON.parse(readFileSync(DICT, 'utf8'));
for (const part of ['ui', 'tables', 'law']) dict[part] = dict[part] || {};
const ORDER = { ui: ['ui', 'tables', 'law'], tables: ['tables', 'ui', 'law'], law: ['law', 'ui', 'tables'], docs: ['ui'] };
const used = new Set();
// Every number in the Thai must be in the English (a Buddhist-era year may be given as the C.E. year),
// and the HTML tags must be the same: a quick guard against a dropped limit or a broken tag.
const numbersOf = t => (arab(t).replace(/\$\{\d+\}/g, ' ').replace(/<[^>]+>/g, ' ').match(/\d+(?:,\d{3})*(?:\.\d+)?/g) || [])
  .map(n => n.replace(/,(?=\d{3}\b)/g, ''));
// tag and attribute names only: an attribute's value may itself be translated (aria-label="ลบ …")
const tagsOf = t => (t.match(/<[^>]+>/g) || []).map(x => (x.match(/^<\/?[\w-]+|\s[\w-]+(?==)/g) || []).join('')).sort().join('|');
const warnings = [];
for (const part of ['ui', 'tables', 'law']) for (const [th, en] of Object.entries(dict[part])) {
  if (!en) continue;
  const have = numbersOf(en);
  const lost = numbersOf(th).filter(n => !have.includes(n) && !(/^2[4-6]\d\d$/.test(n) && have.includes(String(+n - 543))));
  if (lost.length) warnings.push(`${part}: "${th.slice(0, 60)}…" has ${[...new Set(lost)].join(', ')} but the English does not`);
  if (tagsOf(th) !== tagsOf(en)) warnings.push(`${part}: "${th.slice(0, 60)}…": the English has different HTML tags`);
  if (TH.test(en) && en !== th) warnings.push(`${part}: "${th.slice(0, 60)}…": the English still has Thai in it`);
}
const missing = new Map();   // key -> {part, kind, line, n, ctx, vars}
const problems = [];

/* Tables: values written the same way in many notices ("ไม่เกิน 20 มก./ล.") are translated by rule */
const UNITS = [
  ['มิลลิกรัมต่อลิตร', 'mg/L'], ['มก./ล.', 'mg/L'], ['มก./ลิตร', 'mg/L'],
  ['มิลลิกรัมต่อลูกบาศก์เมตร', 'mg/m³'], ['มก./ลบ.ม.', 'mg/m³'], ['มิลลิกรัม/ลูกบาศก์เมตร', 'mg/m³'],
  ['ไมโครกรัมต่อลูกบาศก์เมตร', 'µg/m³'], ['มคก./ลบ.ม.', 'µg/m³'], ['ไมโครกรัม/ลูกบาศก์เมตร', 'µg/m³'],
  ['นาโนกรัมต่อลูกบาศก์เมตร', 'ng/m³'],
  ['ส่วนในล้านส่วน', 'ppm'], ['ส่วนในพันล้านส่วน', 'ppb'],
  ['เดซิเบลเอ', 'dB(A)'], ['เดซิเบล เอ', 'dB(A)'], ['เดซิเบล', 'dB'],
  ['มิลลิเมตรต่อวินาที', 'mm/s'], ['มิลลิเมตร/วินาที', 'mm/s'],
  ['องศาเซลเซียส', '°C'], ['เปอร์เซ็นต์', 'per cent'], ['ร้อยละ', 'per cent'],
  ['เอ็มพีเอ็น/100 มิลลิลิตร', 'MPN/100 mL'], ['เอ็ม.พี.เอ็น/100 มิลลิลิตร', 'MPN/100 mL'], ['เอ็ม.พี.เอ็น./100 มล.', 'MPN/100 mL'],
  ['เอ็ม.พี.เอ็น./100 มิลลิลิตร', 'MPN/100 mL'], ['เอ็มพีเอ็น/100 มล.', 'MPN/100 mL'],
  ['มิลลิลิตรต่อลิตร', 'mL/L'], ['มล./ล.', 'mL/L'],
  ['เบคเคอเรลต่อลิตร', 'Bq/L'], ['หน่วยกลิ่น', 'odour units'],
  ['ไมโครซีเมนส์ต่อเซนติเมตร', 'µS/cm'],
];
const UNIT_RE = UNITS.map(([th]) => th.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|');
const NUM = '[<>≤≥]?\\s?[0-9][0-9,.]*(?:\\s?[–-]\\s?[0-9][0-9,.]*)?';
const unitEn = u => (UNITS.find(([th]) => th === u) || [, u])[1];
const TABLE_RULES = [
  [new RegExp(`^ไม่เกิน\\s?(${NUM})(?:\\s?(${UNIT_RE}))?$`), (m, n, u) => `Not more than ${n}${u ? ' ' + unitEn(u) : ''}`],
  [new RegExp(`^ไม่น้อยกว่า\\s?(${NUM})(?:\\s?(${UNIT_RE}))?$`), (m, n, u) => `Not less than ${n}${u ? ' ' + unitEn(u) : ''}`],
  [new RegExp(`^ไม่สูงกว่า\\s?(${NUM})(?:\\s?(${UNIT_RE}))?$`), (m, n, u) => `Not higher than ${n}${u ? ' ' + unitEn(u) : ''}`],
  [new RegExp(`^ไม่ต่ำกว่า\\s?(${NUM})(?:\\s?(${UNIT_RE}))?$`), (m, n, u) => `Not lower than ${n}${u ? ' ' + unitEn(u) : ''}`],
  [new RegExp(`^(${NUM})\\s?(${UNIT_RE})$`), (m, n, u) => `${n} ${unitEn(u)}`],
];
function tableRule(s) {
  for (const [re, f] of TABLE_RULES) { const m = s.match(re); if (m) return f(...m); }
  return null;
}

function lookup(key, part) {
  for (const p of ORDER[part]) if (Object.prototype.hasOwnProperty.call(dict[p], key) && dict[p][key] !== '') {
    used.add(p + '\u0000' + key);
    return dict[p][key];
  }
  if (part === 'tables' || part === 'law') { const r = tableRule(key); if (r !== null) return r; }
  return null;
}
function miss(key, part, kind, line, ctx, vars) {
  const m = missing.get(key);
  if (m) { m.n++; return; }
  missing.set(key, { part, kind, line, n: 1, ctx, ...(vars ? { vars } : {}) });
}

/* ------------------------------------------------------------------ */
/* Translate the script                                                  */
/* ------------------------------------------------------------------ */
function translateScript(js, lineBase) {
  const lineOf = p => lineBase + js.slice(0, p).split('\n').length - 1;
  // Regions: the standards tables (STD … STDX) and the statute text (LAW); KEEP_MARK pairs are left alone
  const at = s => { const i = js.indexOf(s); if (i < 0) throw new Error(`The Thai page has no "${s}" any more`); return i; };
  const stdFrom = at('const STD = {'), stdTo = js.indexOf('\n', at('const STDX = /*STDX*/'));
  const lawFrom = at('const LAW = /*LAW*/'), lawTo = js.indexOf('\n', lawFrom);
  const docsFrom = at('const DOCS = /*DOCS*/'), docsTo = js.indexOf('\n', docsFrom);
  const keep = [];
  for (let i = js.indexOf(KEEP_MARK); i >= 0; ) {
    const j = js.indexOf(KEEP_MARK, i + KEEP_MARK.length);
    keep.push([i, j]); i = js.indexOf(KEEP_MARK, j + KEEP_MARK.length);
  }
  const partAt = p => p >= stdFrom && p < stdTo ? 'tables' : p >= lawFrom && p < lawTo ? 'law' : p >= docsFrom && p < docsTo ? 'docs' : 'ui';
  const kept = p => keep.some(([a, b]) => p > a && p < b);
  const ctxOf = (s, e) => {
    const ls = js.lastIndexOf('\n', s) + 1, le = js.indexOf('\n', e);
    const a = Math.max(ls, s - 160), b = Math.min(le < 0 ? js.length : le, e + 120);
    return (a > ls ? '…' : '') + js.slice(a, s) + '⟦' + js.slice(s, e) + '⟧' + js.slice(e, b) + (b < le ? '…' : '');
  };

  function tok(t) {
    const raw = js.slice(t.start, t.end);
    if ((t.type !== 'sq' && t.type !== 'dq' && t.type !== 'tpl') || !TH.test(raw) || kept(t.start)) return raw;
    const part = partAt(t.start);
    if (t.type !== 'tpl') {
      const val = decodeString(raw);
      // Only text with Thai letters: a string of Thai digits ("๓") is an identifier, such as a clause number in LAW
      if (!/[\u0E01-\u0E4F]/.test(val)) return raw;
      const en = lookup(val, part);
      if (en === null) { miss(val, part, t.type, lineOf(t.start), ctxOf(t.start, t.end)); return raw; }
      return encodeString(en, raw[0]);
    }
    const exprsOut = t.exprs.map(e => expr(e));
    const key = t.quasis.map(([a, b], i) => js.slice(a, b) + (i < t.exprs.length ? '${' + i + '}' : '')).join('');
    if (!t.quasis.some(([a, b]) => TH.test(js.slice(a, b)))) return rebuild(t, exprsOut);
    const en = lookup(key, part);
    if (en === null) {
      const vars = Object.fromEntries(t.exprs.map((e, i) => [i, js.slice(e.start, e.end)]));
      miss(key, part, 'tpl', lineOf(t.start), ctxOf(t.start, t.end), t.exprs.length ? vars : undefined);
      return rebuild(t, exprsOut);
    }
    const seen = [];
    const body = en.replace(/`/g, '\\`').replace(/\$\{(\d+)\}|\$\{/g, (m, i) => {
      if (i === undefined) return '\\${';
      seen.push(+i);
      return '${' + exprsOut[+i] + '}';
    });
    const want = t.exprs.map((_, i) => i).join(), got = seen.slice().sort((a, b) => a - b).join();
    if (want !== got) problems.push(`Line ${lineOf(t.start)}: the English for \`${key.slice(0, 80)}…\` must use \${0}…\${${t.exprs.length - 1}} once each`);
    return '`' + body + '`';
  }
  function rebuild(t, exprsOut) {
    return '`' + t.quasis.map(([a, b], i) => js.slice(a, b) + (i < exprsOut.length ? '${' + exprsOut[i] + '}' : '')).join('') + '`';
  }
  function expr(e) {
    let s = '', p = e.start;
    for (const t of e.inner) { s += js.slice(p, t.start) + tok(t); p = t.end; }
    return s + js.slice(p, e.end);
  }
  let out = '', p = 0;
  for (const t of tokenize(js)) { out += js.slice(p, t.start) + tok(t); p = t.end; }
  return out + js.slice(p);
}

/* Announcements embedded in the page: English titles, dates and references */
function englishDocs(js) {
  const mark = '/*DOCS*/', i = js.indexOf(mark);
  if (i < 0) throw new Error('The Thai page has no /*DOCS*/ block any more');
  const s = i + mark.length, e = js.indexOf('\n', s);
  const line = js.slice(s, e), end = line.lastIndexOf('}') + 1;
  const docs = JSON.parse(line.slice(0, end));
  const titles = JSON.parse(readFileSync(STANDARDS_EN, 'utf8')).titles || {};
  for (const [id, d] of Object.entries(docs)) {
    if (titles[id]) d.title = titles[id];
    else if (TH.test(d.title || '')) miss(d.title, 'docs', 'title', 0, `standards-en.json has no English title for ${id}`);
    if (d.date) d.date = enHelpers.enDate(d.date);
    if (d.ref) d.ref = enHelpers.enRef(d.ref);
  }
  return js.slice(0, s) + JSON.stringify(docs) + line.slice(end) + js.slice(e);
}

/* ------------------------------------------------------------------ */
/* Translate the HTML around the script                                  */
/* ------------------------------------------------------------------ */
function translateHTML(html, lineBase) {
  const lineOf = p => lineBase + html.slice(0, p).split('\n').length - 1;
  return html.replace(/<!--[\s\S]*?-->|<style[\s\S]*?<\/style>|<[^>]+>|[^<]+/g, (m, off) => {
    if (m.startsWith('<!--') || m.startsWith('<style')) return m;   // CSS text: see the PATCHES
    if (m.startsWith('<')) {
      return m.replace(/(\s[\w-]+=")([^"]*)(")/g, (a, pre, val, post) => {
        if (!TH.test(val) || /^\s(href|src|lang|hreflang)=/.test(pre)) return a;
        const en = lookup(val, 'ui');
        if (en === null) { miss(val, 'ui', 'attr', lineOf(off), m.slice(0, 200)); return a; }
        return pre + en.replace(/"/g, '&quot;') + post;
      });
    }
    if (!TH.test(m)) return m;
    const lead = m.match(/^\s*/)[0], trail = m.match(/\s*$/)[0], core = m.trim();
    const en = lookup(core, 'ui');
    if (en === null) { miss(core, 'ui', 'html', lineOf(off)); return m; }
    return lead + en + trail;
  });
}

/* ------------------------------------------------------------------ */
/* Build                                                                 */
/* ------------------------------------------------------------------ */
const thai = readFileSync(SRC, 'utf8');
const a = thai.indexOf('<script>'), b = thai.lastIndexOf('</script>');
if (a < 0 || b < a || thai.indexOf('<script>', a + 1) >= 0) throw new Error('Expected exactly one <script> block in the Thai page');
const lineAt = p => thai.slice(0, p).split('\n').length;
const headHtml = thai.slice(0, a + 8), js = thai.slice(a + 8, b), tailHtml = thai.slice(b);

const BANNER = '<!-- GENERATED from pollutionSourceCheck.html by scripts/build_source_check_en.mjs, with the English in\n' +
  '     i18n/pollutionSourceCheck.en.json. Do not edit this file: change the Thai page or the dictionary and run the script. -->\n';
let jsEn = translateScript(englishDocs(applyPatches(js, 'js')), lineAt(a + 8));
jsEn = jsEn.split(KEEP_MARK).join('');
const htmlHead = translateHTML(applyPatches(headHtml, 'html'), 1);
const htmlTail = translateHTML(tailHtml, lineAt(b));
const page = htmlHead.replace(/^<!DOCTYPE html>\n/i, m => m + BANNER) + jsEn + htmlTail;

try { new vm.Script(jsEn, { filename: 'pollutionSourceCheckEN.html <script>' }); }
catch (e) { problems.push(`The English script does not parse: ${e.message}`); }

/* Report */
const parts = { ui: [0, 0], tables: [0, 0], law: [0, 0], docs: [0, 0] };
for (const [k, m] of missing) { parts[m.part][0]++; parts[m.part][1] += k.length; }
const unused = [];
for (const p of ['ui', 'tables', 'law']) for (const k of Object.keys(dict[p])) if (!used.has(p + '\u0000' + k) && dict[p][k] !== '') unused.push(`${p}: ${k.slice(0, 70)}`);
console.log('Still in Thai (strings, characters):');
console.log(`  interface ${parts.ui[0]} (${parts.ui[1]})  ·  standards tables ${parts.tables[0]} (${parts.tables[1]})  ·  statute text ${parts.law[0]} (${parts.law[1]})  ·  announcement titles ${parts.docs[0]}`);
if (warnings.length) console.log(`Entries to check: ${warnings.length}\n  ` + warnings.slice(0, 20).join('\n  ') + (warnings.length > 20 ? '\n  …' : ''));
if (unused.length) console.log(`Dictionary entries no longer on the Thai page: ${unused.length}\n  ` + unused.slice(0, 20).join('\n  ') + (unused.length > 20 ? '\n  …' : ''));
if (LIST) {
  writeFileSync(LIST, JSON.stringify([...missing].map(([k, m]) => ({ key: k, ...m })), null, 1) + '\n');
  console.log(`Untranslated strings written to ${LIST}`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
writeFileSync(OUT, page);
console.log(`Wrote ${path.relative(ROOT, OUT)} (${page.length.toLocaleString('en')} characters)`);
if (CHECK && parts.ui[0]) {
  console.error(`${parts.ui[0]} interface strings have no English yet (run with --list=FILE to see them).`);
  process.exit(1);
}
