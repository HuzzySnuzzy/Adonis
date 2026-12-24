'use strict';
/**
 * In- en uitklokken (per gebruiker, standaard uit). Tijden worden op een kwartier afgerond.
 *  - Inklokken met de knop bovenin, of vanzelf: wie tussen 7:45 en 8:45 iets doet in ADONIS (tikken, typen) op een dag dat de
 *    zaak open is, is er. Een scherm dat alleen openstaat of zichzelf ververst telt niet.
 *  - Uitklokken met de knop. Vergeten? Dan om 18:30 vanzelf; dat is te zien, en met één klik op sluitingstijd te zetten.
 *  - Elke werkdag gaat er een uur pauze af, bij meer dan 5,5 uur aanwezig. Wie voor de pauze uit- en weer inklokt, heeft die al gehad.
 * Iedereen ziet alleen de eigen tijden; beheerders zien en verbeteren alles.
 */
const { db } = require('./db');

db.exec(`
  CREATE TABLE IF NOT EXISTS clock_times (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL, user_name TEXT NOT NULL DEFAULT '',
    dag TEXT NOT NULL,                       -- YYYY-MM-DD (Nederlandse tijd)
    van TEXT NOT NULL, tot TEXT,             -- UU:MM, afgerond op een kwartier; tot leeg = nog ingeklokt
    van_auto INTEGER NOT NULL DEFAULT 0, tot_auto INTEGER NOT NULL DEFAULT 0,
    van_echt TEXT NOT NULL DEFAULT '', tot_echt TEXT NOT NULL DEFAULT '', -- niet afgerond
    vervallen INTEGER NOT NULL DEFAULT 0,    -- "ik ben er niet": telt niet, en die dag niet opnieuw vanzelf inklokken
    aangepast_door TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS clock_times_dag ON clock_times(dag, user_id);
`);

class ClockError extends Error {}

const AUTO_IN = [7 * 60 + 45, 8 * 60 + 45];
const AUTO_OUT = '18:30';
const PAUZE = 60; const PAUZE_VANAF = 5.5 * 60; // minuten
const EIGEN_DAGEN = 7; // zo lang terug mag iemand de eigen tijden verbeteren
// Openingstijden: maandag t/m vrijdag 8:00–17:00, zaterdag tot 16:00, zondag dicht (0 = zondag).
const OPEN = { 1: ['08:00', '17:00'], 2: ['08:00', '17:00'], 3: ['08:00', '17:00'], 4: ['08:00', '17:00'], 5: ['08:00', '17:00'], 6: ['08:00', '16:00'] };

