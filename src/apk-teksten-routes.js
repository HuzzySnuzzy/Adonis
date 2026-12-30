'use strict';
/** RDW-teksten op de werkopdracht (zie apk-teksten.js): bewaarde teksten opvragen, nieuwe laten opzoeken, lijst beheren. */
const express = require('express');
const { db, plateKey } = require('./db');
const auth = require('./auth');
const T = require('./apk-teksten');
const { soortOf } = require('./apk-vraag');
const { INTERN } = require('./order-points');

module.exports = function register(app, { flash }) {
  const json = express.json({ limit: '40kb' });
  const punten = (b) => (Array.isArray(b && b.punten) ? b.punten : []).slice(0, 40).map((t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 300));
  /** Voertuigsoort en bouwdatum uit de bewaarde RDW-gegevens; geen kenteken of onbekend: personenauto. */
  function auto(kenteken) {
    const pk = plateKey(String(kenteken || '')); const c = pk && db.prepare('SELECT rdw_json FROM customers WHERE plate_key = ?').get(pk);
    let i = null; try { i = JSON.parse((c && c.rdw_json) || 'null'); } catch { /* geen RDW-gegevens */ }
    return { soort: soortOf(i), toelating: (i && i.eersteToelating) || '' };
  }
  app.post('/apk-teksten/bekend', json, (req, res) => {
    const a = auto(req.body.kenteken);
    res.json({ soort: T.SOORTEN[a.soort], toelating: a.toelating, claude: !!(req.user.can_ai && require('./import').isConfigured()),
      punten: punten(req.body).map((t) => { const b = t && T.bekend(t, a.soort); return b || { intern: INTERN.test(t) }; }) });
  });
  app.post('/apk-teksten/opzoeken', auth.requireAi, json, (req, res) => {
    // Notities over de klant (bellen, telefoonnummers) gaan nooit mee.
    const p = punten(req.body).filter((t) => t && !INTERN.test(t));
    try { res.json({ taak: T.start(p, auto(req.body.kenteken).soort, req.user.id).id }); } catch (err) {
      if (!(err instanceof T.ApkTekstError)) throw err;
      res.status(400).json({ error: err.message });
    }
  });
  app.get('/apk-teksten/taak/:id', (req, res) => {
    const t = T.taakVan(req.params.id, req.user.id);
    res.status(t ? 200 : 404).json(t || { error: 'Het opzoeken is onderbroken. Probeer het opnieuw.' });
  });
  app.post('/apk-teksten/gebruikt', json, (req, res) => { T.gebruikt(Array.isArray(req.body.ids) ? req.body.ids : []); res.json({ ok: true }); });

  app.get('/apk-teksten', (req, res) => res.render('apk-teksten', { title: 'RDW-teksten', lijst: T.lijst(), OORDELEN: T.OORDELEN, SOORTEN: T.SOORTEN }));
  app.post('/apk-teksten/:id', auth.requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    try {
      if (req.body.actie === 'weg') { T.verwijder(id); flash(req, 'ok', 'Tekst verwijderd. Bij hetzelfde punt wordt er opnieuw gezocht.'); }
      else if (T.wijzig(id, req.body, req.user.name)) flash(req, 'ok', 'Tekst opgeslagen.');
    } catch (err) { if (!(err instanceof T.ApkTekstError)) throw err; flash(req, 'err', err.message); }
    res.redirect('/apk-teksten');
  });
};
