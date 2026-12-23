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

/* Living gems: 25 ray-traced views of each 3D gem, 2.4 degrees apart. The gem turns towards the cursor,
   or with the scroll on touch screens, and its inner lights glow. */
(() => {
  const saving = navigator.connection && navigator.connection.saveData;
  if (!('IntersectionObserver' in window) || !window.createImageBitmap || saving || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const touch = !matchMedia('(hover: hover) and (pointer: fine)').matches;
  const GRID = 5, MID = 12, size = innerWidth <= 640 ? '-s' : '';
  const sheets = {};

  /* Slow device: gems stop moving on their own and only answer the cursor or the scroll */
  let calm = false, beat = 0, slow = 0;
  const pace = now => {
    const gap = now - beat;
    if (gap < 1) return;
    beat = now;
    if (gap < 400) slow = slow * .95 + Math.min(gap, 80) * .05;
    if (slow > 34) calm = true;
  };

  const sheet = (name, still) => sheets[name] || (sheets[name] = (async () => {
    const im = new Image();
    im.src = still.src.replace(/\.webp.*$/, `-turn${size}.avif`);
    await im.decode();
    const map = await createImageBitmap(im);
    return { map, glow: glowOf(map) };
  })());

  /* Glow, prepared once per gem: small copies of all views, only the bright inner lights kept, then softened.
     Each cell has room around the gem (150% by 130%), like the canvas it is drawn on. */
  const glowOf = map => {
    const w = map.width / GRID, h = map.height / GRID, W = Math.round(w * 1.5 / 8), H = Math.round(h * 1.3 / 8);
    const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
    cv.width = W * GRID; cv.height = H * GRID;
    c.imageSmoothingQuality = 'high';
    for (let k = 0; k < GRID * GRID; k++) {
      const x = k % GRID, y = k / GRID | 0;
      c.drawImage(map, x * w, y * h, w, h, (x + 1 / 6) * W, (y + .15 / 1.3) * H, W / 1.5, H / 1.3);
    }
    const px = c.getImageData(0, 0, cv.width, cv.height), d = px.data, n = d.length / 4, row = cv.width;
    let a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i += 4) {
      const v = Math.max(d[i], d[i + 1], d[i + 2]) / 255, m = Math.min(1, Math.max(0, (v - .5) / .5)) ** 1.4 * d[i + 3] / 255;
      a[i] = d[i] * m; a[i + 1] = d[i + 1] * m; a[i + 2] = d[i + 2] * m; a[i + 3] = 255 * m;
    }
    for (const step of [4, row * 4, 4, row * 4]) {
      for (let i = 0; i < n * 4; i++) b[i] = ((a[i - 2 * step] || 0) + (a[i - step] || 0) * 3 + a[i] * 4 + (a[i + step] || 0) * 3 + (a[i + 2 * step] || 0)) / 12;
      [a, b] = [b, a];
    }
    for (let i = 0; i < n * 4; i += 4) {
      const m = a[i + 3] || 1;
      d[i] = a[i] / m * 255; d[i + 1] = a[i + 1] / m * 255; d[i + 2] = a[i + 2] / m * 255; d[i + 3] = Math.min(255, a[i + 3] * 1.5);
    }
    c.putImageData(px, 0, 0);
    return cv;
  };

  const stone = (el, area, i) => {
    const still = el.querySelector('img'), cv = document.createElement('canvas'), c = cv.getContext('2d');
    const spin = (parseFloat(getComputedStyle(el).rotate) || 0) * Math.PI / 180;
    let map, halo, w, h, on = false, asked = false, raf = 0, last = 0, at = MID, glow = .3, aim = null, light = null, rest = 30, drawn = false;

    const view = (ctx, k, x, y, W, H) => ctx.drawImage(map, k % GRID * w, (k / GRID | 0) * h, w, h, x, y, W, H);
    const draw = now => {
      raf = on ? requestAnimationFrame(draw) : 0;
      pace(now);
      if (now - last < rest) return;
      const dt = Math.min(now - last, 80) / 1000; last = now;
      const sway = calm ? 0 : Math.sin(now / 1700 + i * 1.9), pulse = calm ? 0 : Math.sin(now / 900 + i * 2.3);
      let to = MID + sway * 3.5;
      if (aim !== null) to = MID + aim * 12;
      else if (touch) { const r = area.getBoundingClientRect(); to = MID + ((r.top + r.height / 2) / innerHeight * 2 - 1) * -9 + sway * 2.5; }
      to = Math.max(0, Math.min(24, to)) - at;
      const shine = (aim !== null ? .85 : .4 + .15 * pulse) - glow;
      /* Resting gems redraw slowly, or not at all once they are still */
      rest = aim !== null || Math.abs(to) > .5 ? 30 : 80;
      if (drawn && !light && Math.abs(to) < .03 && Math.abs(shine) < .01) return;
      drawn = !light;
      at += to * (1 - Math.exp(-dt * 6));
      glow += shine * (1 - Math.exp(-dt * 5));

      const x = w * .25, y = h * .15, k = Math.min(23, at | 0), mix = at - k;
      c.clearRect(0, 0, cv.width, cv.height);
      view(c, k, x, y, w, h);
      if (mix > .02) { c.globalAlpha = Math.min(1, mix); view(c, k + 1, x, y, w, h); c.globalAlpha = 1; }
      if (light) {
        const g = c.createRadialGradient(light.x, light.y, 0, light.x, light.y, w * .55);
        g.addColorStop(0, 'rgba(255,248,230,.34)'); g.addColorStop(.4, 'rgba(255,240,210,.12)'); g.addColorStop(1, 'rgba(255,240,210,0)');
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
      }
      c.globalCompositeOperation = 'lighter';
      const W = halo.width / GRID, H = halo.height / GRID;
      [[k, 1 - mix], [k + 1, mix]].forEach(([n, a]) => {
        c.globalAlpha = glow * Math.min(1, a);
        c.drawImage(halo, n % GRID * W, (n / GRID | 0) * H, W, H, 0, 0, cv.width, cv.height);
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    };
    const start = () => { if (map && on && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); } };

    new IntersectionObserver(async es => {
      on = es[es.length - 1].isIntersecting;
      if (!on) return;
      if (asked) return start();
      asked = true;
      try { ({ map, glow: halo } = await sheet(el.dataset.gem, still)); } catch (e) { return; }
      w = map.width / GRID; h = map.height / GRID;
      cv.width = w * 1.5; cv.height = h * 1.3;
      c.imageSmoothingQuality = 'high';
      view(c, MID, w * .25, h * .15, w, h);
      el.append(cv); el.classList.add('turning');
      start();
    }, { rootMargin: '200px' }).observe(el);

    return {
      follow(mx, e) {
        aim = mx;
        const r = el.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, q = w / el.offsetWidth;
        light = { x: cv.width / 2 + (dx * Math.cos(spin) + dy * Math.sin(spin)) * q, y: cv.height / 2 + (dy * Math.cos(spin) - dx * Math.sin(spin)) * q };
      },
      rest() { aim = light = null; }
    };
  };

  const begin = () => document.querySelectorAll('.svc,.banner').forEach((area, n) => {
    const els = [...area.querySelectorAll('[data-gem]')];
    if (!els.length) return;
    const stones = els.map((el, i) => stone(el, area, n + i)), box = area.querySelector('.cluster') || area;
    const set = (x, y) => { box.style.setProperty('--mx', x); box.style.setProperty('--my', y); };
    area.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = area.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1;
      area.classList.add('live');
      set(x.toFixed(3), ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
      stones.forEach(s => s.follow(x, e));
    });
    area.addEventListener('pointerleave', () => { area.classList.remove('live'); set(0, 0); stones.forEach(s => s.rest()); });
  });
  document.readyState === 'complete' ? begin() : addEventListener('load', begin);
})();
