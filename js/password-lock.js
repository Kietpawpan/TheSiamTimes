/**
 * ล็อกช่องรหัสผ่านเมื่อใส่ผิด (Wrong-password lock)
 *
 * ใส่รหัสผิดติดกันครบ 5 ครั้ง ช่องรหัสนั้นจะถูกล็อก 5 ชั่วโมงในเบราว์เซอร์นี้ ระหว่างนั้นหน้าเว็บจะไม่ส่งรหัสใดไปตรวจเลย
 * ใส่รหัสถูกเมื่อใด นับใหม่จากศูนย์ ครบ 5 ชั่วโมงแล้วก็นับใหม่เช่นกัน
 *
 * After 5 wrong passwords in a row, a password box locks for 5 hours in this browser, and the page
 * sends no password at all until the time is up. A right password clears the count; so does the
 * end of a lock.
 *
 * Each password has a scope. Pages that share a password share its scope, so 5 wrong tries on any
 * of them lock them all:
 *   relay             Relay key: incident.html, roman.html, socialListening4.html, Promise/GA-promise-*.html
 *   pm25-ai           PM2570.html (js/maps11v70.js), the AI button
 *   pali              Pali.html
 *   lexicraft         lexicraft.html
 *   calendar          calendar.html, the secret code on the lock screen
 *   calendar-passkey  calendar.html, the pass key that shows a hidden link or passcode
 *
 * Count only a password the person typed and sent, and only when the server said it was wrong:
 * never a background check of a saved key, a network error or a server fault.
 *
 * Kept in localStorage as "tst-pw-lock:<scope>" = {"fails": <wrong tries so far>, "until": <ms, 0 if not locked>}.
 * Promise/GA-promise-*.html can't load this file (the iPhone app bundles those pages on their own),
 * so they carry a copy of the same few lines in staffUnlock(): change both together.
 *
 * This lock lives in the browser. It stops someone guessing at the page, but a person who clears the
 * browser's data, or calls the Apps Script directly, gets around it. The Apps Script web apps can't
 * see who is calling, so a lock there would lock out every officer at once.
 *
 *   PasswordLock.state(scope)        {locked, until, left}   left = wrong tries still allowed
 *   PasswordLock.fail(scope)         record a wrong password; returns the new state
 *   PasswordLock.pass(scope)         record a right password: the count starts again
 *   PasswordLock.message(st, lang)   the text to show for a state, 'th' or 'en' ('' if nothing to say)
 *   PasswordLock.hold(scope, els, show, lang)
 *       If locked: disables els, calls show(message), and at the end of the lock enables them again
 *       and calls show(''). Returns true if locked. lang defaults to the page's <html lang>.
 */
(function (global) {
  'use strict';

  var MAX_TRIES = 5;
  var LOCK_HOURS = 5;
  var LOCK_MS = LOCK_HOURS * 3600 * 1000;
  var PREFIX = 'tst-pw-lock:';
  var memory = {};   // used when localStorage is blocked, so the lock still holds until the page closes

  function read(scope) {
    var raw = null;
    try { raw = global.localStorage.getItem(PREFIX + scope); } catch (e) { raw = memory[scope] || null; }
    var s = null;
    try { s = JSON.parse(raw); } catch (e) { /* treat as empty */ }
    return {
      fails: s && s.fails > 0 ? Math.floor(s.fails) : 0,
      until: s && s.until > 0 ? Number(s.until) : 0
    };
  }

  function write(scope, s) {
    var raw = JSON.stringify(s);
    try {
      if (s.fails || s.until) global.localStorage.setItem(PREFIX + scope, raw);
      else global.localStorage.removeItem(PREFIX + scope);
    } catch (e) {
      memory[scope] = raw;
    }
  }

  function state(scope) {
    var s = read(scope), now = Date.now();
    // A clock set back would otherwise stretch the lock: never more than LOCK_HOURS from now.
    if (s.until > now + LOCK_MS) { s.until = now + LOCK_MS; write(scope, s); }
    if (s.until && s.until <= now) { s = { fails: 0, until: 0 }; write(scope, s); }
    var locked = s.until > now;
    return { locked: locked, until: locked ? s.until : 0, left: locked ? 0 : Math.max(MAX_TRIES - s.fails, 0) };
  }

  function fail(scope) {
    var now = Date.now(), s = read(scope);
    if (s.until > now) return state(scope);   // already locked: nothing was sent
    s.fails = (s.until ? 0 : s.fails) + 1;
    s.until = 0;
    if (s.fails >= MAX_TRIES) { s.fails = 0; s.until = now + LOCK_MS; }
    write(scope, s);
    return state(scope);
  }

  function pass(scope) {
    write(scope, { fails: 0, until: 0 });
  }

  var TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // "เวลา 18.30 น." / "18:30", with the day in front when it isn't today
  function when(ms, lang) {
    var d = new Date(ms), today = new Date(Date.now());
    var sameDay = d.toDateString() === today.toDateString();
    if (lang === 'th') {
      return (sameDay ? '' : 'วันที่ ' + d.getDate() + ' ' + TH_MONTHS[d.getMonth()] + ' ') +
        'เวลา ' + pad(d.getHours()) + '.' + pad(d.getMinutes()) + ' น.';
    }
    return (sameDay ? '' : d.getDate() + ' ' + EN_MONTHS[d.getMonth()] + ', ') + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function message(st, lang) {
    if (st.locked) {
      return lang === 'th'
        ? 'ใส่รหัสผิดครบ ' + MAX_TRIES + ' ครั้ง ระบบล็อกไว้ ' + LOCK_HOURS + ' ชั่วโมง ลองใหม่ได้' + when(st.until, 'th')
        : MAX_TRIES + ' wrong tries: locked for ' + LOCK_HOURS + ' hours. Try again after ' + when(st.until, 'en') + '.';
    }
    if (st.left >= MAX_TRIES) return '';
    return lang === 'th'
      ? 'ใส่ผิดได้อีก ' + st.left + ' ครั้ง ก่อนถูกล็อก ' + LOCK_HOURS + ' ชั่วโมง'
      : st.left + ' more wrong ' + (st.left === 1 ? 'try' : 'tries') + ' and it locks for ' + LOCK_HOURS + ' hours.';
  }

  var held = {};   // scope -> { els, show, timer }: what hold() shut and hasn't opened again yet

  // The lock is over (its time is up, or a right password in another tab cleared it): open what hold() shut.
  function release(scope) {
    var h = held[scope];
    if (!h) return;
    delete held[scope];
    clearTimeout(h.timer);
    h.els.forEach(function (el) { if (el) el.disabled = false; });
    if (h.show) h.show('');
  }

  function hold(scope, els, show, lang) {
    var st = state(scope);
    if (!st.locked) { release(scope); return false; }
    lang = lang || ((global.document && document.documentElement.lang) || '').slice(0, 2);
    els = els || [];
    els.forEach(function (el) { if (el) el.disabled = true; });
    if (show) show(message(st, lang === 'th' ? 'th' : 'en'));
    if (held[scope]) clearTimeout(held[scope].timer);
    held[scope] = {
      els: els, show: show,
      timer: setTimeout(function () { hold(scope, els, show, lang); }, st.until - Date.now() + 500)
    };
    return true;
  }

  global.PasswordLock = {
    MAX_TRIES: MAX_TRIES, LOCK_HOURS: LOCK_HOURS,
    state: state, fail: fail, pass: pass, message: message, hold: hold
  };
})(typeof window !== 'undefined' ? window : this);
