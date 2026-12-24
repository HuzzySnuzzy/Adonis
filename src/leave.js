'use strict';
/**
 * Vrije dagen (vakantie, vrij, ziek, bijzonder verlof) en het jaaroverzicht per persoon.
 * Uitgangspunten uit de cao Motorvoertuigenbedrijf en Tweewielerbedrijf 2025–2027 (BOVAG-garages):
 *  - art. 64: 192 vakantie-uren per jaar bij gemiddeld 38 uur per week (152 wettelijk + 40 bovenwettelijk), minder uren naar verhouding;
 *  - art. 30: op deze feestdagen wordt in principe niet gewerkt (zie feestdagen()).
 * Een beheerder kan het recht per persoon en per jaar aanpassen (in de loop van het jaar begonnen, extra uren vanaf 50 jaar, eigen afspraak).
 * Beheerders voeren de dagen in; iedereen ziet alleen de eigen dagen. Bij ziek wordt nooit een reden bewaard (AVG).
 */
const { db } = require('./db');
const C = require('./clock');
const { easter } = require('./festive');

db.exec(`
  CREATE TABLE IF NOT EXISTS leave_days (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL, user_name TEXT NOT NULL DEFAULT '',
    dag TEXT NOT NULL, soort TEXT NOT NULL, uren REAL NOT NULL,
    opmerking TEXT NOT NULL DEFAULT '', door TEXT NOT NULL DEFAULT '',
    UNIQUE (user_id, dag)
  );
  CREATE TABLE IF NOT EXISTS leave_years (
    user_id INTEGER NOT NULL, jaar INTEGER NOT NULL,
    contract REAL NOT NULL DEFAULT 38,       -- uren per week
    recht REAL,                              -- vakantie-uren dit jaar; leeg = volgens de cao
    over REAL NOT NULL DEFAULT 0,            -- meegenomen van vorig jaar
    PRIMARY KEY (user_id, jaar)
  );
`);

const SOORTEN = { vakantie: 'Vakantie', vrij: 'Vrij', ziek: 'Ziek', verlof: 'Bijzonder verlof' };
const CAO = { uren: 192, week: 38 };
const DAG_UREN = 8; // 8:00–17:00 met een uur pauze
const MAX_DAGEN = 366;

const iso = (d) => d.toISOString().slice(0, 10);
const plus = (dag, n) => iso(new Date(Date.parse(dag + 'T00:00:00Z') + n * 864e5));
const isDag = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z')) && plus(v, 0) === v;
const weekdag = (dag) => new Date(dag + 'T00:00:00Z').getUTCDay();
const rond = (n) => Math.round(n * 100) / 100;

const cache = new Map();
/** Feestdagen waarop in principe niet wordt gewerkt: { '2026-01-01': 'Nieuwjaarsdag', … } */
function feestdagen(jaar) {
  if (cache.has(jaar)) return cache.get(jaar);
  const pasen = iso(easter(jaar));
  const koning = weekdag(`${jaar}-04-27`) === 0 ? `${jaar}-04-26` : `${jaar}-04-27`;
  const out = {};
  for (const [d, n] of [[`${jaar}-01-01`, 'Nieuwjaarsdag'], [plus(pasen, 1), 'Tweede paasdag'], [koning, 'Koningsdag'], [`${jaar}-05-05`, 'Bevrijdingsdag'],
    [plus(pasen, 39), 'Hemelvaartsdag'], [plus(pasen, 50), 'Tweede pinksterdag'], [`${jaar}-12-25`, 'Eerste kerstdag'], [`${jaar}-12-26`, 'Tweede kerstdag']]) out[d] = out[d] ? `${out[d]} en ${n}` : n;
  cache.set(jaar, out); return out;
}
const feestdag = (dag) => feestdagen(Number(dag.slice(0, 4)))[dag] || '';
/** Vrij die dag? Dan niet vanzelf inklokken. */
const isVrij = (userId, dag) => !!feestdag(dag) || !!db.prepare('SELECT 1 FROM leave_days WHERE user_id = ? AND dag = ?').get(userId, dag);
const between = (van, tot) => db.prepare('SELECT * FROM leave_days WHERE dag BETWEEN ? AND ? ORDER BY dag').all(van, tot);