const min = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const hhmm = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const kwartier = (n) => Math.min(Math.round(n / 15) * 15, 23 * 60 + 45);
const weekdag = (dag) => new Date(dag + 'T00:00:00Z').getUTCDay();
const plus = (dag, n) => new Date(Date.parse(dag + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const sluit = (dag) => (OPEN[weekdag(dag)] || ['', '17:00'])[1];
/** Gewerkte minuten op één dag, na aftrek van de pauze. */
function netto(rows) {
  const klaar = rows.filter((r) => r.tot).sort((a, b) => min(a.van) - min(b.van));
  if (!klaar.length) return 0;
  const werk = klaar.reduce((s, r) => s + min(r.tot) - min(r.van), 0);
  const aanwezig = min(klaar[klaar.length - 1].tot) - min(klaar[0].van);
  return aanwezig > PAUZE_VANAF ? werk - Math.max(0, PAUZE - (aanwezig - werk)) : werk;
}
/** Nu, in Nederlandse tijd. */
function nu(d = new Date()) {
  const [dag, tijd] = new Intl.DateTimeFormat('sv-SE', { timeZone: process.env.APP_TIMEZONE || 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(d).split(' ');
  return { dag, tijd, min: min(tijd) };
}

/** Wie nog ingeklokt staat: om 18:30 uit. Wie pas na 18:30 inklokte, moet het zelf doen; de volgende dag gaat hij op 0 uur (na te kijken). */
function closeOld(n = nu()) {
  for (const r of db.prepare('SELECT * FROM clock_times WHERE tot IS NULL AND vervallen = 0').all()) {
    const laat = min(r.van) >= min(AUTO_OUT);
    if (r.dag === n.dag && (laat || n.min < min(AUTO_OUT))) continue;
    db.prepare('UPDATE clock_times SET tot = ?, tot_auto = 1 WHERE id = ?').run(laat ? r.van : AUTO_OUT, r.id);
  }
}
const rowsOf = (userId, dag) => db.prepare('SELECT * FROM clock_times WHERE user_id = ? AND dag = ? ORDER BY van, id').all(userId, dag);
const aan = (user) => !!(user && user.prefs && user.prefs.klok === 'on');

/** Voor de knop bovenin; null als inklokken voor deze gebruiker uit staat. */
function status(user, n = nu()) {
  if (!aan(user)) return null;
  closeOld(n);
  const alles = rowsOf(user.id, n.dag); const rows = alles.filter((r) => !r.vervallen);
  return { open: rows.find((r) => !r.tot) || null, laatste: rows[rows.length - 1] || null, afgerond: hhmm(kwartier(n.min)), autoUit: AUTO_OUT,
    // Mag de pagina melden dat iemand bezig is? De server kijkt daarna zelf naar de tijd.
    auto: !alles.length };
}
function clockIn(user, { auto = false } = {}, n = nu()) {
  if (!aan(user)) return null;
  closeOld(n);
  const rows = rowsOf(user.id, n.dag);
  if (rows.some((r) => !r.tot && !r.vervallen)) return null;
  if (auto && (rows.length || !OPEN[weekdag(n.dag)] || n.min < AUTO_IN[0] || n.min > AUTO_IN[1] || require('./leave').isVrij(user.id, n.dag))) return null; // ook niet op een vrije dag
  const van = hhmm(kwartier(n.min));
  db.prepare('INSERT INTO clock_times (user_id, user_name, dag, van, van_auto, van_echt) VALUES (?, ?, ?, ?, ?, ?)').run(user.id, user.name, n.dag, van, auto ? 1 : 0, n.tijd);
  return van;
}
function clockOut(user, n = nu()) {
  closeOld(n);
  const r = rowsOf(user.id, n.dag).find((x) => !x.tot && !x.vervallen);
  if (!r) return null;
  const tot = hhmm(Math.max(kwartier(n.min), min(r.van)));
  db.prepare('UPDATE clock_times SET tot = ?, tot_echt = ? WHERE id = ?').run(tot, n.tijd, r.id);
  return tot;
}
/** Vanzelf ingeklokt terwijl iemand er niet is (bijv. thuis even gekeken). */
function undoAuto(user, n = nu()) {
  return Number(db.prepare('UPDATE clock_times SET vervallen = 1 WHERE user_id = ? AND dag = ? AND van_auto = 1 AND tot IS NULL').run(user.id, n.dag).changes) > 0;
}

/* ---------- overzicht en verbeteren ---------- */
const mag = (actor, userId, dag, n = nu()) => dag <= n.dag && (!!actor.is_admin || (actor.id === userId && dag >= plus(n.dag, -EIGEN_DAGEN)));
function tijd(v, naam) {
  const m = /^(\d{1,2})[:.]?(\d{2})$/.exec(String(v || '').trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new ClockError(`Vul bij "${naam}" een tijd in, bijv. 08:00.`);
  return hhmm(kwartier(Number(m[1]) * 60 + Number(m[2])));
}
function lees(b, dag, n) {
  const van = tijd(b.van, 'Van');
  const tot = String(b.tot || '').trim() ? tijd(b.tot, 'Tot') : null;
  if (!tot && dag !== n.dag) throw new ClockError('Vul bij "Tot" een tijd in: alleen vandaag kan iemand nog ingeklokt zijn.');
  if (tot && min(tot) < min(van)) throw new ClockError('"Tot" is eerder dan "Van".');
  return { van, tot };
}
function vrij(userId, dag, t, behalve = 0) {
  const eind = (x) => (x.tot ? min(x.tot) : 24 * 60);
  if (rowsOf(userId, dag).some((r) => r.id !== behalve && !r.vervallen && min(t.van) < eind(r) && min(r.van) < eind(t))) throw new ClockError('Deze tijd valt samen met een andere tijd op dezelfde dag.');
}
function get(id) { return db.prepare('SELECT * FROM clock_times WHERE id = ? AND vervallen = 0').get(Number(id)) || null; }
function change(actor, r, body, n = nu()) {
  if (!mag(actor, r.user_id, r.dag, n)) throw new ClockError('Deze tijd kan alleen een beheerder nog wijzigen.');
  const t = lees(body, r.dag, n); vrij(r.user_id, r.dag, t, r.id);
  if (t.van === r.van && t.tot === r.tot && !r.tot_auto) return;
  db.prepare('UPDATE clock_times SET van = ?, tot = ?, van_auto = CASE WHEN van = ? THEN van_auto ELSE 0 END, tot_auto = 0, aangepast_door = ? WHERE id = ?').run(t.van, t.tot, t.van, actor.name, r.id);
}
function add(actor, who, dag, body, n = nu()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dag) || Number.isNaN(Date.parse(dag))) throw new ClockError('Kies een dag.');
  if (!who || !mag(actor, who.id, dag, n)) throw new ClockError('Voor deze dag kan alleen een beheerder tijden toevoegen, en niet voor een dag die nog moet komen.');
  const t = lees(body, dag, n); vrij(who.id, dag, t);
  db.prepare('INSERT INTO clock_times (user_id, user_name, dag, van, tot, aangepast_door) VALUES (?, ?, ?, ?, ?, ?)').run(who.id, who.name, dag, t.van, t.tot, actor.name);
}
function remove(actor, r, n = nu()) {
  if (!mag(actor, r.user_id, r.dag, n)) throw new ClockError('Deze tijd kan alleen een beheerder nog verwijderen.');
  db.prepare('UPDATE clock_times SET vervallen = 1, aangepast_door = ? WHERE id = ?').run(actor.name, r.id);
}

const uren = (m) => String(Math.round((m / 60) * 100) / 100).replace('.', ',');
/** Een week: per persoon de dagen met tijden en het totaal. Niet-beheerders krijgen alleen zichzelf. */
function week(actor, start, users, n = nu()) {
  closeOld(n);
  const dag0 = /^\d{4}-\d{2}-\d{2}$/.test(start || '') && !Number.isNaN(Date.parse(start)) ? start : n.dag;
  const ma = plus(dag0, -((weekdag(dag0) + 6) % 7)); const zo = plus(ma, 6);
  const rows = db.prepare('SELECT * FROM clock_times WHERE dag BETWEEN ? AND ? AND vervallen = 0 ORDER BY dag, van, id').all(ma, zo).filter((r) => actor.is_admin || r.user_id === actor.id);
  const L = require('./leave'); const vrij = L.between(ma, zo).filter((r) => actor.is_admin || r.user_id === actor.id);
  const wie = new Map(users.filter((u) => (aan(u) && actor.is_admin) || u.id === actor.id).filter((u) => aan(u) || rows.some((r) => r.user_id === u.id) || vrij.some((r) => r.user_id === u.id)).map((u) => [u.id, { id: u.id, name: u.name, bestaat: true }]));
  for (const r of rows) if (!wie.has(r.user_id)) wie.set(r.user_id, { id: r.user_id, name: r.user_name || 'Verwijderde gebruiker', bestaat: users.some((u) => u.id === r.user_id) });
  const dagen = Array.from({ length: 7 }, (_, i) => plus(ma, i)).filter((d) => weekdag(d) !== 0 || rows.some((r) => r.dag === d));
  return {
    ma, zo, vorige: plus(ma, -7), volgende: plus(ma, 7), vandaag: n.dag, dezeWeek: n.dag >= ma && n.dag <= zo, dagen,
    mensen: [...wie.values()].map((w) => {
      const eigen = rows.filter((r) => r.user_id === w.id).map((r) => ({ ...r, minuten: r.tot ? min(r.tot) - min(r.van) : 0, mag: mag(actor, w.id, r.dag, n), sluit: sluit(r.dag),
        naSluit: !!(r.tot_auto && min(r.tot) > min(sluit(r.dag)) && min(r.van) <= min(sluit(r.dag))) }));
      return { ...w, dagen: dagen.map((d) => { const l = eigen.filter((r) => r.dag === d); return { dag: d, rows: l, uren: uren(netto(l)), pauze: netto(l) < l.reduce((s, r) => s + r.minuten, 0), vrij: vrij.filter((r) => r.user_id === w.id && r.dag === d).map((r) => ({ soort: r.soort, label: L.SOORTEN[r.soort], uren: uren(r.uren * 60) }))[0] || null, feest: L.feestdag(d), mag: w.bestaat && mag(actor, w.id, d, n) }; }), totaal: uren(dagen.reduce((s, d) => s + netto(eigen.filter((r) => r.dag === d)), 0)) };
    }),
  };
}
/** Gebruikt iemand de klok (of deed iemand dat)? Dan staat het overzicht in het menu van beheerders. */
function inGebruik() { return !!db.prepare(`SELECT 1 FROM users WHERE preferences LIKE '%"klok":"on"%' UNION ALL SELECT 1 FROM clock_times LIMIT 1`).get(); }

module.exports = { ClockError, nu, status, clockIn, clockOut, undoAuto, closeOld, get, change, add, remove, week, inGebruik, sluit, netto, AUTO_OUT };
