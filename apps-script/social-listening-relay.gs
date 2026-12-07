/**
 * News relay for Social Listening 4 (socialListening4.html)
 *
 * Browsers can't read Google News RSS or Air4Thai straight from another site, so the page asks
 * this web app to fetch them and pass the text back. It answers only callers that send the
 * office's relay key, and fetches only those two sites, so nobody else can use it (or its
 * daily UrlFetch allowance) as a proxy. The key is kept in this script's settings, never in the
 * page: each officer types it into the app once, under "ตั้งค่า".
 *
 * Setup (in this order, so scans keep working while you switch):
 *   1. Make sure the version of socialListening4.html that sends the key is live (it has a
 *      "รหัสดึงข่าว" box in its settings). The old relay ignores the key, so that is safe.
 *   2. Project Settings (gear icon) > Script properties > Add script property:
 *        RELAY_KEY = a long random password, for example 48 hex characters. To make one, run
 *                    this in any browser's console:
 *                    Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('')
 *   3. Replace the project's code with this whole file > Save.
 *   4. Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy.
 *      The /exec URL stays the same, so the page needs no change.
 *      (A brand-new project: Deploy > New deployment > Web app, Execute as: Me,
 *       Who has access: Anyone, then put the /exec URL in gasUrl in socialListening4.html.)
 *   5. Give the key to the officers. In the app: ตั้งค่า > รหัสดึงข่าว > บันทึก.
 *
 * To lock everyone out (a leaked key, someone leaving): change RELAY_KEY. It takes effect at
 * once, without a new deployment, and every officer then enters the new key.
 *
 * Call:   GET ?url=<encoded URL>&key=<RELAY_KEY>
 * Reply:  {"status":"success","type":"xml","content":"<the text>"}
 *         {"status":"error","code":"...","message":"..."} where code is
 *           not_configured  RELAY_KEY is not set, so the relay refuses everything
 *           unauthorized    the key is missing or wrong (the page then asks for it)
 *           bad_request     no url
 *           url_not_allowed the url is not on news.google.com or air4thai.pcd.go.th
 *           upstream        the site answered with an HTTP error, e.g. 429 when asked too often
 *           fetch_failed    the site could not be reached
 * Apps Script always answers HTTP 200, so the page reads "status", never the HTTP code.
 *
 * incident.html uses the same key to unlock printing its report and saving or loading files.
 * It checks a key by calling ?key=<key> with no url: "bad_request" means the key is right,
 * "unauthorized" that it is wrong. Nothing is fetched. So keep the key check before the url
 * check, and changing RELAY_KEY locks incident.html too.
 *
 * Names for roman.html
 * The Thai–Roman page (roman.html) keeps a shared list of names and other words whose
 * romanization the rules can't work out (จีรวิชญ์ Chirawit). Anyone can read the list, since
 * every visitor needs it; adding, changing or removing a word takes the same RELAY_KEY.
 * The list lives in this script's properties (ROMAN_WORDS_PARTS, ROMAN_WORDS_0, 1, …), so
 * it needs no setup beyond deploying this file. Nothing here uses UrlFetch.
 *
 *   GET ?action=romanWords
 *       {"status":"success","words":{"จีรวิชญ์":"CHIRAWIT", …}}
 *   POST (body: JSON, sent as text/plain so the browser needs no preflight)
 *       {"action":"saveRomanWord","key":"<RELAY_KEY>","thai":"จีรวิชญ์","roman":"Chirawit"}
 *       {"action":"deleteRomanWord","key":"<RELAY_KEY>","thai":"จีรวิชญ์"}
 *       Reply: {"status":"success","words":{…the whole list after the change…}}, or an error
 *       with code not_configured, unauthorized, invalid_word (the message says what is wrong),
 *       too_many_words or busy (another change is being saved; try again).
 * An older copy of this script answers the GET with "unauthorized" and the POST not at all,
 * which roman.html takes to mean the feature hasn't been deployed yet.
 */

var ALLOWED_HOSTS = ['news.google.com', 'air4thai.pcd.go.th'];
var MAX_REDIRECTS = 3;

var ROMAN_WORDS_MAX = 2000;
var ROMAN_PART_CHARS = 2500;        // a property value holds 9 KB; Thai takes 3 bytes a letter
var ROMAN_CACHE_KEY = 'roman_words_v1';
var ROMAN_CACHE_SECONDS = 6 * 3600;

