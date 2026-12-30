'use strict';
(function () {
  const form = document.getElementById('orderForm');
  const toolbar = document.querySelector('.order-toolbar');
  const rowPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--row')) || 30;

  /* ---------- meegroeiende gelinieerde tekstvakken ---------- */
  function fit(textareas, minRows) {
    const row = rowPx();
    textareas.forEach((t) => { t.style.minHeight = '0'; t.style.height = '0'; });
    let needed = 0;
    textareas.forEach((t) => { needed = Math.max(needed, t.scrollHeight); });
    const lines = Math.max(minRows, Math.ceil((needed - 1) / row));
    textareas.forEach((t) => { t.style.height = ''; t.style.minHeight = lines * row + 'px'; });
  }
  // De vier kolommen van de werkzaamheden groeien samen (per blad: de voorkant en elk vervolgblad).
  const fitGroup = (box) => { const ts = Array.from(box.querySelectorAll('textarea')); if (ts.length) fit(ts, parseInt(ts[0].getAttribute('rows'), 10)); };
  // Lange punten in het smalle vak van de achterkant: letters kleiner tot de hele zin leesbaar is (ook op papier).
  const PUNT = '.advies .ink[name$="[tekst]"]'; const PAPIER = 480; // breedte van het vak op papier
  const fitPunt = (el) => {
    if (window.matchMedia('print').matches) return;
    el.style.removeProperty('--punt'); el.style.removeProperty('--punt-print'); if (!el.clientWidth || el.scrollWidth <= el.clientWidth) return;
    const maat = parseFloat(getComputedStyle(el).fontSize);
    const zet = (naam, breed) => { if (el.scrollWidth > breed) el.style.setProperty(naam, Math.max(9.5, Math.floor(maat * (breed / el.scrollWidth) * 9.6) / 10) + 'px'); };
    zet('--punt-print', PAPIER);
    zet('--punt', el.clientWidth);
  };
  const fitAll = () => {
    form.querySelectorAll(PUNT).forEach(fitPunt);
    form.querySelectorAll('[data-sync]').forEach(fitGroup);
    form.querySelectorAll('.block-lines textarea').forEach((t) => fit([t], parseInt(t.getAttribute('rows'), 10)));
  };
  form.addEventListener('input', (e) => {
    const group = e.target.closest && e.target.closest('[data-sync]');
    if (group) fitGroup(group);
    else if (e.target.matches(PUNT)) fitPunt(e.target);
    else if (e.target.matches('.block-lines textarea')) fit([e.target], parseInt(e.target.getAttribute('rows'), 10));
  });
  window.addEventListener('resize', fitAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
  fitAll();

  /* ---------- keuzerondjes (Ja/Nee, garantie/noodzaak): nogmaals klikken maakt de keuze ongedaan ---------- */
  function wis(r) {
    r.checked = false;
    r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); // automatisch opslaan, begroting
  }
  const RONDJES = '.janee label, .cellbox, .wom-seg-opt';
  form.addEventListener('click', (e) => {
    // Het rondje zelf is onzichtbaar: de tik komt op het label, en dan staat de oude keuze er nog.
    const label = e.target.closest(RONDJES); const r = label && label.querySelector('input[type=radio]');
    if (!r || e.target === r || !r.checked || r.matches(':disabled')) return;
    e.preventDefault(); wis(r);
  });
  form.addEventListener('keydown', (e) => {
    const r = e.target;
    if (![' ', 'Delete', 'Backspace'].includes(e.key) || !r.matches('input[type=radio]') || !r.checked || !r.closest(RONDJES)) return;
    e.preventDefault(); wis(r);
  });

  /* ---------- ordernummer ook links/achterkant tonen ---------- */
  const nrInput = form.querySelector('input[name="nummer"]');
  nrInput.addEventListener('input', () => document.querySelectorAll('.mirror-nr').forEach((m) => { m.textContent = nrInput.value; }));

  // Het kenteken staat ook op het papiertje Klachten en afspraken.
  const kent = form.querySelector('[name="d[kenteken]"]');
  if (kent) kent.addEventListener('input', () => document.querySelectorAll('.mirror-kent').forEach((m) => { m.textContent = kent.value.toUpperCase(); }));

  /* ---------- totaal materiaal (aantal × prijs) ---------- */
  function num(v) {
    let s = String(v || '').replace(/[^\d.,-]/g, '');
    if (!s) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); // "1.250" = duizend tweehonderdvijftig
    return parseFloat(s);
  }
  /* Uren zoals ze worden opgeschreven: "2,5", "2 1/2", "2½", "1:30", "45 min". Geen getal: NaN. */
  window.adonisHours = (v) => {
    const s = String(v || '').trim().toLowerCase();
    let m = /^(\d+)?\s*(?:([½¼¾])|(\d)\s*\/\s*(\d))\s*(?:u|uur)?$/.exec(s);
    if (m && m[4] !== '0') return Number(m[1] || 0) + (m[2] ? { '½': 0.5, '¼': 0.25, '¾': 0.75 }[m[2]] : Number(m[3]) / Number(m[4]));
    m = /^(\d{1,3}):([0-5]\d)$/.exec(s); if (m) return Number(m[1]) + Number(m[2]) / 60;
    m = /^(\d{1,4})\s*min(?:uten)?\.?$/.exec(s); if (m) return Math.round(Number(m[1]) / 60 * 100) / 100;
    return num(s);
  };
  const euro = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
  const dec = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // Prijs per stuk wordt vaak met een a geschreven ("a12,40"). Bij meer dan één stuk daarom het gewone toetsenbord op de telefoon.
  form.addEventListener('focusin', (e) => {
    if (!e.target.matches('[data-stuk]')) return;
    const q = e.target.closest('tr').querySelector('[data-qty]'); const n = q ? num(q.value) : NaN;
    e.target.inputMode = (n > 1 || /[a-zà]/i.test(e.target.value)) ? 'text' : 'decimal';
  });
  const totalsEl = document.getElementById('totals');
  function updateTotals() {
    let total = 0;
    form.querySelectorAll('[data-price]').forEach((p) => {
      const price = num(p.value);
      const cell = p.parentElement.querySelector('[data-line-sum]'); if (cell) { cell.textContent = ''; cell.title = ''; }
      if (isNaN(price)) return;
      const q = p.closest('tr').querySelector('[data-qty]');
      let qty = q ? num(q.value) : 1;
      if (isNaN(qty) || qty === 0) qty = 1;
      total += price * qty;
      // "2 × a12,40": klein links in het vak wat dat samen is (als er plek is).
      const s = qty === 1 ? '' : '= ' + dec.format(price * qty);
      if (cell && s.length + p.value.trim().length <= 16) { cell.textContent = s; cell.title = `${String(qty).replace('.', ',')} × ${euro.format(price)} per stuk`; }
    });
    if (totalsEl) totalsEl.textContent = total ? 'Totaal materiaal: ' + euro.format(total) : '';
  }

  /* ---------- bandenprofiel kleuren ---------- */
  function updateTread(input) {
    const td = input.closest('td');
    const v = num(input.value);
    td.classList.toggle('tread-bad', !isNaN(v) && v < 1.6);
    td.classList.toggle('tread-warn', !isNaN(v) && v >= 1.6 && v < 3);
  }
  document.querySelectorAll('[data-tread]').forEach(updateTread);

  /* ---------- lege datumvelden ---------- */
  function updateDate(input) { input.classList.toggle('is-empty', !input.value); }
  form.querySelectorAll('input[type=date]').forEach(updateDate);

  form.addEventListener('input', (e) => {
    if (!e.adonisRemote) markDirty();
    if (e.target.matches('[data-price], [data-qty]')) updateTotals();
    if (e.target.matches('[data-tread]')) updateTread(e.target);
    if (e.target.matches('input[type=date]')) updateDate(e.target);
  });
  form.addEventListener('change', (e) => {
    if (!e.adonisRemote) markDirty();
    if (e.target.matches('input[type=date]')) updateDate(e.target);
  });
  updateTotals();

  /* ---------- niet-opgeslagen wijzigingen ---------- */
  // Na een fout, of bij een nog niet bevestigde import, is er nog niets opgeslagen.
  let dirty = document.querySelector('.alert-wide, .import-review') !== null;
  function markDirty() { dirty = true; toolbar.classList.add('dirty'); }
  // Met automatisch opslaan (order-live.js) bepaalt dat of er nog iets niet is opgeslagen.
  const isDirty = () => (window.adonisLiveDirty ? window.adonisLiveDirty() : dirty);
  window.adonisOrderDirty = isDirty; // voor live bijwerken (live.js)
  window.adonisOrder = { fitAll, updateTotals };
  if (dirty) toolbar.classList.add('dirty');
  window.addEventListener('beforeunload', (e) => {
    if (window.adonisLeaving) return;
    if (form.dataset.liveEdit && window.adonisLiveSaveNow) { // order-live.js laadt na dit script
      // Automatisch opslaan: nu meteen opslaan en niet vragen. Alleen als opslaan echt niet lukt, waarschuwen.
      const problem = window.adonisLiveProblem(); // eerst kijken: opslaan zet de status op "Opslaan…"
      window.adonisLiveSaveNow();
      if (problem) { e.preventDefault(); e.returnValue = ''; }
      return;
    }
    if (isDirty()) { e.preventDefault(); e.returnValue = ''; }
  });
  // Opslaan of annuleren (na bevestiging) mag de pagina verlaten zonder waarschuwing.
  // (Een <form method="dialog"> – plaknotitie, Claude-venster – verlaat de pagina niet.)
  document.addEventListener('submit', (e) => { if (!e.defaultPrevented && e.target.method !== 'dialog') dirty = false; });

  /* ---------- concept bewaren op dit apparaat ----------
   * Wat er wordt getypt, wordt elke seconde op dit apparaat bewaard. Sluit de pagina per ongeluk, is de
   * sessie verlopen of mislukt het opslaan, dan biedt de volgende keer "Terugzetten" aan. Na een geslaagd
   * opslaan (groene melding) wordt het concept weer verwijderd. */
  (function drafts() {
    if (!window.localStorage || form.querySelector('fieldset:disabled')) return;
    // Met automatisch opslaan (live) is een kopie op dit apparaat alleen nodig als opslaan niet lukt.
    const live = !!form.dataset.liveEdit;
    const keyNow = () => 'adonis-concept:' + new URL(form.action, location.href).pathname;
    const KEY = keyNow();
    const SKIP = /^(_csrf|versie|zonder_factuurnr|nummer|weergave|apk_uitslag|vervolg|vervolg_datum|vervolg_tekst)$/; // nummer niet: dat kan intussen door een ander zijn gebruikt
    const MAX_AGE = 7 * 24 * 3600 * 1000;
    const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* vol of geblokkeerd */ } };
    const remove = (k) => { try { localStorage.removeItem(k); } catch { /* geblokkeerd */ } };
    function snapshot() {
      const out = {};
      for (const el of form.elements) {
        if (!el.name || SKIP.test(el.name) || el.type === 'submit' || el.type === 'button' || el.type === 'file') continue;
        out[el.name] = el.type === 'checkbox' || el.type === 'radio' ? (el.checked ? el.value || 'on' : (out[el.name] ?? null)) : el.value;
      }
      return out;
    }
    function apply(values) {
      for (const el of form.elements) {
        if (!el.name || !(el.name in values) || SKIP.test(el.name)) continue;
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = values[el.name] === (el.value || 'on');
        else el.value = values[el.name] ?? '';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      updateTotals();
    }
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // Opruimen: na een geslaagd opslaan, en concepten ouder dan een week.
    try {
      const ok = document.querySelector('.flash-ok');
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('adonis-concept:')) continue;
        const d = read(k);
        if (!d || Date.now() - d.t > MAX_AGE || (ok && d.submitted)) remove(k);
      }
    } catch { /* geblokkeerd */ }
    const initial = snapshot();
    let saved = read(KEY);
    // Oude kopieën van vóór automatisch opslaan (of van een nieuwe werkopdracht die intussen is opgeslagen): stil opruimen.
    if (live && saved && !saved.failed) { remove(KEY); saved = null; }
    if (saved && saved.values && !same(saved.values, initial)) {
      const when = new Date(saved.t);
      const today = new Date().toDateString() === when.toDateString();
      const time = when.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
      const bar = document.createElement('div');
      bar.className = 'draft-banner no-print';
      bar.innerHTML = '<span></span><button type="button" class="btn btn-primary">Terugzetten</button><button type="button" class="btn">Weggooien</button>';
      bar.querySelector('span').textContent = `Er is een niet-opgeslagen versie van deze werkopdracht bewaard (${today ? 'vandaag' : when.toLocaleDateString('nl-NL')} om ${time}). Wilt u die terugzetten?`;
      const [restore, discard] = bar.querySelectorAll('button');
      restore.addEventListener('click', () => { apply(saved.values); markDirty(); bar.remove(); });
      discard.addEventListener('click', () => {
        if (!window.confirm('De bewaarde versie weggooien? Dit kan niet ongedaan worden gemaakt.')) return;
        remove(KEY); bar.remove();
      });
      toolbar.after(bar);
    }
    let timer = null;
    const store = (extra = {}) => {
      const values = snapshot();
      if (same(values, initial) && !extra.submitted) return;
      write(keyNow(), { t: Date.now(), values, ...extra });
    };
    if (live) {
      // Alleen bewaren als automatisch opslaan mislukt; weer weg zodra het gelukt is.
      document.addEventListener('adonis:order-unsynced', () => store({ failed: true }));
      document.addEventListener('adonis:order-synced', () => { remove(keyNow()); remove(KEY); });
      // Nieuwe werkopdracht die nog niet genoeg heeft om op te slaan en de pagina gaat dicht: kopie bewaren.
      window.addEventListener('pagehide', () => { if (window.adonisLiveWaiting && window.adonisLiveWaiting()) store({ failed: true }); });
      return;
    }
    form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(store, 800); });
    form.addEventListener('change', () => { clearTimeout(timer); timer = setTimeout(store, 300); });
    // Bij opslaan: bewaren met een vlag; pas na de groene melding wordt het verwijderd.
    form.addEventListener('submit', () => { clearTimeout(timer); store({ submitted: true }); });
  })();

  /* ---------- achterkant: uren en begroting rekenen mee (als hulp: alleen lege vakken krijgen een voorstel) ---------- */
  (function back() {
    // Uitgezet bij Systeem → Automatisch invullen?
    if (form.dataset.autofill && !form.dataset.autofill.split(' ').includes('rekenen')) return;
    const t2h = (v) => { const m = /^(\d{1,2})[:.]?(\d{2})$/.exec(String(v || '').trim()); return m ? Number(m[1]) + Number(m[2]) / 60 : NaN; };
    const nl = (n, d = 2) => n.toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });
    function uur(row) {
      // Van/Tot: alleen nog bij oude werkopdrachten (verborgen).
      const van = t2h((row.querySelector('[data-van]') || {}).value); const tot = t2h((row.querySelector('[data-tot]') || {}).value);
      const uIn = row.querySelector('[data-uren-n]'); const tIn = row.querySelector('[data-uren-tarief]'); const bIn = row.querySelector('[data-uren-bedrag]');
      const h = !isNaN(van) && !isNaN(tot) && tot > van ? Math.round((tot - van) * 4) / 4 : NaN;
      uIn.placeholder = isNaN(h) ? '' : nl(h, h % 1 ? 2 : 0);
      const hours = window.adonisHours(uIn.value || uIn.placeholder); const rate = num(tIn.value);
      bIn.placeholder = !isNaN(hours) && !isNaN(rate) ? nl(hours * rate) : '';
    }
    function begroot() {
      const total = form.querySelector('[data-advies-total]'); if (!total) return;
      let sum = 0;
      form.querySelectorAll('[data-advies] tr[data-line]').forEach((tr) => {
        const v = num(tr.querySelector('[data-advies-cost]').value);
        const b = tr.querySelector('[data-besluit]'); const niet = b && b.value === 'niet';
        if (!isNaN(v) && !niet) sum += v;
      });
      total.placeholder = sum ? nl(sum) : '';
    }
    form.querySelectorAll('tr[data-uur]').forEach(uur); begroot();
    form.addEventListener('input', (e) => { const r = e.target.closest('tr[data-uur]'); if (r) uur(r); if (e.target.closest('[data-advies]')) begroot(); });
    form.addEventListener('change', (e) => { if (e.target.closest('[data-advies]')) begroot(); });
  })();

  /* ---------- extra bladen toevoegen / verwijderen ---------- */
  (function pages() {
    const box = form.querySelector('[data-pages]');
    const add = form.querySelector('[data-page-add]');
    if (!box || !add) return;
    const max = Number(add.dataset.max) || 12;
    const count = () => box.querySelectorAll('[data-page]').length;
    const sync = () => add.querySelectorAll('button').forEach((b) => { b.disabled = count() >= max; });
    let next = count(); // nieuwe nummers na de bestaande (gaten zijn geen probleem: de server nummert opnieuw)
    add.addEventListener('click', (e) => {
      const b = e.target.closest('[data-add-page]');
      if (!b || count() >= max) return;
      const tpl = document.querySelector(`template[data-page-tpl="${b.dataset.addPage}"]`);
      if (!tpl) return;
      const holder = document.createElement('div');
      holder.innerHTML = tpl.innerHTML.replace(/__I__/g, String(next++));
      const page = holder.firstElementChild;
      page.querySelectorAll('.mirror-nr').forEach((m) => { m.textContent = nrInput.value; });
      box.append(page);
      markDirty(); fitAll(); sync();
      page.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const first = page.querySelector('input:not([type=hidden]), textarea');
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 300);
    });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-page-remove]');
      if (!b) return;
      const page = b.closest('[data-page]');
      const filled = [...page.querySelectorAll('input:not([type=hidden]), textarea')].some((i) => i.value.trim());
      if (filled && !window.confirm('Dit blad verwijderen? Wat erop staat gaat verloren (pas definitief na Opslaan).')) return;
      page.remove();
      markDirty(); updateTotals(); sync();
    });
    sync();
  })();

  /* ---------- afvinken: een klik in het vakje zet of haalt het vinkje ---------- */
  form.addEventListener('click', (e) => {
    const t = e.target.closest('.w-tick');
    if (!t || t.disabled || t.readOnly || !['', '✓'].includes(t.value.trim())) return;
    t.value = t.value.trim() ? '' : '✓';
    t.dispatchEvent(new Event('input', { bubbles: true }));
  });

  /* ---------- Enter springt naar volgend veld i.p.v. opslaan ---------- */
  // Werkzaamheden regel voor regel: Enter en pijl omlaag/omhoog gaan naar dezelfde kolom op de volgende/vorige regel.
  const workRow = (el) => /^(.*\[werk_regels\]\[)(\d+)(\]\[\w+\])$/.exec(el.name || '');
  form.addEventListener('keydown', (e) => {
    const m = e.target.tagName === 'INPUT' && !e.ctrlKey && !e.metaKey && !e.altKey && workRow(e.target);
    if (m && ['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key) && !document.querySelector('.oa-pop:not([hidden])')) {
      const to = form.querySelector(`[name="${m[1]}${Number(m[2]) + (e.key === 'ArrowUp' ? -1 : 1)}${m[3]}"]`);
      if (to || e.key === 'Enter') e.preventDefault();
      if (to) { to.focus(); to.select(); }
      if (to || e.key !== 'Enter') return;
    }
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const fields = Array.from(form.querySelectorAll('input:not([type=hidden]):not([type=radio]), textarea'));
    const next = fields[fields.indexOf(e.target) + 1];
    if (next) next.focus();
  });

  /* ---------- gefactureerd zonder factuurnummer: eerst bevestigen ---------- */
  form.addEventListener('submit', (e) => {
    const btn = e.submitter;
    if (!btn || btn.value !== 'gefactureerd') return;
    const nr = form.querySelector('[name="d[faktuurnr]"]');
    const flag = form.querySelector('[name=zonder_factuurnr]');
    if (nr && !nr.value.trim()) {
      if (!window.confirm('Er is geen factuurnummer ingevuld (onderaan: "Berekend op faktuurnr.").\n\nToch als gefactureerd afronden?')) {
        e.preventDefault();
        nr.focus();
        return;
      }
      flag.value = '1';
    }
  }, true);

  /* ---------- Ctrl/Cmd+S = opslaan ---------- */
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (form.querySelector('fieldset:disabled')) return; // alleen-lezen
      form.requestSubmit();
    }
  });

  // APK-punten delen: eerst opslaan wat net is getypt, dan pas de pagina openen.
  document.querySelectorAll('[data-punten-link]').forEach((a) => a.addEventListener('click', async (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button || !window.adonisLiveSaveNow) return;
    e.preventDefault();
    window.adonisLiveSaveNow();
    for (let i = 0; i < 60 && window.adonisLiveDirty && window.adonisLiveDirty(); i++) await new Promise((r) => setTimeout(r, 100));
    window.adonisLeaving = true; location.assign(a.href);
  }));
  const printBtn = document.getElementById('printBtn');
  // In de ADONIS-app: eigen afdrukvoorbeeld (A4 liggend, met grijze vakken); anders het afdrukscherm van de browser.
  const doPrint = () => { fitAll(); return window.adonisApp && window.adonisApp.print ? window.adonisApp.print() : window.print(); };
  if (printBtn) printBtn.addEventListener('click', async () => {
    if (!document.body.classList.contains('order-modern')) { doPrint(); return; }
    // Moderne weergave: de vertrouwde papieren werkopdracht afdrukken. Eerst opslaan, dan even naar de klassieke weergave.
    if (window.adonisLiveSaveNow) window.adonisLiveSaveNow();
    for (let i = 0; i < 60 && window.adonisLiveDirty && window.adonisLiveDirty(); i++) await new Promise((r) => setTimeout(r, 100));
    const u = new URL(location.href); u.searchParams.set('weergave', 'klassiek'); u.searchParams.set('afdrukken', 'modern');
    window.adonisLeaving = true; location.assign(u);
  });
  // Hierheen gekomen om af te drukken: afdrukken en daarna terug naar de moderne weergave.
  if (printBtn && new URLSearchParams(location.search).get('afdrukken') === 'modern') {
    const back = new URL(location.href); back.searchParams.delete('afdrukken'); back.searchParams.set('weergave', 'modern');
    const go = () => { window.adonisLeaving = true; location.replace(back); };
    // Telefoon/tablet: het afdrukscherm meldt zich daar te vroeg af, dus niet vanzelf teruggaan. De gebruiker drukt af en gaat zelf terug.
    if (window.matchMedia('(pointer: coarse)').matches && !window.adonisApp) {
      const bar = document.createElement('div'); bar.className = 'draft-banner no-print'; bar.innerHTML = '<span>Dit is het papieren formulier. Lukt afdrukken niet? Kies dan <b>PDF</b> hierboven.</span><button type="button" class="btn btn-primary">Afdrukken</button><button type="button" class="btn">Terug naar het formulier</button>';
      const [druk, terug] = bar.querySelectorAll('button'); druk.addEventListener('click', doPrint); terug.addEventListener('click', go);
      (toolbar || form).after(bar);
    } else setTimeout(() => {
      if (window.adonisApp && window.adonisApp.print) Promise.resolve(doPrint()).finally(go);
      else { window.addEventListener('afterprint', () => setTimeout(go, 50), { once: true }); doPrint(); }
    }, 350);
  }
  window.addEventListener('beforeprint', fitAll);
  window.addEventListener('afterprint', fitAll);
})();

