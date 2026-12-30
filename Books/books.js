// ร้าน Books: ค้นหาหนังสือ และเลือกโซน (หน้าหนังสือใช้ช่องค้นหาเดียวกัน แล้วส่ง ?q= มาที่หน้าร้าน)
(() => {
  const input = document.querySelector('.search input');
  if (!document.body.classList.contains('store')) return;
  const zones = [...document.querySelectorAll('.zone')], tabs = [...document.querySelectorAll('.zones [data-zone]')];
  const found = document.querySelector('.found'), feature = document.querySelector('.feature');
  const other = document.querySelector('.lang'), page = other.getAttribute('href');
  const say = document.documentElement.lang === 'th'
    ? { all: 'ดูหนังสือทั้งหมด', found: (n, q) => n ? `พบ ${n} เล่มที่ตรงกับ “${q}” ` : `ไม่พบหนังสือที่ตรงกับ “${q}” ` }
    : { all: 'See all books', found: (n, q) => n ? `${n} ${n === 1 ? 'book matches' : 'books match'} “${q}”. ` : `No books match “${q}”. ` };
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const books = [...document.querySelectorAll('.book')].map(el => ({ el, words: plain(el.dataset.words + ' ' + el.textContent) }));

  const show = () => {
    const q = plain(input.value), zone = zones.some(z => '#' + z.id === location.hash) ? location.hash.slice(1) : 'all';
    let n = 0;
    for (const b of books) {
      const hit = q.split(' ').every(w => b.words.includes(w));
      b.el.hidden = !hit;
      if (hit) n++;
    }
    for (const z of zones) z.hidden = q ? !z.querySelector('.book:not([hidden])') : zone !== 'all' && z.id !== zone;
    for (const t of tabs) (t.dataset.zone === (q ? 'all' : zone)) ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current');
    feature.hidden = !!q || zone !== 'all';
    found.hidden = !q;
    other.href = page + (q ? '?q=' + encodeURIComponent(input.value.trim()) : zone === 'all' ? '' : '#' + zone); // สลับภาษาแล้วยังอยู่ที่เดิม
    if (!q) return;
    found.textContent = say.found(n, input.value.trim());
    const all = Object.assign(document.createElement('a'), { href: '#all', textContent: say.all });
    found.append(all);
  };
  const clear = () => { input.value = ''; history.replaceState(null, '', location.pathname + location.hash); show(); };

  input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input', show);
  input.form.addEventListener('submit', e => { e.preventDefault(); show(); scrollTo(0, 0); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip')) return;
    e.preventDefault();
    history.pushState(null, '', location.pathname + a.getAttribute('href'));
    clear();
    scrollTo(0, 0);
  });
  addEventListener('popstate', show);
  addEventListener('hashchange', show);
  show();
})();
