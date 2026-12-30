// หน้าอ่านตัวอย่าง: ขนาดตัวอักษร โหมดมืด (จำค่าร่วมกับหน้า samkok/) และแท็บที่กำลังอ่าน
(() => {
  const root = document.documentElement, $ = id => document.getElementById(id);
  const load = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let size = +load('sk-fs') || 19;
  const setSize = v => { size = Math.min(30, Math.max(15, v)); root.style.setProperty('--fs', size + 'px'); };
  const setTheme = v => { root.dataset.t = v; };
  setSize(size);
  setTheme(load('sk-t') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  $('smaller').onclick = () => { setSize(size - 1); save('sk-fs', size); };
  $('larger').onclick = () => { setSize(size + 1); save('sk-fs', size); };
  $('theme').onclick = () => { setTheme(root.dataset.t === 'dark' ? 'light' : 'dark'); save('sk-t', root.dataset.t); };

  const tabs = [...document.querySelectorAll('.tools nav a')], parts = tabs.map(a => $(a.hash.slice(1)));
  let wait = false;
  const mark = () => {
    wait = false;
    let at = 0;
    parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .35) at = i; });
    tabs.forEach((a, i) => i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', () => { if (!wait) { wait = true; requestAnimationFrame(mark); } }, { passive: true });
  addEventListener('resize', mark);
  mark();
})();
