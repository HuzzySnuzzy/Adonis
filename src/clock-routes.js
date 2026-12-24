'use strict';
/** In- en uitklokken: de knop bovenin, vanzelf inklokken en het weekoverzicht. */
const auth = require('./auth');
const { db } = require('./db');
const C = require('./clock');
const L = require('./leave');

module.exports = function register(app, { flash }) {
  C.closeOld();
  setInterval(() => { try { C.closeOld(); } catch (err) { console.error('Uitklokken:', err.message); } }, 60 * 1000).unref();

  // Alleen terug naar een pagina van ADONIS zelf.
  const back = (req) => { const u = String((req.body || {}).next || ''); return /^\/(?![/\\])/.test(u) ? u : '/kloktijden'; };
  const users = () => db.prepare('SELECT id FROM users ORDER BY name COLLATE NOCASE').all().map((r) => auth.findUserById(r.id));

  /** Antwoord op de knop: met JavaScript de nieuwe knop, anders terug naar de pagina. */
  function answer(req, res, text) {
    if (!(req.get('accept') || '').includes('application/json')) { if (text) flash(req, 'ok', text); return res.redirect(back(req)); }
    const klok = C.status(req.user);
    if (!klok) return res.status(204).end();
    if (text) res.set('X-Klok-Tekst', encodeURIComponent(text));
    return res.render('partials/klok', { klok });
  }
  app.post('/klok/in', (req, res) => { const t = C.clockIn(req.user); answer(req, res, t ? `Ingeklokt om ${t}.` : ''); });
  app.post('/klok/uit', (req, res) => { const t = C.clockOut(req.user); answer(req, res, t ? `Uitgeklokt om ${t}. Tot de volgende keer!` : ''); });
  app.post('/klok/actief', (req, res) => { const t = C.clockIn(req.user, { auto: true }); answer(req, res, t ? `Automatisch ingeklokt om ${t}.` : ''); });
  app.post('/klok/niet', (req, res) => { answer(req, res, C.undoAuto(req.user) ? 'Inklokken ongedaan gemaakt.' : ''); });
  app.get('/klok/stand', (req, res) => answer(req, res, ''));

  app.get('/kloktijden', (req, res) => {
    res.render('kloktijden', { title: 'Kloktijden', w: C.week(req.user, String(req.query.week || ''), users()), autoUit: C.AUTO_OUT });
  });
  /* ---------- jaaroverzicht en vrije dagen ---------- */
  const wieBekijkt = (req, id) => (req.user.is_admin ? auth.findUserById(Number(id)) : null) || req.user;
  app.get('/kloktijden/jaar', (req, res) => {
    const nu = Number(C.nu().dag.slice(0, 4));
    const j = Math.min(Math.max(parseInt(req.query.jaar, 10) || nu, 2020), nu + 1);
    const doet = (u) => u.prefs.klok === 'on' || L.heeftGegevens(u.id, j);
    const mensen = req.user.is_admin ? users().filter(doet) : [req.user];
    // Beheerders beginnen bij het overzicht van iedereen, tenzij er maar één persoon is.
    const wie = !req.user.is_admin ? req.user : req.query.wie ? wieBekijkt(req, req.query.wie) : mensen.length === 1 ? mensen[0] : null;
    res.render('klokjaar', { title: `Jaaroverzicht ${j}` + (wie ? ` · ${wie.name}` : ''), j, nu, wie, mensen, SOORTEN: L.SOORTEN, CAO: L.CAO, DAG_UREN: L.DAG_UREN, feest: L.feestdagen(j),
      y: wie ? L.jaar(wie.id, j) : null, vorig: wie && req.user.is_admin ? L.jaar(wie.id, j - 1).saldo : 0, vorigBekend: !!wie && L.heeftGegevens(wie.id, j - 1),
      alle: wie ? [] : mensen.map((u) => ({ u, y: L.jaar(u.id, j) })) });
  });
  const jaarEdit = (fn) => [auth.requireAdmin, (req, res) => {
    const b = req.body || {}; const wie = auth.findUserById(Number(b.wie)); const j = parseInt(b.jaar, 10) || Number(C.nu().dag.slice(0, 4));
    try { if (!wie) throw new C.ClockError('Kies een persoon.'); flash(req, 'ok', fn(req, b, wie, j)); } catch (err) { if (!(err instanceof C.ClockError)) throw err; flash(req, 'err', err.message); }
    res.redirect(`/kloktijden/jaar?jaar=${j}${wie ? '&wie=' + wie.id : ''}`);
  }];
  const d = (n) => `${n} ${n === 1 ? 'dag' : 'dagen'}`;
  app.post('/kloktijden/vrij', ...jaarEdit((req, b, wie) => {
    const r = L.add(req.user, wie, b);
    return `${L.SOORTEN[b.soort]} voor ${wie.name}: ${d(r.dagen)}, ${String(r.uren).replace('.', ',')} uur.` + (r.vervangen ? ` ${d(r.vervangen)} stond${r.vervangen === 1 ? '' : 'en'} er al en ${r.vervangen === 1 ? 'is' : 'zijn'} vervangen.` : '');
  }));
  app.post('/kloktijden/vrij/verwijderen', ...jaarEdit((req, b, wie) => `${d(L.remove(wie.id, String(b.van || ''), String(b.tot || '')))} verwijderd.`));
  app.post('/kloktijden/recht', ...jaarEdit((req, b, wie, j) => { L.setRecht(wie.id, j, b); return `Vakantie-uren van ${wie.name} voor ${j} opgeslagen.`; }));

  const edit = (fn) => (req, res) => {
    const b = req.body || {}; const to = '/kloktijden?week=' + encodeURIComponent(String(b.week || ''));
    try { flash(req, 'ok', fn(req, b)); } catch (err) { if (!(err instanceof C.ClockError)) throw err; flash(req, 'err', err.message); }
    res.redirect(to);
  };
  const need = (id) => { const r = C.get(id); if (!r) throw new C.ClockError('Deze tijd bestaat niet meer.'); return r; };
  app.post('/kloktijden/nieuw', edit((req, b) => { C.add(req.user, auth.findUserById(Number(b.wie)), String(b.dag || ''), b); return 'Tijd toegevoegd.'; }));
  app.post('/kloktijden/:id', edit((req, b) => { C.change(req.user, need(req.params.id), b); return 'Tijd aangepast.'; }));
  app.post('/kloktijden/:id/verwijderen', edit((req) => { C.remove(req.user, need(req.params.id)); return 'Tijd verwijderd.'; }));
};
