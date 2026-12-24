/* Aurelith glass: panes that lie on a picture bend it near their edges, with a slight colour fringe.
   Each pane is drawn once, and again when its size changes, so scrolling costs nothing. */
(() => {
  const SETTINGS = { edge: 30, bend: 62, fringe: .1, blur: 15, text: { form: .29, other: .5 } };
  /* edge: width of the bent band in px, bend: how far it pulls, fringe: colour split,
     blur: softness of the middle,
     text: how bright the picture stays under words (the rim keeps its full light) */
  const pictures = {};
  const load = url => pictures[url] || (pictures[url] = (async () => { const im = new Image(); im.src = url; await im.decode(); return im; })());

  /* The piece of the section's picture that sits behind the pane, at 1/q of its size: small copies are soft copies */
  const behind = (im, box, r, b, q) => {
    const st = getComputedStyle(box), last = s => s.split(',').pop().trim();
    const [px, py] = last(st.backgroundPosition).split(' ').map(v => parseFloat(v) / 100);
    const k = Math.max(b.width / im.naturalWidth, b.height / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
    cv.width = Math.max(2, Math.ceil(r.width / q)); cv.height = Math.max(2, Math.ceil(r.height / q));
    c.imageSmoothingQuality = 'high';
    c.drawImage(im, ((b.width - w) * px - (r.left - b.left)) / q, ((b.height - h) * py - (r.top - b.top)) / q, w / q, h / q);
    return { d: c.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height, q };
  };
  const smooth = s => {
    const n = s.d.length, row = s.w * 4;
    let a = Float32Array.from(s.d), b = new Float32Array(n);
    for (let pass = 0; pass < 4; pass++) {
      for (let y = 0; y < s.h; y++) for (let x = 0; x < row; x++) { const i = y * row + x; b[i] = ((x > 3 ? a[i - 4] : a[i]) + a[i] * 2 + (x < row - 4 ? a[i + 4] : a[i])) / 4; }
      for (let y = 0; y < s.h; y++) for (let x = 0; x < row; x++) { const i = y * row + x; a[i] = ((y ? b[i - row] : b[i]) + b[i] * 2 + (y < s.h - 1 ? b[i + row] : b[i])) / 4; }
    }
    return { ...s, d: a };
  };
  const at = (s, x, y, ch) => {
    x = Math.min(s.w - 1.001, Math.max(0, x / s.q - .5)); y = Math.min(s.h - 1.001, Math.max(0, y / s.q - .5));
    const i = x | 0, j = y | 0, u = x - i, v = y - j, o = (j * s.w + i) * 4 + ch, n = s.w * 4, d = s.d;
    return (d[o] * (1 - u) + d[o + 4] * u) * (1 - v) + (d[o + n] * (1 - u) + d[o + n + 4] * u) * v;
  };

  const draw = async el => {
    const box = el.closest('.box'), url = box && [...getComputedStyle(box).backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)].pop();
    if (!url) return;
    let im; try { im = await load(url[1]); } catch { return; }
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
    if (!W || !H) return;
    const dim = SETTINGS.text[el.localName] || SETTINGS.text.other, soft = smooth(behind(im, box, r, b, SETTINGS.blur)), clear = smooth(behind(im, box, r, b, 4));
    let cv = el.querySelector(':scope>canvas.bend');
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'bend'; cv.setAttribute('aria-hidden', 'true'); }
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), out = c.createImageData(W, H), o = out.data;
    const R = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, W / 2, H / 2), E = Math.min(SETTINGS.edge, H / 2.4), bend = SETTINGS.bend * E / SETTINGS.edge;
    for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p += 4) {
      /* Distance to the rounded edge, and the direction that leads to it */
      const cx = x + .5 - W / 2, cy = y + .5 - H / 2, qx = Math.abs(cx) - W / 2 + R, qy = Math.abs(cy) - H / 2 + R;
      let nx = 0, ny = 0, dist;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); dist = R - l; nx = qx / l; ny = qy / l; }
      else if (qx > qy) { dist = R - qx; nx = 1; } else { dist = R - qy; ny = 1; }
      const t = Math.max(0, 1 - Math.max(0, dist) / E), pull = t * t * bend, mix = Math.min(1, t * 1.5), tone = dim + (1.1 - dim) * t * t;
      if (cx < 0) nx = -nx; if (cy < 0) ny = -ny;
      for (let ch = 0; ch < 3; ch++) {
        const m = pull * (1 + (ch - 1) * SETTINGS.fringe), sx = x - nx * m, sy = y - ny * m;
        let v = at(soft, sx, sy, ch);
        if (mix) v = v * (1 - mix) + at(clear, sx, sy, ch) * mix;
        o[p + ch] = v * tone + 9;
      }
      o[p + 3] = 255;
    }
    c.putImageData(out, 0, 0);
    if (!cv.parentNode) el.prepend(cv);
    el.classList.add('lens');
  };

  const panes = [...document.querySelectorAll('.proof,.strip,.way,#project-form')], wait = new Map();
  const size = new ResizeObserver(es => es.forEach(({ target }) => {
    clearTimeout(wait.get(target)); wait.set(target, setTimeout(() => draw(target), target.classList.contains('lens') ? 140 : 0));
  }));
  const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); size.observe(e.target); } }), { rootMargin: '600px' });
  panes.forEach(el => near.observe(el));
})();
