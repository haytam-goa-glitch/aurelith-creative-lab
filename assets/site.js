/* Aurelith: phone menu, section highlight, gem loops that rest off screen, lightbox. */
(() => {
  const nav = document.querySelector('.nav');
  const btn = nav && nav.querySelector('.menu-btn');
  if (btn) {
    const set = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.querySelector('span').textContent = open ? 'Close' : 'Menu'; };
    btn.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.querySelectorAll('ul a').forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); } });
    document.addEventListener('click', e => { if (nav.classList.contains('open') && !nav.contains(e.target)) set(false); });
  }

  /* Home only: highlight the section in view. A section runs until the next one starts. */
  if (document.getElementById('top') && nav) {
    const link = { top: '#top', services: '#services', work: 'work/', process: '#process', about: '#about', faq: null, contact: '#contact' };
    const stops = Object.keys(link).map(id => document.getElementById(id)).filter(Boolean);
    const links = [...nav.querySelectorAll('ul a')];
    let now, queued = false;
    const mark = () => {
      queued = false;
      const line = innerHeight * .4;
      const at = stops.filter(s => s.getBoundingClientRect().top <= line).pop() || stops[0];
      if (at === now) return;
      now = at;
      links.forEach(a => { const on = a.getAttribute('href') === link[at.id]; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); });
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(mark); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    mark();
  }

  /* Looping gems pause when off screen */
  if ('IntersectionObserver' in window) {
    const io2 = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('paused', !e.isIntersecting)));
    document.querySelectorAll('.cluster,.stones').forEach(el => io2.observe(el));
  }

  /* Lightbox for case study galleries */
  const d = document.getElementById('lb');
  if (d && d.showModal) {
    const im = d.querySelector('img'), cap = d.querySelector('p');
    let last = null;
    const close = () => {
      if (!d.open || d.classList.contains('closing')) return;
      d.classList.add('closing');
      setTimeout(() => { d.classList.remove('closing'); d.close(); if (last) last.focus(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
    };
    document.querySelectorAll('.gallery a').forEach(a => a.addEventListener('click', e => {
      e.preventDefault(); last = a;
      const alt = a.querySelector('img').alt; im.src = a.href; im.alt = alt; cap.textContent = alt; d.showModal();
    }));
    d.addEventListener('click', e => { if (e.target !== im) close(); });
    d.addEventListener('cancel', e => { e.preventDefault(); close(); });
  }
})();

/* Case pages: "Start a project" tells the form which project the visitor came from */
(() => {
  const m = location.pathname.match(/\/work\/([a-z0-9-]+)\/?$/);
  if (!m) return;
  document.querySelectorAll('a[href$="#contact"]').forEach(a => {
    a.href = a.getAttribute('href').replace('#contact', '?from=' + m[1] + '#contact');
  });
})();

/* Soft reveal on scroll. Only blocks below the fold wait; reduced motion and no-JS see everything at once. */
(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  /* Coming back to a page shows it as it was left */
  const visit = performance.getEntriesByType('navigation')[0];
  const back = visit && visit.type === 'back_forward';
  const items = [...document.querySelectorAll('.svc-head,.sec-title,.chapter,.banner,main .bento>*,.shell>.bento>*,.gallery>*,.next>*')]
    .filter(el => !back && el.getBoundingClientRect().top > innerHeight && !el.querySelector('form'));
  const done = e => { if (e.animationName === 'reveal') { e.target.classList.remove('rv', 'rv-in'); e.target.style.removeProperty('--rd'); e.target.removeEventListener('animationend', done); } };
  const io = new IntersectionObserver(entries => {
    let n = 0;
    entries.filter(e => e.isIntersecting).forEach(e => {
      const el = e.target;
      io.unobserve(el);
      el.style.setProperty('--rd', Math.min(n++, 4) * 80 + 'ms');
      el.addEventListener('animationend', done);
      el.classList.add('rv-in');
    });
    /* A fast jump can skip blocks: whatever is already above the screen just shows */
    document.querySelectorAll('.rv:not(.rv-in)').forEach(el => { if (el.getBoundingClientRect().bottom < 0) { io.unobserve(el); el.classList.remove('rv'); } });
  }, { rootMargin: '0px 0px -4% 0px' });
  items.forEach(el => { el.classList.add('rv'); io.observe(el); });

  /* Banner and form headlines shimmer once, when they come into view */
  const lit = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('lit'); lit.unobserve(e.target); } }), { threshold: .6 });
  document.querySelectorAll('h2.headline').forEach(h => lit.observe(h));
})();

/* Living gems: they lean towards the cursor and catch its light. On touch, light passes over each gem once. */
(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const touch = !matchMedia('(hover: hover) and (pointer: fine)').matches;
  const follow = (area, target, extra) => {
    const set = (x, y) => { target.style.setProperty('--mx', x); target.style.setProperty('--my', y); };
    area.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = area.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width * 2 - 1).toFixed(3), ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
      if (extra) extra(e);
    });
    area.addEventListener('pointerleave', () => { area.classList.remove('live'); set(0, 0); });
  };
  const near = v => Math.max(5, Math.min(95, v)).toFixed(1) + '%';

  /* The light is a copy of the gem's shape, added only when the card is on screen so gem images stay lazy */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const card = e.target, gem = card.querySelector('.gem'), shine = document.createElement('span');
    io.unobserve(card);
    shine.className = 'gem shine';
    shine.setAttribute('aria-hidden', 'true');
    shine.style.cssText = gem.style.cssText;
    shine.style.aspectRatio = gem.getAttribute('width') + '/' + gem.getAttribute('height');
    shine.style.setProperty('--gem', `url("${gem.src}")`);
    gem.after(shine);
    if (touch) shine.classList.add('glint');
    follow(card, card, ev => {
      const g = gem.getBoundingClientRect();
      card.classList.add('live');
      shine.style.setProperty('--lx', near((ev.clientX - g.left) / g.width * 100));
      shine.style.setProperty('--ly', near((ev.clientY - g.top) / g.height * 100));
    });
  }), { threshold: touch ? .6 : 0 });
  document.querySelectorAll('.svc').forEach(card => { if (card.querySelector('.gem')) io.observe(card); });
  document.querySelectorAll('.banner').forEach(b => { const c = b.querySelector('.cluster'); if (c) follow(b, c); });
})();
