'use strict';
/** In- en uitklokken: de knop bovenin, vanzelf inklokken en het weekoverzicht. */
const auth = require('./auth');
const { db } = require('./db');
const C = require('./clock');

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
