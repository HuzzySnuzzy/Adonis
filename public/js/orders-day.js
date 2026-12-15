'use strict';
/* Werkopdrachten per dag: naar een datum springen, met de pijltjestoetsen (of vegen op de telefoon) naar de vorige/
 * volgende dag. De dag wordt op zijn plek vervangen en schuift opzij in de richting waarin u bladert. */
(function () {
  const root = document.documentElement;
  const still = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
    || /^(w98|vcds)$/.test(root.dataset.theme || '') || root.dataset.fx === 'calm';
  const box = () => document.getElementById('live-orders');
  const isDay = () => !!(box() && box().querySelector('.day-nav'));
  let busy = 0;

  async function swap(href, dir, push = true) {
    const el = box();
    if (!el || !window.fetch || !window.DOMParser) { location.href = href; return; }
    const my = ++busy;
    const anim = !still();
    try {
      const out = anim ? el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 32}px)` }],
        { duration: 120, easing: 'ease-in', fill: 'forwards' }) : null;
      const res = await fetch(href, { credentials: 'same-origin' });
      if (!res.ok || res.redirected) throw new Error('niet gelukt');
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      const fresh = doc.getElementById('live-orders');
      if (!fresh) throw new Error('geen dag');
      if (out) await out.finished.catch(() => {});
      if (my !== busy) return; // er is al verder gebladerd
      el.innerHTML = fresh.innerHTML;
      if (window.adonisMotion && window.adonisMotion.retime) window.adonisMotion.retime(el);
      if (out) out.cancel();
      document.title = doc.title;
      if (push) history.pushState({ adonisDag: 1 }, '', href);
      document.dispatchEvent(new Event('adonis:swapped'));
      const nav = el.querySelector('.day-nav');
      if (nav && nav.getBoundingClientRect().top < 0) nav.scrollIntoView({ block: 'start', behavior: anim ? 'smooth' : 'auto' });
      if (anim) el.animate([{ opacity: 0, transform: `translateX(${dir * 32}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
    } catch {
      window.adonisLeaving = true; location.href = href; // dan maar gewoon de pagina laden
    }
  }
  const go = (href, dir = 0) => { if (href) { if (isDay()) swap(href, dir); else { window.adonisLeaving = true; location.href = href; } } };
  if (isDay()) history.replaceState({ adonisDag: 1 }, '');
  window.addEventListener('popstate', (e) => { if (e.state && e.state.adonisDag && box()) swap(location.href, 0, false); });

  document.addEventListener('change', (e) => {
    const j = e.target.closest('[data-day-jump]');
    if (j && /^\d{4}-\d{2}-\d{2}$/.test(j.value)) go('/werkopdrachten?dag=' + j.value);
  });
  document.addEventListener('click', (e) => {
    // Op de datum klikken opent de kalenderkiezer (ook op de computer).
    const j = e.target.closest('[data-day-jump]');
    if (j && j.showPicker) { try { j.showPicker(); } catch { /* niet toegestaan: gewoon het veld */ } }
    const a = e.target.closest('.day-nav a[data-day-prev], .day-nav a[data-day-next], .day-nav a.day-today-link');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    go(a.getAttribute('href'), a.matches('[data-day-prev]') ? -1 : a.matches('[data-day-next]') ? 1 : 0);
  });
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (e.target.closest('input, textarea, select, [contenteditable], dialog')) return;
    if (e.key === 'ArrowLeft') { const a = document.querySelector('[data-day-prev]'); if (a) { e.preventDefault(); go(a.getAttribute('href'), -1); } }
    if (e.key === 'ArrowRight') { const a = document.querySelector('[data-day-next]'); if (a) { e.preventDefault(); go(a.getAttribute('href'), 1); } }
  });

  /* Vegen op de telefoon: naar links = volgende dag, naar rechts = vorige dag. */
  let t0 = null;
  document.addEventListener('touchstart', (e) => {
    t0 = null;
    if (!isDay() || e.touches.length !== 1 || !box().contains(e.target)) return;
    if (e.target.closest('input, textarea, select, button, .oa-pop, dialog')) return;
    for (let n = e.target; n && n !== box(); n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return;
    const p = e.touches[0];
    if (p.clientX < 24 || p.clientX > innerWidth - 24) return; // rand: terug-veeg van de telefoon zelf
    t0 = { x: p.clientX, y: p.clientY, t: Date.now() };
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!t0) return;
    const p = e.changedTouches[0]; const dx = p.clientX - t0.x; const dy = p.clientY - t0.y; const dt = Date.now() - t0.t;
    t0 = null;
    if (dt > 700 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
    const a = document.querySelector(dx < 0 ? '[data-day-next]' : '[data-day-prev]');
    if (a) go(a.getAttribute('href'), dx < 0 ? 1 : -1);
  }, { passive: true });
})();
