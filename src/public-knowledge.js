'use strict';
/**
 * Autokennis openbaar (Systeem → Autokennis openbaar; standaard uit): /kennis, zonder inloggen te bekijken.
 *
 * De openbare pagina's krijgen alleen de gegevens uit snapshot() hieronder, nooit rijen uit de database. Daar staat in:
 *  - goedgekeurde oplossingen, zonder schrijver, nakijker, datum en werkopdracht;
 *  - goedgekeurde vloeistoffen en maten;
 *  - welke motorolie er is gebruikt, als dat uit minstens twee werkopdrachten blijkt.
 * Vrije tekst uit werkopdrachten (onderdelen, werkzaamheden, bevindingen) en aantallen auto's blijven binnen.
 * Staat er in een oplossing toch een naam, kenteken, telefoonnummer, e-mailadres of chassisnummer, dan wordt dat "…".
 */
const { db } = require('./db');
const settings = require('./settings');
const orders = require('./orders');
const features = require('./features');
const plates = require('./plates');
const K = require('./car-knowledge');

const KEY = 'autokennis-openbaar';
const isOn = () => settings.get(KEY, false) === true && features.state().autokennis;
function setOn(on) { settings.set(KEY, !!on); reset(); }

/* ---------- persoonsgegevens uit vrije tekst halen ---------- */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FUNCTIE = /^(monteur|balie|kantoor|garage|werkplaats|admin|beheer|beheerder|adonis|chef|stagiair)$/i;
function cleaner() {
  const names = new Set();
  for (const u of db.prepare('SELECT name, username FROM users').all()) {
    for (const n of [u.name, u.username, String(u.name || '').split(/\s+/)[0]]) {
      const t = String(n || '').trim(); if (t.length >= 3 && !FUNCTIE.test(t)) names.add(t);
    }
  }
  const staff = names.size ? new RegExp(`(?<![\\p{L}\\d])(?:${[...names].sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\p{L}\\d])`, 'giu') : null;
  const klanten = []; const kentekens = new Set();
  for (const c of db.prepare('SELECT plate_key, naam FROM customers').all()) {
    if (/\d/.test(c.plate_key) && /[A-Z]/.test(c.plate_key) && c.plate_key.length >= 4) kentekens.add(c.plate_key);
    const n = String(c.naam || '').trim().toLowerCase(); if (n.length >= 6 && /\s/.test(n)) klanten.push(n);
  }
  return (text) => {
    let t = String(text || '')
      .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '…')
      .replace(/(?:(?:\+|00)31[\s-]?|\b0)6[\s-]?\d(?:[\s-]?\d){7}\b/g, '…')
      .replace(/(?:(?:\+|00)31[\s-]?\d{2,3}|\b0\d{2,3})[\s-]\d{6,7}\b/g, '…')
      .replace(/\b(?=[A-HJ-NPR-Z]*\d)(?=\d*[A-HJ-NPR-Z])[A-HJ-NPR-Z0-9]{17}\b/gi, '…')
      .replace(/\b[A-Z0-9]{1,3}-[A-Z0-9]{1,3}-[A-Z0-9]{1,3}\b/g, (m) => (plates.plateInfo(m, '').country === 'NL' ? '…' : m));
    // Kentekens van klanten, ook zonder streepjes of met spaties.
    for (const n of [3, 2, 1]) {
      const re = new RegExp(`(?<![A-Za-z0-9])[A-Za-z0-9]+(?:[ .-][A-Za-z0-9]+){${n - 1}}(?![A-Za-z0-9])`, 'g');
      let m;
      while ((m = re.exec(t))) {
        if (kentekens.has(m[0].toUpperCase().replace(/[^A-Z0-9]/g, ''))) t = t.slice(0, m.index) + '…' + t.slice(m.index + m[0].length);
        re.lastIndex = m.index + 1; // overlappende woorden ook bekijken
        while (re.lastIndex < t.length && /[A-Za-z0-9]/.test(t[re.lastIndex - 1])) re.lastIndex++;
      }
    }
    const laag = t.toLowerCase();
    for (const n of klanten) if (laag.includes(n)) t = t.replace(new RegExp(esc(n), 'gi'), '…');
    return staff ? t.replace(staff, '…') : t;
  };
}

