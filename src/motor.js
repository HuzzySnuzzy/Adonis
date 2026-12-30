'use strict';
/**
 * Motorgegevens op de achterkant van de werkopdracht (motorcode, brandstof, inhoud, vermogen, bak, distributie).
 * Wat al bekend is van dezelfde auto komt vanzelf mee: eerst van de vorige werkopdracht, daarna van de RDW.
 * De motorcode staat niet in de open gegevens van de RDW; die vult de monteur één keer in.
 */
const { db } = require('./db');
const VELDEN = ['code', 'brandstof', 'cc', 'kw', 'bak', 'distributie'];

function motorFor(customer, { exceptOrderId = 0, vorige = true, rdw = true } = {}) {
  const uit = Object.fromEntries(VELDEN.map((k) => [k, '']));
  if (!customer) return uit;
  const vul = (m) => { for (const k of VELDEN) if (!uit[k] && m && m[k]) uit[k] = String(m[k]).trim(); };
  if (vorige) {
    for (const r of db.prepare("SELECT json_extract(data, '$.achter.motor') AS m FROM orders WHERE customer_id = ? AND id <> ? ORDER BY datum_invoer DESC, id DESC LIMIT 50").all(customer.id, exceptOrderId || 0)) {
      try { vul(JSON.parse(r.m || 'null')); } catch { /* onleesbaar: overslaan */ }
    }
  }
  if (rdw) {
    try { const i = JSON.parse(customer.rdw_json || 'null'); if (i) vul({ brandstof: i.brandstof, cc: i.cilinderinhoud, kw: i.vermogenKw }); } catch { /* geen RDW-gegevens */ }
  }
  return uit;
}
module.exports = { VELDEN, motorFor };
