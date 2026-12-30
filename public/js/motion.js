'use strict';
/* Beweging en terugkoppeling:
 *  - lijsten: rijen die bij een collega veranderen lichten even geel op; een rij die van status wisselt
 *    schuift naar zijn nieuwe plek en zijn kleur loopt over in de nieuwe statuskleur;
 *  - na een statuswissel (ook uw eigen) loopt de kleur van de rij over als u terugkomt in de lijst;
 *  - knoppen: indrukken, en een draaiend rondje zolang de server bezig is;
 *  - computer: even een werkopdracht aanwijzen toont eronder wat er gedaan wordt (werk, onderdelen, aantekeningen).
 * Geen beweging bij "minder beweging" op het apparaat en bij de thema's Windows 98 en VCDS; "Rustig" slaat het schuiven over. */
(function () {
  const root = document.documentElement;
  const reduced = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /^(w98|vcds)$/.test(root.dataset.theme || '');
  const calm = () => reduced() || root.dataset.fx === 'calm';
  const ST = /\bst-(open|wacht|klaar|gefactureerd)\b/;
  const stOf = (tr) => { const m = tr.className.match(ST); return m ? m[1] : ''; };
  const rows = (el) => [...el.querySelectorAll('tr[data-href]')];

  /* Kleur van oud naar nieuw laten overlopen (--st is een geregistreerde kleur, dus hij animeert). */
  function fadeStatus(tr, from, to) {
    if (reduced() || !from || from === to) return;
    // Eerst zonder overgang de oude kleur neerzetten, dan pas (volgend beeld) de nieuwe: die loopt dan over.
    tr.style.transition = 'none';
    tr.classList.replace('st-' + to, 'st-' + from);
    void getComputedStyle(tr).getPropertyValue('--st'); void tr.offsetWidth;
    tr.style.transition = '';
    requestAnimationFrame(() => requestAnimationFrame(() => tr.classList.replace('st-' + from, 'st-' + to)));
  }
  function glow(tr) {
    tr.classList.remove('row-glow'); void tr.offsetWidth; tr.classList.add('row-glow');
    clearTimeout(tr._glow); tr._glow = setTimeout(() => tr.classList.remove('row-glow'), 2800);
  }

  /* ---------- live bijwerken (live.js roept dit aan rond het vervangen) ---------- */
  const strip = (tr) => tr.outerHTML.replace(/\sclass="[^"]*"/g, '');
  window.adonisMotion = {
    before(box) {
      const snap = new Map();
      for (const tr of rows(box)) snap.set(tr.dataset.href, { top: tr.getBoundingClientRect().top, html: strip(tr), st: stOf(tr) });
      return snap;
    },
    /** Na het vervangen: true als het per rij is afgehandeld. */
    after(box, snap) {
      if (!snap || !snap.size) return false;
      const now = rows(box);
      if (!now.length) return false;
      const moved = [];
      for (const tr of now) {
        const old = snap.get(tr.dataset.href);
        if (!old) continue; // nieuw: krijgt de kleurveeg van live.js
        const st = stOf(tr);
        if (old.st !== st) fadeStatus(tr, old.st, st);
        if (old.html !== strip(tr) || old.st !== st) glow(tr);
        const dy = old.top - tr.getBoundingClientRect().top;
        if (Math.abs(dy) > 2) moved.push([tr, dy]);
      }
      if (!calm() && moved.length && moved.length <= 25) {
        for (const [tr, dy] of moved) {
          tr.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }
      remember(box, false);
      return true;
    },
  };

  /* ---------- status onthouden: kleur laten overlopen na een eigen wijziging ---------- */
  const KEY = 'adonis-rowst';
  function load() { try { return JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch { return {}; } }
  function save(map) {
    const keys = Object.keys(map);
    if (keys.length > 400) for (const k of keys.slice(0, keys.length - 400)) delete map[k];
    try { sessionStorage.setItem(KEY, JSON.stringify(map)); } catch { /* geen opslag */ }
  }
  function remember(box, animate) {
    const map = load();
    for (const tr of rows(box)) {
      const st = stOf(tr); if (!st) continue;
      const href = tr.dataset.href; const prev = map[href];
      if (animate && prev && prev !== st) { fadeStatus(tr, prev, st); glow(tr); }
      delete map[href]; map[href] = st; // achteraan = nieuwst
    }
    save(map);
  }
  remember(document, true);
  document.addEventListener('adonis:swapped', () => { remember(document, true); wave(document); });

  /* Statuskleuren golven zacht: elke rij een eigen moment in de golf (--i). Bij het openen van de pagina schuift de
   * kleur eerst van links naar binnen. Na live vervangen lopen nieuwe rijen in dezelfde maat verder (--ph). */
  function wave(scope) { rows(scope).forEach((tr, i) => { if (!tr.style.getPropertyValue('--i')) tr.style.setProperty('--i', String(i % 12)); }); }
  window.adonisMotion.retime = (box) => { box.style.setProperty('--ph', `-${Math.round(performance.now() % 9000)}ms`); wave(box); };
  wave(document);
  root.classList.add('st-intro');
  setTimeout(() => root.classList.remove('st-intro'), 2200);
  // Op de werkopdracht zelf: het statuslabel springt even op na een statuswissel.
  const badge = document.querySelector('.tb-title .status-badge');
  if (badge && /^\/werkopdracht\/\d+$/.test(location.pathname)) {
    const st = (badge.className.match(/status-(open|wacht|klaar|gefactureerd)/) || [])[1];
    const map = load(); const prev = map[location.pathname];
    if (st && prev && prev !== st && !reduced()) badge.classList.add('badge-pop');
    if (st) { delete map[location.pathname]; map[location.pathname] = st; save(map); }
  }

  /* ---------- knoppen: bezig ---------- */
  function busy(btn, on) {
    if (!btn) return;
    btn.classList.toggle('is-busy', on);
    if (on) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
    clearTimeout(btn._busy);
    if (on) btn._busy = setTimeout(() => busy(btn, false), 12000); // nooit eindeloos (bijv. een download)
  }
  window.adonisBusy = busy;
  document.addEventListener('submit', (e) => {
    const form = e.target; const btn = e.submitter;
    setTimeout(() => {
      if (e.defaultPrevented || !btn || !btn.matches('.btn') || form.method === 'dialog') return;
      if (form.matches('[data-no-busy]') || form.target === '_blank') return;
      btn._busyT = setTimeout(() => busy(btn, true), 150); // snelle pagina's: geen geflits
    }, 0);
  });
  window.addEventListener('pageshow', () => document.querySelectorAll('.is-busy').forEach((b) => busy(b, false)));

  /* ---------- voorbeeld bij aanwijzen (alleen computer met muis) ---------- */
  const fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine) return;
  const peek = document.createElement('div');
  peek.className = 'wo-peek no-print'; peek.hidden = true; peek.setAttribute('role', 'tooltip');
  document.body.append(peek);
  const cache = new Map(); let timer = null; let curRow = null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dmy = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('-') : '');
  function hide() { clearTimeout(timer); curRow = null; peek.hidden = true; peek.classList.remove('is-in'); }
  function render(r) {
    const list = (items, more, fmt) => items.length
      ? `<ul>${items.map((x) => `<li>${fmt(x)}</li>`).join('')}${more ? `<li class="wp-more">+ ${more} meer</li>` : ''}</ul>` : '';
    const werk = list(r.werk, r.werkMeer, esc);
    const delen = list(r.delen, r.delenMeer, (p) => `${p.aantal ? `<b>${esc(p.aantal)}×</b> ` : ''}${p.nr ? `<span class="wp-nr">${esc(p.nr)}</span> ` : ''}${esc(p.omschrijving)}`);
    const notes = list(r.notities, r.notitiesMeer, esc);
    const foot = [r.monteur && `Monteur: ${esc(r.monteur)}`, r.km && `${esc(r.km)} km`, r.documenten && `${r.documenten} document${r.documenten === 1 ? '' : 'en'}`,
      r.apkAfgemeld && 'APK afgemeld'].filter(Boolean).join(' · ');
    peek.innerHTML = `<div class="wp-head"><b>${esc(r.nummer)}</b> <span class="status-badge status-${esc(r.status)}">${esc(r.statusLabel)}</span>
      <span class="wp-who">${esc([r.kenteken, r.naam, r.auto].filter(Boolean).join(' · '))}</span>
      <span class="wp-date">${esc(dmy(r.datum))}${r.tijd ? ' ' + esc(r.tijd) : ''}</span></div>`
      + (r.klachten && r.klachten.length ? `<div class="wp-sec"><h4>Klachten en afspraken</h4>${list(r.klachten, 0, esc)}</div>` : '')
      + (werk ? `<div class="wp-sec"><h4>Werkzaamheden</h4>${werk}</div>` : '<p class="wp-empty">Nog geen werkzaamheden ingevuld.</p>')
      + (delen ? `<div class="wp-sec"><h4>Onderdelen</h4>${delen}</div>` : '')
      + (notes ? `<div class="wp-sec"><h4>Aantekeningen</h4>${notes}</div>` : '')
      + (foot ? `<div class="wp-foot">${foot}</div>` : '');
  }
  function place(tr) {
    const r = tr.getBoundingClientRect();
    const w = Math.min(560, Math.max(320, r.width - 40));
    peek.style.width = w + 'px';
    const left = Math.max(8, Math.min(r.left + 24, document.documentElement.clientWidth - w - 8));
    const h = peek.offsetHeight;
    const below = r.bottom + 6 + h <= innerHeight || r.top - 6 - h < 0;
    peek.classList.toggle('is-above', !below);
    peek.style.left = left + scrollX + 'px';
    peek.style.top = (below ? r.bottom + 4 : r.top - 4 - h) + scrollY + 'px';
  }
  async function show(tr) {
    const m = tr.dataset.href.match(/^\/werkopdracht\/(\d+)$/);
    if (!m) return;
    let hit = cache.get(m[1]);
    if (!hit || Date.now() - hit.t > 20000) {
      try {
        const res = await fetch(`/werkopdracht/${m[1]}/voorbeeld`, { credentials: 'same-origin' });
        if (!res.ok) return;
        hit = { t: Date.now(), r: await res.json() }; cache.set(m[1], hit);
      } catch { return; }
    }
    if (curRow !== tr) return;
    render(hit.r);
    peek.hidden = false; peek.classList.remove('is-in');
    place(tr);
    requestAnimationFrame(() => peek.classList.add('is-in'));
  }
  document.addEventListener('mouseover', (e) => {
    const tr = e.target.closest && e.target.closest('table.list tr[data-href^="/werkopdracht/"]');
    if (tr === curRow) return;
    hide();
    if (!tr || innerWidth <= 760) return;
    curRow = tr;
    timer = setTimeout(() => show(tr), 550);
  });
  root.addEventListener('mouseleave', hide);
  for (const ev of ['mousedown', 'keydown', 'wheel']) document.addEventListener(ev, hide, { passive: true, capture: true });
  window.addEventListener('blur', hide);
  document.addEventListener('adonis:swapped', () => { cache.clear(); hide(); });
})();
