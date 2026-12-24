/* Aurelith menu, on every page. */
{
const $$ = (q, el = document) => [...el.querySelectorAll(q)];

/* Menu: a thin gradient bar slides under the section in view, or the link being hovered */
const nav = document.querySelector('.nav nav'), bar = nav.querySelector('.bar'), links = $$('.it>a', nav);
let current = null;
const move = a => {
  if (!a) { bar.style.opacity = 0; return; }
  const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
  bar.style.left = r.left - n.left + 18 + 'px'; bar.style.width = r.width - 36 + 'px'; bar.style.opacity = 1;
};
const stops = [['nom9', 'work'], ['services', 'services'], ['process', 'process'], ['studio', 'studio'], ['contact', null]].map(([id, s]) => [document.getElementById(id), s]).filter(([el]) => el);
const page = links.find(a => a.hasAttribute('aria-current'));
const spy = () => {
  if (page) { current = page; if (!nav.matches(':hover')) move(page); return; }
  const at = stops.filter(([el]) => el.getBoundingClientRect().top < innerHeight * .45).pop();
  current = at && at[1] ? links.find(a => a.dataset.s === at[1]) : null;
  links.forEach(a => a.classList.toggle('on', a === current));
  if (!nav.matches(':hover')) move(current);
};
let queued = false;
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; spy(); }); } }, { passive: true });
addEventListener('resize', spy);
links.forEach(a => a.parentNode.addEventListener('pointerenter', () => move(a)));
nav.addEventListener('pointerleave', () => move(current));
document.fonts.ready.then(spy);
const menu = document.querySelector('.menu');
$$('a', menu).forEach(a => a.addEventListener('click', () => { menu.open = false; }));
addEventListener('click', e => { if (!menu.contains(e.target)) menu.open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
}
