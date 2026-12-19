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

  /* Home only: highlight the section in view */
  const links = nav ? [...nav.querySelectorAll('ul a[href^="#"]')] : [];
  const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (secs.length > 1 && 'IntersectionObserver' in window) {
    const mark = id => links.forEach(a => { const on = a.getAttribute('href') === '#' + id; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); });
    const io = new IntersectionObserver(es => {
      const vis = es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) mark(vis.target.id);
    }, { rootMargin: '-35% 0px -55% 0px' });
    secs.forEach(s => io.observe(s));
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