/* Tijd van de afspraak: "0830", "8.30" of "830" netjes als 08:30 (bij verlaten van het vak). */
document.addEventListener('change', (e) => {
  const el = e.target.closest('input[name="d[tijd]"]');
  if (!el) return;
  const m = /^\s*(\d{1,2})[:.h]?(\d{2})\s*$/.exec(el.value);
  if (!m) return;
  const h = Number(m[1]); const min = Number(m[2]);
  if (h < 24 && min < 60) { const v = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`; if (v !== el.value) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } }
}, true);

/* ----- tabtitel: kenteken · naam · Werkopdracht 1234 · bedrijf, bijgewerkt tijdens het typen ----- */
(() => {
  const plate = document.querySelector('[name="d[kenteken]"]');
  const naam = document.querySelector('[name="d[naam]"]');
  const head = document.querySelector('.order-toolbar:not(.import-toolbar) .tb-title strong');
  if (!plate || !head) return;
  const shopMeta = document.querySelector('meta[name="adonis-shop"]');
  const shop = shopMeta ? shopMeta.content : '';
  const update = () => {
    const label = (head.firstChild && head.firstChild.textContent || '').trim() || 'Werkopdracht';
    const nieuw = /^Nieuwe werkopdracht/.test(label);
    const kt = plate.value.trim().toUpperCase();
    document.title = [kt || (nieuw ? '' : 'Geen kenteken'), naam ? naam.value.trim() : '', label, shop].filter(Boolean).join(' · ');
  };
  [plate, naam].forEach((el) => el && ['input', 'change'].forEach((t) => el.addEventListener(t, update)));
  document.addEventListener('adonis:order-synced', update);
})();
