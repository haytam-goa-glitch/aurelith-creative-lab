/* Aurelith home page: services, project form, turning gems, the stone in the process section, hero dust. */
{
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (q, el = document) => [...el.querySelectorAll(q)];

/* Links such as #amethyst open that service. The menu on every page uses them. */
const gems = { citrine: 'n1', amethyst: 'n2', sapphire: 'n3', emerald: 'n4' };
const pick = () => { const id = gems[location.hash.slice(1)]; if (id) { document.getElementById(id).checked = true; document.getElementById('services').scrollIntoView(); } };
$$('[data-pick]').forEach(a => a.addEventListener('click', () => { document.getElementById(a.dataset.pick).checked = true; }));
addEventListener('hashchange', pick);
pick();

/* ===== Settings ================================================
   FORM_ENDPOINT: the studio's Formspree form. Enquiries are emailed
   to the inbox that owns it.
================================================================= */
const FORM_ENDPOINT = "https://formspree.io/f/mbgydqle";
const CONTACT_EMAIL = "camille@aurelithcreativelab.com";

document.querySelectorAll('.mail-link').forEach(a => { a.href = 'mailto:' + CONTACT_EMAIL; a.textContent = CONTACT_EMAIL; });

/* form */
const form = document.getElementById('project-form');
const statusEl = form.querySelector('.status');
const btn = form.querySelector('button[type=submit]');
const rules = {
  name: v => v.trim().length > 1,
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
  message: v => v.trim().length > 9
};
const check = el => {
  const ok = rules[el.name](el.value);
  el.closest('.field').classList.toggle('invalid', !ok);
  el.setAttribute('aria-invalid', String(!ok));
  return ok;
};
Object.keys(rules).forEach(n => {
  const el = form.elements[n];
  el.addEventListener('blur', () => { if (el.value) check(el); });
  el.addEventListener('input', () => { if (el.closest('.field').classList.contains('invalid')) check(el); });
});
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

form.addEventListener('submit', async e => {
  e.preventDefault();
  statusEl.className = 'status'; statusEl.textContent = '';
  if (form.elements._gotcha.value) return;
  const bad = Object.keys(rules).map(n => form.elements[n]).filter(el => !check(el));
  if (bad.length) { bad[0].focus(); return; }

  const fd = new FormData(form);
  const name = fd.get('name').trim();
  const data = {
    name, email: fd.get('email').trim(), company: fd.get('company').trim(),
    services: fd.getAll('services').join(', '), budget: fd.get('budget'), timeline: fd.get('timeline'),
    message: fd.get('message').trim(), inspired_by: fd.get('inspired_by') || '', _subject: 'New project enquiry from ' + name + (fd.get('inspired_by') ? ' (inspired by ' + fd.get('inspired_by') + ')' : '')
  };

  btn.disabled = true; btn.classList.add('sending'); btn.querySelector('.btn-text').textContent = 'Sending';
  try {
    const r = await fetch(FORM_ENDPOINT, {method:'POST', headers:{'Content-Type':'application/json', Accept:'application/json'}, body:JSON.stringify(data)});
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error((j.errors || []).map(x => x.message).join(' ') || 'The server answered ' + r.status + '.');
    }
    const body = document.getElementById('form-body');
    body.innerHTML = '<div class="sent" tabindex="-1"><img src="img/aurelith-symbol-light.svg" alt="" width="70" height="83"><h3>Thank you, ' + esc(name.split(' ')[0]) + '.</h3><p>Your project is with us. We\'ll reply to ' + esc(data.email) + ' soon.</p><button class="btn" type="button" id="again">Send another</button></div>';
    body.querySelector('.sent').focus();
    document.getElementById('again').addEventListener('click', () => location.reload());
  } catch (err) {
    statusEl.className = 'status err-box';
    statusEl.textContent = "We couldn't send that. " + (err.message && err.message !== 'Failed to fetch' ? err.message + ' ' : 'Check your connection. ') + 'Your message is still here, so you can try again or email ' + CONTACT_EMAIL + '.';
  } finally {
    if (btn.isConnected) { btn.disabled = false; btn.classList.remove('sending'); btn.querySelector('.btn-text').textContent = 'Send project'; }
  }
});

