/* Linked pages: the picture on a project card grows into that project's case study, and shrinks back.
   Loaded in the head without defer, because "pagereveal" fires before the first paint.
   Browsers without page transitions, and reduced motion, just open the page as usual. */
(() => {
  if (!('onpagereveal' in window)) return;
  const slug = url => (new URL(url, location.href).pathname.match(/\/work\/([a-z0-9-]+)\/?$/) || [])[1];
  const seen = el => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight ? el : null; };
  const picture = to => {
    const shot = to && document.querySelector(`[data-case="${to}"]`);
    if (shot) return shot;
    const card = to && [...document.querySelectorAll('a.proj,a.sel,.next a.card')].find(a => slug(a.href) === to);
    return card ? card.querySelector('.shot') || card.querySelector('img') : null;
  };
  const hero = () => document.querySelector('.p-hero');
  const name = (el, done) => { el.style.viewTransitionName = 'stone'; done.finally(() => { el.style.viewTransitionName = ''; }); };

  addEventListener('pageswap', e => {
    if (!e.viewTransition || !e.activation || !e.activation.entry.url) return;
    const el = seen(picture(slug(e.activation.entry.url))) || seen(hero());
    if (el) name(el, e.viewTransition.finished);
  });
  addEventListener('pagereveal', e => {
    const from = window.navigation && navigation.activation && navigation.activation.from;
    if (!e.viewTransition || !from || !from.url) return;
    const back = seen(picture(slug(from.url))), el = back || seen(hero());
    if (!el) return;
    /* The picture is the entrance, so the page's own entrance stays quiet */
    document.documentElement.classList.add('linked');
    name(el, e.viewTransition.finished);
  });
})();
