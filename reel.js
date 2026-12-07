/* ===== reel layout v1: work rail behaviour + client wall ===== */
(function () {
  const rail = document.getElementById('projects');
  if (!rail) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rtl = getComputedStyle(document.documentElement).direction === 'rtl';
  const cards = () => Array.from(rail.querySelectorAll('.project-card'));

  /* ---------- controls ---------- */
  const bar = document.createElement('div');
  bar.className = 'rail-bar';
  const prev = document.createElement('button');
  prev.type = 'button'; prev.className = 'rail-btn'; prev.setAttribute('aria-label', 'الأعمال السابقة'); prev.textContent = '‹';
  const next = document.createElement('button');
  next.type = 'button'; next.className = 'rail-btn'; next.setAttribute('aria-label', 'الأعمال التالية'); next.textContent = '›';
  const count = document.createElement('span');
  count.className = 'rail-count'; count.textContent = '01 / 01';
  const track = document.createElement('div');
  track.className = 'rail-track';
  const fill = document.createElement('div');
  fill.className = 'rail-fill';
  track.append(fill);
  bar.append(prev, count, track, next);
  rail.parentNode.insertBefore(bar, rail);

  rail.classList.add('rail');
  rail.setAttribute('role', 'region');
  rail.setAttribute('aria-label', 'أعمال مختارة، اسحب أفقيًا');
  rail.tabIndex = 0;

  const gapPx = () => parseFloat(getComputedStyle(rail).columnGap || getComputedStyle(rail).gap) || 0;
  const step = () => {
    const first = cards()[0];
    return first ? first.getBoundingClientRect().width + gapPx() : rail.clientWidth;
  };
  const maxScroll = () => Math.max(0, rail.scrollWidth - rail.clientWidth);
  const pos = () => (rtl ? -rail.scrollLeft : rail.scrollLeft);

  function update() {
    const list = cards();
    const n = list.length;
    const m = maxScroll();
    const p = m > 0 ? Math.min(1, Math.max(0, pos() / m)) : 0;
    const s = step();
    const idx = s > 0 && n ? Math.min(n, Math.round(pos() / s) + 1) : (n ? 1 : 0);
    count.textContent = String(idx).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
    const wPct = m > 0 ? Math.max(8, (rail.clientWidth / rail.scrollWidth) * 100) : 100;
    fill.style.width = wPct.toFixed(2) + '%';
    fill.style.transform = m > 0 ? 'translateX(' + (p * ((100 - wPct) / wPct) * 100).toFixed(2) + '%)' : 'none';
    prev.disabled = p <= 0.002;
    next.disabled = p >= 0.998;
  }

  function tilt() {
    if (reduce) return;
    const r = rail.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2;
    const half = r.width / 2;
    for (const c of cards()) {
      const b = c.getBoundingClientRect();
      const d = Math.max(-1.35, Math.min(1.35, (b.left + b.width / 2 - cx) / half));
      const ad = Math.min(1, Math.abs(d));
      c.style.setProperty('--ry', (d * 9).toFixed(2) + 'deg');
      c.style.setProperty('--sc', (1 - 0.045 * ad).toFixed(3));
      const v = c.querySelector('.project-visual');
      if (v) v.style.filter = ad > 0.02 ? 'brightness(' + (1 - 0.17 * ad).toFixed(3) + ')' : '';
    }
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { tilt(); update(); ticking = false; });
  }
  rail.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { tilt(); update(); });

  /* ---------- drag to scroll ---------- */
  let down = false, startX = 0, startScroll = 0, moved = 0, pid = null;
  rail.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    down = true; moved = 0; startX = e.clientX; startScroll = rail.scrollLeft; pid = e.pointerId;
    rail.classList.add('dragging');
  });
  rail.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    rail.scrollLeft = rtl ? startScroll + dx : startScroll - dx;
  });
  function endDrag() {
    if (!down) return;
    down = false;
    rail.classList.remove('dragging');
    if (moved > 6) rail.scrollTo({ left: Math.round(pos() / step()) * step() * (rtl ? -1 : 1), behavior: 'smooth' });
  }
  rail.addEventListener('pointerup', endDrag);
  rail.addEventListener('pointercancel', endDrag);
  rail.addEventListener('pointerleave', () => { if (down) endDrag(); });
  rail.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);

  /* ---------- arrows + keys ---------- */
  function nudge(dir) {
    const s = step();
    rail.scrollBy({ left: (rtl ? -1 : 1) * dir * s, behavior: 'smooth' });
  }
  next.addEventListener('click', () => nudge(1));
  prev.addEventListener('click', () => nudge(-1));
  rail.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { nudge(rtl ? -1 : 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { nudge(rtl ? 1 : -1); e.preventDefault(); }
  });

  /* ---------- keep it in sync with filtering / rendering ---------- */
  let first = true;
  new MutationObserver(() => {
    requestAnimationFrame(() => {
      if (!first) rail.scrollLeft = 0;
      first = false;
      tilt(); update();
    });
  }).observe(rail, { childList: true });

  /* ---------- client wall ---------- */
  const clients = [
    ['بن الكوربة', 'COFFEE'],
    ['بنون كلينك', 'BANOON CLINIC'],
    ['Avimira Clinics', 'HEALTH'],
    ['صيدلية د. محمد سيد', 'PHARMACY'],
    ['صيدليات فؤاد', 'PHARMACY'],
    ['د. محمود السيسي', 'DENTAL'],
    ['BB Plaza Café', 'CAFÉ'],
    ['زين الدمشقي', 'RESTAURANT'],
    ['حلواني لين', 'BAKERY'],
    ['مجلس جدي', 'LOUNGE'],
    ['سي السيد', 'RESTAURANT'],
    ['Fish & More', 'SEAFOOD'],
    ['إستاكوزا', 'SEAFOOD'],
    ['كشري مانجو', 'FOOD'],
    ['قشطوطة', 'DESSERT'],
    ['سُكّرة', 'DESSERT'],
    ['تنّور', 'FOOD'],
    ['لُقمة', 'FOOD'],
    ['مكسرات النصر', 'ELNASR'],
    ['MixCool', 'AC & COOLING'],
    ['Jaguar', 'AUTOMOTIVE'],
    ['Tropicana', 'JUICE'],
    ['First Cosmo Store', 'BEAUTY'],
    ['هوية علامة ملابس', 'FASHION BRAND'],
    ['أكاديمية اللغة الإنجليزية', 'EDUCATION'],
    ['فلاتر المياه', 'WATER FILTERS'],
    ['شركة عقارات', 'REAL ESTATE']
  ];

  function buildWall() {
    if (document.getElementById('clients')) return;
    const anchor = document.getElementById('motion') || document.getElementById('work');
    if (!anchor) return;
    const sec = document.createElement('section');
    sec.className = 'clients section-wrap';
    sec.id = 'clients';
    sec.setAttribute('aria-label', 'عملاء اشتغلت معاهم');
    const head = document.createElement('div');
    head.className = 'section-heading';
    const left = document.createElement('div');
    const eyebrow = document.createElement('p');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = 'SELECTED CLIENTS';
    const h2 = document.createElement('h2');
    h2.innerHTML = 'علامات <span>وثقت الشغل.</span>';
    left.append(eyebrow, h2);
    const note = document.createElement('p');
    note.textContent = 'مطاعم، عيادات، صيدليات، علامات تجارية وأكتر.';
    head.append(left, note);
    const wall = document.createElement('div');
    wall.className = 'logo-wall';
    for (const [name, tag] of clients) {
      const plate = document.createElement('div');
      plate.className = 'logo-plate';
      plate.append(document.createTextNode(name));
      const sm = document.createElement('small');
      sm.textContent = tag;
      plate.append(sm);
      wall.append(plate);
    }
    sec.append(head, wall);
    anchor.insertAdjacentElement('afterend', sec);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { buildWall(); tilt(); update(); });
  else { buildWall(); tilt(); update(); }
})();
