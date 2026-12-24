'use strict';
/* In- en uitklokken zonder de pagina te verlaten, en vanzelf inklokken als iemand 's ochtends echt iets doet. */
(function () {
  const box = document.querySelector('[data-klok]');
  if (!box) return;
  const csrf = () => box.querySelector('input[name="_csrf"]').value;
  const FLAGS = ['data-klok-direct', 'data-klok-auto'];
  function show(html) {
    if (!html) return;
    const t = document.createElement('template'); t.innerHTML = html;
    const n = t.content.querySelector('[data-klok]');
    if (!n) return;
    box.classList.toggle('is-in', n.classList.contains('is-in'));
    for (const f of FLAGS) box.toggleAttribute(f, n.hasAttribute(f));
    box.innerHTML = n.innerHTML;
  }
  let busy = false;
  async function send(url) {
    if (busy) return; busy = true;
    try {
      const r = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'X-CSRF-Token': csrf() } });
      if (!r.ok) throw new Error();
      show(await r.text()); box.open = false;
      const text = decodeURIComponent(r.headers.get('X-Klok-Tekst') || '');
      if (text && window.adonisToast) window.adonisToast(text, '/kloktijden');
    } catch { if (url !== '/klok/actief' && window.adonisToast) window.adonisToast('Klokken lukte niet. Probeer het opnieuw.'); } finally { busy = false; }
  }
  box.addEventListener('click', (e) => {
    // Nog niet ingeklokt vandaag: één tik is genoeg. Daarna opent de knop eerst een menu (niet per ongeluk uitklokken).
    if (e.target.closest('summary') && box.hasAttribute('data-klok-direct')) { e.preventDefault(); send('/klok/in'); }
  });
  box.addEventListener('submit', (e) => { e.preventDefault(); send(new URL(e.target.action).pathname); });

  // Vanzelf: alleen bij echt tikken of typen, niet bij een scherm dat openstaat. De server bepaalt of het tijd is.
  const near = () => { const [h, m] = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':').map(Number); const t = h * 60 + m; return t >= 450 && t <= 540; };
  let last = 0;
  const used = (e) => {
    if (!e.isTrusted || box.contains(e.target) || box.classList.contains('is-in') || Date.now() - last < 60000 || !near()) return;
    last = Date.now();
    // Een scherm dat de hele nacht openstond weet nog niet dat het een nieuwe dag is: altijd aan de server vragen.
    send('/klok/actief');
  };
  document.addEventListener('pointerdown', used, { capture: true, passive: true });
  document.addEventListener('keydown', used, { capture: true });

  // Terug op dit scherm (bijv. intussen op de telefoon uitgeklokt): de knop bijwerken.
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || box.open) return;
    try { const r = await fetch('/klok/stand', { credentials: 'same-origin', headers: { Accept: 'application/json' } }); if (r.ok) show(await r.text()); } catch { /* straks weer */ }
  });
})();
