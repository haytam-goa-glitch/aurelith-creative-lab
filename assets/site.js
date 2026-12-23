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
