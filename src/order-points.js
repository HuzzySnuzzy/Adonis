'use strict';
/**
 * APK-punten van een werkopdracht (Aantekeningen van de werkplaats / APK-advies), netjes voor de klant:
 * om af te drukken, als PDF op te slaan of te delen via WhatsApp. Zie views/order-points.ejs en public/js/order-points.js.
 */
const orders = require('./orders');
const plates = require('./plates');

/** Bedrag zoals getypt ("1.250,-", "85", "€ 42,50") naar een getal, of null. */
function money(v) {
  let s = String(v || '').replace(/,-+\s*$/, '').replace(/[€\s]/g, '');
  if (!/^\d[\d.,]*$/.test(s)) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
/** Eerste mobiele (of internationale) nummer uit de telefoonvelden, zoals WhatsApp het wil: 31612345678. Anders ''. */
function whatsappNr(...velden) {
  for (const v of velden) {
    const t = String(v || '');
    const nl = /(?:(?:\+|00)31[\s.-]*(?:\(0\))?|(?<!\d)0)[\s.-]*6((?:[\s.-]*\d){8})/.exec(t);
    if (nl) return '316' + nl[1].replace(/\D/g, '');
    const inter = /(?:\+|(?<!\d)00)(?!31)[1-9](?:[\s().-]*\d){8,13}/.exec(t);
    if (inter) return inter[0].replace(/\D/g, '').replace(/^00/, '');
  }
  return '';
}
// Waarschijnlijk een notitie voor de werkplaats zelf: staat standaard uit (aanzetten kan altijd).
const INTERN = /\bklant\b|\bbellen\b|\bgebeld\b|\bbetaald\b|\bfactu|(?:\+31|\b0)[\s-]?\d(?:[\s-]?\d){8}\b/i;

// Eén doorlopende lijst, zoals een foutcodelijst: noodzakelijk eerst, met de soort als regel eronder.
const SOORTEN = { noodzaak: 'Noodzakelijk', '': '', geen: 'Advies, geen noodzaak', garantie: 'Garantie' };
const VOLGORDE = Object.keys(SOORTEN);

function build(order, customer) {
  const d = orders.parseOrderData(order.data); const a = d.achter; const k = a.keuring;
  const punten = a.advies.filter((r) => r.tekst.trim()).map((r) => ({
    tekst: r.tekst.trim(), soort: r.soort, prijs: money(r.kosten), prijsTekst: r.kosten.trim(), niet: r.besluit === 'niet', vink: !!r.check, uit: INTERN.test(r.tekst),
  }));
  // Extra bladen "Achterkant": het vak APK / afkeurpunten, één punt per regel.
  for (const p of d.paginas || []) {
    if (p && p.soort === 'achter') for (const t of String(p.apk || '').split('\n').map((x) => x.replace(/^[-–•*\s]+/, '').trim()).filter(Boolean)) {
      punten.push({ tekst: t, soort: '', prijs: null, prijsTekst: '', niet: false, vink: false, uit: INTERN.test(t) });
    }
  }
  for (const p of punten) p.status = [SOORTEN[p.soort], p.niet ? 'niet uitvoeren' : ''].filter(Boolean).join(', ');
  punten.sort((x, y) => VOLGORDE.indexOf(x.soort) - VOLGORDE.indexOf(y.soort));
  const c = customer || {}; const kenteken = d.kenteken || c.kenteken || '';
  const plaat = kenteken ? plates.plateInfo(kenteken) : null;
  const apk = orders.isApkOrder(d); const uitslag = k.geen ? '' : k.goed ? 'goed' : k.af ? 'af' : '';
  const km = parseInt(String(d.km_in || '').replace(/\D/g, ''), 10);
  return {
    titel: apk || uitslag ? 'APK-punten' : 'Aandachtspunten', uitslag, kenteken: plaat ? plaat.text : '', geel: !!plaat && plaat.country === 'NL', auto: d.merk_type || c.merk_type || '',
    km: km > 0 ? km : null, datum: order.klaar_at || order.datum_invoer || '', nummer: orders.fmtNr(order.nummer), punten, begroot: money(a.begroot),
    tel: whatsappNr(d.tel_prive, d.tel_zaak, c.tel_prive, c.tel_zaak),
  };
}
module.exports = { INTERN, build, money, whatsappNr };
