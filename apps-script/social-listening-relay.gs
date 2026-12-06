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
 */

var ALLOWED_HOSTS = ['news.google.com', 'air4thai.pcd.go.th'];
var MAX_REDIRECTS = 3;

function doGet(e) {
  var p = (e && e.parameter) || {};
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

function fail_(code, message) {
  return reply_({ status: 'error', code: code, message: message });
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