/* Enquiries that start on a case page carry the project name */
(() => {
  const names = {'aurelith':'Aurelith Creative Lab','heblat-nom9':'Heblat Studio & NOM9','gulai':'GulAi','crypto-scout':'Crypto Scout','couples-vault':'Couples Financial Vault','chikaverse':'ChikaVerse'};
  const from = new URLSearchParams(location.search).get('from');
  const note = document.getElementById('from-note');
  if (!note || !names[from]) return;
  document.getElementById('from-name').textContent = names[from];
  document.getElementById('inspired_by').value = names[from];
  note.hidden = false;
  document.getElementById('from-clear').addEventListener('click', () => {
    note.hidden = true; document.getElementById('inspired_by').value = '';
    history.replaceState(null, '', location.pathname + location.hash);
    document.getElementById('name').focus();
  });
})();

/* Rotating 3D gems: the video holds colour on top and transparency below, joined with WebGL.
   Returns a function that paints the current video frame on the canvas, or null without WebGL. */
const joined = (cv, v) => {
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const part = (t, c) => { const s = gl.createShader(t); gl.shaderSource(s, c); gl.compileShader(s); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, part(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x+1.,1.-a.y)*.5;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(p, part(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 u;uniform sampler2D t;void main(){vec2 c=vec2(u.x,u.y*.5);float a=texture2D(t,c+vec2(0.,.5)).g;gl_FragColor=vec4(min(texture2D(t,c).rgb,vec3(a)),a);}'));
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  return () => {
    if (cv.width !== v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight / 2; gl.viewport(0, 0, cv.width, cv.height); }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};
const spin = el => {
  const cv = document.createElement('canvas'), v = document.createElement('video'), paint = joined(cv, v);
  if (!paint) return () => {};
  v.muted = v.loop = v.playsInline = true;
  let on = false, seen = -1, queued = false;
  const draw = () => {
    queued = false;
    if (!on) return;
    if (v.readyState > 1 && v.currentTime !== seen) {
      seen = v.currentTime;
      try { paint(); } catch { on = false; v.pause(); cv.remove(); el.classList.remove('turning'); return; }
      if (!cv.parentNode) { el.append(cv); el.classList.add('turning'); }
    }
    next();
  };
  const next = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const ready = fetch(`img/gems/${el.dataset.spin}-spin.mp4`).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { v.src = URL.createObjectURL(b); });
  return show => { on = show; ready.then(() => { if (on) v.play().then(next, () => {}); else v.pause(); }, () => {}); };
};
if (!calm) {
  const gems = new Map();
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!gems.has(e.target)) { if (!e.isIntersecting) return; gems.set(e.target, spin(e.target)); }
    gems.get(e.target)(e.isIntersecting);
  }), { rootMargin: '150px' });
  $$('[data-spin]').forEach(el => seen.observe(el));
}

