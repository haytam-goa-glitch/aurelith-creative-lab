/* Aurelith home page: services, project form, turning gems, process animation, hero dust. */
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
const CONTACT_EMAIL = "aurelithcreativel@gmail.com";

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

/* Rotating 3D gems: the video holds colour on top and transparency below, joined with WebGL */
const spin = el => {
  const still = el.querySelector('img'), cv = document.createElement('canvas'), v = document.createElement('video');
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return () => {};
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
  v.muted = v.loop = v.playsInline = true;
  let on = false, seen = -1, queued = false;
  const draw = () => {
    queued = false;
    if (!on) return;
    if (v.readyState > 1 && v.currentTime !== seen) {
      seen = v.currentTime;
      if (cv.width !== v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight / 2; gl.viewport(0, 0, cv.width, cv.height); }
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); } catch { on = false; v.pause(); cv.remove(); el.classList.remove('turning'); return; }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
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

/* From raw stone to ready: the six points light one after another, gathering speed and then slowing to a stop */
if (!calm) {
  const proc = document.getElementById('process'), ol = proc.querySelector('ol'), steps = $$('li', ol), LAST = 4200;
  let start = 0, frame = 0, running = false;
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const paint = ms => {
    const p = ease(Math.min(1, ms / LAST));
    ol.style.setProperty('--p', p);
    steps.forEach((li, i) => li.classList.toggle('lit', ms > 0 && p >= i / 6 - .002));
    return ms < LAST;
  };
  const tick = now => { start = start || now; frame = paint(now - start + 1) ? requestAnimationFrame(tick) : 0; };
  proc.classList.add('wait'); paint(0);
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) { cancelAnimationFrame(frame); running = false; paint(0); }
    else if (!running && e.intersectionRatio > .8) { running = true; start = 0; frame = requestAnimationFrame(tick); }
  }, { threshold: [0, .8, 1] }).observe(ol);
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
