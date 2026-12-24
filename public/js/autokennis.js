'use strict';
/* Autokennis: Claude laten opzoeken (op de achtergrond) en verversen als het klaar is. */
(function () {
  const btn = document.querySelector('[data-ak-lookup]');
  const busy = document.querySelector('[data-ak-busy]');
  const err = document.querySelector('[data-ak-error]');
  if (!busy) return;
  const csrf = (document.querySelector('input[name="_csrf"]') || {}).value || (document.querySelector('meta[name="csrf"]') || {}).content || '';
  const url = new URL(location.href);
  const what = btn ? { merk: btn.dataset.merk, model: btn.dataset.model, motor: btn.dataset.motor }
    : { merk: url.searchParams.get('merk') || '', model: url.searchParams.get('model') || '', motor: url.searchParams.get('motor') || '' };
  async function wait() {
    for (;;) {
      await new Promise((r) => setTimeout(r, 3000));
      try {
        const r = await fetch('/autokennis/opzoeken?' + new URLSearchParams(what), { credentials: 'same-origin' });
        if (r.ok && (await r.json()).status !== 'bezig') { location.reload(); return; }
      } catch { /* even geen verbinding: opnieuw proberen */ }
    }
  }
  if (!busy.hidden) wait();
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const ok = await window.adonisAi.choose({ taak: 'autokennis', params: what, title: 'Autokennis' });
    if (!ok) return;
    btn.disabled = true; err.hidden = true; busy.hidden = false;
    try {
      const r = await fetch('/autokennis/opzoeken', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json', 'X-CSRF-Token': csrf }, body: new URLSearchParams(what) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Starten lukte niet.');
      wait();
    } catch (ex) { err.textContent = ex.message; err.hidden = false; busy.hidden = true; btn.disabled = false; }
  });
})();