/* ---------- alles wat openbaar is ---------- */
let oil = { at: 0, map: new Map() };
/** Motorolie per motor uit alle werkopdrachten; hooguit eens per uur opnieuw geteld. */
function oilMap() {
  if (Date.now() - oil.at < 3600e3) return oil.map;
  const cars = new Map(K.cars().filter((c) => c.motor).map((c) => [c.id, c])); const rows = new Map();
  for (const o of db.prepare('SELECT customer_id, data, datum_invoer FROM orders').iterate()) {
    const c = cars.get(o.customer_id); if (!c) continue;
    const k = [c.merk, c.model, c.motor].join('|'); let d; try { d = orders.parseOrderData(o.data); } catch { continue; }
    if (!rows.has(k)) rows.set(k, { car: c, list: [] });
    rows.get(k).list.push({ d, datum_invoer: o.datum_invoer });
  }
  const map = new Map();
  for (const [k, r] of rows) {
    const olie = K.oilHistory(r.list).filter((o) => o.n >= 2).slice(0, 2).map((o) => ({ type: o.type, liter: o.liter }));
    if (olie.length) map.set(k, { car: r.car, olie });
  }
  oil = { at: Date.now(), map };
  return map;
}

let snap = { at: 0, stamp: '', data: null };
function reset() { snap = { at: 0, stamp: '', data: null }; }
const L = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const bron = (r) => { let b = []; try { b = JSON.parse(r.bronnen); } catch { /* geen */ } return (Array.isArray(b) ? b : []).filter((u) => /^https?:\/\//.test(u) && host(u)).map((u) => ({ url: u, host: host(u) })); };

function snapshot() {
  const st = db.prepare(`SELECT (SELECT COUNT(*) || '/' || COALESCE(MAX(updated_at), '') FROM car_tips) || '|' || (SELECT COUNT(*) || '/' || COALESCE(MAX(updated_at), '') FROM car_specs) AS s`).get().s;
  if (snap.data && snap.stamp === st && Date.now() - snap.at < 600e3) return snap.data;
  const clean = cleaner(); const merken = new Map(); const namen = new Map();
  for (const c of K.cars()) { namen.set(`${c.merk}|${c.model}`, [c.merkNaam, c.modelNaam]); if (c.motor) namen.set(`${c.merk}|${c.model}|${c.motor}`, c.motorNaam); }
  const tips = db.prepare("SELECT * FROM car_tips WHERE status = 'goed' ORDER BY updated_at DESC, id DESC").all();
  const specs = db.prepare("SELECT * FROM car_specs WHERE status = 'goed'").all();
  for (const t of tips) if (t.model && !namen.has(`${t.merk}|${t.model}`)) namen.set(`${t.merk}|${t.model}`, [t.merk_naam, t.model_naam]);
  const brand = (key, naam) => { if (!merken.has(key)) merken.set(key, { merk: key, naam, tips: [], modellen: new Map() }); return merken.get(key); };
  const model = (mk, mo) => {
    const n = namen.get(`${mk}|${mo}`); if (!n) return null;
    const b = brand(mk, n[0]); if (!b.modellen.has(mo)) b.modellen.set(mo, { model: mo, naam: n[1], tips: [], motoren: new Map() });
    return b.modellen.get(mo);
  };
  const motor = (m, key, naam) => { if (!m.motoren.has(key)) m.motoren.set(key, { naam, olie: [], specs: [] }); return m.motoren.get(key); };
  const alle = [];
  for (const t of tips) {
    const v = {
      auto: [t.merk_naam, t.model_naam || 'alle modellen'].join(' '), motor: t.motor_naam.split(' · ')[0],
      jaren: t.jaar_van || t.jaar_tot ? `${t.jaar_van || '…'}–${t.jaar_tot || 'nu'}` : '', systeem: K.SYSTEMEN[t.systeem] || K.SYSTEMEN.overig,
      titel: clean(t.titel), foutcodes: t.foutcodes.split(', ').filter(Boolean), klachten: L(clean(t.klachten)), oorzaken: L(clean(t.oorzaken)), oplossing: L(clean(t.oplossing)), bronnen: bron(t),
    };
    const at = t.model ? model(t.merk, t.model) : brand(t.merk, t.merk_naam);
    if (at) { at.tips.push(v); alle.push(v); }
  }
  for (const g of specs) {
    const m = model(g.merk, g.model); const naam = namen.get(`${g.merk}|${g.model}|${g.motor}`);
    if (!m || !naam || !K.SPECS[g.soort]) continue;
    motor(m, g.motor, naam).specs.push({ soort: K.SPECS[g.soort], waarde: [g.waarde, g.hoeveelheid].filter(Boolean).map(clean).join(' · '), opmerking: clean(g.opmerking), bronnen: bron(g) });
  }
  for (const { car, olie } of oilMap().values()) { const m = model(car.merk, car.model); if (m) motor(m, car.motor, car.motorNaam).olie = olie; }
  const nl = (a, b) => a.naam.localeCompare(b.naam, 'nl', { numeric: true });
  const data = {
    tips: alle,
    merken: [...merken.values()].map((b) => ({ ...b, modellen: [...b.modellen.values()].map((m) => ({ ...m, motoren: [...m.motoren.values()].sort(nl) })).sort(nl) })).sort(nl),
  };
  snap = { at: Date.now(), stamp: st, data };
  return data;
}
function search(q) {
  const words = K.fold(q).split(/[\s,]+/).filter(Boolean).slice(0, 8); const s = snapshot();
  if (!words.length) return { tips: [], modellen: [] };
  const hit = (...t) => { const h = K.fold(t.flat().join(' ').slice(0, 400)) + ' ' + t.flat().map((x) => K.fold(x)).join(' '); return words.every((w) => h.includes(w)); };
  return {
    tips: s.tips.filter((t) => hit(t.auto, t.motor, t.titel, t.foutcodes, t.klachten, t.oorzaken, t.oplossing)).slice(0, 60),
    modellen: s.merken.flatMap((b) => b.modellen.map((m) => ({ ...m, merk: b.merk, merkNaam: b.naam }))).filter((m) => hit(m.merkNaam, m.naam)).slice(0, 12),
  };
}

/** Vóór de sessies: bezoekers krijgen geen koekje, en deze pagina's weten niet wie er kijkt. */
function register(app, branding) {
  const url = (merk, model) => '/kennis?' + new URLSearchParams(model ? { merk, model } : { merk });
  app.get('/kennis', (req, res, next) => {
    if (!isOn()) return next(); // uit: gewoon de inlogpagina
    res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-cache' });
    const s = (v) => (typeof v === 'string' ? v.trim().slice(0, 120) : '');
    const q = s(req.query.q); const data = snapshot();
    const merk = q ? null : data.merken.find((b) => b.merk === s(req.query.merk)) || null;
    const model = merk ? merk.modellen.find((m) => m.model === s(req.query.model)) || null : null;
    const weg = !q && ((s(req.query.merk) && !merk) || (s(req.query.model) && !model));
    res.status(weg ? 404 : 200).render('kennis', { brand: branding.get(), q, merk, model, weg, data, gevonden: q ? search(q) : null, url,
      title: [q ? `Zoeken: ${q}` : model ? `${merk.naam} ${model.naam}` : merk ? merk.naam : '', 'Autokennis'].filter(Boolean).join(' · ') });
  });
}

module.exports = { register, isOn, setOn, reset, snapshot, search, cleaner };
