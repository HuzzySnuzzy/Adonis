'use strict';
/**
 * Autokennis: een naslag per automerk, model en motor, opgebouwd uit drie bronnen:
 *  1. de eigen werkopdrachten (olie, onderdelen, werkzaamheden, bevindingen) – telkens opnieuw geteld, niets opgeslagen;
 *  2. oplossingen die monteurs zelf opschrijven: foutcode → klachten → oorzaken → oplossing;
 *  3. wat Claude op internet opzoekt, met bronnen. Dat blijft "nog niet gecontroleerd" tot iemand het goedkeurt,
 *     en komt tot die tijd niet op de werkopdracht (verkeerde olie kan een motor beschadigen).
 */
const { db, plateKey } = require('./db');
const orders = require('./orders');
const ai = require('./ai');
const importer = require('./import');
const { modelOf } = require('./model-bulletins');
require('./rdw'); // zorgt voor de RDW-kolommen bij de klanten

db.exec(`
  CREATE TABLE IF NOT EXISTS car_tips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    merk TEXT NOT NULL,                       -- sleutel (kleine letters)
    model TEXT NOT NULL DEFAULT '',           -- sleutel; leeg = alle modellen van dit merk
    motor TEXT NOT NULL DEFAULT '',           -- sleutel van de motor; leeg = alle motoren
    merk_naam TEXT NOT NULL DEFAULT '', model_naam TEXT NOT NULL DEFAULT '', motor_naam TEXT NOT NULL DEFAULT '',
    jaar_van INTEGER, jaar_tot INTEGER,
    systeem TEXT NOT NULL DEFAULT 'overig',
    foutcodes TEXT NOT NULL DEFAULT '',
    titel TEXT NOT NULL,
    klachten TEXT NOT NULL DEFAULT '', oorzaken TEXT NOT NULL DEFAULT '', oplossing TEXT NOT NULL DEFAULT '',
    herkomst TEXT NOT NULL DEFAULT 'monteur', -- monteur | claude
    status TEXT NOT NULL DEFAULT 'goed',      -- goed | controle
    bronnen TEXT NOT NULL DEFAULT '[]',
    order_id INTEGER,                         -- werkopdracht waar de tip vandaan komt
    by_name TEXT NOT NULL DEFAULT '', by_user INTEGER, checked_name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS car_tips_type ON car_tips(merk, model);
  CREATE TABLE IF NOT EXISTS car_specs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    merk TEXT NOT NULL, model TEXT NOT NULL, motor TEXT NOT NULL DEFAULT '',
    soort TEXT NOT NULL, waarde TEXT NOT NULL DEFAULT '', hoeveelheid TEXT NOT NULL DEFAULT '', opmerking TEXT NOT NULL DEFAULT '',
    herkomst TEXT NOT NULL DEFAULT 'monteur', status TEXT NOT NULL DEFAULT 'goed', bronnen TEXT NOT NULL DEFAULT '[]',
    by_name TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (merk, model, motor, soort)
  );
  CREATE TABLE IF NOT EXISTS car_lookups (
    key TEXT PRIMARY KEY, status TEXT NOT NULL, error TEXT NOT NULL DEFAULT '', gevonden INTEGER NOT NULL DEFAULT 0,
    by_name TEXT NOT NULL DEFAULT '', at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);
// Bij het afsluiten onderbroken: opnieuw te proberen.
db.prepare("UPDATE car_lookups SET status = 'mislukt', error = 'Het opzoeken is onderbroken. Probeer het opnieuw.' WHERE status = 'bezig'").run();

class KnowledgeError extends Error {}

const SYSTEMEN = {
  motor: 'Motor', brandstof: 'Brandstof en uitlaat', koeling: 'Koeling en klimaat', aandrijving: 'Koppeling en versnellingsbak',
  remmen: 'Remmen en ABS', onderstel: 'Onderstel en stuur', elektrisch: 'Elektrisch en verlichting', airbag: 'Airbag en gordels',
  carrosserie: 'Carrosserie en roest', overig: 'Overig',
};
const SPECS = {
  motorolie: 'Motorolie', versnellingsbak: 'Versnellingsbakolie', koelvloeistof: 'Koelvloeistof', remvloeistof: 'Remvloeistof',
  airco: 'Koudemiddel (airco)', distributie: 'Distributie', bougies: 'Bougies', wielmoment: 'Aanhaalmoment wielen',
};

/* ---------- merk, model en motor ---------- */
const clean = (s, n = 200) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const lines = (s, n = 2000) => String(s ?? '').replace(/\r/g, '').split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean).join('\n').slice(0, n);
const fold = (s) => clean(s, 400).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const MERK_ALIAS = { vw: 'volkswagen', mercedes: 'mercedes-benz', 'mercedes benz': 'mercedes-benz', alfa: 'alfa romeo', landrover: 'land rover', citroen: 'citroen' };
const MERK_NAAM = { bmw: 'BMW', mg: 'MG', ds: 'DS', byd: 'BYD', volkswagen: 'Volkswagen', 'mercedes-benz': 'Mercedes-Benz', citroen: 'Citroën', skoda: 'Škoda', 'alfa romeo': 'Alfa Romeo', 'land rover': 'Land Rover' };
const TWEE_WOORDEN = ['mercedes benz', 'alfa romeo', 'land rover', 'aston martin'];
const merkKey = (s) => { const k = fold(s); return MERK_ALIAS[k] || k; };
const merkNaam = (s) => { const k = merkKey(s); return MERK_NAAM[k] || clean(s, 40).replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase()); };
function splitCar(merk, model) {
  const all = clean(`${merk} ${model}`); const two = TWEE_WOORDEN.find((t) => fold(all).startsWith(t + ' '));
  return two ? [all.slice(0, two.length), all.slice(two.length + 1)] : [clean(merk, 40), clean(model, 60)];
}
/** De motor uit de RDW-gegevens: inhoud, brandstof en vermogen samen zijn vrijwel altijd één motor. */
function motorOf(rdw) {
  if (!rdw || !rdw.brandstof || !(rdw.cilinderinhoud || rdw.vermogenKw)) return { key: '', naam: '' };
  const fuel = clean(rdw.brandstof, 40).toLowerCase();
  return {
    key: [rdw.cilinderinhoud || 0, fuel.replace(/\s/g, ''), rdw.vermogenKw || 0].join('-'),
    naam: [rdw.cilinderinhoud ? (rdw.cilinderinhoud / 1000).toFixed(1).replace('.', ',') : '', fuel].filter(Boolean).join(' ')
      + (rdw.vermogenKw ? ` · ${rdw.vermogenKw} kW (${Math.round(rdw.vermogenKw * 1.36)} pk)` : ''),
  };
}
function carOf(c) {
  const m = c && modelOf(c);
  if (!m) return null;
  let rdw = null; try { rdw = c.rdw_json ? JSON.parse(c.rdw_json) : null; } catch { /* geen RDW */ }
  const [merk, model] = splitCar(m.merk, m.model);
  if (!merk || !model) return null;
  const motor = motorOf(rdw);
  return { id: c.id, merk: merkKey(merk), model: fold(model), merkNaam: merkNaam(merk), modelNaam: model, motor: motor.key, motorNaam: motor.naam, jaar: Number(m.jaar) || null };
}

/** Alle auto's uit het klantenbestand (opnieuw gelezen als er een klant of RDW-gegevens veranderden). */
let carCache = { stamp: null, list: [] };
function cars() {
  const s = db.prepare('SELECT COUNT(*) AS n, MAX(updated_at) AS u, MAX(rdw_at) AS r FROM customers').get();
  const stamp = `${s.n}|${s.u}|${s.r}`;
  if (carCache.stamp !== stamp) carCache = { stamp, list: db.prepare('SELECT id, merk_type, rdw_json FROM customers').all().map(carOf).filter(Boolean) };
  return carCache.list;
}
function carForPlate(kenteken) {
  const k = plateKey(kenteken || '');
  return k ? carOf(db.prepare('SELECT id, merk_type, rdw_json FROM customers WHERE plate_key = ?').get(k)) : null;
}
function typeUrl(t, extra = {}) {
  const q = new URLSearchParams({ merk: t.merk, model: t.model, ...(t.motor ? { motor: t.motor } : {}), ...extra });
  return '/autokennis/type?' + q;
}

/* ---------- index: merken en modellen ---------- */
function index() {
  const merken = new Map();
  const at = (merk, naam) => { if (!merken.has(merk)) merken.set(merk, { merk, naam, autos: 0, tips: 0, modellen: new Map() }); return merken.get(merk); };
  const mod = (b, model, naam) => { if (!b.modellen.has(model)) b.modellen.set(model, { model, naam, autos: 0, tips: 0 }); return b.modellen.get(model); };
  for (const c of cars()) { const b = at(c.merk, c.merkNaam); b.autos++; mod(b, c.model, c.modelNaam).autos++; }
  for (const t of db.prepare('SELECT merk, model, merk_naam, model_naam, COUNT(*) AS n FROM car_tips GROUP BY merk, model').all()) {
    const b = at(t.merk, t.merk_naam); b.tips += t.n; if (t.model) mod(b, t.model, t.model_naam).tips += t.n;
  }
  return [...merken.values()].map((b) => ({ ...b, modellen: [...b.modellen.values()].sort((x, y) => x.naam.localeCompare(y.naam, 'nl', { numeric: true })) }))
    .sort((x, y) => x.naam.localeCompare(y.naam, 'nl'));
}
function typeInfo(merk, model) {
  merk = merkKey(merk); model = fold(model);
  const list = cars().filter((c) => c.merk === merk && c.model === model);
  const t = db.prepare('SELECT merk_naam, model_naam FROM car_tips WHERE merk = ? AND model = ? LIMIT 1').get(merk, model);
  if (!list.length && !t) return null;
  const motoren = new Map();
  for (const c of list) {
    if (!c.motor) continue;
    const m = motoren.get(c.motor) || { key: c.motor, naam: c.motorNaam, autos: 0, van: null, tot: null };
    m.autos++; if (c.jaar) { m.van = Math.min(m.van || c.jaar, c.jaar); m.tot = Math.max(m.tot || c.jaar, c.jaar); }
    motoren.set(c.motor, m);
  }
  const jaren = list.map((c) => c.jaar).filter(Boolean);
  return {
    merk, model, merkNaam: list.length ? list[0].merkNaam : t.merk_naam, modelNaam: list.length ? list[0].modelNaam : t.model_naam,
    autos: list.length, motoren: [...motoren.values()].sort((a, b) => b.autos - a.autos),
    van: jaren.length ? Math.min(...jaren) : null, tot: jaren.length ? Math.max(...jaren) : null,
  };
}

/* ---------- uit de eigen werkopdrachten ---------- */
const VISC = /(\d{1,2})\s*w\s*[-/ ]?\s*(\d{2})\b/i;
const visc = (s) => { const m = VISC.exec(String(s || '')); return m ? `${Number(m[1])}W${m[2]}` : ''; };
const liters = (s) => { const m = /\d+(?:[.,]\d+)?/.exec(String(s || '')); const n = m ? Number(m[0].replace(',', '.')) : 0; return n > 0.5 && n < 40 ? n : 0; };
const nlNum = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
/** Olie van één werkopdracht: { type, liter } (vloeistoffen, de olieregel onderaan, of een onderdeelregel met 5W30). */
function oilOf(d) {
  const v = (d.vloeistoffen || {}).motorolie || {}; const parts = d.onderdelen || [];
  let type = clean(v.info) && clean(v.info2) ? `${clean(v.info, 4).replace(/\D/g, '')}W${clean(v.info2, 4).replace(/\D/g, '')}` : visc(`${v.info} ${v.info2}`);
  let liter = liters(v.liter);
  if (orders.isOilRow(parts)) type = type || visc(`${(parts[orders.OIL_ROW] || {}).nr} ${(parts[orders.OIL_ROW] || {}).omschrijving}`);
  for (const p of parts) {
    const t = visc(p && p.omschrijving); if (!t || (type && t !== type)) continue;
    type = t; liter = liter || liters(p.aantal);
  }
  return type ? { type, liter } : null;
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0; };
const groupKey = (s) => fold(s).replace(/[^a-z0-9/]+/g, ' ').trim();
// Alleen technische regels: niets met telefoonnummers of afspraken met de klant.
const PRIVE = /\d[\d\s-]{7,}\d|@|\b(klant|bellen|gebeld|mevr|dhr|meneer|mevrouw|betaald|factuur|offerte)\b/i;

function ordersOf(merk, model, motor) {
  const ids = cars().filter((c) => c.merk === merk && c.model === model && (!motor || c.motor === motor)).map((c) => c.id);
  const out = [];
  for (let i = 0; i < ids.length; i += 400) {
    const part = ids.slice(i, i + 400);
    out.push(...db.prepare(`SELECT id, nummer, data, datum_invoer FROM orders WHERE customer_id IN (${part.map(() => '?').join(',')})`).all(...part));
  }
  return out.sort((a, b) => String(b.datum_invoer).localeCompare(String(a.datum_invoer)) || b.id - a.id);
}
function oilHistory(rows) {
  const m = new Map();
  for (const r of rows) {
    const o = oilOf(r.d); if (!o) continue;
    const e = m.get(o.type) || { type: o.type, n: 0, l: [], laatst: r.datum_invoer }; e.n++; if (o.liter) e.l.push(o.liter); m.set(o.type, e);
  }
  return [...m.values()].sort((a, b) => b.n - a.n).map((e) => ({ type: e.type, n: e.n, laatst: e.laatst, liter: e.l.length ? nlNum(median(e.l)) : '' }));
}
const parsed = (rows) => rows.map((r) => { try { return { ...r, d: orders.parseOrderData(r.data) }; } catch { return null; } }).filter(Boolean);
function history(merk, model, motor = '') {
  const rows = parsed(ordersOf(merk, model, motor));
  const parts = new Map(); const work = new Map(); const found = new Map();
  const add = (map, text, r, extra = {}) => {
    const k = groupKey(text); if (k.length < 3) return;
    const e = map.get(k) || { tekst: clean(text, 140), n: 0, orders: [], ...extra };
    if (!e.orders.some((o) => o.id === r.id)) { e.n++; e.orders.push({ id: r.id, nummer: r.nummer, datum: r.datum_invoer }); }
    if (extra.nr && !e.nr) e.nr = extra.nr;
    map.set(k, e);
  };
  for (const r of rows) {
    const pages = (Array.isArray(r.d.paginas) ? r.d.paginas : []).filter((p) => p && p.soort === 'voor');
    const list = [...(r.d.onderdelen || [])]; if (orders.isOilRow(list)) list.length = Math.min(list.length, orders.OIL_ROW);
    for (const p of [...list, ...pages.flatMap((pg) => pg.onderdelen || [])]) if (p && clean(p.omschrijving) && !visc(p.omschrijving)) add(parts, p.omschrijving, r, { nr: clean(p.nr, 40) });
    for (const l of [r.d.werk_omschrijving, ...pages.map((p) => p.werk_omschrijving)].join('\n').split('\n')) {
      const t = l.replace(/^[-•\s]+/, ''); if (!PRIVE.test(t)) add(work, t, r);
    }
    for (const a of (r.d.achter && r.d.achter.advies) || []) if (a && a.tekst && !PRIVE.test(a.tekst)) add(found, a.tekst, r);
  }
  const top = (m, n, min = 1) => [...m.values()].filter((e) => e.n >= min).sort((a, b) => b.n - a.n || String(b.orders[0].datum).localeCompare(String(a.orders[0].datum))).slice(0, n);
  return { aantal: rows.length, olie: oilHistory(rows), onderdelen: top(parts, 12), werk: top(work, 12, 2), bevindingen: top(found, 12) };
}

/* ---------- oplossingen ---------- */
const view = (r) => { let b = []; try { b = JSON.parse(r.bronnen); } catch { /* leeg */ } return { ...r, bronnen: b, systeemNaam: SYSTEMEN[r.systeem] || SYSTEMEN.overig }; };
function tipsFor(merk, model, motor = '', jaar = null) {
  return db.prepare("SELECT * FROM car_tips WHERE merk = ? AND (model = '' OR model = ?) ORDER BY status = 'controle', updated_at DESC").all(merk, model).map(view)
    .filter((t) => (!motor || !t.motor || t.motor === motor) && (!jaar || ((!t.jaar_van || jaar >= t.jaar_van) && (!t.jaar_tot || jaar <= t.jaar_tot))));
}
function getTip(id) { const r = db.prepare('SELECT * FROM car_tips WHERE id = ?').get(Number(id)); return r ? view(r) : null; }
const codes = (s) => [...new Set(String(s || '').toUpperCase().split(/[\s,;/]+/).map((c) => c.replace(/[^A-Z0-9-]/g, '')).filter(Boolean))].slice(0, 12).join(', ').slice(0, 160);
const year = (v) => { const n = parseInt(v, 10); return n >= 1950 && n <= 2100 ? n : null; };
/** Ingevulde velden nakijken. */
function readTip(b) {
  const [m0, mo0] = splitCar(b.merk, b.model);
  const t = {
    merk: merkKey(m0), model: fold(mo0), merk_naam: merkNaam(m0), model_naam: mo0, motor: '', motor_naam: '',
    jaar_van: year(b.jaar_van), jaar_tot: year(b.jaar_tot), systeem: SYSTEMEN[b.systeem] ? b.systeem : 'overig', foutcodes: codes(b.foutcodes),
    titel: clean(b.titel, 140), klachten: lines(b.klachten), oorzaken: lines(b.oorzaken), oplossing: lines(b.oplossing),
  };
  if (!t.merk) throw new KnowledgeError('Vul het merk in.');
  if (!t.titel) throw new KnowledgeError('Vul in wat het probleem is.');
  if (!t.oplossing && !t.oorzaken) throw new KnowledgeError('Vul de oplossing in, of in elk geval een mogelijke oorzaak.');
  if (t.jaar_van && t.jaar_tot && t.jaar_van > t.jaar_tot) [t.jaar_van, t.jaar_tot] = [t.jaar_tot, t.jaar_van];
  const info = b.motor && t.model ? typeInfo(t.merk, t.model) : null;
  const mot = info && info.motoren.find((x) => x.key === b.motor);
  if (mot) { t.motor = mot.key; t.motor_naam = mot.naam; }
  return t;
}
const COLS = ['merk', 'model', 'motor', 'merk_naam', 'model_naam', 'motor_naam', 'jaar_van', 'jaar_tot', 'systeem', 'foutcodes', 'titel', 'klachten', 'oorzaken', 'oplossing'];
function insertTip(t, extra) {
  const all = { ...Object.fromEntries(COLS.map((c) => [c, t[c]])), ...extra }; const k = Object.keys(all);
  return Number(db.prepare(`INSERT INTO car_tips (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`).run(...k.map((c) => all[c])).lastInsertRowid);
}
function createTip(body, user) {
  const t = readTip(body); const oid = Number(body.order_id) || null;
  const order = oid && db.prepare('SELECT id FROM orders WHERE id = ?').get(oid) ? oid : null;
  return insertTip(t, { order_id: order, by_user: user.id, by_name: user.name });
}
/** Opslaan door een persoon = nagekeken. */
function updateTip(id, body, user) {
  const t = readTip(body);
  db.prepare(`UPDATE car_tips SET ${COLS.map((c) => c + ' = ?').join(', ')}, status = 'goed', checked_name = ?, updated_at = datetime('now') WHERE id = ?`).run(...COLS.map((c) => t[c]), user.name, id);
}
function approveTip(id, user) { db.prepare("UPDATE car_tips SET status = 'goed', checked_name = ?, updated_at = datetime('now') WHERE id = ?").run(user.name, id); }
const mayRemove = (user, t) => !!(user.is_admin || t.by_user === user.id || (t.herkomst === 'claude' && t.status === 'controle'));
function removeTip(t, user) {
  if (t.herkomst !== 'claude' || t.status !== 'controle') { // een voorstel van Claude hoeft niet bewaard te worden
    const row = db.prepare('SELECT * FROM car_tips WHERE id = ?').get(t.id);
    require('./trash').put('kennis', row, { label: `${row.merk_naam} ${row.model_naam}: ${row.titel}`, user });
  }
  db.prepare('DELETE FROM car_tips WHERE id = ?').run(t.id);
}
/** Zoeken op foutcode of woorden, over alle merken (elk woord moet voorkomen). */
function searchTips(q, limit = 60) {
  const words = fold(q).split(/[\s,]+/).filter(Boolean).slice(0, 8);
  if (!words.length) return [];
  return db.prepare("SELECT * FROM car_tips ORDER BY status = 'controle', updated_at DESC").all()
    .filter((t) => { const hay = fold([t.merk_naam, t.model_naam, t.motor_naam, t.foutcodes, t.titel].join(' ')) + ' ' + fold(t.klachten) + ' ' + fold(t.oorzaken) + ' ' + fold(t.oplossing); return words.every((w) => hay.includes(w)); })
    .slice(0, limit).map(view);
}
function searchTypes(q, limit = 12) {
  const words = fold(q).split(/\s+/).filter(Boolean).map((w) => MERK_ALIAS[w] || w);
  if (!words.length) return [];
  return index().flatMap((b) => b.modellen.map((m) => ({ ...m, merk: b.merk, merkNaam: b.naam })))
    .filter((m) => words.every((w) => `${m.merk} ${m.model}`.includes(w))).sort((a, b) => b.autos - a.autos).slice(0, limit);
}

/* ---------- vloeistoffen en maten ---------- */
function specsFor(merk, model, motor = '') {
  const rows = db.prepare('SELECT * FROM car_specs WHERE merk = ? AND model = ? AND motor = ?').all(merk, model, motor).map(view);
  return Object.fromEntries(rows.map((r) => [r.soort, r]));
}
function saveSpec(t, soort, body, user) {
  if (!SPECS[soort]) throw new KnowledgeError('Onbekend gegeven.');
  const v = { waarde: clean(body.waarde, 160), hoeveelheid: clean(body.hoeveelheid, 60), opmerking: clean(body.opmerking, 300) };
  if (!v.waarde && !v.hoeveelheid) { db.prepare('DELETE FROM car_specs WHERE merk = ? AND model = ? AND motor = ? AND soort = ?').run(t.merk, t.model, t.motor, soort); return; }
  const old = specsFor(t.merk, t.model, t.motor)[soort];
  const same = old && old.waarde === v.waarde && old.hoeveelheid === v.hoeveelheid; // alleen goedgekeurd: bronnen blijven erbij
  db.prepare(`INSERT INTO car_specs (merk, model, motor, soort, waarde, hoeveelheid, opmerking, herkomst, status, bronnen, by_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'goed', ?, ?)
    ON CONFLICT(merk, model, motor, soort) DO UPDATE SET waarde = excluded.waarde, hoeveelheid = excluded.hoeveelheid, opmerking = excluded.opmerking,
      herkomst = excluded.herkomst, status = 'goed', bronnen = excluded.bronnen, by_name = excluded.by_name, updated_at = datetime('now')`)
    .run(t.merk, t.model, t.motor, soort, v.waarde, v.hoeveelheid, v.opmerking, same ? old.herkomst : 'monteur', JSON.stringify(same ? old.bronnen : []), user.name);
}

/** De regel op de werkopdracht en bij de klant: olie en aantal oplossingen voor precies deze auto. */
function summary(customer) {
  const c = carOf(customer);
  if (!c) return null;
  const tips = tipsFor(c.merk, c.model, c.motor, c.jaar).filter((t) => t.status === 'goed' && (c.motor || !t.motor));
  let olie = '';
  if (c.motor) {
    const s = specsFor(c.merk, c.model, c.motor).motorolie;
    if (s && s.status === 'goed') olie = [s.waarde, s.hoeveelheid].filter(Boolean).join(', ');
    else { const h = oilHistory(parsed(ordersOf(c.merk, c.model, c.motor)))[0]; if (h) olie = `${h.type}${h.liter ? `, ${h.liter} liter` : ''} (${h.n}× gebruikt)`; }
  }
  return { car: c, url: typeUrl(c, c.jaar ? { jaar: c.jaar } : {}), olie, tips: tips.slice(0, 3), aantal: tips.length };
}

/* ---------- Claude: opzoeken met bronnen ---------- */
const SEARCHES = { laag: 4, normaal: 8, hoog: 12 };
const SEARCH_USD = 0.01;
function estimate() {
  return ai.LEVEL_KEYS.map((key) => {
    const l = ai.LEVELS[key]; const n = SEARCHES[key];
    return { key, label: l.label, uitleg: l.uitleg, seconds: key === 'laag' ? 45 : key === 'normaal' ? 90 : 180,
      eurMin: ai.eur(ai.usdOf(ai.MODEL, 3000 + n * 2500, 2000 + l.think[0]) + Math.ceil(n / 2) * SEARCH_USD), eurMax: ai.eur(ai.usdOf(ai.MODEL, 5000 + n * 9000, 5000 + l.think[1]) + n * SEARCH_USD) };
  });
}
const SYSTEM = `Je bent een zeer ervaren Nederlandse autotechnicus. Je vult de technische naslag "Autokennis" van een garage aan voor één automodel met één motor.
Zoek op internet, liefst bij de fabrikant, olie- en onderdelenleveranciers en technische bronnen:
1. gegevens: vloeistoffen en maten voor precies deze motor. soort is een van: ${Object.keys(SPECS).join(', ')}.
   waarde = specificatie (bijv. "5W30, ACEA C2, PSA B71 2290", "riem, elke 10 jaar of 180.000 km"), hoeveelheid = inhoud inclusief filter (bijv. "3,2 liter") of moment ("90 Nm").
2. problemen: bekende storingen en zwakke plekken, met foutcodes als die er zijn.

Regels:
- Alleen wat bij DIT model en DEZE motor hoort en wat je in een gevonden bron leest. Verzin niets; laat onzekere dingen weg.
- Verschilt iets per bouwjaar of motorcode, zet dat dan in "opmerking".
- Bij elk gegeven en elk probleem de pagina('s) waar het staat in "bronnen".
- Schrijf in eigen woorden, kort en concreet in het Nederlands, voor monteurs. Neem geen tekst letterlijk over.
- Hooguit 8 problemen, meest voorkomende eerst. Oorzaken: waarschijnlijkste eerst.

Antwoord als laatste met alleen één JSON-object (geen markdown), precies zo:
{"autokennis":{"gegevens":[{"soort":"motorolie","waarde":"","hoeveelheid":"","opmerking":"","bronnen":["https://..."]}],
"problemen":[{"titel":"","systeem":"${Object.keys(SYSTEMEN).join('|')}","foutcodes":["P0300"],"klachten":[""],"oorzaken":[""],"oplossing":[""],"jaar_van":null,"jaar_tot":null,"bronnen":["https://..."]}]}}`;

async function ask(info, motor, lvl) {
  const client = importer.getClient();
  const own = (motor && motor.van) || info.van;
  const user = { role: 'user', content: `Merk: ${info.merkNaam}. Model: ${info.modelNaam}. ${motor ? `Motor: ${motor.naam}.` : 'Motor: onbekend. Laat "gegevens" leeg en geef alleen problemen die voor het hele model gelden.'}`
    + (own ? ` Bouwjaren in deze garage: ${own} tot ${(motor && motor.tot) || info.tot}.` : '') };
  const usage = { model: ai.MODEL, input: 0, output: 0, extraUsd: 0 };
  const content = []; let response; let searched = 0; let messages = [user];
  try {
    for (let i = 0; i < 5; i++) {
      response = await client.beta.messages.create({
        model: ai.MODEL, max_tokens: 20000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        system: SYSTEM, output_config: { effort: ai.LEVELS[lvl].effort },
        tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: Math.max(1, SEARCHES[lvl] - searched) }], messages,
      });
      const u = importer.usageOf(response); const n = (response.usage && response.usage.server_tool_use && response.usage.server_tool_use.web_search_requests) || 0;
      usage.model = u.model; usage.input += u.input; usage.output += u.output; usage.extraUsd += n * SEARCH_USD; searched += n;
      content.push(...response.content);
      if (response.stop_reason !== 'pause_turn') break;
      messages = [user, { role: 'assistant', content: [...content] }];
    }
  } catch (err) {
    // Zonder internetbronnen geen technische gegevens: die moeten na te kijken zijn.
    const e = err && err.status === 400 && /web.?search/i.test(err.message || '') ? new KnowledgeError('Zoeken op internet (web search) staat niet aan voor deze API-sleutel.') : importer.apiError(err, 'claude');
    throw Object.assign(e, usage.input ? { usage } : {});
  }
  const billed = (msg) => Object.assign(new KnowledgeError(msg), { usage });
  if (response.stop_reason === 'refusal') throw billed('Claude kon dit niet opzoeken.');
  if (response.stop_reason === 'max_tokens') throw billed('Het antwoord van Claude werd afgebroken. Probeer het opnieuw.');
  const found = new Set();
  for (const b of content) {
    if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) if (r && r.url) found.add(r.url);
    if (b.type === 'text' && Array.isArray(b.citations)) for (const c of b.citations) if (c && c.url) found.add(c.url);
  }
  const text = content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  let out;
  try { const a = text.lastIndexOf('{"autokennis"'); out = JSON.parse(text.slice(a < 0 ? text.indexOf('{') : a, text.lastIndexOf('}') + 1)).autokennis; } catch { out = null; }
  if (!out || typeof out !== 'object') throw billed('Het antwoord van Claude kon niet worden gelezen. Probeer het opnieuw.');
  const src = (a) => (Array.isArray(a) ? a : []).filter((u) => typeof u === 'string' && /^https?:\/\//.test(u) && found.has(u)).slice(0, 4);
  const arr = (a) => lines((Array.isArray(a) ? a : [a]).filter((x) => typeof x === 'string').join('\n'));
  const gegevens = (motor && Array.isArray(out.gegevens) ? out.gegevens : []).filter((g) => g && SPECS[g.soort])
    .map((g) => ({ soort: g.soort, waarde: clean(g.waarde, 160), hoeveelheid: clean(g.hoeveelheid, 60), opmerking: clean(g.opmerking, 300), bronnen: src(g.bronnen) }))
    .filter((g) => g.bronnen.length && (g.waarde || g.hoeveelheid));
  const problemen = (Array.isArray(out.problemen) ? out.problemen : []).slice(0, 8).filter(Boolean).map((p) => ({
    titel: clean(p.titel, 140), systeem: SYSTEMEN[p.systeem] ? p.systeem : 'overig', foutcodes: codes((Array.isArray(p.foutcodes) ? p.foutcodes : []).join(',')),
    klachten: arr(p.klachten), oorzaken: arr(p.oorzaken), oplossing: arr(p.oplossing), jaar_van: year(p.jaar_van), jaar_tot: year(p.jaar_tot), bronnen: src(p.bronnen),
  })).filter((p) => p.titel && p.bronnen.length && (p.oplossing || p.oorzaken));
  return { usage, result: { gegevens, problemen } };
}
/** Opslaan als voorstel: wat al door iemand is goedgekeurd blijft staan. */
function store(info, motor, r) {
  const mk = motor ? motor.key : ''; let n = 0;
  db.exec('BEGIN');
  try {
    db.prepare("DELETE FROM car_specs WHERE merk = ? AND model = ? AND motor = ? AND status = 'controle'").run(info.merk, info.model, mk);
    db.prepare("DELETE FROM car_tips WHERE merk = ? AND model = ? AND motor = ? AND status = 'controle' AND herkomst = 'claude'").run(info.merk, info.model, mk);
    for (const g of r.gegevens) {
      n += Number(db.prepare("INSERT OR IGNORE INTO car_specs (merk, model, motor, soort, waarde, hoeveelheid, opmerking, herkomst, status, bronnen, by_name) VALUES (?, ?, ?, ?, ?, ?, ?, 'claude', 'controle', ?, 'Claude')")
        .run(info.merk, info.model, mk, g.soort, g.waarde, g.hoeveelheid, g.opmerking, JSON.stringify(g.bronnen)).changes);
    }
    const have = new Set(tipsFor(info.merk, info.model, mk).map((t) => groupKey(t.titel)));
    for (const p of r.problemen) {
      if (have.has(groupKey(p.titel))) continue;
      const { bronnen, ...t } = p;
      insertTip({ ...t, merk: info.merk, model: info.model, motor: mk, merk_naam: info.merkNaam, model_naam: info.modelNaam, motor_naam: motor ? motor.naam : '' },
        { herkomst: 'claude', status: 'controle', bronnen: JSON.stringify(bronnen), by_name: 'Claude' });
      n++;
    }
    db.exec('COMMIT');
  } catch (err) { db.exec('ROLLBACK'); throw err; }
  return n;
}
const lookupKey = (merk, model, motor) => [merk, model, motor || ''].join('|');
function lookup(merk, model, motor) { return db.prepare('SELECT * FROM car_lookups WHERE key = ?').get(lookupKey(merk, model, motor)) || null; }
function busy() { return !!db.prepare("SELECT 1 FROM car_lookups WHERE status = 'bezig'").get(); }
/** Opzoeken op de achtergrond (duurt te lang voor één paginaverzoek); de pagina vraagt zelf of het klaar is. */
function startLookup({ merk, model, motor }, user) {
  if (!importer.isConfigured()) throw new KnowledgeError('Claude is niet ingesteld: vul anthropic-api-key in config.properties in.');
  const info = typeInfo(merk, model);
  if (!info) throw new KnowledgeError('Dit type staat niet in Autokennis.');
  const mot = motor ? info.motoren.find((m) => m.key === motor) : null;
  if (motor && !mot) throw new KnowledgeError('Deze motor is niet bekend.');
  const key = lookupKey(info.merk, info.model, motor); const cur = db.prepare('SELECT status FROM car_lookups WHERE key = ?').get(key);
  if (cur && cur.status === 'bezig') return null; // iemand anders zoekt dit al op
  db.prepare("INSERT OR REPLACE INTO car_lookups (key, status, by_name, at) VALUES (?, 'bezig', ?, datetime('now'))").run(key, user.name);
  const lvl = ai.effortFor('autokennis');
  const done = (status, n, error) => db.prepare("UPDATE car_lookups SET status = ?, gevonden = ?, error = ?, at = datetime('now') WHERE key = ?").run(status, n, error, key);
  return importer.metered(user.id, () => ask(info, mot, lvl), { kind: 'autokennis', effort: lvl, limited: false })
    .then((r) => done('klaar', store(info, mot, r.result), ''))
    .catch((err) => {
      const known = err instanceof KnowledgeError || err instanceof importer.ImportError;
      if (!known) console.error('Autokennis:', err);
      done('mislukt', 0, known ? err.message : 'Er ging iets mis bij het opzoeken. Probeer het opnieuw.');
    });
}

module.exports = {
  KnowledgeError, SYSTEMEN, SPECS, carOf, carForPlate, typeUrl, index, typeInfo, history, tipsFor, getTip, createTip, updateTip, approveTip, mayRemove, removeTip,
  searchTips, searchTypes, specsFor, saveSpec, summary, estimate, lookup, startLookup, busy, merkKey, fold,
  cars, oilHistory, // voor de openbare versie (public-knowledge.js)
};
