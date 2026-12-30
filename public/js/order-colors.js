'use strict';
/*
 * Kleuren in de werkopdracht die meteen iets zeggen (klassiek en modern, alleen op het scherm; niet op papier):
 *  - APK-datum: rood = verlopen, oranje = binnen 60 dagen, groen = nog lang geldig.
 *  - Datum gereed: rood = voorbij en nog niet klaar, oranje = vandaag of morgen.
 *  - Leenauto: oranje zolang hij is meegegeven en nog niet terug is.
 * Alleen bij werk dat nog loopt: een oude, afgeronde werkopdracht hoeft niet rood te worden omdat de datum voorbij is.
 */
(function () {
  const form = document.getElementById('orderForm');
  if (!form || !['open', 'wacht'].includes(form.dataset.status || 'open') || /\/importeren\//.test(form.getAttribute('action') || '')) return;
  const f = (name) => form.querySelector(`[name="${CSS.escape(name)}"]`);
  const val = (name) => ((f(name) || {}).value || '').trim();
  function days(iso) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso); if (!m) return null;
    const n = new Date();
    return Math.round((Date.UTC(+m[1], m[2] - 1, +m[3]) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
  }
  const dagen = (n) => `${n} dag${n === 1 ? '' : 'en'}`;
  // Kort seintje in het vak; de hele uitleg staat in de titel (aanwijzen of ingedrukt houden).
  function tone(input, t, hint, title = '') {
    if (!input) return;
    const box = input.closest('.cell, .wom-field, td') || input.parentElement;
    if (t) box.dataset.tone = t; else delete box.dataset.tone;
    let el = box.querySelector('.tone-hint');
    if (!hint) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('span'); el.className = 'tone-hint'; (box.querySelector('.wom-lbl') || box).append(el); }
    if (el.textContent !== hint) el.textContent = hint;
    el.title = title;
  }
  function update() {
    const a = days(val('d[apk_datum]'));
    const goed = (f('d[achter][keuring][goed]') || {}).checked;
    if (a === null || goed) tone(f('d[apk_datum]'), a === null ? '' : 'ok', '');
    else if (a < 0) tone(f('d[apk_datum]'), 'bad', 'verlopen', `APK is ${dagen(-a)} geleden verlopen`);
    else if (a <= 60) tone(f('d[apk_datum]'), 'warn', a === 0 ? 'vandaag' : dagen(a), `APK verloopt ${a === 0 ? 'vandaag' : 'over ' + dagen(a)}`);
    else tone(f('d[apk_datum]'), 'ok', '');
    const g = days(val('d[datum_gereed]'));
    if (g === null || g > 1) tone(f('d[datum_gereed]'), '', '');
    else if (g < 0) tone(f('d[datum_gereed]'), 'bad', 'te laat', `Datum gereed was ${dagen(-g)} geleden`);
    else tone(f('d[datum_gereed]'), 'warn', g ? 'morgen' : 'vandaag');
    const L = (k) => val(`d[achter][leenauto][${k}]`);
    const mee = document.querySelector('[name="d[achter][leenauto][mee]"]:checked');
    const uit = !(mee && mee.value === 'nee') && (L('vertrek_dd') || L('vertrek_km')) && !L('retour_dd') && !L('retour_km');
    tone(f('d[achter][leenauto][retour_dd]'), uit ? 'warn' : '', uit ? 'nog niet terug' : '');
  }
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
