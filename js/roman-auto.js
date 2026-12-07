/* roman-auto.js: romanize ordinary Thai without dashes between syllables.
 *
 * Uses the syllable table of roman.js (Copyright © 2023 Montri Kiatphaophan, MIT License),
 * kept in this repository as js/roman-table.json so the page no longer depends on how
 * roman.js is formatted. roman.js needs each syllable separated by a dash; this finds the
 * syllables itself by splitting each word into the fewest syllables that are in the table.
 * Dashes typed by the reader still mark syllable breaks, so any word that comes out wrong
 * can be corrected the old way.
 *
 * js/roman-table.json started from roman.js v2.0 and has since been corrected (ปลัด Palat,
 * วัว Wua, จริง Ching, the silent ร in ศร/สร, เ-ิ as OE, …), so edit it directly. To compare
 * it with a newer roman.js, RomanAuto.parseTable(source) reads that file's table.
 *
 * The same rules are used in The Siam Times iOS app (SiamTimesKit/ThaiRomanizer.swift).
 * Keep EXCEPTIONS, ABBREVIATIONS and LINKING below in step with RomanizationExceptions.swift.
 */
(function (global) {
  "use strict";

  // Words whose romanization can't be worked out syllable by syllable, mostly because the
  // syllables join when spoken (ราชบุรี is read ราด-ชะ-บุ-รี: Ratchaburi).
  // Values with spaces are written as separate words.
  var EXCEPTIONS = {
    // Common words, mostly from Pali and Sanskrit
    "วิทยา": "WITTHAYA", "ศาสนา": "SATSANA", "สุขภาพ": "SUKKHAPHAP",
    "ทรัพยากร": "SAPPHAYAKON", "อุตสาหกรรม": "UTSAHAKAM", "สาธารณ": "SATHARANA",
    "พลัง": "PHALANG", "ประวัติศาสตร์": "PRAWATTISAT", "ประวัติ": "PRAWAT",
    "ภูมิภาค": "PHUMIPHAK", "ภูมิศาสตร์": "PHUMISAT", "เศรษฐกิจ": "SETTHAKIT",
    "อากาศ": "AKAT", "มลพิษ": "MONLAPHIT", "คุณภาพ": "KHUNNAPHAP", "อนุรักษ์": "ANURAK",
    "พัฒนา": "PHATTHANA", "สถาบัน": "SATHABAN", "ปฏิบัติ": "PATIBAT", "ศึกษา": "SUEKSA",
    "ประชาชน": "PRACHACHON", "จิตรา": "CHITTRA", "โคราช": "KHORAT",
    "ผลกระทบ": "PHONKRATHOP",   // the word dictionary splits it ผลก|ระ|ทบ
    // Personal names, written the way their owners write them (Prime Minister's announcement, 1999)
    "จีรวิชญ์": "CHIRAWIT",
    // Words with ฯ are written out in full (Royal Institute rules 8.2–8.4)
    "กรุงเทพฯ": "KRUNG THEP MAHA NAKHON", "โปรดเกล้าฯ": "PROTKLAO PROTKRAMOM",
    "ทูลเกล้าฯ": "THUNKLAO THUNKRAMOM", "น้อมเกล้าฯ": "NOMKLAO NOMKRAMOM",
    "ฯพณฯ": "PHANATHAN", "ฯลฯ": "LA",
    // All 77 provinces, as the Royal Institute writes them
    "กรุงเทพมหานคร": "KRUNG THEP MAHA NAKHON", "กระบี่": "KRABI", "กาญจนบุรี": "KANCHANABURI",
    "กาฬสินธุ์": "KALASIN", "กำแพงเพชร": "KAMPHAENG PHET", "ขอนแก่น": "KHON KAEN",
    "จันทบุรี": "CHANTHABURI", "ฉะเชิงเทรา": "CHACHOENGSAO", "ชลบุรี": "CHON BURI",
    "ชัยนาท": "CHAI NAT", "ชัยภูมิ": "CHAIYAPHUM", "ชุมพร": "CHUMPHON", "เชียงราย": "CHIANG RAI",
    "เชียงใหม่": "CHIANG MAI", "ตรัง": "TRANG", "ตราด": "TRAT", "ตาก": "TAK",
    "นครนายก": "NAKHON NAYOK", "นครปฐม": "NAKHON PATHOM", "นครพนม": "NAKHON PHANOM",
    "นครราชสีมา": "NAKHON RATCHASIMA", "นครศรีธรรมราช": "NAKHON SI THAMMARAT",
    "นครสวรรค์": "NAKHON SAWAN", "นนทบุรี": "NONTHABURI", "นราธิวาส": "NARATHIWAT",
    "น่าน": "NAN", "บึงกาฬ": "BUENG KAN", "บุรีรัมย์": "BURI RAM", "ปทุมธานี": "PATHUM THANI",
    "ประจวบคีรีขันธ์": "PRACHUAP KHIRI KHAN", "ปราจีนบุรี": "PRACHIN BURI", "ปัตตานี": "PATTANI",
    "พระนครศรีอยุธยา": "PHRA NAKHON SI AYUTTHAYA", "พะเยา": "PHAYAO", "พังงา": "PHANG NGA",
    "พัทลุง": "PHATTHALUNG", "พิจิตร": "PHICHIT", "พิษณุโลก": "PHITSANULOK",
    "เพชรบุรี": "PHETCHABURI", "เพชรบูรณ์": "PHETCHABUN", "แพร่": "PHRAE", "ภูเก็ต": "PHUKET",
    "มหาสารคาม": "MAHA SARAKHAM", "มุกดาหาร": "MUKDAHAN", "แม่ฮ่องสอน": "MAE HONG SON",
    "ยโสธร": "YASOTHON", "ยะลา": "YALA", "ร้อยเอ็ด": "ROI ET", "ระนอง": "RANONG",
    "ระยอง": "RAYONG", "ราชบุรี": "RATCHABURI", "ลพบุรี": "LOP BURI", "ลำปาง": "LAMPANG",
    "ลำพูน": "LAMPHUN", "เลย": "LOEI", "ศรีสะเกษ": "SI SA KET", "สกลนคร": "SAKON NAKHON",
    "สงขลา": "SONGKHLA", "สตูล": "SATUN", "สมุทรปราการ": "SAMUT PRAKAN",
    "สมุทรสงคราม": "SAMUT SONGKHRAM", "สมุทรสาคร": "SAMUT SAKHON", "สระแก้ว": "SA KAEO",
    "สระบุรี": "SARABURI", "สิงห์บุรี": "SING BURI", "สุโขทัย": "SUKHOTHAI",
    "สุพรรณบุรี": "SUPHAN BURI", "สุราษฎร์ธานี": "SURAT THANI", "สุรินทร์": "SURIN",
    "หนองคาย": "NONG KHAI", "หนองบัวลำภู": "NONG BUA LAM PHU", "อ่างทอง": "ANG THONG",
    "อำนาจเจริญ": "AMNAT CHAROEN", "อุดรธานี": "UDON THANI", "อุตรดิตถ์": "UTTARADIT",
    "อุทัยธานี": "UTHAI THANI", "อุบลราชธานี": "UBON RATCHATHANI"
  };

  // Abbreviations are written out as read (Royal Institute rule 9.1). They count only at the
  // start of a word, or after a number (10.00 น.), so that น. in the middle of a word isn't one.
  var ABBREVIATIONS = {
    "จ.": "CHANGWAT", "อ.": "AMPHOE", "ชม.": "CHUAMONG", "น.": "NALIKA",
    "พ.ศ.": "PHUTTHASAKKARAT", "รร.": "RONGRIAN",
    "น.ส.": "NANGSAO"   // so that น.ส. isn't read as นาฬิกา + ส.
  };

  // Syllables that join onto the next syllable in compound words, when one follows.
  var LINKING = {
    "ราช": "RATCHA",    // ราชการ Ratchakan
    "ธรรม": "THAMMA",   // ธรรมชาติ Thammachat
    "กรรม": "KAMMA",    // กรรมการ Kammakan
    "พุทธ": "PHUTTHA",  // พุทธศาสนา Phutthasatsana
    "สัตว": "SATTA"     // สัตวแพทย์ Sattaphaet
  };

  var TONE_MARKS = /[่-๋]/;
  var MAI_YAMOK = "ๆ";
  var THAI_LETTER = /[ก-ฺเ-๎]/;   // letters, vowels and marks, not digits or ฯ
  var THANTHAKHAT = "์";            // ์
  var SARA_I = "ิ", SARA_U = "ุ";
  var SILENT_PAIR_STARTS = "ทตดกปพ";     // ทร์ in จันทร์, ตร์ in ศาสตร์
  var LONG_VOWELS = "าีืู"; // า ี ื ู
  var LEADING_VOWELS = "เแโ";    // เ แ โ
  var VOWELS = "AEIOU";

  // Thai word breaks from the browser's dictionary (Intl.Segmenter), used to settle syllable
  // splits that the table alone can't: จริงราว is จริง|ราว, not จริ|งราว; ปริมาณขยะ is
  // ปริมาณ|ขยะ, not …ณข-ยะ. A syllable that crosses a word break costs 4 more: enough to beat
  // the 3 that a single letter adds, far less than an unknown character, so a name or
  // loanword the dictionary splits badly still splits by the table. 2 left many words wrong;
  // 6 and more broke loanwords (ซิงก์, โซเชียล). Without Intl.Segmenter everything works as before.
  // On iOS, CFStringTokenizer with a Thai locale gives the same word breaks.
  var WORD_BREAK_COST = 4;
  var wordSegmenter = null;
  try {
    if (typeof Intl !== "undefined" && Intl.Segmenter) wordSegmenter = new Intl.Segmenter("th", { granularity: "word" });
  } catch (e) { wordSegmenter = null; }

  /** Marks, for each position of the normalized text, whether a word starts there. */
  function wordStarts(original, origins) {
    var starts = new Array(origins.length + 1).fill(false);
    if (!wordSegmenter || origins.length < 2) return starts;
    var unitToChar = [], units = 0, i;
    for (i = 0; i < original.length; i++) { unitToChar[units] = i; units += original[i].length; }
    unitToChar[units] = original.length;
    var segments = wordSegmenter.segment(original.join("")), k = 0;
    for (var it = segments[Symbol.iterator](), step = it.next(); !step.done; step = it.next()) {
      var at = unitToChar[step.value.index];
      if (!at) continue;
      while (k < origins.length && origins[k] < at) k++;
      starts[k] = true;
    }
    return starts;
  }

  function isConsonant(ch) { return ch >= "ก" && ch <= "ฮ"; }
  function isThai(ch) { return ch >= "฀" && ch <= "๿"; }

  function parseTable(source) {
    var start = source.indexOf("new Map([");
    var end = source.indexOf("]);");
    if (start < 0 || end < 0) throw new Error("Syllable table not found in roman.js");
    var body = source.slice(start).slice(0, end - start).replace(/\/\/[^\n]*/g, "");
    var table = Object.create(null);
    var pair = /\[\s*'([^']*)'\s*\x2c\s*'([^']*)'\s*\]/g;
    var m;
    while ((m = pair.exec(body))) {
      // Values may have a dash, as roman.js writes อจ A-CHA.
      if (m[1] && /^[฀-๿]+$/.test(m[1]) && /^[A-Z]+(-[A-Z]+)*$/.test(m[2])) table[m[1]] = m[2];
    }

    // กำหนดค่าพยางค์สระ แ-บ ที่ตกหล่นหรือคลาดเคลื่อนเพิ่มเติม
    // 1. พยัญชนะเดี่ยว ก ถึง ฮ (44 ตัว)
    table["แกบ"] = "KAEP";
    table["แขบ"] = "KHAEP";
    table["แฃบ"] = "KHAEP";
    table["แคบ"] = "KHAEP";
    table["แฅบ"] = "KHAEP";
    table["แฆบ"] = "KHAEP";
    table["แงบ"] = "NGAEP";
    table["แจบ"] = "CHAEP";
    table["แฉบ"] = "CHAEP";
    table["แชบ"] = "CHAEP";
    table["แซบ"] = "SAEP";
    table["แฌบ"] = "CHAEP";
    table["แญบ"] = "YAEP";
    table["แฎบ"] = "DAEP";
    table["แฏบ"] = "TAEP";
    table["แฐบ"] = "THAEP";
    table["แฑบ"] = "THAEP";
    table["แฒบ"] = "THAEP";
    table["แณบ"] = "NAEP";
    table["แดบ"] = "DAEP";
    table["แตบ"] = "TAEP";
    table["แถบ"] = "THAEP";
    table["แทบ"] = "THAEP";
    table["แธบ"] = "THAEP";
    table["แนบ"] = "NAEP";
    table["แบบ"] = "BAEP";
    table["แปบ"] = "PAEP";
    table["แผบ"] = "PHAEP";
    table["แฝบ"] = "FAEP";
    table["แพบ"] = "PHAEP";
    table["แฟบ"] = "FAEP";
    table["แภบ"] = "PHAEP";
    table["แมบ"] = "MAEP";
    table["แยบ"] = "YAEP";
    table["แรบ"] = "RAEP";
    table["แลบ"] = "LAEP";
    table["แวบ"] = "WAEP";
    table["แศบ"] = "SAEP";
    table["แษบ"] = "SAEP";
    table["แสบ"] = "SAEP";
    table["แหบ"] = "HAEP";
    table["แฬบ"] = "LAEP";
    table["แอบ"] = "AEP";
    table["แฮบ"] = "HAEP";

    // 2. คำควบกล้ำ (ร ล ว)
    table["แกรบ"] = "KRAEP";
    table["แขรบ"] = "KHRAEP";
    table["แครบ"] = "KHRAEP";
    table["แตรบ"] = "TRAEP";
    table["แปรบ"] = "PRAEP";
    table["แพรบ"] = "PHRAEP";
    table["แกลบ"] = "KLAEP";
    table["แขลบ"] = "KHLAEP";
    table["แคลบ"] = "KHLAEP";
    table["แปลบ"] = "PLAEP";
    table["แผลบ"] = "PHLAEP";
    table["แพลบ"] = "PHLAEP";
    table["แฟลบ"] = "FLAEP";
    table["แกวบ"] = "KWAEP";
    table["แขวบ"] = "KHWAEP";
    table["แควบ"] = "KHWAEP";

    // 3. อักษรนำ (ห นำ)
    table["แหงบ"] = "NGAEP";
    table["แหญบ"] = "YAEP";
    table["แหนบ"] = "NAEP";
    table["แหมบ"] = "MAEP";
    table["แหยบ"] = "YAEP";
    table["แหรบ"] = "RAEP";
    table["แหลบ"] = "LAEP";
    table["แหวบ"] = "WAEP";

    return table;
  }

  /** Removes tone marks and letters silenced by ์, remembering where each kept letter came from. */
  function normalize(chars) {
    var out = [], origins = [];
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (TONE_MARKS.test(ch)) continue;
      if (ch === THANTHAKHAT) {
        var last = out[out.length - 1];
        if (last === SARA_I || last === SARA_U) { out.pop(); origins.pop(); }
        last = out[out.length - 1];
        if (last && isConsonant(last)) {
          out.pop(); origins.pop();
          var before = out[out.length - 1];
          if (last === "ร" && before && SILENT_PAIR_STARTS.indexOf(before) >= 0) { out.pop(); origins.pop(); }
        }
        continue;
      }
      out.push(ch); origins.push(i);
    }
    return { chars: out, origins: origins };
  }

  /**
   * Writes the table's keys the way normalize() writes the reader's text, without tone marks
   * or letters silenced by ์, so that keys like กุ้ง and ฤทธิ์ can be found. When two keys
   * become the same, the one that was already written that way wins (กุง over กุ้ง).
   */
  function normalizeTable(raw) {
    var table = Object.create(null), key, k;
    for (key in raw) {
      k = normalize(Array.from(key)).chars.join("");
      if (k === key) table[k] = raw[key];
    }
    for (key in raw) {
      k = normalize(Array.from(key)).chars.join("");
      if (k && !(k in table)) table[k] = raw[key];
    }
    return table;
  }

  function Romanizer(rawTable) {
    var table = normalizeTable(rawTable);
    this.table = table;
    var longest = 1, key;
    for (key in table) longest = Math.max(longest, Array.from(key).length);
    this.abbreviations = Object.create(null);
    for (key in ABBREVIATIONS) {
      this.abbreviations[key] = ABBREVIATIONS[key];
      longest = Math.max(longest, Array.from(key).length);
    }
    this.baseKeyLength = longest;
    this.setCustomWords({});
  }

  /**
   * Adds words to EXCEPTIONS for this romanizer, replacing any added before: the shared names
   * list that roman.html keeps on the relay ({"จีรวิชญ์": "CHIRAWIT"}). They win over the
   * built-in exceptions, and like them apply wherever they appear in the text.
   */
  Romanizer.prototype.setCustomWords = function (words) {
    var exceptions = Object.create(null), longest = this.baseKeyLength, key, k;
    function add(thai, roman) {
      k = normalize(Array.from(thai)).chars.join("");
      if (!k || !roman) return;
      exceptions[k] = String(roman).toUpperCase();
      longest = Math.max(longest, Array.from(k).length);
    }
    for (key in EXCEPTIONS) add(key, EXCEPTIONS[key]);
    for (key in (words || {})) if (Object.prototype.hasOwnProperty.call(words, key)) add(key, words[key]);
    this.exceptions = exceptions;
    this.maxKeyLength = longest;
  };

  /**
   * Splits a word into the fewest syllables; single letters cost a little more, exceptions win,
   * and a syllable across a word break (starts[k] true for k inside it) a little more again.
   */
  Romanizer.prototype.segment = function (s, starts) {
    var n = s.length, INF = Infinity;
    if (!n) return [];
    starts = starts || [];
    var cost = new Array(n + 1).fill(INF), back = new Array(n + 1).fill(null);
    cost[0] = 0;
    for (var i = 0; i < n; i++) {
      if (cost[i] === INF) continue;
      for (var j = i + 1; j <= Math.min(n, i + this.maxKeyLength); j++) {
        var key = s.slice(i, j).join(""), step, part;
        if (key in this.exceptions) { step = 1; part = { kind: "exception", roman: this.exceptions[key] }; }
        else if (key in this.abbreviations && (i === 0 || !THAI_LETTER.test(s[i - 1]))) {
          step = 1; part = { kind: "exception", roman: this.abbreviations[key], standalone: true };
        }
        else if (key in this.table) { step = j - i === 1 ? 13 : 10; part = { kind: "syllable", thai: key, roman: this.table[key] }; }
        else continue;
        for (var k = i + 1; k < j; k++) if (starts[k]) step += WORD_BREAK_COST;
        if (cost[i] + step < cost[j]) { cost[j] = cost[i] + step; part.start = i; part.end = j; back[j] = part; }
      }
      if (cost[i] + 100 < cost[i + 1]) { cost[i + 1] = cost[i] + 100; back[i + 1] = { kind: "other", ch: s[i], start: i, end: i + 1 }; }
    }
    var parts = [], pos = n;
    while (pos > 0 && back[pos]) { parts.unshift(back[pos]); pos = back[pos].start; }
    return this.mergeSilentFinalVowel(parts, s, starts);
  };

  /**
   * ชาติ, ภูมิ, เหตุ: the final ิ/ุ isn't pronounced after a long open syllable (ต and ม only).
   * Applies at the end of the text, and for ต at the end of each word too (ชาติไทย Chat Thai,
   * เหตุรำคาญ Hetramkhan); ภูมิ keeps its vowel inside compounds (ภูมิอากาศ Phumi-akat).
   */
  Romanizer.prototype.mergeSilentFinalVowel = function (parts, s, starts) {
    starts = starts || [];
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var last = parts[i], prev = out[out.length - 1], merged = this.mergeAt(prev, last, s, starts);
      if (merged) out[out.length - 1] = merged; else out.push(last);
    }
    return out;
  };

  Romanizer.prototype.mergeAt = function (prev, last, s, starts) {
    if (!prev || prev.kind !== "syllable" || last.kind !== "syllable" || last.end - last.start !== 2) return null;
    var c = s[last.start], v = s[last.start + 1];
    if ((c !== "ต" && c !== "ม") || (v !== SARA_I && v !== SARA_U)) return null;
    var atEnd = last.end === s.length, atWordEnd = c === "ต" && starts[last.end] && !starts[last.start];
    if (!atEnd && !atWordEnd) return null;
    var p = s.slice(prev.start, prev.end);
    var longOpen = LONG_VOWELS.indexOf(p[p.length - 1]) >= 0 || (p.length === 2 && LEADING_VOWELS.indexOf(p[0]) >= 0);
    var merged = p.join("") + c;
    if (!longOpen || !(merged in this.table)) return null;
    return { kind: "syllable", thai: merged, roman: this.table[merged], start: prev.start, end: last.end };
  };

  /** Adds a syllable, with roman.js's dash rules: before a vowel, and between a vowel and "ng". */
  function appendSyllable(word, roman) {
    if (!roman) return word;
    if (word) {
      var prev = word[word.length - 1];
      if (VOWELS.indexOf(roman[0]) >= 0 || (VOWELS.indexOf(prev) >= 0 && roman.indexOf("NG") === 0)) word += "-";
    }
    return word + roman;
  }

  Romanizer.prototype.assemble = function (parts) {
    var words = [], current = "", last = "";
    function flush() { if (current) words.push(current); current = ""; }
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i], isLast = i === parts.length - 1;
      if (part.kind === "exception" && (part.standalone || part.roman.indexOf(" ") >= 0)) {
        flush(); current = part.roman; flush(); last = part.roman;   // a word or words of its own
      } else if (part.kind === "exception") {
        current = appendSyllable(current, part.roman); last = part.roman;
      } else if (part.kind === "syllable") {
        last = (!isLast && LINKING[part.thai]) || part.roman;
        current = appendSyllable(current, last);
      } else if (part.ch >= "๐" && part.ch <= "๙") { // Thai digits
        current += String(part.ch.charCodeAt(0) - 0x0E50);
      } else if (!isThai(part.ch)) {                           // keep numbers, Latin, punctuation
        current += part.ch;
      }
    }
    flush();
    return { roman: words.join(" "), last: last };
  };

  /**
   * Returns { roman: "Maenam Chaophraya", syllables: "แม่-น้ำ เจ้า-พระ-ยา" }.
   * ๆ repeats the word before it (Royal Institute rule 8.1). After a space it repeats the whole
   * word, as the reader separated it: "ทำ บ่อย ๆ" is Tham Boi Boi, "ไฟไหม้ ๆ" Faimai Faimai.
   * Written straight after a word it repeats the last syllable, because Thai text usually has
   * no spaces and most repeated words have one syllable: ปุ่มต่างๆ is Pumtang Tang.
   */
  Romanizer.prototype.romanize = function (text) {
    var self = this, romanWords = [], syllableWords = [], lastWord = "", lastSyllable = "";
    String(text).split(/\s+/).filter(Boolean).forEach(function (word) {
      word.split(new RegExp("(" + MAI_YAMOK + ")")).filter(Boolean).forEach(function (segment, index) {
        if (segment === MAI_YAMOK) {
          var repeat = index === 0 ? lastWord : lastSyllable;
          if (repeat) romanWords.push(repeat);
          syllableWords.push(MAI_YAMOK);
          lastSyllable = repeat;
          return;
        }
        var result = self.romanizeWord(segment);
        romanWords.push(result.roman);
        syllableWords.push(result.syllables);
        if (result.roman) { lastWord = result.roman; lastSyllable = result.last; }
      });
    });
    var roman = romanWords.join(" ").split(" ").filter(Boolean).map(function (w) {
      w = w.toLowerCase();
      var i = w.search(/[a-z]/);
      return i < 0 ? w : w.slice(0, i) + w[i].toUpperCase() + w.slice(i + 1);
    }).join(" ");
    return { roman: roman, syllables: syllableWords.join(" ") };
  };

  /** Romanizes one word (no spaces, no ๆ); dashes in it mark syllable breaks. */
  Romanizer.prototype.romanizeWord = function (word) {
    var self = this, parts = [], pieces = [];
    word.split("-").filter(Boolean).forEach(function (chunk) {
      var original = Array.from(chunk), norm = normalize(original);
      var chunkParts = self.segment(norm.chars, wordStarts(original, norm.origins)), prevOther = false;
      chunkParts.forEach(function (part, index) {
        var start = norm.origins[part.start];
        var end = index + 1 < chunkParts.length ? norm.origins[chunkParts[index + 1].start] : original.length;
        var piece = original.slice(start, end).join(""), isOther = part.kind === "other";
        // Keep numbers and non-Thai text together rather than dashing every character.
        if (isOther && prevOther && pieces.length) pieces[pieces.length - 1] += piece; else pieces.push(piece);
        prevOther = isOther;
      });
      if (!chunkParts.length && original.length) pieces.push(chunk);
      parts = parts.concat(chunkParts);
    });
    var assembled = self.assemble(parts);
    return { roman: assembled.roman, last: assembled.last, syllables: pieces.join("-") };
  };

  global.RomanAuto = {
    Romanizer: Romanizer,
    parseTable: parseTable,
    normalizeTable: normalizeTable,
    EXCEPTIONS: EXCEPTIONS,
    ABBREVIATIONS: ABBREVIATIONS,
    LINKING: LINKING,
    /** Downloads the syllable table (js/roman-table.json, or roman.js itself) and builds a romanizer. */
    load: function (url) {
      return fetch(url).then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      }).then(function (source) {
        return new Romanizer(/\.json(\?|#|$)/.test(url) ? JSON.parse(source) : parseTable(source));
      });
    }
  };
})(typeof window !== "undefined" ? window : this);
