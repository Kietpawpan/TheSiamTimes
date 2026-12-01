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
 * Deploy: paste over the existing code, then Deploy > Manage deployments >
 * edit (pencil) > Version: New version > Deploy. Editing the existing
 * deployment keeps the same /exec URL that index.html calls.
 */

var GISTEMP_URL = 'https://data.giss.nasa.gov/gistemp/graphs/graph_data/Global_Mean_Estimates_based_on_Land_and_Ocean_Data/graph.txt';
var BASE_START = 1880;
var BASE_END = 1900;

function doGet(e) {
  try {
    var text = UrlFetchApp.fetch(GISTEMP_URL).getContentText();
    var rows = parseGistemp_(text);
    if (!rows.length) throw new Error('No data rows found in GISTEMP file');

    var base = rows.filter(function (r) { return r.year >= BASE_START && r.year <= BASE_END; });
    if (base.length !== BASE_END - BASE_START + 1) {
      throw new Error('Baseline years missing: found ' + base.length);
    }
    var baseMean = base.reduce(function (sum, r) { return sum + r.anomaly; }, 0) / base.length;

    var latest = rows[rows.length - 1];
    return json_({
      status: 'success',
      year: String(latest.year),
      temperature: (latest.anomaly - baseMean).toFixed(2),
      baseline: BASE_START + '-' + BASE_END,
      temperature_1951_1980: latest.anomaly.toFixed(2),
      source: 'NASA GISTEMP v4'
    });
  } catch (error) {
    return json_({ status: 'error', message: String(error) });
  }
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

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
