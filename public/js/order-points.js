'use strict';
/* APK-punten delen: punten aan/uit, met of zonder prijzen; WhatsApp-tekst, afbeelding (delen of opslaan) en afdrukken. */
(() => {
  const doc = document.querySelector('[data-punten]'); if (!doc || !doc.querySelector('[data-pt-wa]')) return;
  const P = JSON.parse(doc.dataset.punten);
  const $ = (s) => doc.querySelector(s);
  const euro = (n) => n.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });
  const boxes = [...doc.querySelectorAll('[data-pt]')]; const pr = $('[data-pt-prijzen]');
  const vraag = { titel: P.titel, zaak: P.zaak };
  const uitslag = P.uitslag === 'goed' ? 'APK goedgekeurd' : P.uitslag === 'af' ? 'APK afgekeurd' : '';
  const info = [P.datumTekst, P.km ? P.km.toLocaleString('nl-NL') + ' km' : ''].filter(Boolean).join(' · ');

  /** Wat er nu op staat. */
  function kies() {
    const aan = new Set(boxes.filter((b) => b.checked).map((b) => Number(b.dataset.pt))); const met = !!pr && pr.checked;
    const groepen = P.groepen.map(([soort, kop]) => ({ soort, kop, punten: P.punten.filter((p, i) => aan.has(i) && p.soort === soort).map((p) => ({
      tekst: p.tekst + (p.niet ? ' (niet uitvoeren)' : ''), prijs: met && p.prijsTekst ? (p.prijs === null ? p.prijsTekst : euro(p.prijs)) : '' })) })).filter((g) => g.punten.length);
    const tel = P.punten.filter((p, i) => aan.has(i) && !p.niet); const som = tel.reduce((s, p) => s + (p.prijs || 0), 0);
    // Zelf ingevuld bij "begroot"? Dat geldt alleen als alle punten met een prijs meedoen.
    const alles = P.punten.every((p, i) => aan.has(i) || !p.prijsTekst);
    const totaal = !met || !aan.size ? '' : P.begroot !== null && alles ? euro(P.begroot) : som && tel.filter((p) => p.prijs !== null).length > 1 ? euro(som) : '';
    return { groepen, totaal, met: groepen.some((g) => g.punten.some((p) => p.prijs)) || !!totaal, n: aan.size };
  }
  function tekst(k, vet = '*') {
    const b = (s) => vet + s + vet;
    return [b([vraag.titel, P.auto, P.kenteken && `(${P.kenteken})`].filter(Boolean).join(' ')), info, uitslag && `Uitslag: ${uitslag}`,
      ...k.groepen.flatMap((g) => ['', b(g.kop), ...g.punten.map((p) => `• ${p.tekst}${p.prijs ? ` – ${p.prijs}` : ''}`)]),
      ...(k.totaal ? ['', b(`Samen: ${k.totaal}`)] : []), ...(k.met ? ['Prijzen zijn een schatting, inclusief montage en btw.'] : []), '', vraag.zaak].filter((x) => x !== null && x !== undefined && x !== false).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------- afbeelding ---------- */
  const KLEUR = { noodzaak: '#c8302c', '': '#5b6670', geen: '#0a7ea4', garantie: '#1e8e3e' };
  const logo = new Image(); if (P.logo) logo.src = P.logo;
  function teken(k) {
    const W = 1080; const M = 64; const F = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    const c = document.createElement('canvas'); let x = c.getContext('2d');
    const regels = (t, breed) => {
      const uit = []; let r = '';
      for (let w of String(t).split(/\s+/)) {
        while (x.measureText(w).width > breed) { let n = w.length; while (n > 1 && x.measureText(w.slice(0, n)).width > breed) n--; if (r) { uit.push(r); r = ''; } uit.push(w.slice(0, n)); w = w.slice(n); }
        const p = r ? r + ' ' + w : w;
        if (r && x.measureText(p).width > breed) { uit.push(r); r = w; } else r = p;
      }
      if (r) uit.push(r); return uit;
    };
    const loop = (echt) => { // eerst meten, dan tekenen
      const zet = (t, px, py, font, kleur, kant = 'left') => { x.font = font; x.textAlign = kant; x.fillStyle = kleur; if (echt) x.fillText(t, px, py); };
      const vlak = (px, py, b, h, r, kleur) => { if (!echt) return; x.fillStyle = kleur; x.beginPath(); x.roundRect(px, py, b, h, r); x.fill(); };
      x.textBaseline = 'alphabetic';
      vlak(0, 0, W, 132, 0, '#1b2228'); vlak(0, 132, W, 6, 0, '#f7c600');
      let lx = M; if (logo.complete && logo.naturalWidth) { const s = 76 / Math.max(logo.naturalWidth, logo.naturalHeight); const b = logo.naturalWidth * s; const h = logo.naturalHeight * s; if (echt) x.drawImage(logo, M, 28 + (76 - h) / 2, b, h); lx = M + b + 22; }
      zet(P.zaak, lx, 80, `700 40px ${F}`, '#fff'); let y = 138 + 84;
      zet(vraag.titel, M, y, `700 56px ${F}`, '#14191d');
      if (P.kenteken) { x.font = `700 40px ${F}`; const b = x.measureText(P.kenteken).width + 48; vlak(W - M - b - 3, y - 51, b + 6, 70, 12, '#14191d'); vlak(W - M - b, y - 48, b, 64, 10, P.geel ? '#f7c600' : '#fff'); zet(P.kenteken, W - M - b / 2, y - 2, `700 40px ${F}`, '#14191d', 'center'); }
      y += 56; x.font = `600 34px ${F}`; for (const r of regels(P.auto, W - 2 * M)) { zet(r, M, y, `600 34px ${F}`, '#14191d'); y += 44; }
      if (info) { zet(info, M, y, `400 28px ${F}`, '#5b6670'); y += 44; }
      if (uitslag) { const goed = P.uitslag === 'goed'; vlak(M, y - 12, W - 2 * M, 80, 14, goed ? '#e4f4e8' : '#fbe6e5'); zet((goed ? '✓  ' : '✕  ') + uitslag, M + 28, y + 40, `700 34px ${F}`, goed ? '#14682c' : '#a3221f'); y += 104; }
      for (const g of k.groepen) {
        y += 56; zet(g.kop, M, y, `700 32px ${F}`, KLEUR[g.soort]); y += 20;
        for (const p of g.punten) {
          x.font = `600 32px ${F}`; const pb = p.prijs ? Math.min(320, x.measureText(p.prijs).width) : 0;
          x.font = `400 32px ${F}`; const rr = regels(p.tekst, W - 2 * M - 34 - (pb ? pb + 34 : 0)); const h = rr.length * 44 + 26;
          vlak(M, y + 6, 7, h - 12, 3, KLEUR[g.soort]);
          rr.forEach((r, i) => zet(r, M + 34, y + 44 + i * 44, `400 32px ${F}`, '#14191d'));
          if (pb) { x.font = `600 32px ${F}`; if (echt) { x.textAlign = 'right'; x.fillStyle = '#14191d'; x.fillText(p.prijs, W - M, y + 44, 320); } }
          y += h; vlak(M, y - 1, W - 2 * M, 2, 0, '#e2e7ea');
        }
      }
      if (k.totaal) { y += 56; zet('Samen', M, y, `700 36px ${F}`, '#14191d'); zet(k.totaal, W - M, y, `700 36px ${F}`, '#14191d', 'right'); }
      y += 56; x.font = `400 24px ${F}`;
      const voet = [k.met ? 'Prijzen zijn een schatting, inclusief montage en btw.' : '', P.titel === 'APK-punten' ? 'Dit overzicht is van onze werkplaats en is niet het officiële keuringsrapport van de RDW.' : ''].filter(Boolean).join(' ');
      if (voet) for (const r of regels(voet, W - 2 * M)) { zet(r, M, y, `400 24px ${F}`, '#5b6670'); y += 34; }
      return y + 20;
    };
    c.width = W; c.height = 10; const h = Math.ceil(loop(false)); c.height = h; x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, h); loop(true);
    return c;
  }
  // De afbeelding staat steeds klaar: delen mag van de telefoon alleen direct na een tik.
  const naam = `${P.titel} ${P.kenteken || P.nummer}`.replace(/[^\w .-]/g, '').trim() + '.png';
  let klaar = null; let beurt = 0;
  function maak(k) { const n = ++beurt; klaar = null; teken(k).toBlob((b) => { if (n === beurt && b) klaar = new File([b], naam, { type: 'image/png' }); }, 'image/png'); }

  const kanDelen = (() => { try { return matchMedia('(pointer: coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] }); } catch { return false; } })();
  const beeld = $('[data-pt-beeld]'); if (kanDelen) beeld.textContent = 'Delen als afbeelding';
  beeld.addEventListener('click', async () => {
    if (!klaar) return melding('De afbeelding wordt nog gemaakt. Probeer het zo nog eens.');
    if (kanDelen) { try { await navigator.share({ files: [klaar] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(klaar); a.download = naam; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  });
  const melding = (t) => { if (window.adonisToast) window.adonisToast(t); };
  $('[data-pt-kopie]').addEventListener('click', async () => {
    const t = tekst(kies(), '');
    try { await navigator.clipboard.writeText(t); } catch {
      const ta = document.createElement('textarea'); ta.value = t; ta.className = 'sr-only'; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (!ok) return melding('Kopiëren lukte niet.');
    }
    melding('De tekst staat op het klembord.');
  });

  function bij() {
    const k = kies(); const met = !!pr && pr.checked;
    for (const b of boxes) {
      const p = P.punten[b.dataset.pt]; const li = b.closest('li'); li.classList.toggle('is-uit', !b.checked);
      li.querySelector('[data-pt-prijs]').textContent = met && p.prijsTekst ? (p.prijs === null ? p.prijsTekst : euro(p.prijs)) : '';
    }
    doc.querySelectorAll('[data-pt-groep]').forEach((g) => g.classList.toggle('is-leeg', !g.querySelector('[data-pt]:checked')));
    const t = $('[data-pt-totaal]'); t.hidden = !k.totaal; t.textContent = k.totaal ? `Samen ${k.totaal}` : '';
    $('.pt-voet').classList.toggle('geen-prijzen', !k.met);
    $('[data-pt-wa]').href = `https://wa.me/${P.tel}?text=${encodeURIComponent(tekst(k))}`;
    maak(k);
  }
  doc.addEventListener('change', bij); bij();
  if (P.logo) logo.addEventListener('load', () => maak(kies()));
})();