function getal(v, naam, max) {
  const n = Number(String(v == null ? '' : v).trim().replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > max) throw new C.ClockError(`Vul bij "${naam}" een aantal uren in (0 t/m ${max}).`);
  return rond(n);
}

/** Vrije dagen invoeren voor een periode; zondagen en feestdagen tellen niet mee, zaterdagen alleen als dat is aangevinkt. */
function add(actor, who, b) {
  if (!who) throw new C.ClockError('Kies een persoon.');
  const van = String(b.van || ''); const tot = String(b.tot || '') || van;
  if (!isDag(van) || !isDag(tot)) throw new C.ClockError('Kies een begindatum en een einddatum.');
  if (tot < van) throw new C.ClockError('De einddatum is eerder dan de begindatum.');
  if (!Object.hasOwn(SOORTEN, b.soort)) throw new C.ClockError('Kies wat voor vrije dag het is.');
  const uren = getal(b.uren, 'Uren per dag', 12);
  if (!uren) throw new C.ClockError('Vul in hoeveel uur per dag het is.');
  const dagen = []; let over = 0;
  for (let d = van; d <= tot; d = plus(d, 1)) {
    if (dagen.length + over > MAX_DAGEN) throw new C.ClockError('Kies een periode van hoogstens een jaar.');
    const w = weekdag(d);
    if (w === 0 || feestdag(d) || (w === 6 && b.zaterdag !== 'on')) over++; else dagen.push(d);
  }
  if (!dagen.length) throw new C.ClockError('In deze periode zit geen werkdag (zondagen en feestdagen tellen niet mee; vink "zaterdag" aan als die dag wel telt).');
  const opm = b.soort === 'ziek' ? '' : String(b.opmerking || '').trim().slice(0, 200);
  let vervangen = 0;
  db.exec('BEGIN');
  try {
    const del = db.prepare('DELETE FROM leave_days WHERE user_id = ? AND dag = ?');
    const ins = db.prepare('INSERT INTO leave_days (user_id, user_name, dag, soort, uren, opmerking, door) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const d of dagen) { vervangen += Number(del.run(who.id, d).changes); ins.run(who.id, who.name, d, b.soort, uren, opm, actor.name); }
    db.exec('COMMIT');
  } catch (err) { db.exec('ROLLBACK'); throw err; }
  return { dagen: dagen.length, uren: rond(dagen.length * uren), vervangen };
}
function remove(userId, van, tot) {
  if (!isDag(van) || !isDag(tot)) throw new C.ClockError('Deze dagen bestaan niet meer.');
  return Number(db.prepare('DELETE FROM leave_days WHERE user_id = ? AND dag BETWEEN ? AND ?').run(userId, van, tot).changes);
}

function recht(userId, jaar) {
  const r = db.prepare('SELECT * FROM leave_years WHERE user_id = ? AND jaar = ?').get(userId, jaar);
  // Nog niets ingevuld voor dit jaar: dezelfde contracturen als het laatste jaar ervoor.
  const eerder = r || db.prepare('SELECT contract FROM leave_years WHERE user_id = ? AND jaar < ? ORDER BY jaar DESC LIMIT 1').get(userId, jaar);
  const contract = eerder ? eerder.contract : CAO.week;
  const cao = Math.round(CAO.uren * Math.min(contract, CAO.week) / CAO.week * 10) / 10;
  const eigen = r && r.recht != null ? r.recht : null;
  return { contract, cao, eigen, uren: eigen != null ? eigen : cao, over: r ? r.over : 0 };
}
function setRecht(userId, jaar, b) {
  const contract = getal(b.contract, 'Contract', 60); const over = getal(b.over || 0, 'Meegenomen', 1000);
  const eigen = String(b.recht || '').trim() ? getal(b.recht, 'Vakantie-uren', 1000) : null;
  db.prepare(`INSERT INTO leave_years (user_id, jaar, contract, recht, over) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (user_id, jaar) DO UPDATE SET contract = excluded.contract, recht = excluded.recht, over = excluded.over`).run(userId, jaar, contract, eigen, over);
}

/** Opeenvolgende dagen van dezelfde soort als één periode (weekend en feestdagen ertussen breken niet). */
function perioden(rows) {
  const out = [];
  for (const r of rows) {
    const p = out[out.length - 1];
    let aan = false;
    if (p && p.soort === r.soort && p.dagUren === r.uren && p.opmerking === r.opmerking) {
      let d = plus(p.tot, 1); while (d < r.dag && (weekdag(d) === 0 || weekdag(d) === 6 || feestdag(d))) d = plus(d, 1);
      aan = d === r.dag;
    }
    if (aan) { p.tot = r.dag; p.dagen++; p.uren = rond(p.uren + r.uren); } else out.push({ soort: r.soort, label: SOORTEN[r.soort] || r.soort, van: r.dag, tot: r.dag, dagen: 1, uren: r.uren, dagUren: r.uren, opmerking: r.opmerking });
  }
  return out;
}

/** Het jaar van één persoon. */
function jaar(userId, j, n = C.nu()) {
  C.closeOld(n);
  const klok = db.prepare('SELECT * FROM clock_times WHERE user_id = ? AND dag BETWEEN ? AND ? AND vervallen = 0 ORDER BY dag, van, id').all(userId, `${j}-01-01`, `${j}-12-31`);
  const vrij = db.prepare('SELECT * FROM leave_days WHERE user_id = ? AND dag BETWEEN ? AND ? ORDER BY dag').all(userId, `${j}-01-01`, `${j}-12-31`);
  const maanden = Array.from({ length: 12 }, () => ({ gewerkt: 0, dagen: 0, vakantie: 0, vrij: 0, ziek: 0, verlof: 0 }));
  const perDag = new Map(); for (const r of klok) { if (!perDag.has(r.dag)) perDag.set(r.dag, []); perDag.get(r.dag).push(r); }
  for (const [d, rows] of perDag) { const m = maanden[Number(d.slice(5, 7)) - 1]; const u = C.netto(rows) / 60; m.gewerkt += u; if (u > 0) m.dagen++; }
  for (const r of vrij) maanden[Number(r.dag.slice(5, 7)) - 1][r.soort] += r.uren;
  const som = (k) => rond(maanden.reduce((s, m) => s + m[k], 0));
  const totaal = Object.fromEntries(['gewerkt', 'dagen', ...Object.keys(SOORTEN)].map((k) => [k, som(k)]));
  const gepland = rond(vrij.filter((r) => r.soort === 'vakantie' && r.dag > n.dag).reduce((s, r) => s + r.uren, 0));
  const r = recht(userId, j);
  return { jaar: j, maanden: maanden.map((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, rond(v)]))), totaal, gepland, opgenomen: rond(totaal.vakantie - gepland), recht: r,
    saldo: rond(r.uren + r.over - totaal.vakantie), perioden: perioden(vrij), eersteDag: klok.length ? klok[0].dag : '' };
}
const heeftGegevens = (userId, j) => !!db.prepare(`SELECT 1 FROM leave_days WHERE user_id = ? AND dag LIKE ? UNION ALL SELECT 1 FROM clock_times WHERE user_id = ? AND vervallen = 0 AND dag LIKE ? LIMIT 1`).get(userId, `${j}-%`, userId, `${j}-%`);

module.exports = { SOORTEN, CAO, DAG_UREN, feestdagen, feestdag, isVrij, between, add, remove, recht, setRecht, jaar, heeftGegevens };