function doGet(e) {
  var p = (e && e.parameter) || {};
  // The names list is public: roman.html reads it for every visitor, without a key.
  if (p.action === 'romanWords') return reply_({ status: 'success', words: romanWordsCached_() });

  var secret = PropertiesService.getScriptProperties().getProperty('RELAY_KEY');
  if (!secret) return fail_('not_configured', 'RELAY_KEY is not set in Script properties');
  if (!sameKey_(String(p.key || ''), String(secret))) return fail_('unauthorized', 'wrong or missing key');

  var url = String(p.url || '');
  if (!url) return fail_('bad_request', 'no url');
  if (!isAllowed_(url)) return fail_('url_not_allowed', 'url not allowed');

  try {
    // Follow redirects ourselves, and only to the allowed sites: a Google News article link
    // redirects to the publisher, and the relay must not fetch pages anywhere else.
    for (var hops = 0; hops <= MAX_REDIRECTS; hops++) {
      var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: false });
      var code = res.getResponseCode();
      if (code >= 300 && code < 400) {
        var next = resolve_(url, header_(res, 'Location'));
        if (!next || !isAllowed_(next)) return fail_('url_not_allowed', 'redirect to a site that is not allowed');
        url = next;
        continue;
      }
      // Without this check a "429 Too Many Requests" page would come back as a successful search
      // that found nothing, and the page would neither retry it nor count it as failed.
      if (code !== 200) return fail_('upstream', 'HTTP ' + code);
      return reply_({ status: 'success', type: 'xml', content: res.getContentText('UTF-8') });
    }
    return fail_('upstream', 'too many redirects');
  } catch (err) {
    return fail_('fetch_failed', String((err && err.message) || err));
  }
}

