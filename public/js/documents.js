'use strict';
/* Documenten bij een werkopdracht: bestanden kiezen of hierheen slepen, uploaden, verwijderen. */
(function () {
  const card = document.querySelector('[data-doc-order]');
  if (!card) return;
  const orderId = card.dataset.docOrder;
  const status = card.querySelector('[data-doc-status]');
  const MAX = 25 * 1024 * 1024;
  const say = (t) => { status.textContent = t || ''; status.hidden = !t; };

  // De lijst opnieuw ophalen (zelfde weergave als de server maakt).
  async function refresh() {
    try {
      const res = await fetch(location.pathname, { headers: { 'X-Live-Refresh': '1' }, credentials: 'same-origin' });
      if (!res.ok) return;
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      const fresh = doc.getElementById('doc-live'); const here = document.getElementById('doc-live');
      if (fresh && here) here.innerHTML = fresh.innerHTML;
    } catch { /* volgende keer */ }
  }

  async function upload(files) {
    const list = [...files];
    if (!list.length) return;
    const errors = [];
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      say(`Bezig met uploaden: ${f.name}${list.length > 1 ? ` (${i + 1} van ${list.length})` : ''}…`);
      if (f.size > MAX) { errors.push(`${f.name}: te groot (maximaal 25 MB)`); continue; }
      try {
        const res = await fetch(`/werkopdracht/${orderId}/documenten`, {
          method: 'POST', credentials: 'same-origin', body: f,
          headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(f.name), 'X-CSRF-Token': card.dataset.csrf, Accept: 'application/json' },
        });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) errors.push(`${f.name}: ${j.error || 'uploaden lukte niet'}`);
      } catch { errors.push(`${f.name}: geen verbinding`); }
    }
    await refresh();
    say(errors.length ? errors.join(' · ') : `${list.length} document${list.length === 1 ? '' : 'en'} toegevoegd.`);
    if (!errors.length) setTimeout(() => say(''), 4000);
  }

  card.addEventListener('change', (e) => {
    const input = e.target.closest('[data-doc-input]');
    if (!input) return;
    const files = [...input.files]; input.value = '';
    upload(files);
  });

  // Hierheen slepen (op de computer).
  card.addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); card.classList.add('drop'); } });
  card.addEventListener('dragleave', (e) => { if (!card.contains(e.relatedTarget)) card.classList.remove('drop'); });
  card.addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault(); card.classList.remove('drop');
    upload(e.dataTransfer.files);
  });

  // Verwijderen (na bevestiging) zonder de werkopdracht te herladen.
  card.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-doc-delete]');
    if (!form) return;
    e.preventDefault();
    if (!window.confirm(form.dataset.docConfirm || 'Dit document verwijderen?')) return;
    try {
      const res = await fetch(form.action, { method: 'POST', credentials: 'same-origin', body: new URLSearchParams(new FormData(form)), headers: { Accept: 'application/json' } });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { say(j.error || 'Verwijderen lukte niet.'); return; }
      await refresh();
      say('');
    } catch { say('Verwijderen lukte niet: geen verbinding.'); }
  });
})();
