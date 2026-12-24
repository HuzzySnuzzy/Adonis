'use strict';
/*
 * Schrijven in blauw, rood of zwart, zoals op een papieren werkopdracht. Kies de pen bovenaan; wat u daarna typt krijgt
 * die kleur, ook midden in een regel: per letter, dus blauw en rood kunnen in hetzelfde vak staan. Tekst selecteren en
 * dan een pen kiezen kleurt alleen dat stuk.
 *
 * Opslag: het verborgen veld d[inkt], per vak "naam:b12r5z3" (12 letters blauw, 5 rood, 3 zwart; de rest is blauw).
 * Het gaat mee met automatisch opslaan en live bewerken. d[inkt_rood] is de oude opslag (hele vakken in het rood);
 * die blijft werken tot er in zo'n vak iets verandert.
 *
 * Tonen: een vak in één kleur krijgt gewoon die tekstkleur. Een invulvak kan zelf geen twee kleuren tonen; dan ligt er
 * precies over de (doorzichtig gemaakte) tekst een laagje met dezelfde tekst in de juiste kleuren.
 */
(function () {
  const form = document.getElementById('orderForm');
  const store = form && form.querySelector('[data-ink]');
  const legacy = form && form.querySelector('[data-ink-red]');
  if (!store || !legacy) return;
  const pick = document.querySelector('.pen-pick');
  const KEY = 'adonis-pen';
  const CODE = { blauw: 'b', rood: 'r', zwart: 'z' };
  let pen = 'blauw';
  try { if (CODE[localStorage.getItem(KEY)]) pen = localStorage.getItem(KEY); } catch { /* geen opslag */ }

  const writable = (el) => el && el.name && /^d\[/.test(el.name) && el !== store && el !== legacy && !el.classList.contains('wom-plate-in')
    && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['hidden', 'checkbox', 'radio', 'file', 'date'].includes(el.type)));

  /* ---------- opslag ---------- */
  const decode = (runs) => { let s = ''; for (const m of String(runs || '').matchAll(/([brz])(\d{1,4})/g)) s += m[1].repeat(Number(m[2])); return s; };
  const encode = (s) => s.replace(/b+$/, '').replace(/(.)\1*/g, (r, c) => c + r.length);
  let map = new Map(); let old = new Set(); let seen = null;
  const mine = new Map(); // net zelf gekleurd: vak -> { code, text, at }
  function load() {
    const key = store.value + '\n' + legacy.value;
    if (key === seen) return false;
    seen = key;
    map = new Map(store.value.split(/\s+/).filter(Boolean).map((e) => { const i = e.lastIndexOf(':'); return [e.slice(0, i), e.slice(i + 1)]; }));
    old = new Set(legacy.value.split(/\s+/).filter(Boolean));
    return true;
  }
  /** Kleur per letter van dit vak, even lang als de tekst. */
  function colours(el, length = el.value.length) {
    const s = map.has(el.name) ? decode(map.get(el.name)) : old.has(el.name) ? 'r'.repeat(length) : '';
    return s.slice(0, length).padEnd(length, 'b');
  }
  function put(el, s) {
    load();
    const code = encode(s);
    if ((map.get(el.name) || '') === code && !old.has(el.name)) return;
    if (code) map.set(el.name, code); else map.delete(el.name);
    mine.set(el.name, { code, text: el.value, at: Date.now() });
    const wasOld = old.delete(el.name);
    store.value = [...map].map(([n, r]) => `${n}:${r}`).join(' ');
    if (wasOld) legacy.value = [...old].join(' ');
    seen = store.value + '\n' + legacy.value;
    store.dispatchEvent(new Event('input', { bubbles: true })); // automatisch opslaan
    if (wasOld) legacy.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /* Alle kleuren staan in één veld. Schrijven twee collega's tegelijk in kleur, dan wint de laatste; wie net iets
   * kleurde en dat kwijt is, zet het er weer bij. */
  function restoreMine() {
    for (const [name, m] of mine) {
      if (Date.now() - m.at > 20000) { mine.delete(name); continue; }
      const el = form.elements[name];
      if (el && el.value === m.text && (map.get(name) || '') !== m.code) { const at = m.at; put(el, decode(m.code)); if (mine.has(name)) mine.get(name).at = at; }
    }
  }

  /* ---------- tonen ---------- */
  const layers = new Map(); // vak -> laagje
  const COPY = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'wordSpacing', 'textTransform', 'textIndent', 'textAlign',
    'lineHeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'tabSize'];
  function drop(el) { const l = layers.get(el); if (l) { l.remove(); layers.delete(el); } }
  function place(el, l) {
    const box = l.parentElement;
    const cs = getComputedStyle(el);
    for (const p of COPY) l.style[p] = cs[p];
    const area = el.tagName === 'TEXTAREA';
    // Ten opzichte van het vakje eromheen, vanaf alle kanten: zo klopt het ook als het papier een andere breedte heeft.
    // (Niet met clientLeft/clientWidth van het vak: die tellen bij een invulvak de binnenruimte anders.)
    const [bl, bt, br, bb] = ['Left', 'Top', 'Right', 'Bottom'].map((k) => parseFloat(cs[`border${k}Width`]) || 0);
    const bar = area ? Math.max(0, el.offsetWidth - el.clientWidth - bl - br) : 0; // schuifbalk
    // Exacte plek (offsetLeft rondt af, dan verspringt de tekst een fractie), teruggerekend als de pagina is ingezoomd.
    const e = el.getBoundingClientRect(); const o = box.getBoundingClientRect();
    let z = el.offsetWidth ? e.width / el.offsetWidth : 1; if (Math.abs(z - 1) < 0.02) z = 1;
    const x = (e.left - o.left) / z - box.clientLeft; const y = (e.top - o.top) / z - box.clientTop;
    const px = (n) => Math.round(n * 1000) / 1000 + 'px';
    l.style.left = px(x + bl);
    l.style.top = px(y + bt);
    l.style.right = px((o.right - e.right) / z - (box.offsetWidth - box.clientWidth - box.clientLeft) + br + bar);
    l.style.bottom = px((o.bottom - e.bottom) / z - (box.offsetHeight - box.clientHeight - box.clientTop) + bb);
    l.classList.toggle('is-area', area);
    const t = l.firstChild;
    if (!area) {
      const over = el.scrollWidth > el.clientWidth + 1;
      l.style.justifyContent = over ? 'flex-start' : cs.textAlign === 'center' ? 'center' : cs.textAlign === 'right' || cs.textAlign === 'end' ? 'flex-end' : 'flex-start';
    }
    t.style.transform = el.scrollLeft || el.scrollTop ? `translate(${-el.scrollLeft}px, ${-el.scrollTop}px)` : '';
  }
  function paint(el) {
    const s = colours(el);
    // Spaties hebben geen zichtbare kleur: die tellen niet mee voor "één kleur".
    const used = new Set([...s].filter((c, i) => el.value[i].trim()));
    const mixed = used.size > 1;
    const one = mixed ? '' : [...used][0] || '';
    el.classList.toggle('ink-red', one === 'r');
    el.classList.toggle('ink-black', one === 'z');
    el.classList.toggle('ink-mixed', mixed);
    if (!mixed) { drop(el); return; }
    let l = layers.get(el);
    if (!l || l.parentElement !== el.parentElement) {
      drop(el);
      const box = el.parentElement;
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      l = document.createElement('span'); l.className = 'ink-layer'; l.setAttribute('aria-hidden', 'true');
      l.append(document.createElement('span'));
      box.append(l); layers.set(el, l);
    }
    const t = l.firstChild; t.textContent = '';
    for (let i = 0; i < s.length;) {
      let j = i; while (j < s.length && s[j] === s[i]) j++;
      const run = document.createElement('span'); run.className = 'i-' + s[i]; run.textContent = el.value.slice(i, j); t.append(run); i = j;
    }
    if (el.value.endsWith('\n')) t.append('\u200b');
    place(el, l);
  }
  const all = () => [...form.elements].filter(writable);
  const known = new WeakMap(); // laatst bekende tekst per vak
  function sync() {
    const changed = load();
    if (changed) restoreMine();
    for (const el of all()) {
      const names = map.has(el.name) || old.has(el.name) || el.matches('.ink-red, .ink-black, .ink-mixed');
      if (names && (changed || known.get(el) !== el.value)) paint(el);
      if (el !== document.activeElement || known.get(el) === undefined) known.set(el, el.value);
    }
    form.querySelectorAll('.ink-layer').forEach((l) => { if (![...layers.values()].includes(l)) l.remove(); });
    for (const [el, l] of layers) if (!el.isConnected) drop(el); else if (el.offsetWidth) place(el, l);
  }

  /* ---------- typen ---------- */
  form.addEventListener('focusin', (e) => { if (writable(e.target)) known.set(e.target, e.target.value); });
  form.addEventListener('input', (e) => {
    const el = e.target;
    if (!writable(el)) return;
    const was = known.get(el) || ''; const now = el.value;
    known.set(el, now);
    if (e.adonisRemote) { setTimeout(sync, 0); return; } // van een collega: de kleuren komen mee in d[inkt]
    if (was !== now) {
      load();
      const s = colours(el, was.length);
      const max = Math.min(was.length, now.length);
      // Wat er achter de cursor staat is niet veranderd; daarmee is ook "aa" -> "aaa" precies op de goede plek.
      let end = 0;
      const caret = document.activeElement === el && typeof el.selectionStart === 'number' ? el.selectionStart : -1;
      if (caret >= 0 && now.length - caret <= max && was.endsWith(now.slice(caret))) end = now.length - caret;
      else while (end < max && was[was.length - 1 - end] === now[now.length - 1 - end]) end++;
      let begin = 0;
      while (begin < max - end && was[begin] === now[begin]) begin++;
      // Zelf getypt (of een suggestie gekozen in dit vak): de kleur van de pen. Automatisch ingevuld: blauw.
      const own = e.isTrusted || document.activeElement === el ? CODE[pen] : 'b';
      put(el, now ? s.slice(0, begin) + own.repeat(now.length - begin - end) + s.slice(was.length - end) : '');
    }
    paint(el);
  });
  form.addEventListener('scroll', (e) => { const l = layers.get(e.target); if (l) place(e.target, l); }, true);
  form.addEventListener('focusout', (e) => { const l = layers.get(e.target); if (l) setTimeout(() => layers.has(e.target) && place(e.target, l), 0); });

  /* ---------- pen kiezen ---------- */
  function showPen() {
    document.documentElement.dataset.pen = pen;
    if (pick) pick.querySelectorAll('[data-pen]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.pen === pen)));
  }
  function choose(p) {
    const el = document.activeElement;
    // Staat er tekst geselecteerd? Dan dat stuk kleuren (en verder schrijven in die kleur).
    if (writable(el) && !el.disabled && !el.readOnly && el.selectionEnd > el.selectionStart) {
      const s = colours(el);
      put(el, s.slice(0, el.selectionStart) + CODE[p].repeat(el.selectionEnd - el.selectionStart) + s.slice(el.selectionEnd));
      el.setSelectionRange(el.selectionEnd, el.selectionEnd); // anders kleurt de volgende pen hetzelfde stuk weer over
      paint(el);
    }
    pen = p;
    try { localStorage.setItem(KEY, pen); } catch { /* geen opslag */ }
    showPen();
  }
  if (pick) {
    // De cursor (en de selectie) blijft in het vak waar u bezig bent.
    pick.addEventListener('mousedown', (e) => { if (writable(document.activeElement)) e.preventDefault(); });
    pick.addEventListener('click', (e) => { const b = e.target.closest('[data-pen]'); if (b) choose(b.dataset.pen); });
    document.addEventListener('keydown', (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const p = { KeyR: 'rood', KeyZ: 'zwart' }[e.code]; if (!p) return;
      e.preventDefault();
      choose(pen === p && !(writable(document.activeElement) && document.activeElement.selectionEnd > document.activeElement.selectionStart) ? 'blauw' : p);
    });
  }

  // Wijzigingen van collega's (live), een herladen formulier of een ander formaat scherm: kleuren bijwerken.
  setInterval(sync, 800);
  window.addEventListener('resize', sync);
  window.addEventListener('beforeprint', sync);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
  showPen(); sync();
})();
