'use strict';
/** Routes: banden importeren met foto's van de labels (zie tyre-photos.js). Vóór /bandenhotel/:id geregistreerd. */
const express = require('express');
const auth = require('./auth');
const events = require('./events');
const importer = require('./import');
const tyrePhotos = require('./tyre-photos');

module.exports = function register(app, { flash }) {
  const res0 = (req) => req.res.locals.feat || {};
  /* ================= Banden importeren met foto's van de labels ================= */
  const tpOn = (req) => { const F = res0(req); return F.ai && F.bandenhotel; };
  const soortOf = (v) => (v === 'opslag' ? 'opslag' : 'klant');
  const back = (soort) => (soort === 'opslag' ? '/bandenhotel?soort=opslag' : '/bandenhotel');
  const view = (soort, item) => ({ title: soort === 'opslag' ? "Overige opslag importeren met foto's" : "Banden importeren met foto's", item, soort, back: back(soort),
    max: tyrePhotos.MAX_PHOTOS, locaties: require('./inventory').distinct('tyre_storage', 'locatie', `AND soort = '${soort}'`) });
  app.get('/bandenhotel/foto-import', (req, res) => {
    if (!tpOn(req)) return res.redirect('/bandenhotel');
    res.render('tyre-photo-import', { ...view(soortOf(req.query.soort), null), aiConfigured: importer.isConfigured(), canAi: req.user.can_ai });
  });
  app.post('/bandenhotel/foto-import', auth.requireAi, express.json({ limit: '60mb' }), (req, res) => {
    if (!tpOn(req)) return res.status(404).json({ error: 'Niet beschikbaar.' });
    let id;
    try { id = tyrePhotos.create({ images: (req.body || {}).images, effort: require('./ai').effortFor('bandenfotos'), userId: req.user.id, soort: soortOf((req.body || {}).soort) }); } catch (err) {
      if (!(err instanceof tyrePhotos.TyrePhotoError)) throw err;
      return res.status(400).json({ error: err.message });
    }
    tyrePhotos.run(id);
    res.json({ ok: true, id, url: `/bandenhotel/foto-import/${id}` });
  });
  app.get('/bandenhotel/foto-import/:id/status', (req, res) => res.set('Cache-Control', 'no-store').json(tyrePhotos.status(Number(req.params.id)) || { status: 'weg' }));
  app.get('/bandenhotel/foto-import/kenteken', (req, res) => {
    const q = (k) => String(req.query[k] || '');
    res.json(req.query.soort === 'opslag' ? tyrePhotos.matchOpslag({ label: q('label'), maat: q('maat'), merk: q('merk') })
      : tyrePhotos.match({ kenteken: q('kenteken'), naam: q('naam') }));
  });
  app.get('/bandenhotel/foto-import/:id/foto/:n', (req, res) => {
    const buf = tyrePhotos.image(Number(req.params.id), Number(req.params.n), req.query.klein === '1');
    if (!buf) return res.status(404).end();
    res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600' }).send(buf);
  });
  app.get('/bandenhotel/foto-import/:id', (req, res) => {
    const item = tyrePhotos.get(Number(req.params.id));
    if (!item || item.status === 'verwerkt') return res.redirect('/bandenhotel/foto-import');
    res.render('tyre-photo-import', { ...view(soortOf(item.soort), item), aiConfigured: importer.isConfigured(), canAi: req.user.can_ai });
  });
  app.post('/bandenhotel/foto-import/:id', (req, res) => {
    const id = Number(req.params.id);
    const rows = Object.values((req.body && req.body.r) || {}).filter((r) => r && (r.mee === 'on' || r.actie === 'verplaats' || r.actie === 'nieuw'));
    if (!rows.length) { flash(req, 'err', 'Vink eerst aan welke sets u wilt toevoegen of verplaatsen.'); return res.redirect(`/bandenhotel/foto-import/${id}`); }
    const locatie = String(req.body.locatie || '').trim();
    if (!locatie && rows.some((r) => r.actie === 'verplaats')) { flash(req, 'err', 'Vul de nieuwe locatie in om sets te verplaatsen.'); return res.redirect(`/bandenhotel/foto-import/${id}`); }
    try {
      const r = tyrePhotos.apply(id, rows, { locatie: req.body.locatie, userId: req.user.id });
      events.broadcast({ type: 'data', area: 'banden', by: req.user.name, byId: req.user.id });
      const parts = [];
      if (r.toegevoegd) parts.push(`${r.toegevoegd} set${r.toegevoegd === 1 ? '' : 's'} toegevoegd`);
      if (r.verplaatst) parts.push(`${r.verplaatst} set${r.verplaatst === 1 ? '' : 's'} verplaatst naar ${locatie}`);
      if (r.alDaar) parts.push(`${r.alDaar} stond${r.alDaar === 1 ? '' : 'en'} al in ${locatie}`);
      if (r.nieuw) parts.push(`${r.nieuw} nieuwe klant${r.nieuw === 1 ? '' : 'en'} toegevoegd aan Klanten`);
      flash(req, 'ok', (parts.join('; ') || 'Niets veranderd') + '.');
      res.redirect(`/bandenhotel?${r.soort === 'opslag' ? 'soort=opslag&' : ''}bijgewerkt=${r.ids.join(',')}`);
    } catch (err) {
      if (!(err instanceof tyrePhotos.TyrePhotoError)) throw err;
      flash(req, 'err', err.message); res.redirect('/bandenhotel/foto-import');
    }
  });
  app.post('/bandenhotel/foto-import/:id/annuleren', (req, res) => {
    const item = tyrePhotos.status(Number(req.params.id));
    const soort = item ? item.soort : 'klant';
    tyrePhotos.remove(Number(req.params.id));
    res.redirect(back(soort));
  });

};
