/**
 * Global temperature for The Siam Times homepage header.
 *
 * Source: NASA GISS Surface Temperature Analysis (GISTEMP v4), annual global
 * mean of land and ocean data, "No_Smoothing" column.
 * https://data.giss.nasa.gov/gistemp/
 *
 * NASA publishes anomalies relative to the 1951-1980 average. The UN climate
 * goals (Paris Agreement: well below 2°C, aiming for 1.5°C) are measured
 * against pre-industrial levels, which the IPCC approximates with 1850-1900.
 * GISTEMP starts in 1880, so this script re-expresses the latest year against
 * the 1880-1900 average, the earliest period the dataset covers.
 *
 * Response (JSON):
 *   status            'success' or 'error'
 *   year              latest year in the dataset, e.g. '2025'
 *   temperature       anomaly vs. the baseline below, 2 decimals, e.g. '1.41'
 *   baseline          '1880-1900'
 *   temperature_1951_1980   NASA's published figure, for reference
 *   source            'NASA GISTEMP v4'
 *
 * Caching: every homepage visit calls this script, but NASA updates the file
 * about once a month. The answer is cached for 6 hours (the longest Apps Script
 * allows), so NASA is fetched at most about 4 times a day however busy the site
 * is. The last good answer is also kept in Script properties (LAST_GOOD): if NASA
 * cannot be reached, visitors get that instead of an error, and it is re-checked
 * every 10 minutes until NASA answers again.
 *
 * Deploy: paste over the existing code > Save > choose doGet > Run once (allow
 * access if asked, and LAST_GOOD then appears in Script properties), then
 * Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy.
 * Editing the existing deployment keeps the same /exec URL that index.html calls.
 */

var GISTEMP_URL = 'https://data.giss.nasa.gov/gistemp/graphs/graph_data/Global_Mean_Estimates_based_on_Land_and_Ocean_Data/graph.txt';
var BASE_START = 1880;
var BASE_END = 1900;
var CACHE_KEY = 'gistemp';
var CACHE_SECONDS = 21600;        // 6 hours, the longest Apps Script can cache
var RETRY_SECONDS = 600;          // NASA failed: serve the fallback for 10 minutes, then try NASA again
var LAST_GOOD_PROP = 'LAST_GOOD';

function doGet(e) {
  var cache = CacheService.getScriptCache();
  var hit = cache.get(CACHE_KEY);
  if (hit) return text_(hit);

  var props = PropertiesService.getScriptProperties();
  var body, ttl = CACHE_SECONDS;
  try {
    body = JSON.stringify(latestTemperature_());
    try { props.setProperty(LAST_GOOD_PROP, body); } catch (err) { console.error('Saving LAST_GOOD: ' + err); }
  } catch (error) {
    console.error('GISTEMP: ' + error);
    ttl = RETRY_SECONDS;
    try { body = props.getProperty(LAST_GOOD_PROP); } catch (err) { body = null; }
    if (!body) body = JSON.stringify({ status: 'error', message: String(error) });
  }
  try { cache.put(CACHE_KEY, body, ttl); } catch (err) { /* not cached: still answer */ }
  return text_(body);
}

function latestTemperature_() {
  var text = UrlFetchApp.fetch(GISTEMP_URL).getContentText();
  var rows = parseGistemp_(text);
  if (!rows.length) throw new Error('No data rows found in GISTEMP file');

  var base = rows.filter(function (r) { return r.year >= BASE_START && r.year <= BASE_END; });
  if (base.length !== BASE_END - BASE_START + 1) {
    throw new Error('Baseline years missing: found ' + base.length);
  }
  var baseMean = base.reduce(function (sum, r) { return sum + r.anomaly; }, 0) / base.length;

  var latest = rows[rows.length - 1];
  return {
    status: 'success',
    year: String(latest.year),
    temperature: (latest.anomaly - baseMean).toFixed(2),
    baseline: BASE_START + '-' + BASE_END,
    temperature_1951_1980: latest.anomaly.toFixed(2),
    source: 'NASA GISTEMP v4'
  };
}

// Data rows look like "2025     1.19     1.23" (Year, No_Smoothing, Lowess(5)).
function parseGistemp_(text) {
  var rows = [];
  text.split('\n').forEach(function (line) {
    var cols = line.trim().split(/\s+/);
    if (/^\d{4}$/.test(cols[0])) {
      var value = parseFloat(cols[1]);
      if (!isNaN(value)) rows.push({ year: parseInt(cols[0], 10), anomaly: value });
    }
  });
  rows.sort(function (a, b) { return a.year - b.year; });
  return rows;
}

function text_(s) {
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}
