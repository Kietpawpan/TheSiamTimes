// fireChat Development Handbook: copy buttons, live source files, system map and contents highlighting
// Shared by fireChatHandbook.html (English) and fireChatHandbookTH.html (Thai)
// The Hotspot Radar and Social Listening handbooks use it too (copy buttons, source files, contents); their system maps are drawn by hotspotRadarHandbook.js and socialListeningHandbook.js
{
  const TH = document.documentElement.lang === 'th';
  const T = TH ? {
    code: 'โค้ด', copy: 'คัดลอก', copied: 'คัดลอกแล้ว ✓', failed: 'คัดลอกไม่ได้ เลือกข้อความเอง',
    copyFile: 'คัดลอกทั้งไฟล์', loading: 'กำลังโหลด…', lines: ' บรรทัด', view: 'ดูโค้ด',
    github: 'ดูบน GitHub', cannot: 'โหลดไม่ได้', openGithub: 'เปิดจาก GitHub แทน', locale: 'th-TH'
  } : {
    code: 'Code', copy: 'Copy', copied: 'Copied ✓', failed: 'Copy failed, select the text',
    copyFile: 'Copy whole file', loading: 'Loading…', lines: ' lines', view: 'View code',
    github: 'View on GitHub', cannot: 'Could not load', openGithub: 'Open it on GitHub instead', locale: 'en-US'
  };
  const REPO = 'Kietpawpan/TheSiamTimes';

  async function copyText(text, btn, label) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { ok = false; }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
    }
    btn.textContent = ok ? T.copied : T.failed;
    btn.classList.toggle('done', ok);
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = label; btn.classList.remove('done'); }, 2500);
  }

  // Code snippets: <pre class="cb" data-l="label"><code>...</code></pre>
  document.querySelectorAll('pre.cb').forEach(pre => {
    const w = document.createElement('div');
    w.className = 'cbw';
    const head = document.createElement('div');
    head.className = 'cbh';
    const lab = document.createElement('span');
    lab.textContent = pre.dataset.l || T.code;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cp';
    btn.textContent = T.copy;
    btn.setAttribute('aria-label', T.copy + ' ' + pre.textContent.trim().slice(0, 40));
    btn.addEventListener('click', () => copyText(pre.textContent, btn, T.copy));
    head.append(lab, btn);
    pre.parentNode.insertBefore(w, pre);
    w.append(head, pre);
  });

  // Source files: <div class="file" data-src="path/in/repo"><h4>…</h4><p>…</p></div>
  // Loaded from this site (always the published version), falling back to GitHub's raw files
  async function loadSource(path) {
    const urls = [path, 'https://raw.githubusercontent.com/' + REPO + '/main/' + path];
    for (const u of urls) {
      try {
        const r = await fetch(u, { cache: 'no-cache' });
        if (r.ok) return await r.text();
      } catch (e) { /* try the next source */ }
    }
    throw new Error('not found');
  }
  document.querySelectorAll('.file[data-src]').forEach(card => {
    const path = card.dataset.src;
    const row = document.createElement('div');
    row.className = 'row';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cp';
    btn.textContent = T.loading;
    btn.disabled = true;
    const meta = document.createElement('span');
    meta.className = 'meta';
    const gh = document.createElement('a');
    gh.href = 'https://github.com/' + REPO + '/blob/main/' + path;
    gh.textContent = T.github;
    gh.className = 'meta';
    row.append(btn, meta, gh);
    const det = document.createElement('details');
    det.className = 'src';
    const sum = document.createElement('summary');
    sum.textContent = T.view;
    const pre = document.createElement('pre');
    det.append(sum, pre);
    card.append(row, det);
    loadSource(path).then(text => {
      const lines = text.replace(/\n$/, '').split('\n').length;
      meta.textContent = lines.toLocaleString(T.locale) + T.lines;
      btn.textContent = T.copyFile;
      btn.disabled = false;
      btn.addEventListener('click', () => copyText(text, btn, T.copyFile));
      det.addEventListener('toggle', () => { if (det.open && !pre.textContent) pre.textContent = text; });
    }).catch(() => {
      btn.textContent = T.cannot;
      meta.textContent = T.openGithub;
      det.hidden = true;
    });
  });

  // System map: arrows between the nodes, numbered to match the flow list
  const archEl = document.getElementById('arch');
  const svg = document.getElementById('archSvg');
  function rectOf(n) {
    const a = archEl.getBoundingClientRect(), b = archEl.querySelector('[data-n="' + n + '"]').getBoundingClientRect();
    return { l: b.left - a.left, t: b.top - a.top, r: b.right - a.left, b: b.bottom - a.top, cx: (b.left + b.right) / 2 - a.left, cy: (b.top + b.bottom) / 2 - a.top };
  }
  function straight(A, B) {
    const ol = Math.max(A.l, B.l), or = Math.min(A.r, B.r);
    if (or - ol > 20) {
      const x = (ol + or) / 2;
      return A.b <= B.t ? [[x, A.b], [x, B.t]] : [[x, A.t], [x, B.b]];
    }
    const ot = Math.max(A.t, B.t), ob = Math.min(A.b, B.b);
    const y = ob > ot ? (ot + ob) / 2 : (A.cy + B.cy) / 2;
    return A.r <= B.l ? [[A.r, y], [B.l, y]] : [[A.l, y], [B.r, y]];
  }
  function draw() {
    if (!archEl || !svg) return;
    const narrow = archEl.clientWidth < 640;
    archEl.classList.toggle('narrow', narrow);
    const R = {};
    ['sign', 'bot', 'app', 'api', 'db', 'fcm'].forEach(n => { R[n] = rectOf(n); });
    const edges = [
      straight(R.sign, R.app),
      straight(R.app, R.api),
      straight(R.api, R.db),
      straight(R.api, R.fcm),
      narrow
        ? [[R.fcm.cx, R.fcm.b], [R.fcm.cx, R.fcm.b + 14], [12, R.fcm.b + 14], [12, R.app.cy], [R.app.l, R.app.cy]]
        : [[R.fcm.l, R.fcm.cy], [R.app.cx, R.fcm.cy], [R.app.cx, R.app.b]],
      straight(R.bot, R.api)
    ];
    let out = '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--brand)"/></marker></defs>';
    edges.forEach((pts, i) => {
      const p = pts.map(q => q.slice());
      const last = p[p.length - 1], prev = p[p.length - 2];
      last[0] -= Math.sign(last[0] - prev[0]) * 5;
      last[1] -= Math.sign(last[1] - prev[1]) * 5;
      p[0][0] += Math.sign(p[1][0] - p[0][0]) * 2;
      p[0][1] += Math.sign(p[1][1] - p[0][1]) * 2;
      out += '<polyline points="' + p.map(q => q.join(',')).join(' ') + '" fill="none" stroke="var(--brand)" stroke-width="2" marker-end="url(#ah)"/>';
      let best = 0, bi = 0;
      for (let k = 0; k < pts.length - 1; k++) {
        const len = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
        if (len > best) { best = len; bi = k; }
      }
      const mx = (pts[bi][0] + pts[bi + 1][0]) / 2, my = (pts[bi][1] + pts[bi + 1][1]) / 2;
      out += '<circle cx="' + mx + '" cy="' + my + '" r="12" fill="var(--bg)" stroke="var(--brand)" stroke-width="2"/><text x="' + mx + '" y="' + (my + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="var(--brand)" font-family="system-ui,sans-serif">' + (i + 1) + '</text>';
    });
    svg.innerHTML = out;
  }
  if (archEl) {
    const archRO = new ResizeObserver(() => requestAnimationFrame(draw));
    archRO.observe(archEl);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  }

  // Contents: highlight the section on screen; hide the floating button while the contents list is visible
  const links = [...document.querySelectorAll('.toc a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href')));
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const i = secs.indexOf(e.target);
        links.forEach((a, k) => a.classList.toggle('on', k === i));
      }
    });
  }, { rootMargin: '0px 0px -70% 0px' });
  secs.forEach(s => s && spy.observe(s));
  const fab = document.querySelector('.fab');
  const toc = document.getElementById('toc');
  if (fab && toc) {
    const tocIO = new IntersectionObserver(entries => { fab.classList.toggle('away', entries[0].isIntersecting); });
    tocIO.observe(toc);
  }
}
