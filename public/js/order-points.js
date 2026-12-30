'use strict';
/* APK-punten delen: punten aan/uit, met of zonder prijzen; WhatsApp-tekst, afbeelding (delen of opslaan) en afdrukken. */
(() => {
  const doc = document.querySelector('[data-punten]'); if (!doc || !doc.querySelector('[data-pt-wa]')) return;
  const P = JSON.parse(doc.dataset.punten);
  const $ = (s) => doc.querySelector(s);
  const euro = (n) => n.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });
  const boxes = [...doc.querySelectorAll('[data-pt]')]; const pr = $('[data-pt-prijzen]');
  const vraag = { titel: P.titel, zaak: P.zaak };
  const VOET = P.titel === 'APK-punten' ? 'Dit overzicht is van onze werkplaats en is niet het officiële keuringsrapport van de RDW.' : '';
  const PRIJS = 'Prijzen zijn een schatting, inclusief montage en btw.';
  const kop = (n) => (n ? `${n} ${n === 1 ? 'punt' : 'punten'} gevonden:` : 'Geen punten geselecteerd.');
  const prijsVan = (p) => (p.prijsTekst ? (p.prijs === null ? p.prijsTekst : euro(p.prijs)) : '');

  /** Wat er nu op staat: één genummerde lijst. */
  function kies() {
    const aan = new Set(boxes.filter((b) => b.checked).map((b) => Number(b.dataset.pt))); const met = !!pr && pr.checked;
    const punten = P.punten.filter((p, i) => aan.has(i)).map((p) => ({ tekst: p.tekst, status: p.status, prijs: met ? prijsVan(p) : '' }));
    const tel = P.punten.filter((p, i) => aan.has(i) && !p.niet); const som = tel.reduce((s, p) => s + (p.prijs || 0), 0);
    // Zelf ingevuld bij "begroot"? Dat geldt alleen als alle punten met een prijs meedoen.
    const alles = P.punten.every((p, i) => aan.has(i) || !p.prijsTekst);
    const totaal = !met || !aan.size ? '' : P.begroot !== null && alles ? euro(P.begroot) : som && tel.filter((p) => p.prijs !== null).length > 1 ? euro(som) : '';
    return { punten, totaal, met: punten.some((p) => p.prijs) || !!totaal, n: punten.length };
  }
  function tekst(k, vet = '*') {
    const b = (s) => vet + s + vet;
    return [b(vraag.titel), ...P.info.map(([n, w]) => `${n}: ${w}`), '', b(kop(k.n)),
      ...k.punten.flatMap((p, i) => [`${i + 1}. ${p.tekst}${p.prijs ? ` – ${p.prijs}` : ''}`, ...(p.status ? [`    ${p.status}`] : [])]),
      ...(k.totaal ? ['', b(`Samen: ${k.totaal}`)] : []), ...(k.met ? [PRIJS] : []), '', vraag.zaak].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------- afbeelding: dezelfde eenvoudige lijst ---------- */
  function teken(k) {
    const W = 1080; const M = 56; const F = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", "Courier New", monospace'; const Z = '#111'; const G = '#555';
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
      const zet = (t, px, py, font, kleur = Z, kant = 'left') => { x.font = font; x.textAlign = kant; x.fillStyle = kleur; if (echt) x.fillText(t, px, py); };
      const lijn = (py) => { if (echt) { x.fillStyle = Z; x.fillRect(M, py, W - 2 * M, 2); } };
      const N = `400 30px ${F}`; const V = `700 30px ${F}`; const K = `400 26px ${F}`;
      let y = 84; zet(P.zaak, M, y, N); y += 60; zet(vraag.titel, M, y, `700 46px ${F}`); y += 28; lijn(y); y += 50;
      x.font = N; const kol = M + x.measureText('Kilometerstand:  ').width;
      for (const [n, w] of P.info) { zet(n + ':', M, y, N, G); x.font = V; for (const r of regels(w, W - M - kol)) { zet(r, kol, y, V); y += 42; } }
      y += -8; lijn(y); y += 58; zet(kop(k.n), M, y, V); y += 60;
      k.punten.forEach((p, i) => {
        x.font = V; const pb = p.prijs ? Math.min(300, x.measureText(p.prijs).width) : 0; const tx = M + x.measureText('00  ').width;
        zet(String(i + 1).padStart(2, '0'), M, y, V);
        if (pb && echt) { x.font = V; x.textAlign = 'right'; x.fillStyle = Z; x.fillText(p.prijs, W - M, y, 300); }
        x.font = V; for (const r of regels(p.tekst, W - M - tx - (pb ? pb + 28 : 0))) { zet(r, tx, y, V); y += 42; }
        if (p.status) { zet(p.status, tx, y - 2, K, G); y += 38; }
        y += 18;
      });
      lijn(y - 22); y += 28;
      if (k.totaal) { zet('Samen', M, y, V); zet(k.totaal, W - M, y, V, Z, 'right'); y += 56; }
      const F2 = `400 22px ${F}`; x.font = F2; for (const r of regels([k.met ? PRIJS : '', VOET].filter(Boolean).join(' '), W - 2 * M)) { zet(r, M, y, F2, G); y += 32; }
      return y + 14;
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
  /* ---------- PDF: dezelfde lijst, gewone tekst op A4 ---------- */
  $('[data-pt-pdf]').addEventListener('click', () => {
    const k = kies(); const d = new window.adonisPdf.Doc({ titel: `${P.titel} ${P.kenteken || P.nummer}`, mono: true, voet: P.zaak });
    d.tekst(P.zaak, { size: 10 }).tekst(P.titel, { size: 17, vet: true, na: 4 }).lijn().velden(P.info, { kolommen: 1, naamBreed: 120, size: 10 });
    d.y += 4; d.lijn().tekst(kop(k.n), { vet: true, size: 10.5, na: 4 });
    if (k.n) d.tabel([{ t: 'Nr', w: 7 }, { t: 'Omschrijving', w: 73 }, { t: k.met ? 'Prijs' : '', w: 20, rechts: true }], [...k.punten.map((p, i) => [String(i + 1).padStart(2, '0'), [{ t: p.tekst, vet: true }, { t: p.status, grijs: .35, size: 9 }], p.prijs]), ...(k.totaal ? [['', [{ t: 'Samen', vet: true }], [{ t: k.totaal, vet: true }]]] : [])], { size: 10 });
    d.y += 4; d.tekst([k.met ? PRIJS : '', VOET].filter(Boolean).join(' '), { size: 8, grijs: .35 }); window.adonisPdf.geef(d);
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
    const k = kies(); const met = !!pr && pr.checked; let n = 0;
    for (const b of boxes) {
      const li = b.closest('li'); li.classList.toggle('is-uit', !b.checked);
      li.querySelector('[data-pt-nr]').textContent = b.checked ? String(++n).padStart(2, '0') : '--';
      li.querySelector('[data-pt-prijs]').textContent = met ? prijsVan(P.punten[b.dataset.pt]) : '';
    }
    $('[data-pt-tel]').textContent = kop(k.n);
    const t = $('[data-pt-totaal]'); t.hidden = !k.totaal; t.textContent = k.totaal ? `Samen ${k.totaal}` : '';
    $('.pt-voet').classList.toggle('geen-prijzen', !k.met);
    $('[data-pt-wa]').href = `https://wa.me/${P.tel}?text=${encodeURIComponent(tekst(k))}`;
    maak(k);
  }
  doc.addEventListener('change', bij); bij();
})();
