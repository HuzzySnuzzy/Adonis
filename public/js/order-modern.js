'use strict';
/* Modern werkopdrachtformulier: regels toevoegen, regeltotalen, kosten in de zijkant en de voortgang van het werk.
 * Opslaan, samen bewerken, suggesties enz. doen order.js / order-live.js / order-assist.js (zelfde velden). */
(function () {
  const form = document.getElementById('orderForm');
  const wom = form && form.querySelector('[data-wom]');
  if (!wom) return;
  const editable = !form.querySelector('fieldset:disabled');
  // Een verplicht vak in een ingeklapt blok: openklappen, anders lijkt opslaan niets te doen.
  form.addEventListener('invalid', (e) => { const det = e.target.closest('details:not([open])'); if (det) det.open = true; }, true);

  function num(v) {
    let s = String(v || '').replace(/[^\d.,-]/g, '');
    if (!s) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return parseFloat(s);
  }
  const euro = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
  const filled = (row) => [...row.querySelectorAll('input')].some((i) => (i.type === 'checkbox' || i.type === 'radio' ? i.checked : i.value.trim()));

  /* ---------- bedragen ---------- */
  function sums() {
    let mat = 0;
    wom.querySelectorAll('tr[data-line]').forEach((tr) => {
      const p = tr.querySelector('[data-price]'); if (!p) return;
      const price = num(p.value); const q = tr.querySelector('[data-qty]');
      let qty = q ? num(q.value) : 1; if (isNaN(qty) || qty === 0) qty = 1;
      const cell = tr.querySelector('[data-wom-sum]');
      if (isNaN(price)) { if (cell) cell.textContent = ''; return; }
      mat += price * qty;
      if (cell) cell.textContent = q && q.value.trim() && qty !== 1 ? euro.format(price * qty) : '';
    });
    let adv = 0;
    wom.querySelectorAll('[data-advies] tr[data-line]').forEach((tr) => {
      const v = num(tr.querySelector('[data-advies-cost]').value);
      const b = tr.querySelector('[data-besluit]');
      if (!isNaN(v) && !(b && b.value === 'niet')) adv += v;
    });
    const m = wom.querySelector('[data-wom-total-mat]'); if (m) m.textContent = mat ? euro.format(mat) : '—';
    const a = wom.querySelector('[data-wom-total-adv]'); if (a) a.textContent = adv ? euro.format(adv) : '—';
    // Ingeklapte blokken: kort laten zien wat erin staat.
    wom.querySelectorAll('details.wom-fold').forEach((det) => {
      const out = det.querySelector('[data-wom-fold-sum]'); if (!out) return;
      let t = 0; let n = 0;
      det.querySelectorAll('tr[data-line]').forEach((tr) => {
        if (filled(tr)) n++;
        const p = tr.querySelector('[data-price]'); const price = p ? num(p.value) : NaN; if (isNaN(price)) return;
        const q = tr.querySelector('[data-qty]'); let qty = q ? num(q.value) : 1; if (isNaN(qty) || qty === 0) qty = 1; t += price * qty;
      });
      out.textContent = n ? `${n} ingevuld${t ? ' · ' + euro.format(t) : ''}` : '';
    });
  }

  /* ---------- voortgang van de werkzaamheden ---------- */
  const prog = wom.querySelector('[data-wom-progress]');
  function progress() {
    if (!prog) return;
    let n = 0; let done = 0;
    wom.querySelectorAll('.wom-work-row').forEach((r) => {
      const oms = r.querySelector('.wom-work-oms'); if (!oms || !oms.value.trim()) return;
      n++; if (r.querySelector('.wom-tick').value.trim()) done++;
    });
    prog.hidden = !n;
    if (!n) return;
    prog.querySelector('i').style.setProperty('width', Math.round((done / n) * 100) + '%');
    prog.querySelector('.wom-progress-txt').textContent = done === n ? 'Alles af' : `${done} van ${n} af`;
    prog.classList.toggle('is-done', done === n);
  }

  /* ---------- regels tonen / toevoegen ---------- */
  function reveal(tr) { if (tr.hidden) { tr.hidden = false; tr.classList.add('wom-new'); setTimeout(() => tr.classList.remove('wom-new'), 600); } }
  function addWork(focus = true) {
    const box = wom.querySelector('[data-wom-work]');
    let row = box.querySelector('.wom-work-row[hidden]');
    if (row) reveal(row);
    else {
      const rows = box.querySelectorAll('.wom-work-row');
      const last = rows[rows.length - 1];
      const n = rows.length;
      row = last.cloneNode(true);
      row.querySelectorAll('.ink-layer').forEach((l) => l.remove());
      row.querySelectorAll('input').forEach((i) => {
        i.name = i.name.replace(/\[werk_regels\]\[\d+\]/, `[werk_regels][${n}]`);
        i.value = ''; i.defaultValue = ''; i.removeAttribute('placeholder');
        if (i.classList.contains('wom-tick')) i.placeholder = ' ';
        i.setAttribute('aria-label', (i.getAttribute('aria-label') || '').replace(/\d+$/, String(n + 1)));
        i.classList.remove('ink-red', 'ink-black', 'ink-mixed', 'autofilled', 'co-editing');
      });
      box.append(row); reveal(row);
    }
    if (focus) row.querySelector('.wom-work-oms').focus();
    return row;
  }
  wom.addEventListener('click', (e) => {
    if (e.target.closest('[data-wom-add-work]')) { addWork(); return; }
    const b = e.target.closest('[data-wom-add-row]');
    if (!b) return;
    const card = b.closest('.wom-card');
    const tr = card.querySelector('[data-wom-rows] tr[hidden]');
    if (!tr) { b.disabled = true; b.textContent = 'Geen regels meer over'; return; }
    reveal(tr);
    const first = tr.querySelector('input:not([type=checkbox]):not([type=radio])');
    if (first) first.focus();
    if (!card.querySelector('[data-wom-rows] tr[hidden]')) b.hidden = true;
  });
  // Enter in de laatste werkzaamheid: nieuwe regel (order.js springt er daarna naartoe).
  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !editable || !e.target.matches('.wom-work-row input')) return;
    const rows = [...wom.querySelectorAll('.wom-work-row:not([hidden])')];
    const row = e.target.closest('.wom-work-row');
    if (row === rows[rows.length - 1] && row.querySelector('.wom-work-oms').value.trim()) addWork(false);
  }, true);
  // Iets ingevuld in een verborgen regel (sjabloon, collega, terugzetten): tonen.
  const showFilled = () => wom.querySelectorAll('tr[hidden], .wom-work-row[hidden]').forEach((r) => { if (filled(r)) reveal(r); });

  /* ---------- keuzes: nog eens klikken haalt de keuze weg ---------- */
  wom.querySelectorAll('.wom-seg input').forEach((r) => {
    let was = false;
    r.addEventListener('pointerdown', () => { was = r.checked; });
    r.closest('label').addEventListener('click', (e) => {
      if (!was || r.disabled) return;
      e.preventDefault(); r.checked = false; was = false;
      r.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });

  const all = () => { sums(); progress(); };
  form.addEventListener('input', (e) => { if (e.target.closest('[data-wom]')) { all(); if (e.adonisRemote) showFilled(); } });
  form.addEventListener('change', () => { all(); showFilled(); });
  document.addEventListener('adonis:order-synced', showFilled);
  // Telefoon: lege regels nemen veel ruimte in (elke regel is een blokje). Eén lege regel tonen, de rest achter "+ ...".
  if (window.matchMedia('(max-width: 640px)').matches) {
    wom.querySelectorAll('[data-wom-rows]').forEach((box) => {
      let spare = 0;
      box.querySelectorAll('tr:not([hidden])').forEach((tr) => {
        if (tr.matches('thead tr') || filled(tr)) return;
        if (++spare > 1) tr.hidden = true;
      });
    });
    const rows = [...wom.querySelectorAll('.wom-work-row:not([hidden])')];
    let spare = 0;
    rows.forEach((r) => { if (!filled(r) && ++spare > 2) r.hidden = true; });
  }
  wom.querySelectorAll('[data-wom-rows]').forEach((box) => {
    const b = box.closest('.wom-card').querySelector('[data-wom-add-row]');
    if (b && !box.querySelector('tr[hidden]')) b.hidden = true;
  });
  all();
})();
