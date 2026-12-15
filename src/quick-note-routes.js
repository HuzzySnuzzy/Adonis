'use strict';
/** Routes: snelle notities van monteurs, en ze met Claude op de werkopdrachten zetten (zie quick-notes.js). */
const express = require('express');
const auth = require('./auth');
const importer = require('./import');
const qn = require('./quick-notes');

module.exports = function register(app, { flash }) {
  const json = (req) => (req.get('accept') || '').includes('application/json');
  const fail = (req, res, err, to = '/werkopdrachten/notities') => {
    if (!(err instanceof qn.QuickNoteError)) throw err;
    if (json(req)) return res.status(400).json({ error: err.message });
    flash(req, 'err', err.message); return res.redirect(to);
  };

  app.get('/werkopdrachten/notities', (req, res) => {
    res.render('quick-notes', {
      title: 'Snelle notities', notes: qn.openNotes(), done: qn.recentDone(),
      canAi: !!req.user.can_ai && !!(res.locals.feat || {}).ai, aiConfigured: importer.isConfigured(), maxImages: qn.MAX_IMAGES, maxNotes: qn.MAX_NOTES,
    });
  });
  app.post('/werkopdrachten/notities', express.json({ limit: '45mb' }), (req, res) => {
    try {
      const id = qn.add({ text: (req.body || {}).text, images: (req.body || {}).images, userId: req.user.id });
      if (json(req)) return res.json({ ok: true, id });
      flash(req, 'ok', 'Notitie opgeslagen.'); res.redirect('/werkopdrachten/notities');
    } catch (err) { fail(req, res, err); }
  });
  app.get('/werkopdrachten/notities/:id/foto/:n', (req, res) => {
    const buf = qn.image(Number(req.params.id), Number(req.params.n), req.query.klein === '1');
    if (!buf) return res.status(404).end();
    res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' }).send(buf);
  });
  app.post('/werkopdrachten/notities/:id/wijzigen', (req, res) => {
    try { qn.update(Number(req.params.id), req.body.text, req.user); flash(req, 'ok', 'Notitie aangepast.'); } catch (err) { return fail(req, res, err); }
    res.redirect('/werkopdrachten/notities');
  });
  app.post('/werkopdrachten/notities/:id/verwijderen', (req, res) => {
    try { qn.remove(Number(req.params.id), req.user); flash(req, 'ok', 'Notitie verwijderd.'); } catch (err) { return fail(req, res, err); }
    res.redirect('/werkopdrachten/notities');
  });

  /* ---------- verwerken met Claude ---------- */
  const aiOn = (req, res) => !!(res.locals.feat || {}).ai;
  app.post('/werkopdrachten/notities/verwerken', auth.requireAi, express.json(), (req, res) => {
    if (!aiOn(req, res)) return res.status(404).json({ error: 'AI staat uit (Systeem → Onderdelen).' });
    try {
      const id = qn.start({ ids: (req.body || {}).ids, effort: require('./ai').effortFor('notities'), userId: req.user.id });
      qn.run(id);
      res.json({ ok: true, url: `/werkopdrachten/notities/verwerken/${id}` });
    } catch (err) { fail(req, res, err); }
  });
  app.get('/werkopdrachten/notities/verwerken/:id/status', (req, res) => res.set('Cache-Control', 'no-store').json(qn.runStatus(Number(req.params.id)) || { status: 'weg' }));
  app.get('/werkopdrachten/notities/doel', (req, res) => {
    res.json(qn.targets({ kenteken: String(req.query.kenteken || ''), werkopdracht: String(req.query.nummer || ''), meldcode: String(req.query.meldcode || '') }));
  });
  app.get('/werkopdrachten/notities/verwerken/:id', (req, res) => {
    const run = qn.getRun(Number(req.params.id));
    if (!run || run.status === 'verwerkt') return res.redirect('/werkopdrachten/notities');
    res.render('quick-notes-review', { title: 'Notities verwerken', run });
  });
  app.post('/werkopdrachten/notities/verwerken/:id', (req, res) => {
    const id = Number(req.params.id);
    const rows = Object.values((req.body && req.body.a) || {}).filter((r) => r && r.note);
    if (!rows.length) { flash(req, 'err', 'Er is niets om te verwerken.'); return res.redirect(`/werkopdrachten/notities/verwerken/${id}`); }
    let r;
    try { r = qn.apply(id, rows, req.user); } catch (err) { return fail(req, res, err); }
    const parts = [];
    if (r.done.length) {
      // Twee notities over dezelfde auto op één werkopdracht: die telt één keer.
      const seen = new Set(); r.done = r.done.filter((d) => !seen.has(d.id) && seen.add(d.id));
      const bij = r.done.length - r.nieuw;
      parts.push([bij && `${bij} werkopdracht${bij === 1 ? '' : 'en'} bijgewerkt`, r.nieuw && `${r.nieuw} nieuwe werkopdracht${r.nieuw === 1 ? '' : 'en'}`].filter(Boolean).join(' en ')
        + ': ' + r.done.map((d) => `${d.nr} (${d.kenteken || 'geen kenteken'})${d.kmNote}`).join(', '));
    } else parts.push('Er is niets op een werkopdracht gezet');
    if (r.skipped.length) parts.push('Niet gelukt: ' + r.skipped.join('; '));
    flash(req, r.skipped.length ? 'err' : 'ok', parts.join('. ') + '.');
    res.redirect(r.done.length === 1 ? `/werkopdracht/${r.done[0].id}` : '/werkopdrachten/notities');
  });
  app.post('/werkopdrachten/notities/verwerken/:id/annuleren', (req, res) => {
    qn.cancelRun(Number(req.params.id));
    res.redirect('/werkopdrachten/notities');
  });
};