/* Case previews: load the loop when its picture comes near, play it only on screen. A click opens the case study. */
if (!calm && !navigator.connection?.saveData) {
  const icon = d => `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
  const stop = icon('M3 2h4v12H3zM9 2h4v12H9z'), play = icon('M4 2l10 6-10 6z');
  $$('[data-loop]').forEach(el => {
    let v, held = false;
    const build = () => {
      const a = document.createElement('a'), b = document.createElement('button');
      v = document.createElement('video');
      v.muted = v.loop = v.playsInline = true; v.src = el.dataset.loop;
      a.className = 'loop'; a.href = el.dataset.href; a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); a.append(v);
      b.className = 'hold'; b.type = 'button'; b.innerHTML = stop; b.setAttribute('aria-label', 'Pause the preview');
      b.addEventListener('click', () => {
        held = !held;
        if (held) v.pause(); else v.play().catch(() => {});
        b.innerHTML = held ? play : stop; b.setAttribute('aria-label', held ? 'Play the preview' : 'Pause the preview');
      });
      v.addEventListener('playing', () => el.classList.add('live'), { once: true });
      el.append(a, b);
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !v) build();
      if (!v || held) return;
      if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
    }, { rootMargin: '100px' }).observe(el);
  });
}

/* From raw stone to ready: a stone is dug up, measured, broken, cut and polished while the visitor scrolls.
   The section is N steps long and its stage stays in view. "at" runs from 0 to N. */
if (!calm) {
  const cut = document.getElementById('process');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const span = (v, a, b) => clamp((v - a) / (b - a));
  const io = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const out = t => 1 - (1 - t) ** 3;
  const stage = cut.querySelector('.cstage'), cv = cut.querySelector('.stone'), c = cv.getContext('2d');
  const says = [...cut.querySelectorAll('.says li')], rail = cut.querySelector('.rail'), N = says.length;
  const [raw, cracks, dull, gem] = Array.from({ length: 4 }, () => new Image());
  cut.classList.add('live');
  cut.style.setProperty('--steps', N);
  const tabs = says.map((li, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = li.querySelector('h3').textContent;
    b.addEventListener('click', () => { const r = cut.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (i + .86) / N * (r.height - stage.offsetHeight), behavior: 'smooth' }); });
    rail.append(b); return b;
  });

  /* Everything is drawn in the raw stone's own units, 600 by 725. The gem sits inside it. */
  const G = { x: 44, y: 22, w: 507, h: 700 };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  /* Break the stone into pieces: each piece is the area closest to one random point */
  const pts = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) pts.push([(x + .15 + rnd() * .7) * 120, (y + .15 + rnd() * .7) * 121]);
  const shards = pts.map((p, i) => {
    let poly = [[-10, -10], [610, -10], [610, 735], [-10, 735]];
    pts.forEach((q, j) => {
      if (i === j) return;
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = q[0] - p[0], ny = q[1] - p[1], side = v => (v[0] - mx) * nx + (v[1] - my) * ny, next = [];
      poly.forEach((a, k) => {
        const b = poly[(k + 1) % poly.length], sa = side(a), sb = side(b);
        if (sa <= 0) next.push(a);
        if (sa * sb < 0) { const t = sa / (sa - sb); next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      });
      poly = next;
    });
    const dx = p[0] - 300, dy = p[1] - 362, d = Math.hypot(dx, dy) || 1;
    return { poly, p, dx: dx / d, dy: dy / d, wait: .5 * p[1] / 725 + rnd() * .16, spin: (rnd() - .5) * 2.6, far: 260 + rnd() * 260 };
  });
  /* Facet lines traced on the finished gem, in its picture's units (600 by 829) */
  const V = [[375, 0], [482, 122], [597, 595], [553, 740], [500, 782], [275, 828], [78, 770], [5, 580], [165, 195], [375, 138], [335, 262], [165, 350], [188, 246], [335, 270], [282, 492], [440, 640]];
  const L = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0], [0, 9], [9, 10], [10, 11], [11, 12], [12, 9], [8, 12], [1, 9], [11, 7], [10, 14], [14, 7], [14, 6], [14, 15], [15, 2], [15, 5], [10, 15], [1, 15], [15, 4], [14, 5]];
  const dust = Array.from({ length: 70 }, () => ({ x: rnd(), y: rnd(), z: .4 + rnd() ** 2 * 1.6, a: rnd() * 6.3 }));
  const sparks = Array.from({ length: 46 }, () => ({ a: rnd() * 6.283, r: .5 + rnd() * .75, z: .6 + rnd() * 1.6, o: rnd() }));

  /* The finished gem turns at the end, on a layer of its own above the stone.
     TURN is the video's frame measured in gem sizes, from the gem's top left corner at the first frame. */
  const TURN = { x: -.0128, y: -.0104, w: 1.0273, h: 1.0382 };
  const layer = document.createElement('canvas'), film = document.createElement('video'), paintTurn = joined(layer, film);
  let turnOn = 0, painted = -1, box = '', asked = false, wanted = false, tried = false;
  layer.className = 'turn'; layer.setAttribute('aria-hidden', 'true'); cv.after(layer);
  film.muted = film.loop = film.playsInline = true; film.preload = 'auto';
  /* Low Power Mode refuses to start videos until the visitor taps */
  const start = () => { if (wanted && film.src && film.paused) { tried = true; film.play().catch(() => {}); } };
  for (const e of ['touchend', 'click']) addEventListener(e, start, { passive: true });
  const turnGem = (g, d, x, y, w, h) => {
    if (!paintTurn) return;
    if (g > .5 && !asked) { asked = true; fetch(`img/process/citrine-turn-60${small ? '-s' : ''}.mp4`).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { film.src = URL.createObjectURL(b); }).catch(() => {}); }
    const want = g > 5.02;
    /* Play without waiting for the video to be ready: iPhones load a video only once it is told to play */
    wanted = want;
    if (!want || !film.paused) tried = false; else if (!tried) start();
    if (want && film.readyState > 1 && film.currentTime !== painted) { painted = film.currentTime; try { paintTurn(); } catch { painted = -1; } }
    turnOn = clamp(turnOn + (want && painted >= 0 ? d : -d) / 260);
    if (!want && !turnOn && !film.paused) { film.pause(); film.currentTime = 0; painted = -1; }
    layer.style.opacity = turnOn;
    if (!turnOn) return;
    const size = `${w * TURN.w}px ${h * TURN.h}px`;
    if (size !== box) { box = size; [layer.style.width, layer.style.height] = size.split(' '); }
    layer.style.transform = `translate3d(${x + w * TURN.x}px,${y + h * TURN.y}px,0)`;
  };

  let W = 0, H = 0, k = 1, small = false, at = 0, now = 0, on = false, step = -1;
  const size = () => { k = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * k; cv.height = H * k; small = innerWidth <= 900; };
  const glow = (x, y, r, col, o) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${o})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); };

  /* Light rays are drawn once and then only turned */
  const rays = document.createElement('canvas');
  const drawRays = () => {
    const R = 700, q = rays.getContext('2d'); rays.width = rays.height = R * 2; q.translate(R, R); q.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) { const r = R * (.95 + .25 * Math.sin(i * 2.4)) / 1.2, w = .045 + .03 * Math.sin(i * 1.7), f = q.createRadialGradient(0, 0, R * .167, 0, 0, r); f.addColorStop(0, 'rgba(255,214,140,.05)'); f.addColorStop(1, 'rgba(255,214,140,0)'); q.fillStyle = f; q.rotate(Math.PI / 6); q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, r, -w, w); q.fill(); }
  };
  drawRays();

  const draw = (g, d) => {
    const t = now / 1000, up = io(span(g, -.25, .75)), scan = span(g, 1.05, 1.75), meas = span(g, 1, 1.15) * (1 - span(g, 1.95, 2.15)), brk = span(g, 2.05, 2.85), facet = span(g, 3.02, 3.75), fin = io(span(g, 4.05, 4.8)), show = out(span(g, 5.02, 5.55));
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
    const size = (small ? Math.min(H * .41, W * .92) : Math.min(H * .7, W * .46)) * (1 + .1 * show), s = size / 725, cx = W * (small ? .5 : .56), cy = H * (small ? .42 : .53);
    const lift = (1 - up) * 330 * s + Math.sin(t * .9) * 5 * up;

    /* light behind */
    glow(cx, cy, size * (.75 + .35 * show), '240,169,62', .07 + .1 * up + .1 * Math.sin(Math.PI * brk) + .12 * fin + .06 * show);
    if (show > 0) {
      c.save(); c.translate(cx, cy); c.rotate(t * .05); c.globalCompositeOperation = 'lighter';
      const r = size * 1.2 * show; c.globalAlpha = show; c.drawImage(rays, -r, -r, r * 2, r * 2);
      c.restore();
    }

    c.save(); c.translate(cx - 300 * s, cy - 362 * s + lift); c.scale(s, s);
    /* the gem inside, first dull and later polished */
    if (brk > 0) {
      c.globalAlpha = span(brk, 0, .2);
      if (fin < 1) c.drawImage(dull, G.x, G.y, G.w, G.h);
      if (fin > 0) {
        const edge = G.y + G.h * 1.35 - fin * G.h * 1.75;
        c.save(); c.beginPath(); c.moveTo(-60, edge + 130); c.lineTo(660, edge - 130); c.lineTo(660, 900); c.lineTo(-60, 900); c.clip();
        if (turnOn < 1) c.drawImage(gem, G.x, G.y, G.w, G.h);
        c.restore();
        if (fin < 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,226,170,.85)'; c.shadowColor = '#F0A93E'; c.shadowBlur = 30; c.lineWidth = 3; c.beginPath(); c.moveTo(20, edge + 102); c.lineTo(580, edge - 102); c.stroke(); c.restore(); }
      }
      c.globalAlpha = 1;
    }
    /* facet lines */
    const lines = 1 - span(g, 4.1, 4.75);
    if (facet > 0 && lines > 0) {
      const X = v => G.x + v[0] * G.w / 600, Y = v => G.y + v[1] * G.h / 829;
      c.save(); c.globalAlpha = lines; c.lineWidth = 2; c.strokeStyle = '#F3D7B0'; c.fillStyle = '#FFF1D6'; c.shadowColor = '#F0A93E'; c.shadowBlur = 12 * s * k;
      L.forEach(([a, b], i) => { const q = io(span(facet, i / L.length * .7, i / L.length * .7 + .3)); if (!q) return; const x = X(V[a]), y = Y(V[a]); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (X(V[b]) - x) * q, y + (Y(V[b]) - y) * q); c.stroke(); dot(x, y, 4.5); });
      c.restore();
    }
    /* the raw stone, whole and then in pieces */
    if (!brk) {
      c.drawImage(raw, 0, 0, 600, 725);
    } else if (brk < 1) {
      shards.forEach(h => {
        const q = span(brk, h.wait, h.wait + .34), e = out(q); if (q >= 1) return;
        c.save(); c.globalAlpha = 1 - q ** 2; c.translate(h.p[0] + h.dx * e * h.far, h.p[1] + h.dy * e * h.far * .8 + q * q * 260); c.rotate(h.spin * e); c.scale(1 - .3 * e, 1 - .3 * e); c.translate(-h.p[0], -h.p[1]);
        c.beginPath(); h.poly.forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); c.closePath();
        c.save(); c.clip(); c.drawImage(raw, 0, 0, 600, 725); c.restore();
        c.restore();
      });
    }
    if (brk < .5) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = (.12 + .12 * Math.sin(t * 1.7)) * up + .9 * span(g, 1.8, 2.1) * (1 - span(brk, .1, .5)); c.drawImage(cracks, 0, 0, 600, 725); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    c.restore();

    turnGem(g, d, cx + (G.x - 300) * s, cy + (G.y - 362) * s + lift, G.w * s, G.h * s);

    /* the ground the stone is lifted from */
    const ground = 1 - io(span(g, .55, 1.15));
    if (ground > 0) {
      const gy = cy + size * .3 + (1 - ground) * H * .4, w = size * 1.5;
      c.save(); c.globalAlpha = Math.min(1, ground * 1.5);
      const f = c.createLinearGradient(0, gy - 30, 0, gy + size * .55); f.addColorStop(0, '#2A2119'); f.addColorStop(.14, '#15120F'); f.addColorStop(1, '#0B0B0E');
      c.fillStyle = f; c.strokeStyle = 'rgba(240,190,110,.5)'; c.lineWidth = 1.2;
      const ridge = Array.from({ length: 81 }, (_, i) => { const u = i / 40 - 1; return [cx + u * w, gy + u * u * size * .24 + (Math.sin(i * 12.99) * .35 + Math.sin(i * 1.3) * .4 + Math.sin(i * .47)) * size * .013]; });
      c.beginPath(); ridge.forEach(v => c.lineTo(...v)); c.lineTo(cx + w, H + 200); c.lineTo(cx - w, H + 200); c.closePath(); c.fill();
      c.save(); c.clip(); glow(cx, gy, size * .5, '240,169,62', .2); c.restore();
      const e = c.createLinearGradient(cx - w * .6, 0, cx + w * .6, 0); e.addColorStop(0, 'rgba(240,180,90,0)'); e.addColorStop(.5, 'rgba(255,206,130,.75)'); e.addColorStop(1, 'rgba(240,180,90,0)');
      c.strokeStyle = e; c.beginPath(); ridge.forEach(v => c.lineTo(...v)); c.stroke(); c.restore();
    }

    /* measuring */
    if (meas > 0) {
      const l = cx - size * .47, r = cx + size * .47, top = cy - size * .53, bot = cy + size * .53, y = top + (bot - top) * io(scan);
      c.save(); c.globalAlpha = meas; c.strokeStyle = 'rgba(243,215,176,.4)'; c.lineWidth = 1; c.setLineDash([4, 6]);
      c.strokeRect(l, top, r - l, bot - top); c.beginPath(); c.arc(cx, cy, size * .47, -1.57, -1.57 + 6.283 * scan); c.stroke(); c.beginPath(); c.arc(cx, cy + size * .12, size * .28, 1.57, 1.57 + 6.283 * scan); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#F3D7B0'; for (const [x, z] of [[l, top], [r, top], [l, bot], [r, bot]]) c.fillRect(x - 3, z - 3, 6, 6);
      if (scan < 1) { const b = c.createLinearGradient(0, y - 70, 0, y); b.addColorStop(0, 'rgba(240,169,62,0)'); b.addColorStop(1, 'rgba(240,169,62,.22)'); c.fillStyle = b; c.fillRect(l, Math.max(top, y - 70), r - l, Math.min(70, y - top)); c.strokeStyle = '#FFE2AE'; c.shadowColor = '#F0A93E'; c.shadowBlur = 16; c.lineWidth = 2; c.beginPath(); c.moveTo(l - 12, y); c.lineTo(r + 12, y); c.stroke(); c.shadowBlur = 0; }
      c.font = `500 ${small ? 14 : 16}px Montserrat,sans-serif`; c.textBaseline = 'middle'; c.lineWidth = 1;
      [['Idea', .22, 1], ['Market', .5, -1], ['Resources', .8, 1]].forEach(([word, u, side]) => {
        const q = out(span(io(scan), u, u + .16)); if (!q) return;
        const ly = top + (bot - top) * u, x0 = cx + side * size * .14, wide = c.measureText(word).width + 28, edgeX = side > 0 ? Math.min(r + (small ? -wide * .5 : 18), W - wide - 8) : Math.max(l - (small ? -wide * .5 : 18), wide + 8);
        c.globalAlpha = meas * q; c.strokeStyle = '#F3D7B0'; c.fillStyle = '#F3D7B0'; dot(x0, ly, 4); c.beginPath(); c.moveTo(x0, ly); c.lineTo(edgeX, ly); c.stroke();
        c.fillStyle = 'rgba(20,18,24,.94)'; c.beginPath(); c.roundRect(side > 0 ? edgeX : edgeX - wide, ly - 17, wide, 34, 17); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(word, (side > 0 ? edgeX : edgeX - wide) + 14, ly + 1);
      });
      c.restore();
    }

    /* dust in the air, sparks at the end */
    c.fillStyle = '#FFE2B2';
    for (const d of dust) { const x = ((d.x + t * .004 * d.z) % 1) * W, y = ((d.y - t * .006 * d.z - at * .05 * d.z) % 1 + 1) % 1 * H; c.globalAlpha = (.2 + .16 * Math.sin(t + d.a)) * Math.min(1, d.z); dot(x, y, d.z); }
    if (show > 0) for (const p of sparks) { const u = (p.o + t * .07) % 1, r = size * (.35 + p.r * u * .7); c.globalAlpha = Math.sin(Math.PI * u) * .9 * show; dot(cx + Math.cos(p.a) * r, cy + Math.sin(p.a) * r * .9, p.z); }
    c.globalAlpha = 1;
  };

  const goal = () => { const r = cut.getBoundingClientRect(); return clamp(-r.top / (r.height - stage.offsetHeight)) * N; };
  const frame = ts => {
    if (!on) return;
    requestAnimationFrame(frame);
    if (!cv.clientWidth) return;
    const d = Math.min(60, ts - now); now = ts;
    at += (goal() - at) * (1 - Math.exp(-d / 110));
    const i = Math.min(N - 1, Math.floor(at + .02));
    if (i !== step) { step = i; says.forEach((li, j) => { li.classList.toggle('on', j === i); li.classList.toggle('past', j < i); }); tabs.forEach((b, j) => { b.className = j === i ? 'on' : j < i ? 'done' : ''; if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); }
    draw(at, d);
  };
  addEventListener('resize', size); size();
  const ready = () => { const was = on; on = seen; if (on && !was) { size(); at = goal(); requestAnimationFrame(frame); } if (!on) film.pause(); };
  let seen = false, loaded = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (loaded) ready(); }).observe(stage);
  new IntersectionObserver(([e], me) => {
    if (!e.isIntersecting) return;
    me.disconnect();
    [raw.src, cracks.src, dull.src, gem.src] = ['img/gems/obsidian.webp', 'img/process/cracks.webp', 'img/process/citrine-dull.webp', 'img/process/citrine.webp'];
    Promise.all([raw, cracks, dull, gem].map(i => i.decode())).then(() => { loaded = true; ready(); }, () => cut.classList.remove('live'));
  }, { rootMargin: '1600px' }).observe(stage);
}

/* Celestial dust drifting across the hero */
if (!calm) {
  const cv = document.querySelector('.dust'), c = cv.getContext('2d'), tint = ['255,226,178', '255,250,240', '255,240,215', '236,222,255'];
  const dots = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() ** 3 * 1.7, a: Math.random() * 6.3, c: tint[Math.random() * 4 | 0] }));
  let on = false, last = 0;
  const size = () => { const k = Math.min(devicePixelRatio, 1.5); cv.width = cv.clientWidth * k; cv.height = cv.clientHeight * k; };
  const tick = now => {
    if (!on) return;
    requestAnimationFrame(tick);
    if (now - last < 32) return;
    const d = Math.min(60, now - last) / 1000; last = now;
    c.clearRect(0, 0, cv.width, cv.height);
    for (const s of dots) {
      s.x = (s.x + d * .0045 * s.z) % 1; s.y = (s.y - d * .003 * s.z + 1) % 1; s.a += d * (.6 + s.z * .4);
      const r = s.z * cv.width / 1400, x = s.x * cv.width, y = s.y * cv.height, o = (.35 + .3 * Math.sin(s.a)) * Math.min(1, s.z);
      c.fillStyle = `rgba(${s.c},${o * .16})`; c.beginPath(); c.arc(x, y, r * 4.5, 0, 7); c.fill();
      c.fillStyle = `rgba(${s.c},${o})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
  };
  addEventListener('resize', size); size();
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(tick); }).observe(cv);
}
}