/** The host of an http(s) URL, lower case; '' if it is not a plain http(s) URL. */
function hostOf_(url) {
  var m = String(url).match(/^https?:\/\/([^\/?#:@\\]+)(?=[\/?#:]|$)/i);
  return m ? m[1].toLowerCase() : '';
}

function isAllowed_(url) {
  return ALLOWED_HOSTS.indexOf(hostOf_(url)) >= 0;
}

/** A redirect target: absolute, protocol-relative (//host/...) or a path on the same site. */
function resolve_(base, location) {
  location = String(location || '').trim();
  if (!location) return '';
  if (/^https?:\/\//i.test(location)) return location;
  var origin = String(base).match(/^(https?:)\/\/[^\/?#]+/i);
  if (!origin) return '';
  if (location.indexOf('//') === 0) return origin[1] + location;
  if (location.charAt(0) === '/') return origin[0] + location;
  return '';
}

function header_(res, name) {
  var headers = (res.getHeaders && res.getHeaders()) || {};
  for (var k in headers) {
    if (k.toLowerCase() === name.toLowerCase()) return Array.isArray(headers[k]) ? headers[k][0] : headers[k];
  }
  return '';
}

/** Compares every character, so the time taken doesn't hint at how much of a guess was right. */
function sameKey_(given, secret) {
  if (given.length !== secret.length) return false;
  var diff = 0;
  for (var i = 0; i < secret.length; i++) diff |= given.charCodeAt(i) ^ secret.charCodeAt(i);
  return diff === 0;
}

/** Changes to roman.html's names list. Needs RELAY_KEY, like the news relay. */
function doPost(e) {
  var body;
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { body = null; }
  if (!body || typeof body !== 'object') return fail_('bad_request', 'the body is not JSON');
  var secret = PropertiesService.getScriptProperties().getProperty('RELAY_KEY');
  if (!secret) return fail_('not_configured', 'RELAY_KEY is not set in Script properties');
  if (!sameKey_(String(body.key || ''), String(secret))) return fail_('unauthorized', 'wrong or missing key');
  if (body.action !== 'saveRomanWord' && body.action !== 'deleteRomanWord') return fail_('bad_request', 'unknown action');

  var thai = String(body.thai || '').trim();
  if (!/^[\u0E01-\u0E4E]{2,40}$/.test(thai) || /[ฯๆ]/.test(thai) || !/[ก-ฮ]/.test(thai)) {
    return fail_('invalid_word', 'คำไทยต้องเป็นอักษรไทย 2–40 ตัว ไม่มีช่องว่าง ตัวเลข ฯ หรือ ๆ (Thai: 2–40 Thai letters, one word)');
  }
  var roman = '';
  if (body.action === 'saveRomanWord') {
    roman = String(body.roman || '').trim().replace(/\s+/g, ' ');
    if (!/^[A-Za-z]+(?:[ -][A-Za-z]+)*$/.test(roman) || roman.length > 60) {
      return fail_('invalid_word', 'อักษรโรมันต้องเป็นตัวอักษร A–Z ไม่เกิน 60 ตัว เว้นวรรคหรือขีดได้ (Roman: letters A–Z, spaces or hyphens, up to 60)');
    }
    roman = roman.toUpperCase();
  }

  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (err) { return fail_('busy', 'another change is being saved; try again'); }
  try {
    var words = readRomanWords_();
    if (body.action === 'saveRomanWord') {
      if (!(thai in words) && Object.keys(words).length >= ROMAN_WORDS_MAX) {
        return fail_('too_many_words', 'the list already has ' + ROMAN_WORDS_MAX + ' words');
      }
      words[thai] = roman;
    } else {
      delete words[thai];
    }
    writeRomanWords_(words);
    return reply_({ status: 'success', words: words });
  } finally {
    lock.releaseLock();
  }
}

function romanWordsCached_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get(ROMAN_CACHE_KEY);
  if (hit) { try { return JSON.parse(hit); } catch (err) { /* read it again below */ } }
  var words = readRomanWords_();
  try { cache.put(ROMAN_CACHE_KEY, JSON.stringify(words), ROMAN_CACHE_SECONDS); } catch (err) { /* too big to cache: fine */ }
  return words;
}

/** The list is one JSON object split across ROMAN_WORDS_0, ROMAN_WORDS_1, … */
function readRomanWords_() {
  var props = PropertiesService.getScriptProperties();
  var parts = Number(props.getProperty('ROMAN_WORDS_PARTS') || 0), text = '';
  for (var i = 0; i < parts; i++) text += props.getProperty('ROMAN_WORDS_' + i) || '';
  if (!text) return {};
  try { return JSON.parse(text); } catch (err) { return {}; }
}

function writeRomanWords_(words) {
  var props = PropertiesService.getScriptProperties();
  var text = JSON.stringify(words), values = {}, parts = 0;
  for (var i = 0; i < text.length; i += ROMAN_PART_CHARS) values['ROMAN_WORDS_' + parts++] = text.slice(i, i + ROMAN_PART_CHARS);
  var before = Number(props.getProperty('ROMAN_WORDS_PARTS') || 0);
  values.ROMAN_WORDS_PARTS = String(parts);
  props.setProperties(values);
  for (var j = parts; j < before; j++) props.deleteProperty('ROMAN_WORDS_' + j);
  CacheService.getScriptCache().remove(ROMAN_CACHE_KEY);
}

/**
 * If a page says RELAY_KEY is not set: open this project in the editor, pick checkSetup in the
 * function menu at the top and press Run. The execution log says what this project holds, but
 * never the key itself. If RELAY_KEY is here and the web app still answers not_configured, the
 * /exec URL the pages call belongs to another project or deployment: compare it with the URL
 * shown in Deploy > Manage deployments.
 */
function checkSetup() {
  var props = PropertiesService.getScriptProperties().getProperties(), key = props.RELAY_KEY, lines = [];
  lines.push(key ? 'RELAY_KEY is set in this project (' + key.length + ' characters).' : 'RELAY_KEY is NOT set in this project.');
  if (key && key !== key.trim()) lines.push('RELAY_KEY starts or ends with a space: remove it, or no page will match it.');
  Object.keys(props).forEach(function (name) {
    if (name !== 'RELAY_KEY' && name.replace(/\s/g, '').toUpperCase() === 'RELAY_KEY') {
      lines.push('The property "' + name + '" must be named exactly RELAY_KEY.');
    }
  });
  lines.push('Names list for roman.html: ' + Object.keys(readRomanWords_()).length + ' words.');
  lines.push('The pages call https://script.google.com/macros/s/AKfycbxcDZLaWUG4JDxs1W7SyKZDQ0IR0N6FDjQlhqkP0P9w3B9lwDhi6AYksNK8Uxvcz9WUmg/exec,' +
             ' which must be the Web app URL in this project\'s Deploy > Manage deployments.');
  var report = lines.join('\n');
  console.log(report);
  return report;
}

/**
 * Makes a random RELAY_KEY and saves it in Script properties, if this project has none yet.
 * Run it in the editor (pick makeRelayKey in the function menu, press Run) and copy the key
 * from the execution log. It won't replace a key that is set: a new key locks every officer
 * out until they enter it, so change a key on purpose, in Project Settings > Script properties.
 */
function makeRelayKey() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('RELAY_KEY')) {
    console.log('RELAY_KEY is already set in this project, so it was left as it is.');
    return '';
  }
  var key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48);
  props.setProperty('RELAY_KEY', key);
  console.log('New RELAY_KEY (saved in Script properties):\n' + key +
              '\nGive it to the officers: each enters it once on socialListening4.html, incident.html or roman.html.');
  return key;
}

function fail_(code, message) {
  return reply_({ status: 'error', code: code, message: message });
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
