'use strict';
/* Werkopdracht als PDF: leest wat er nu op het formulier staat (ook als het nog niet is opgeslagen); alleen ingevulde vakken komen erin. */
(() => {
  const form = document.getElementById('orderForm'); if (!form || !window.adonisPdf) return;
  const el = (n) => form.querySelectorAll(`[name="${n}"]`);
  const veld = (pad) => 'd' + pad.split('.').map((k) => `[${k}]`).join('');
  /** Waarde van een vak: tekst, het gekozen rondje, of true/false bij een vakje. */
  function v(pad) {
    const L = [...el(veld(pad))]; if (!L.length) return '';
    if (L[0].type === 'radio') return (L.find((r) => r.checked) || {}).value || '';
    if (L[0].type === 'checkbox') return L[0].checked;
    const w = L[L.length - 1].value.trim(); return L[0].type === 'date' ? dmy(w) : w;
  }
  const dmy = (s) => (/^\d{4}-\d\d-\d\d$/.test(s) ? s.split('-').reverse().join('-') : s);
  const plus = (a, b) => (a ? a + b : ''); const jn = (s) => (s === 'ja' ? 'Ja' : s === 'nee' ? 'Nee' : '');
  const rij = (basis, n, keys) => Array.from({ length: n }, (_, i) => Object.fromEntries(keys.map((k) => [k, v(`${basis}.${i}.${k}`)]))).filter((r) => keys.some((k) => r[k]));
  const tel = (basis, key) => { let n = 0; while (el(veld(`${basis}.${n}.${key}`)).length) n++; return n; };
  function werk(p) {
    if (tel(p + 'werk_regels', 'omschrijving')) return rij(p + 'werk_regels', tel(p + 'werk_regels', 'omschrijving'), ['check', 'omschrijving', 'code', 'tijd']);
    const K = ['check', 'omschrijving', 'code', 'tijd']; const L = K.map((k) => { const t = el(veld(`${p}werk_${k}`))[0]; return t ? t.value.split('\n') : []; });
    return Array.from({ length: Math.max(0, ...L.map((l) => l.length)) }, (_, i) => Object.fromEntries(K.map((k, j) => [k, (L[j][i] || '').trim()]))).filter((r) => K.some((k) => r[k]));
  }
  const delen = (p) => {
    const L = rij(p + 'onderdelen', tel(p + 'onderdelen', 'omschrijving'), ['nr', 'omschrijving', 'aantal', 'prijs']);
    // Onderste regel van de voorkant is het olietype: "Helar 5W30" staat daar in het vak van het onderdeelnummer.
    const o = !p && form.querySelector('[data-olietype]'); const r = L[L.length - 1];
    if (o && r && o.value.trim() === r.nr && r.nr && !r.omschrijving) { r.omschrijving = r.nr; r.nr = 'Olietype'; }
    return L;
  };

  function maak(zaak) {
    const nr = (el('nummer')[0] || {}).value || ''; const kent = v('kenteken');
    const d = new window.adonisPdf.Doc({ titel: `Werkopdracht ${nr} ${kent}`.replace(/\s+/g, ' ').trim(), voet: `${zaak} · Werkopdracht ${nr}` });
    d.tekst(zaak, { size: 9, grijs: .35 }); d.tekst(`Werkopdracht ${nr}`, { size: 18, vet: true, na: 2 }); d.tekst([kent, v('merk_type')].filter(Boolean).join('  ·  '), { size: 12, vet: true, na: 4 }).lijn();
    d.velden([['Naam', v('naam')], ['Datum', dmy((el('datum_invoer')[0] || {}).value || '') + (v('tijd') ? ', ' + v('tijd') + ' uur' : '')], ['Adres', v('adres')], ['Datum gereed', v('datum_gereed')], ['Plaats', v('plaats')], ['Monteur', v('monteur')],
      ['Tel. privé', v('tel_prive')], ['Km-stand', [v('km_in') && v('km_in') + ' (in)', v('km_uit') && v('km_uit') + ' (uit)'].filter(Boolean).join(', ')], ['Tel. zaak', v('tel_zaak')], ['APK-datum', v('apk_datum')], ['Klantnr.', v('klantnr')], ['Datum deel I', v('datum_deel1')],
      ['Chassisnr.', v('chassisnummer')], ['Alarmcode', v('alarmcode')], ['Beurt bij km', v('servicebeurt_km')], ['Alle reparaties', jn(v('alle_reparaties'))], ['Bellen boven', plus(v('contact_boven') && '€ ', v('contact_boven'))]]);
    for (const [k, t] of [['Klachten van de klant', v('klachten')], ['Wat moet er gebeuren / afspraken', v('afspraken')]]) if (t) d.kop(k).tekst(t);

    const blad = []; while (el(`d[paginas][${blad.length}][soort]`).length) blad.push(v(`paginas.${blad.length}.soort`));
    const p = ['', ...blad.map((s, i) => (s === 'voor' ? `paginas.${i}.` : null)).filter(Boolean)];
    const W = p.flatMap(werk); if (W.length) d.kop('Werkzaamheden').tabel([{ t: 'Klaar', w: 8 }, { t: 'Omschrijving', w: 68 }, { t: 'Code', w: 12 }, { t: 'Tijd', w: 12 }], W.map((r) => [r.check, r.omschrijving, r.code, r.tijd]));
    const D = p.flatMap(delen); if (D.length) d.kop('Onderdelen').tabel([{ t: 'Nummer', w: 24 }, { t: 'Omschrijving', w: 48 }, { t: 'Aantal', w: 12, rechts: true }, { t: 'Prijs p.st.', w: 16, rechts: true }], D.map((r) => [r.nr, r.omschrijving, r.aantal, r.prijs]));
    const F = [['motorolie', 'Motorolie'], ['cardanolie', 'Cardan-/versnellingsbakolie'], ['atf', 'ATF-olie'], ['koelvloeistof', 'Koelvloeistof'], ['remvloeistof', 'Remvloeistof'], ['ruitensproeier', 'Ruitensproeiervloeistof'], ['koudemiddel', 'Koudemiddel (airco)'], ['extra1', ''], ['extra2', '']]
      .map(([k, n]) => { const q = 'vloeistoffen.' + k + '.'; const i = v(q + 'info'); const i2 = v(q + 'info2'); return [[n, k === 'motorolie' && (i || i2) ? `${i}w${i2}` : i + (k === 'koelvloeistof' && i ? ' °C' : '')].filter(Boolean).join(' '), plus(v(q + 'liter'), ' l'), v(q + 'prijs'), i || i2 || v(q + 'liter') || v(q + 'prijs')]; });
    const q = 'diversen.'; const X = (n, ...w) => [[n, ...w.filter(Boolean)].filter(Boolean).join(' '), '', '', w.some(Boolean)]; const met = (r, prijs) => { r[2] = v(q + prijs); r[3] = r[3] || r[2]; return r; };
    const O = [met(X('Servicewagen', plus(v(q + 'servicewagen_km'), ' km')), 'servicewagen_prijs'), met(X('Leenauto', plus(v(q + 'leenauto_km'), ' km')), 'leenauto_prijs'), met(X('Werk derden', v(q + 'werk_derden')), 'werk_derden_prijs'),
      met(X('', v(q + 'apk') && 'APK', v(q + 'afmeldkosten') && 'Afmeldkosten'), 'apk_prijs'), met(X('Testapparatuur', v(q + 'testapparatuur')), 'testapparatuur_prijs'), met(X('', v(q + 'extra')), 'extra_prijs'),
      met(X('', v(q + 'uitlijnen') && 'Uitlijnen', v(q + 'balanceren') && 'Balanceren'), 'uitlijnen_prijs'), met(X('Kleinmateriaal', v(q + 'kleinmateriaal')), 'kleinmateriaal_prijs'), met(X('Milieutoeslag', v(q + 'milieutoeslag')), 'milieutoeslag_prijs')];
    const V = [...F, ...O].filter((r) => r[3]); if (V.length) d.kop('Vloeistoffen en diversen').tabel([{ t: 'Omschrijving', w: 68 }, { t: 'Liter', w: 14, rechts: true }, { t: 'Prijs p.eenh.', w: 18, rechts: true }], V.map((r) => r.slice(0, 3)));

    const S = { garantie: 'Garantie', noodzaak: 'Noodzaak', geen: 'Geen noodzaak' };
    const A = rij('achter.advies', tel('achter.advies', 'tekst'), ['check', 'tekst', 'soort', 'kosten']); const begroot = v('achter.begroot');
    if (A.length) d.kop('Aantekeningen van de werkplaats / APK-advies').tabel([{ t: 'Klaar', w: 8 }, { t: 'Omschrijving', w: 58 }, { t: '', w: 18 }, { t: 'Kosten incl.', w: 16, rechts: true }], [...A.map((r) => [r.check ? 'V' : '', r.tekst, S[r.soort] || '', r.kosten]), ...(begroot ? [['', [{ t: 'Totaal begroot', vet: true }], '', [{ t: begroot, vet: true }]]] : [])]);
    const k = 'achter.keuring.'; const uitslag = v(k + 'geen') ? 'Geen APK gedaan' : v(k + 'af') ? 'Afgekeurd' : v(k + 'goed') ? 'Goedgekeurd' : v(k + 'apk') ? 'APK' : '';
    const M = [['Uitslag APK', uitslag], ['Motorcode', v('achter.motor.code') || v(k + 'motorcode')], ['Brandstof', v('achter.motor.brandstof')], ['Cilinderinhoud', plus(v('achter.motor.cc'), ' cc')], ['Vermogen', plus(v('achter.motor.kw'), ' kW')], ['Versnellingsbak', v('achter.motor.bak')], ['Distributie', v('achter.motor.distributie')],
      ['Metingen', [v(k + 'roet') && 'Roetmeting', v(k + 'viergas') && 'Viergastest'].filter(Boolean).join(', ')], ['Olietemperatuur', [v(k + 'olie_min') && 'min. ' + v(k + 'olie_min'), v(k + 'olie_test') && 'test ' + v(k + 'olie_test')].filter(Boolean).join(', ')], ['Stationair', [v(k + 'stationair'), v(k + 'stationair_tot')].filter(Boolean).join(' tot ')], ['Afregeltoerental', [v(k + 'afregel'), v(k + 'afregel_tot')].filter(Boolean).join(' tot ')], ['Max. K-waarde', v(k + 'k_waarde')]];
    if (M.some((r) => r[1])) d.kop('Keuring en motor').velden(M);
    const B = [['Banden', [v('achter.band_merk'), v('achter.band_type')].filter(Boolean).join(' ')], ['Maat', v('achter.band_maat')], ...Object.entries({ lv: 'Linksvoor', rv: 'Rechtsvoor', la: 'Linksachter', ra: 'Rechtsachter', reserve: 'Reservewiel' }).map(([w, n]) => [n, plus(v(`achter.banden.${w}.profiel`), ' mm')])];
    if (B.some((r) => r[1])) d.kop('Banden').velden(B);
    const U = rij('achter.uren', tel('achter.uren', 'naam'), ['datum', 'naam', 'uren', 'tarief', 'bedrag']); if (U.length) d.kop('Uren').tabel([{ t: 'Datum', w: 18 }, { t: 'Naam', w: 40 }, { t: 'Uren', w: 12, rechts: true }, { t: 'Tarief', w: 14, rechts: true }, { t: 'Bedrag', w: 16, rechts: true }], U.map((r) => [dmy(r.datum), r.naam, r.uren, r.tarief, r.bedrag]));
    const l = 'achter.leenauto.'; const Lt = (s) => [plus(v(l + s + '_km'), ' km'), v(l + s + '_dd'), plus(v(l + s + '_om'), ' uur')].filter(Boolean).join(', ');
    const L = [['Leenauto mee', jn(v(l + 'mee'))], ['Getankt', jn(v(l + 'getankt'))], ['Merk/type', v(l + 'merk_type')], ['Kenteken', v(l + 'kenteken')], ['Vertrek', Lt('vertrek')], ['Retour', Lt('retour')], ['Huurtarief', [v(l + 'tarief'), { halve: 'per ½ dag', dag: 'per dag' }[v(l + 'per')]].filter(Boolean).join(' ')]]; if (L.some((r) => r[1])) d.kop('Leenauto').velden(L);
    const E = [['Factuurnummer', v('faktuurnr')], ['Gewerkte uren', [v('totaal_uren'), v('tarief') && '× ' + v('tarief'), v('bedrag') && '= ' + v('bedrag')].filter(Boolean).join(' ')]]; if (E.some((r) => r[1])) d.kop('Factuur').velden(E);
    blad.forEach((s, i) => { const b = `paginas.${i}.`; const T = s === 'achter' ? [['APK / afkeurpunten', 'apk'], ['Aandachtspunten', 'aandachtspunten'], ['Notities', 'notities']] : s === 'blanco' ? [[v(b + 'titel') || 'Extra blad', 'tekst']] : []; for (const [n, f] of T) if (v(b + f)) d.kop(n).tekst(v(b + f)); });
    return d;
  }
  document.addEventListener('click', (e) => { const k = e.target.closest('[data-order-pdf]'); if (k) window.adonisPdf.geef(maak(k.dataset.zaak || '')); });
})();
