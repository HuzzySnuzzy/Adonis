'use strict';
/**
 * Klantnummers: elke klant met een naam krijgt vanzelf een eigen nummer (doorlopend, vanaf 1001 of na het hoogste nummer dat er al was).
 * Een klant is hier de persoon, niet de auto: bij dezelfde naam én hetzelfde telefoonnummer of adres krijgt de tweede auto hetzelfde nummer.
 * Nummers die er al stonden blijven zoals ze zijn, en een gebruikt nummer komt niet terug (ook niet na verwijderen of anonimiseren).
 */
const { db } = require('./db');

db.exec('CREATE TABLE IF NOT EXISTS klantnr_teller (id INTEGER PRIMARY KEY CHECK (id = 1), laatste INTEGER NOT NULL)');

const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const phone = (s) => { const d = String(s || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; };
const same = (a, b) => {
  const pa = [phone(a.tel_prive), phone(a.tel_zaak)].filter(Boolean); const pb = [phone(b.tel_prive), phone(b.tel_zaak)];
  if (pa.some((p) => pb.includes(p))) return true;
  return Boolean(fold(a.adres) && /\d/.test(a.adres) && fold(a.adres) === fold(b.adres) && fold(a.plaats) === fold(b.plaats));
};

function next() {
  const row = db.prepare('SELECT laatste FROM klantnr_teller WHERE id = 1').get();
  // Hele lange nummers (typefout, telefoonnummer) tellen niet mee.
  const max = db.prepare("SELECT MAX(CAST(klantnr AS INTEGER)) AS m FROM customers WHERE klantnr <> '' AND klantnr NOT GLOB '*[^0-9]*' AND length(klantnr) <= 6").get().m || 0;
  const n = Math.max(1000, max, row ? row.laatste : 0) + 1;
  db.prepare('INSERT INTO klantnr_teller (id, laatste) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET laatste = excluded.laatste').run(n);
  return String(n);
}

/** Klanten zonder nummer een nummer geven. only: alleen deze klant; rustig: alleen wie al even niet is gewijzigd (er wordt niet meer aan getypt). */
function fill({ only = null, rustig = false } = {}) {
  const todo = db.prepare(`SELECT * FROM customers WHERE klantnr = '' AND trim(naam) <> '' AND plate_key <> '' AND anon_at IS NULL
    ${only ? 'AND id = ?' : ''} ${rustig ? "AND updated_at <= datetime('now', '-3 minutes')" : ''} ORDER BY id`).all(...(only ? [only] : []));
  if (!todo.length) return 0;
  const byName = new Map();
  const add = (c) => { const k = fold(c.naam); if (!k) return; if (!byName.has(k)) byName.set(k, []); byName.get(k).push(c); };
  for (const c of db.prepare("SELECT naam, adres, plaats, tel_prive, tel_zaak, klantnr FROM customers WHERE klantnr <> ''").iterate()) add(c);
  const set = db.prepare('UPDATE customers SET klantnr = ? WHERE id = ?');
  // Ook op de werkopdrachten die nog lopen (gefactureerde blijven zoals ze waren).
  const setOrders = db.prepare(`UPDATE orders SET data = json_set(data, '$.klantnr', ?), search_text = search_text || ?, rev = rev + 1
    WHERE customer_id = ? AND status <> 'gefactureerd' AND json_valid(data) AND COALESCE(json_extract(data, '$.klantnr'), '') = ''`);
  const own = !db.isTransaction;
  if (own) db.exec('BEGIN');
  try {
    for (const c of todo) {
      const hit = (byName.get(fold(c.naam)) || []).find((x) => same(c, x));
      c.klantnr = hit ? hit.klantnr : next();
      set.run(c.klantnr, c.id); setOrders.run(c.klantnr, ' \n ' + c.klantnr, c.id); add(c);
    }
    if (own) db.exec('COMMIT');
  } catch (err) { if (own && db.isTransaction) db.exec('ROLLBACK'); throw err; }
  return todo.length;
}

/** Is dit nummer al van iemand anders (een andere naam)? Geeft die klant, of null. */
function takenBy(nr, naam, exceptId) {
  const n = String(nr || '').trim(); if (!n) return null;
  return db.prepare("SELECT id, naam, kenteken FROM customers WHERE klantnr = ? AND id <> ? AND trim(naam) <> ''").all(n, exceptId || 0).find((c) => fold(c.naam) !== fold(naam)) || null;
}

module.exports = { fill, takenBy };
