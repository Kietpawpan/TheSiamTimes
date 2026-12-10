// LINE Fire-Alert Development Handbook: arrows of the system map, numbered to match the flow list
// Copy buttons, source files and contents highlighting come from fireChatHandbook.js, loaded first
{
  const archEl = document.getElementById('laArch');
  const svg = document.getElementById('laArchSvg');
  // [from, to, dashed]: the order is the numbering of the flow list next to the map
  const EDGES = [['trig', 'app'], ['feed', 'app'], ['sites', 'app'], ['app', 'line'], ['app', 'chat', true], ['hook', 'app', true]];

  function rectOf(n) {
    const a = archEl.getBoundingClientRect(), b = archEl.querySelector('[data-n="' + n + '"]').getBoundingClientRect();
    return { l: b.left - a.left, t: b.top - a.top, r: b.right - a.left, b: b.bottom - a.top };
  }
  // A straight line between two boxes that share some width (vertical line) or some height (horizontal line)
  function straight(A, B) {
    const ol = Math.max(A.l, B.l), or = Math.min(A.r, B.r);
    if (or - ol > 20) {
      const x = (ol + or) / 2;
      return A.b <= B.t ? [[x, A.b], [x, B.t]] : [[x, A.t], [x, B.b]];
    }
    const y = (Math.max(A.t, B.t) + Math.min(A.b, B.b)) / 2;
    return A.r <= B.l ? [[A.r, y], [B.l, y]] : [[A.l, y], [B.r, y]];
  }
  function draw() {
    if (!archEl || !svg) return;
    archEl.classList.toggle('narrow', archEl.clientWidth < 640);
    let out = '<defs><marker id="laah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--brand)"/></marker></defs>';
    EDGES.forEach(([from, to, dashed], i) => {
      const [p, q] = straight(rectOf(from), rectOf(to));
      const a = p.slice(), b = q.slice();
      // leave room for the arrowhead, and start just off the first box
      b[0] -= Math.sign(b[0] - a[0]) * 5; b[1] -= Math.sign(b[1] - a[1]) * 5;
      a[0] += Math.sign(q[0] - p[0]) * 2; a[1] += Math.sign(q[1] - p[1]) * 2;
      out += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="var(--brand)" stroke-width="2"' + (dashed ? ' stroke-dasharray="5 4"' : '') + ' marker-end="url(#laah)"/>';
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      out += '<circle cx="' + mx + '" cy="' + my + '" r="12" fill="var(--bg)" stroke="var(--brand)" stroke-width="2"/><text x="' + mx + '" y="' + (my + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="var(--brand)" font-family="system-ui,sans-serif">' + (i + 1) + '</text>';
    });
    svg.innerHTML = out;
  }
  if (archEl) {
    new ResizeObserver(() => requestAnimationFrame(draw)).observe(archEl);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  }
}
