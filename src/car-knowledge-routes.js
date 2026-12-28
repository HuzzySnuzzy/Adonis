'use strict';
/** Autokennis: index per merk en type, oplossingen schrijven, gegevens nakijken en laten opzoeken door Claude. */
const { db } = require('./db');
const auth = require('./auth');
const events = require('./events');
const orders = require('./orders');
const importer = require('./import');
const features = require('./features');
const plates = require('./plates');
const K = require('./car-knowledge');
const openbaar = require('./public-knowledge');

module.exports = function register(app, { flash }) {
  const s = (v) => String(v ?? '').trim();
  const changed = (req) => { openbaar.reset(); announce(req); };
  const announce = (req) => events.broadcast({ type: 'data', area: 'autokennis', by: req.user.name, byId: req.user.id });
  const claudeOn = () => features.state().ai && importer.isConfigured();

  app.get('/autokennis', (req, res) => {
    const q = s(req.query.q).slice(0, 120); const merk = K.merkKey(s(req.query.merk));
    if (q && /\d/.test(q)) { // kenteken: meteen naar deze auto
      const c = K.carForPlate(q);
      if (c) return res.redirect(K.typeUrl(c, c.jaar ? { jaar: c.jaar } : {}));
    }
    const merken = K.index(); const gekozen = merk ? merken.find((b) => b.merk === merk) : null;
    const tips = q ? K.searchTips(q)
      : gekozen ? db.prepare("SELECT id FROM car_tips WHERE merk = ? ORDER BY status = 'controle', updated_at DESC LIMIT 60").all(merk).map((r) => K.getTip(r.id))
        : db.prepare("SELECT id FROM car_tips WHERE status = 'goed' ORDER BY updated_at DESC, id DESC LIMIT 8").all().map((r) => K.getTip(r.id));
    res.render('autokennis', { title: gekozen ? `${gekozen.naam} · Autokennis` : 'Autokennis', q, merken, gekozen, tips, types: q ? K.searchTypes(q) : [], mayRemove: K.mayRemove, typeUrl: K.typeUrl });
  });

  app.get('/autokennis/type', (req, res) => {
    const info = K.typeInfo(s(req.query.merk), s(req.query.model));
    if (!info) { flash(req, 'err', 'Dit type staat nog niet in Autokennis.'); return res.redirect('/autokennis'); }
    const jaar = parseInt(req.query.jaar, 10) || null;
    const motor = info.motoren.find((m) => m.key === s(req.query.motor)) || (info.motoren.length === 1 && info.autos === info.motoren[0].autos ? info.motoren[0] : null);
    const mk = motor ? motor.key : '';
    res.render('autokennis-type', {
      title: `${info.merkNaam} ${info.modelNaam} · Autokennis`, info, motor, jaar, SPECS: K.SPECS, typeUrl: K.typeUrl, mayRemove: K.mayRemove,
      hist: K.history(info.merk, info.model, mk), tips: K.tipsFor(info.merk, info.model, mk, jaar), specs: K.specsFor(info.merk, info.model, mk),
      lookup: K.lookup(info.merk, info.model, mk), claude: claudeOn(), canAi: req.user.can_ai,
    });
  });
  app.get('/autokennis/auto/:kenteken', (req, res) => {
    const c = K.carForPlate(req.params.kenteken);
    if (!c) { flash(req, 'err', 'Van deze auto zijn merk en model nog niet bekend.'); return res.redirect('/autokennis'); }
    res.redirect(K.typeUrl(c, c.jaar ? { jaar: c.jaar } : {}));
  });

  /* ----- oplossingen ----- */
  function form(req, res, tip, { error = '', order = null, status = 200 } = {}) {
    const merken = K.index(); const info = tip.merk_naam && tip.model_naam ? K.typeInfo(tip.merk_naam, tip.model_naam) : null;
    res.status(status).render('autokennis-tip', { title: tip.id ? 'Oplossing aanpassen' : 'Nieuwe oplossing', tip, error, order, merken, motoren: info ? info.motoren : [], SYSTEMEN: K.SYSTEMEN });
  }
  const typed = (b, id) => ({ id, merk_naam: s(b.merk), model_naam: s(b.model), motor: s(b.motor), jaar_van: s(b.jaar_van), jaar_tot: s(b.jaar_tot), systeem: s(b.systeem), foutcodes: s(b.foutcodes),
    titel: s(b.titel), klachten: s(b.klachten), oorzaken: s(b.oorzaken), oplossing: s(b.oplossing), order_id: s(b.order_id) });
  /** De werkopdracht als geheugensteun naast het formulier. */
  function orderHint(id) {
    const o = db.prepare('SELECT o.id, o.nummer, o.data, c.kenteken, c.id AS cid FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.id = ?').get(Number(id) || 0);
    if (!o) return null;
    const d = orders.parseOrderData(o.data);
    return { id: o.id, nummer: orders.fmtNr(o.nummer), kenteken: plates.formatPlate(o.kenteken), regels: [...d.werk_omschrijving.split('\n').map((l) => l.replace(/^[-•\s]+/, '')), ...d.achter.advies.map((a) => a.tekst)].map(s).filter(Boolean).slice(0, 14) };
  }
  app.get('/autokennis/nieuw', (req, res) => {
    const order = orderHint(req.query.werkopdracht); const car = order ? K.carForPlate(order.kenteken) : null;
    const info = car ? K.typeInfo(car.merk, car.model) : K.typeInfo(s(req.query.merk), s(req.query.model));
    form(req, res, { merk_naam: info ? info.merkNaam : s(req.query.merk).slice(0, 40), model_naam: info ? info.modelNaam : '', motor: car ? car.motor : s(req.query.motor), systeem: 'motor', order_id: order ? order.id : '' }, { order });
  });
  app.post('/autokennis/nieuw', (req, res) => {
    let id;
    try { id = K.createTip(req.body || {}, req.user); } catch (err) {
      if (!(err instanceof K.KnowledgeError)) throw err;
      return form(req, res, typed(req.body || {}), { error: err.message, order: orderHint((req.body || {}).order_id), status: 400 });
    }
    changed(req); flash(req, 'ok', 'Opgeslagen in Autokennis. Iedereen ziet dit nu bij dezelfde auto.');
    res.redirect('/autokennis/oplossing/' + id);
  });
  const withTip = (fn) => (req, res) => {
    const t = K.getTip(req.params.id);
    if (!t) { flash(req, 'err', 'Deze oplossing bestaat niet (meer).'); return res.redirect('/autokennis'); }
    return fn(req, res, t);
  };
  const tipUrl = (t) => (t.model ? K.typeUrl(t) : '/autokennis?merk=' + encodeURIComponent(t.merk)) + '#tip-' + t.id;
  app.get('/autokennis/oplossing/:id', withTip((req, res, t) => res.redirect(tipUrl(t))));
  app.get('/autokennis/oplossing/:id/aanpassen', withTip((req, res, t) => form(req, res, t)));
  app.post('/autokennis/oplossing/:id', withTip((req, res, t) => {
    try { K.updateTip(t.id, req.body || {}, req.user); } catch (err) {
      if (!(err instanceof K.KnowledgeError)) throw err;
      return form(req, res, typed(req.body || {}, t.id), { error: err.message, status: 400 });
    }
    changed(req); flash(req, 'ok', 'Oplossing opgeslagen.'); res.redirect('/autokennis/oplossing/' + t.id);
  }));
  app.post('/autokennis/oplossing/:id/klopt', withTip((req, res, t) => { K.approveTip(t.id, req.user); changed(req); flash(req, 'ok', 'Goedgekeurd. Dit staat nu ook op de werkopdrachten van deze auto.'); res.redirect(tipUrl(t)); }));
  app.post('/autokennis/oplossing/:id/verwijderen', withTip((req, res, t) => {
    if (!K.mayRemove(req.user, t)) { flash(req, 'err', 'Alleen de maker of een beheerder kan dit verwijderen.'); return res.redirect(tipUrl(t)); }
    K.removeTip(t, req.user); changed(req);
    flash(req, 'ok', t.herkomst === 'claude' && t.status === 'controle' ? 'Voorstel verwijderd.' : 'Verwijderd. Een beheerder kan het uit de prullenbak terugzetten.');
    res.redirect(tipUrl(t).split('#')[0]);
  }));

  /* ----- vloeistoffen en maten ----- */
  app.post('/autokennis/gegeven', (req, res) => {
    const b = req.body || {}; const info = K.typeInfo(s(b.merk), s(b.model)); const motor = info && info.motoren.find((m) => m.key === s(b.motor));
    if (!motor) { flash(req, 'err', 'Kies eerst de motor: vloeistoffen verschillen per motor.'); return res.redirect(info ? K.typeUrl(info) : '/autokennis'); }
    const t = { merk: info.merk, model: info.model, motor: motor.key };
    try { K.saveSpec(t, s(b.soort), b, req.user); } catch (err) { if (!(err instanceof K.KnowledgeError)) throw err; flash(req, 'err', err.message); return res.redirect(K.typeUrl(t)); }
    changed(req); flash(req, 'ok', `${K.SPECS[s(b.soort)]} opgeslagen.`); res.redirect(K.typeUrl(t) + '#gegevens');
  });

  /* ----- Claude ----- */
  app.post('/autokennis/opzoeken', auth.requireAi, (req, res) => {
    const b = req.body || {}; const by = req.user.name; const byId = req.user.id;
    try {
      if (!claudeOn()) throw new K.KnowledgeError('Claude is niet ingesteld of staat uit bij Systeem.');
      const p = K.startLookup({ merk: s(b.merk), model: s(b.model), motor: s(b.motor) }, req.user);
      if (p) p.then(() => events.broadcast({ type: 'data', area: 'autokennis', by, byId }));
      res.json({ ok: true });
    } catch (err) { if (!(err instanceof K.KnowledgeError)) throw err; res.status(400).json({ error: err.message }); }
  });
  app.get('/autokennis/opzoeken', (req, res) => {
    const l = K.lookup(K.merkKey(s(req.query.merk)), K.fold(s(req.query.model)), s(req.query.motor));
    res.json({ status: l ? l.status : 'geen' });
  });
};
