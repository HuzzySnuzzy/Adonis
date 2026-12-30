'use strict';
/**
 * Claude-functies met kostenschatting vooraf (aandachtspunten per klant) en de zoekwoorden.
 */
const { db, plateKey } = require('./db');
const auth = require('./auth');
const ai = require('./ai');
const events = require('./events');
const importer = require('./import');
const bulletins = require('./bulletins');
const synonyms = require('./synonyms');
const modelBulletins = require('./model-bulletins');
const vehicle = require('./vehicle-analysis');
const rdw = require('./rdw');
const listAi = require('./list-ai');
const apkVraag = require('./apk-vraag');
const apkTeksten = require('./apk-teksten');
const tyrePhotos = require('./tyre-photos');
const chat = require('./chat');

module.exports = function register(app, { flash, wrap }) {
  require('./apk-teksten-routes')(app, { flash });
  const wantsJson = (req) => (req.get('accept') || '').includes('application/json');

  /* ================= kostenschatting vooraf ================= */
  // Voor het venster "Hoeveel moeite mag Claude doen?": per inspanningsniveau een bedrag en tijd.
  app.get('/ai/schatting', (req, res) => {
    try { estimateRoute(req, res); } catch (err) {
      console.error('Kostenschatting:', err);
      res.status(500).json({ error: 'Dit lukte niet (' + err.message + '). Probeer het opnieuw.' });
    }
  });
  function estimateRoute(req, res) {
    if (!importer.isConfigured()) return res.status(400).json({ error: 'Claude is niet ingesteld: vul anthropic-api-key in config.properties in.' });
    const taak = String(req.query.taak || '');
    let levels; let detail = ''; let aanbevolen = 'normaal';
    if (taak === 'foto') {
      const n = Math.min(Math.max(parseInt(req.query.n, 10) || 1, 1), importer.MAX_IMAGES);
      levels = ai.estimate({ input: 1200 + n * 2600, answer: [1200, 3500] });
      detail = `${n} foto${n === 1 ? '' : "'s"} van een werkopdracht uitlezen.`;
      aanbevolen = 'hoog'; // handschrift: grondig loont
    } else if (taak === 'excel') {
      const bytes = Math.max(parseInt(req.query.bytes, 10) || 0, 0);
      const input = Math.min(Math.max(Math.round(bytes / 3), 4000), 52000);
      levels = ai.estimate({ input, answer: [800, 4000] });
      detail = 'Een Excel-lijst laten beoordelen (ruwe schatting op basis van de bestandsgrootte).';
      aanbevolen = 'hoog';
    } else if (taak === 'klant') {
      const c = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.query.id);
      if (!c) return res.status(404).json({ error: 'Deze klant bestaat niet (meer).' });
      const n = db.prepare('SELECT COUNT(*) AS n FROM orders WHERE customer_id = ?').get(c.id).n;
      if (!n) return res.status(400).json({ error: 'Deze klant heeft nog geen werkopdrachten.' });
      levels = bulletins.estimateFor([c]);
      detail = `Alle ${n} werkopdracht${n === 1 ? '' : 'en'} van ${c.kenteken} laten doorlezen voor aandachtspunten.`;
    } else if (taak === 'model') {
      const c = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.query.id);
      if (!c) return res.status(404).json({ error: 'Deze klant bestaat niet (meer).' });
      const m = modelBulletins.modelOf(c);
      if (!m) return res.status(400).json({ error: 'Het merk en model van deze auto zijn niet bekend. Vul Merk/Type in of haal de RDW-gegevens op.' });
      levels = modelBulletins.estimate();
      const n = modelBulletins.customersWith(m.key);
      detail = `Bekende zwakke plekken en APK-afkeurpunten van de ${m.label} opzoeken op internet, met bronnen.`
        + (n > 1 ? ` Het resultaat geldt voor alle ${n} klanten met deze auto.` : ' Het resultaat geldt ook voor latere klanten met dezelfde auto.');
    } else if (taak === 'bandenfotos') {
      const n = Math.min(Math.max(parseInt(req.query.n, 10) || 1, 1), tyrePhotos.MAX_PHOTOS);
      levels = tyrePhotos.estimate(n);
      detail = `Claude leest de labels op ${n} foto${n === 1 ? '' : "'s"} (naam, kenteken, auto). Daarna controleert u alles voordat het in het bandenhotel komt.`;
    } else if (taak === 'notities') {
      const e = require('./quick-notes').estimateFor(String(req.query.ids || '').split(','));
      if (!e.n) return res.status(400).json({ error: 'Deze notities zijn al verwerkt of verwijderd.' });
      levels = e.levels;
      detail = `Claude haalt uit ${e.n} notitie${e.n === 1 ? '' : 's'}${e.photos ? ` (met ${e.photos} foto${e.photos === 1 ? '' : "'s"})` : ''} het kenteken, de meldcode, de km-stand en de bevindingen. `
        + 'Daarna controleert u alles voordat het op de werkopdrachten komt.';
    } else if (taak === 'autokennis') {
      levels = require('./car-knowledge').estimate();
      detail = 'Claude zoekt op internet de vloeistoffen, maten en bekende problemen van dit automodel op, met bronnen. Alleen het merk, model, de motor en de bouwjaren gaan mee. Daarna kijkt u na of het klopt.';
    } else if (taak === 'apkvraag') {
      levels = apkVraag.estimate();
      detail = 'Claude zoekt het antwoord op in de keuringseisen van de RDW (het online APK-handboek) en geeft het oordeel, de uitleg, de eis zelf en de bron.';
    } else if (taak === 'apktekst') {
      const n = Math.min(Math.max(parseInt(req.query.n, 10) || 1, 1), apkTeksten.MAX);
      levels = apkTeksten.estimate(n);
      detail = `Claude zoekt ${n} nieuw${n === 1 ? ' punt' : 'e punten'} op in de keuringseisen van de RDW en geeft de juiste bewoording. Alleen de tekst van de punten en de voertuigsoort gaan mee. ADONIS bewaart het resultaat voor de volgende keer.`;
    } else if (taak === 'voertuig') {
      const k = vehicle.keyFor({ kenteken: req.query.kenteken, omschrijving: req.query.omschrijving });
      if (!k) return res.status(400).json({ error: 'Vul een kenteken of een omschrijving van de auto in.' });
      levels = vehicle.estimate();
      detail = 'Claude zoekt op internet alles over deze auto op: motor en aandrijving, rijgedrag en comfort, originele banden, onderhoud, bekende problemen en APK-punten, met bronnen.';
    } else if (taak === 'apk-modellen') {
      const todo = modelBulletins.missingModels(apkCustomers(req));
      if (!todo.length) return res.status(400).json({ error: 'Alle automodellen in deze lijst zijn al opgezocht.' });
      levels = modelBulletins.estimate().map((l) => ({ ...l, eurMin: l.eurMin * todo.length, eurMax: l.eurMax * todo.length, seconds: Math.round(l.seconds * todo.length / 2) }));
      detail = `Voor ${todo.length} automodel${todo.length === 1 ? '' : 'len'} uit deze lijst de bekende zwakke plekken en APK-afkeurpunten opzoeken op internet. `
        + 'Modellen die al zijn opgezocht, worden overgeslagen. Het resultaat geldt voor alle klanten met die auto.';
    } else if (taak === 'lijst') {
      const L = listAi.LISTS[req.query.lijst];
      if (!L) return res.status(400).json({ error: 'Onbekende lijst.' });
      const e = listAi.estimateFor(req.query.lijst);
      if (!e.n) return res.status(400).json({ error: 'Deze lijst is leeg.' });
      levels = e.levels;
      detail = L.kind === 'werk'
        ? `${e.n} verschillende regel${e.n === 1 ? '' : 's'} uit de werkzaamheden van alle werkopdrachten laten nakijken: spelling, grammatica en steeds dezelfde naam voor dezelfde klus. `
          + 'Er verandert niets vanzelf: u kiest daarna zelf welke voorstellen u doorvoert.'
        : `${e.n} regel${e.n === 1 ? '' : 's'} van "${L.label}" laten controleren: schrijfwijze, merken, maten, seizoen en mogelijke dubbele regels. `
        + 'Er verandert niets vanzelf: u kiest daarna zelf welke voorstellen u doorvoert.';
    } else if (taak === 'alle') {
      const todo = bulletins.staleCustomers();
      if (!todo.length) return res.status(400).json({ error: 'Alle klanten met werkopdrachten zijn al geanalyseerd en er is niets nieuws.' });
      levels = bulletins.estimateFor(todo);
      detail = `${todo.length} klant${todo.length === 1 ? '' : 'en'} met nieuwe of gewijzigde werkopdrachten laten doorlezen voor aandachtspunten.`;
    } else {
      return res.status(400).json({ error: 'Onbekende taak.' });
    }
    // Geen bedragen en geen keuze meer: de inspanning per plek stelt de ADONIS-beheerder in (Systeem → Claude).
    const inspanning = ai.effortFor(taak);
    const l = levels.find((x) => x.key === inspanning) || levels[0];
    res.json({
      detail, inspanning, label: ai.LEVELS[inspanning].label, eigenaar: !!req.user.is_owner,
      tijd: l.seconds < 90 ? `± ${Math.max(5, Math.round(l.seconds / 5) * 5)} seconden` : `± ${Math.round(l.seconds / 60)} minuten`,
    });
  }

  // Klanten in de getoonde APK-lijst (zelfde tabbladen als op /apk).
  function apkCustomers(req) {
    const rows = req.app.get('apkRows')();
    const wanted = (req.query && req.query.toon) || (req.body && req.body.toon); // GET heeft geen body
    const toon = ['verlopen', 'binnenkort', 'alles'].includes(wanted) ? wanted : 'binnenkort';
    const pick = { verlopen: (r) => r.days < 0, binnenkort: (r) => r.days <= 60 && r.days >= -7, alles: () => true }[toon];
    return rows.filter(pick);
  }
  app.post('/apk/modelpunten', auth.requireAdmin, (req, res) => {
    req.body.effort = ai.effortFor('apk-model');
    try {
      const st = modelBulletins.startAll(apkCustomers(req), {
        effort: req.body.effort, userId: req.user.id,
        onProgress: (job) => { if (!job.running) events.broadcast({ type: 'data', area: 'apk' }); },
      });
      res.json({ ok: true, job: st });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });
  app.post('/apk/modelpunten/stoppen', auth.requireAdmin, (req, res) => { modelBulletins.stopAll(); res.json({ ok: true }); });
  app.get('/apk/modelpunten/taak', (req, res) => {
    const job = modelBulletins.jobStatus();
    res.json({ job: job && { ...job, eurText: ai.formatEur(job.eur) } });
  });

  /* ================= aandachtspunten ================= */
  app.post('/klant/:id/aandachtspunten', auth.requireAi, wrap(async (req, res) => {
    try {
      const r = await bulletins.analyze(Number(req.params.id), { effort: ai.effortFor('aandachtspunten'), userId: req.user.id });
      events.broadcast({ type: 'data', area: 'klanten', id: Number(req.params.id), by: req.user.name, byId: req.user.id });
      const msg = r.count ? `Claude heeft ${r.count} aandachtspunt${r.count === 1 ? '' : 'en'} gevonden (kosten ${ai.formatEur(r.eur)}).`
        : `Claude vond niets dat extra aandacht nodig heeft (kosten ${ai.formatEur(r.eur)}).`;
      flash(req, 'ok', msg); // ook bij de knop (JSON): de pagina herlaadt en toont dan deze melding
      if (wantsJson(req)) return res.json({ ok: true, message: msg, ...r });
      res.redirect(`/klant/${req.params.id}#aandachtspunten`);
    } catch (err) {
      if (!(err instanceof bulletins.BulletinError || err instanceof importer.ImportError)) console.error(err);
      const msg = err instanceof bulletins.BulletinError || err instanceof importer.ImportError ? err.message : 'Er ging iets mis bij het analyseren.';
      if (wantsJson(req)) return res.status(400).json({ error: msg });
      flash(req, 'err', msg);
      res.redirect(`/klant/${req.params.id}#aandachtspunten`);
    }
  }));
  // APK-aandachtspunten voor het model van deze auto (gedeeld met alle klanten met dezelfde auto).
  app.post('/klant/:id/apk-model', auth.requireAi, wrap(async (req, res) => {
    const c = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    try {
      if (!c) throw new modelBulletins.ModelBulletinError('Deze klant bestaat niet (meer).');
      const r = await modelBulletins.analyze(c, { effort: ai.effortFor('apk-model'), userId: req.user.id });
      events.broadcast({ type: 'data', area: 'klanten', by: req.user.name, byId: req.user.id });
      const msg = `${r.count} APK-aandachtspunt${r.count === 1 ? '' : 'en'} voor de ${r.label} gevonden${r.web ? '' : ' (zonder internetbronnen: web search staat niet aan voor deze API-sleutel)'} – kosten ${ai.formatEur(r.eur)}.`;
      flash(req, 'ok', msg);
      if (wantsJson(req)) return res.json({ ok: true, message: msg, ...r });
      res.redirect(`/klant/${req.params.id}#apk-model`);
    } catch (err) {
      const known = err instanceof modelBulletins.ModelBulletinError || err instanceof importer.ImportError;
      if (!known) console.error(err);
      const msg = known ? err.message : 'Er ging iets mis bij het opzoeken.';
      if (wantsJson(req)) return res.status(400).json({ error: msg });
      flash(req, 'err', msg);
      res.redirect(`/klant/${req.params.id}#apk-model`);
    }
  }));
  app.post('/aandachtspunt/:id/afgehandeld', (req, res) => {
    const customerId = bulletins.toggleDone(Number(req.params.id), req.user.id);
    if (customerId) events.broadcast({ type: 'data', area: 'klanten', id: customerId, by: req.user.name, byId: req.user.id });
    if (wantsJson(req)) return res.json({ ok: true });
    res.redirect(customerId ? `/klant/${customerId}#aandachtspunten` : '/');
  });
  // Alle klanten: op de achtergrond (alleen beheerders, kost meer).
  let lastBroadcast = 0;
  app.post('/aandachtspunten/alles', auth.requireAdmin, (req, res) => {
    req.body.effort = ai.effortFor('aandachtspunten');
    try {
      const st = bulletins.startAll({
        effort: req.body.effort, userId: req.user.id,
        onProgress: (job) => {
          if (Date.now() - lastBroadcast > 4000 || !job.running) { lastBroadcast = Date.now(); events.broadcast({ type: 'data', area: 'aandachtspunten' }); }
        },
      });
      res.json({ ok: true, job: st });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });
  app.post('/aandachtspunten/stoppen', auth.requireAdmin, (req, res) => { bulletins.stopAll(); res.json({ ok: true }); });
  app.get('/aandachtspunten/taak', (req, res) => {
    const job = bulletins.jobStatus();
    res.json({ job: job && { ...job, eurText: ai.formatEur(job.eur) } });
  });

  /* ================= lijsten opschonen (bandenhotel, opslag, voorraad) ================= */
  const listAllowed = (req, key) => {
    const L = listAi.LISTS[key]; const F = res0(req);
    if (key === 'voorraadbanden' && !db.prepare("SELECT 1 FROM stock_items WHERE soort = 'band' LIMIT 1").get()) return false; // banden staan nu in Overige opslag
    return L && F.ai && (L.kind === 'customer' ? true : L.kind === 'werk' ? F.werkopdrachten : L.kind === 'tyre' ? F.bandenhotel : F.voorraad);
  };
  const res0 = (req) => req.res.locals.feat || {};
  app.get('/lijsten/optimaliseren', (req, res) => {
    const avail = Object.keys(listAi.LISTS).filter((k) => listAllowed(req, k));
    const key = avail.includes(req.query.lijst) ? req.query.lijst : avail[0];
    if (!key) return res.status(404).render('error', { title: 'Niet beschikbaar', message: 'Er is geen lijst om op te schonen (bandenhotel, voorraad of AI staat uit).' });
    res.render('listai', {
      title: 'Lijst opschonen met AI', key, L: listAi.LISTS[key], avail, LISTS: listAi.LISTS, FIELD_LABEL: listAi.FIELD_LABEL,
      data: listAi.latest(key), job: listAi.jobStatus(key), aiConfigured: importer.isConfigured(),
    });
  });
  app.post('/lijsten/optimaliseren', auth.requireAi, (req, res) => {
    const key = String(req.body.lijst || '');
    if (!listAllowed(req, key)) return res.status(400).json({ error: 'Onbekende lijst.' });
    try {
      const by = req.user.name; const byId = req.user.id;
      const job = listAi.start(key, { effort: ai.effortFor('lijst'), userId: req.user.id,
        onDone: (j) => events.broadcast({ type: 'data', area: 'lijst-ai', lijst: key, by, byId, msg: j.error ? null : `Lijst "${listAi.LISTS[key].label}" is gecontroleerd door Claude.` }) });
      res.json({ ok: true, job });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });
  app.get('/lijsten/optimaliseren/status', (req, res) => {
    const j = listAi.jobStatus(String(req.query.lijst || ''));
    res.json({ job: j && { ...j, eurText: ai.formatEur(j.eur) } });
  });
  app.post('/lijsten/optimaliseren/toepassen', (req, res) => {
    const key = String(req.body.lijst || '');
    if (!listAllowed(req, key)) return res.redirect('/lijsten/optimaliseren');
    const keys = [].concat(req.body.k || []).map(String).filter((k) => /^\d+:[a-z_]+$/.test(k)).slice(0, 5000);
    if (!keys.length) { flash(req, 'err', 'Vink eerst aan welke voorstellen u wilt doorvoeren.'); return res.redirect(`/lijsten/optimaliseren?lijst=${key}`); }
    try {
      const ids = listAi.apply(key, Number(req.body.run), keys, req.user.id);
      const L = listAi.LISTS[key];
      events.broadcast({ type: 'data', area: L.area, by: req.user.name, byId: req.user.id });
      flash(req, 'ok', `${keys.length} verbetering${keys.length === 1 ? '' : 'en'} doorgevoerd in ${ids.length} ${L.kind === 'werk' ? 'werkopdracht' + (ids.length === 1 ? '' : 'en') : 'regel' + (ids.length === 1 ? '' : 's')}.`);
      const sep = L.back.includes('?') ? '&' : '?';
      res.redirect(`${L.back}${sep}bijgewerkt=${ids.slice(0, 300).join(',')}`);
    } catch (err) {
      if (!(err instanceof listAi.ListAiError)) console.error('Lijst toepassen:', err);
      flash(req, 'err', err instanceof listAi.ListAiError ? err.message : 'Doorvoeren lukte niet.');
      res.redirect(`/lijsten/optimaliseren?lijst=${key}`);
    }
  });

  /* ================= APK-vraag: afkeur of niet, volgens de RDW ================= */
  app.get('/apk-vraag', (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 100);
    res.render('apk-vraag', { title: 'APK-vraag', list: apkVraag.recent(q), q, SOORTEN: apkVraag.SOORTEN, OORDELEN: apkVraag.OORDELEN,
      aiConfigured: importer.isConfigured(), canAi: req.user.can_ai, item: null, voorbeeld: String(req.query.vraag || '').slice(0, 500),
      kenteken: String(req.query.kenteken || '').slice(0, 12), customers: db.prepare("SELECT kenteken, merk_type FROM customers WHERE plate_key <> '' ORDER BY updated_at DESC LIMIT 400").all() });
  });
  app.get('/apk-vraag/:id', (req, res) => {
    const item = apkVraag.get(Number(req.params.id));
    if (!item) return res.status(404).render('error', { title: 'Niet gevonden', message: 'Deze APK-vraag bestaat niet (meer).' });
    if (wantsJson(req)) return res.json({ id: item.id, status: item.status, error: item.error });
    res.render('apk-vraag', { title: 'APK-vraag', list: apkVraag.recent(), q: '', SOORTEN: apkVraag.SOORTEN, OORDELEN: apkVraag.OORDELEN,
      aiConfigured: importer.isConfigured(), canAi: req.user.can_ai, item, voorbeeld: '', kenteken: item.kenteken || '',
      customers: db.prepare("SELECT kenteken, merk_type FROM customers WHERE plate_key <> '' ORDER BY updated_at DESC LIMIT 400").all() });
  });
  /* ================= hulp rechtsonder (chat) ================= */
  // Opzoeken gaat zonder Claude; echte vragen alleen met AI-toegang (en na bevestiging in het venster).
  app.post('/hulp/chat', require('express').json({ limit: '40kb' }), wrap(async (req, res) => {
    const b = req.body || {};
    const F = res.locals.feat || {};
    const canClaude = !!(req.user.can_ai && F.ai && importer.isConfigured());
    const history = (Array.isArray(b.history) ? b.history : []).slice(-12)
      .map((h) => ({ role: h && h.role === 'assistant' ? 'assistant' : 'user', text: String((h && h.text) || '').slice(0, 2000) }));
    let path = String(b.path || '');
    if (!/^\/[\w\-/]*$/.test(path)) path = '';
    try {
      // Naar Claude alleen als de gebruiker dat net heeft bevestigd (b.claude); anders eerst vragen.
      const r = await chat.answer({ text: b.text, history, F, user: req.user, path, canClaude: canClaude && b.claude === true });
      res.json(r);
    } catch (err) {
      if (err instanceof chat.ChatError || err instanceof importer.ImportError || err.status) return res.status(400).json({ error: err.message || 'Dit lukte niet.' });
      console.error('Hulp (chat):', err);
      res.status(500).json({ error: 'Er ging iets mis. Probeer het opnieuw.' });
    }
  }));
  // Kan dit zonder Claude? (dan hoeft er niets bevestigd te worden)
  app.post('/hulp/chat/snel', require('express').json({ limit: '10kb' }), (req, res) => {
    const F = res.locals.feat || {};
    const q = chat.quick(String((req.body || {}).text || ''), F, req.user);
    const canClaude = !!(req.user.can_ai && F.ai && importer.isConfigured());
    res.json({ quick: !!(q && !(q.empty && q.soft && canClaude)), canClaude, effort: req.user.is_owner ? ai.LEVELS[ai.effortFor('chat')].label : '' });
  });

  app.post('/apk-vraag', auth.requireAi, require('express').json({ limit: '20kb' }), wrap(async (req, res) => {
    const b = req.body || {};
    const plates = require('./plates');
    const kenteken = plates.formatPlate(String(b.kenteken || '').trim());
    const pk = plateKey(kenteken);
    if (!pk || pk.length < 4) return res.status(400).json({ error: 'Vul het kenteken in van de auto waar het om gaat.' });
    if (!plates.rdwApplicable(kenteken)) return res.status(400).json({ error: 'Alleen Nederlandse kentekens: de APK en de gegevens van de RDW gelden alleen voor in Nederland geregistreerde voertuigen.' });
    let info = null;
    try {
      const c = db.prepare('SELECT * FROM customers WHERE plate_key = ?').get(pk);
      info = c ? (await rdw.forCustomer(c)).info : await rdw.lookup(pk);
      // Oudere bewaarde gegevens zonder voertuigcategorie: even vers ophalen.
      if (info && info.found && !info.categorie) { const f = await rdw.lookup(pk).catch(() => null); if (f && f.found) info = f; }
    } catch { info = null; }
    if (!info) return res.status(502).json({ error: 'De RDW is op dit moment niet bereikbaar, dus de gegevens van de auto kunnen niet worden opgehaald. Probeer het zo opnieuw.' });
    if (!info.found) return res.status(400).json({ error: `Kenteken ${kenteken} is niet gevonden bij de RDW. Klopt het kenteken?` });
    let id;
    try { id = apkVraag.create({ vraag: b.vraag, kenteken, info, effort: ai.effortFor('apkvraag'), userId: req.user.id }); } catch (err) {
      if (!(err instanceof apkVraag.ApkVraagError)) throw err;
      return res.status(400).json({ error: err.message });
    }
    const by = req.user.name; const byId = req.user.id;
    apkVraag.answer(id, req.user.id).then(() => events.broadcast({ type: 'data', area: 'apk-vraag', by, byId }));
    res.json({ ok: true, id, url: `/apk-vraag/${id}` });
  }));
  app.post('/apk-vraag/:id/verwijderen', auth.requireAdmin, (req, res) => {
    apkVraag.remove(Number(req.params.id));
    flash(req, 'ok', 'Vraag verwijderd.');
    res.redirect('/apk-vraag');
  });

  /* ================= AI-analyse van een voertuig ================= */
  const INRICHTING = [[/hatch/i, 'hatchback'], [/sedan|saloon/i, 'sedan'], [/station|combi|estate/i, 'stationwagen'], [/mpv/i, 'mpv'],
    [/terrein|suv/i, 'suv'], [/gesloten opbouw|bestel|kast/i, 'bestelwagen'], [/cabrio/i, 'cabrio'], [/coup/i, 'coupe']];
  async function vehicleFacts(q) {
    const kenteken = String(q.kenteken || '').trim().toUpperCase().slice(0, 20);
    const omschrijving = String(q.omschrijving || '').trim().slice(0, 160);
    const key = vehicle.keyFor({ kenteken, omschrijving });
    const pk = plateKey(kenteken);
    const customer = pk ? db.prepare('SELECT * FROM customers WHERE plate_key = ?').get(pk) : null;
    let info = null;
    try { info = customer && customer.rdw_json ? JSON.parse(customer.rdw_json) : null; } catch { /* geen */ }
    if (!info && pk && require('./plates').rdwApplicable(kenteken)) { try { info = await rdw.lookup(kenteken); } catch { /* RDW onbereikbaar */ } }
    const found = info && info.found !== false;
    const facts = { kenteken: kenteken || undefined, omschrijving: omschrijving || undefined };
    if (found) Object.assign(facts, { merk: info.merk, model: info.handelsbenaming, carrosserie: info.inrichting, eerste_toelating: info.eersteToelating,
      brandstof: info.brandstof, vermogen_kw: info.vermogenKw, cilinderinhoud_cc: info.cilinderinhoud, massa_leeg_kg: info.massaLeeg, zitplaatsen: info.zitplaatsen, emissie: info.emissie });
    if (customer && customer.merk_type) facts.merk_type_garage = customer.merk_type;
    const label = found ? `${info.merk} ${info.handelsbenaming}`.trim() + (info.eersteToelating ? ` (${info.eersteToelating.slice(0, 4)})` : '') : (customer && customer.merk_type) || omschrijving || kenteken;
    const guess = { carrosserie: (INRICHTING.find(([re]) => re.test((info && info.inrichting) || '')) || [null, 'hatchback'])[1], motor_plaats: 'voor', motor_ligging: 'dwars', aandrijving: 'voor' };
    return { key, kenteken, omschrijving, customer, info: found ? info : null, facts, label, guess };
  }
  const running = new Map(); // key -> { error }
  app.get('/ai-analyse', wrap(async (req, res) => {
    const v = (req.query.kenteken || req.query.omschrijving) ? await vehicleFacts(req.query) : null;
    res.render('ai-analysis', {
      title: 'AI-analyse', v, result: v ? vehicle.get(v.key) : null, busy: v ? running.has(v.key) : false,
      recent: vehicle.recent(), ZONES: vehicle.ZONES, aiConfigured: importer.isConfigured(), canAi: req.user.can_ai,
      customers: db.prepare("SELECT kenteken, merk_type FROM customers WHERE plate_key <> '' ORDER BY updated_at DESC LIMIT 400").all(),
    });
  }));
  app.post('/ai-analyse', auth.requireAi, wrap(async (req, res) => {
    const v = await vehicleFacts(req.body);
    if (!v.key) return res.status(400).json({ error: 'Vul een kenteken of een omschrijving van de auto in.' });
    const cur = running.get(v.key);
    if (!cur || cur.error) { // (een blijven staan foutmelding telt niet als "bezig")
      const active = [...running.values()].filter((r) => !r.error).length;
      if (active >= 3) return res.status(409).json({ error: 'Er lopen al 3 AI-analyses tegelijk. Wacht tot er een klaar is.' });
      const userId = req.user.id; const by = req.user.name;
      running.set(v.key, { error: null, byId: userId });
      vehicle.analyze(v, { effort: ai.effortFor('voertuig'), userId })
        .then((r) => {
          running.delete(v.key);
          // Bericht voor wie het startte (bij de volgende pagina); verloopt vanzelf als die het niet komt ophalen.
          const k = `${userId}:${v.key}`;
          lastDone.set(k, `Analyse van ${r.label} klaar${r.web ? '' : ' (zonder internetbronnen: web search staat niet aan)'} – kosten ${ai.formatEur(r.eur)}.`);
          setTimeout(() => lastDone.delete(k), 10 * 60 * 1000).unref();
          events.broadcast({ type: 'data', area: 'ai-analyse', by, byId: userId });
        })
        .catch((err) => {
          if (!(err instanceof vehicle.VehicleError || err instanceof importer.ImportError)) console.error('AI-analyse:', err);
          running.set(v.key, { error: err.message || 'Er ging iets mis.', byId: userId });
          setTimeout(() => { const r = running.get(v.key); if (r && r.error) running.delete(v.key); }, 10 * 60 * 1000).unref();
        });
    }
    res.json({ ok: true, key: v.key });
  }));
  const lastDone = new Map();
  app.get('/ai-analyse/status', (req, res) => {
    const key = String(req.query.key || '');
    const r = running.get(key);
    // Een fout ziet iedereen die kijkt; alleen wie de analyse startte ruimt hem op (anders blijft hij 10 minuten staan).
    if (r && r.error) { if (r.byId === req.user.id) running.delete(key); return res.json({ done: true, error: r.error }); }
    if (r) return res.json({ done: false });
    const k = `${req.user.id}:${key}`;
    const msg = lastDone.get(k); lastDone.delete(k);
    if (msg) flash(req, 'ok', msg);
    res.json({ done: true });
  });

  /* ================= zoekwoorden ================= */
  app.get('/zoekwoorden', (req, res) => {
    res.render('synonyms', { title: 'Zoekwoorden', groups: synonyms.list(), BUILTIN: synonyms.BUILTIN });
  });
  app.get('/zoekwoorden/test', (req, res) => {
    res.json({ parts: synonyms.expand(String(req.query.q || '').slice(0, 200)) });
  });
  app.post('/zoekwoorden', (req, res) => {
    try { synonyms.saveGroup(null, { name: req.body.name, words: req.body.words }); flash(req, 'ok', 'Zoekwoorden opgeslagen.'); } catch (err) { flash(req, 'err', err.message); }
    res.redirect('/zoekwoorden');
  });
  app.post('/zoekwoorden/:id', (req, res) => {
    try { synonyms.saveGroup(Number(req.params.id), { name: req.body.name, words: req.body.words }); flash(req, 'ok', 'Zoekwoorden opgeslagen.'); } catch (err) { flash(req, 'err', err.message); }
    res.redirect(`/zoekwoorden#groep-${req.params.id}`);
  });
  app.post('/zoekwoorden/:id/verwijderen', (req, res) => { synonyms.deleteGroup(Number(req.params.id)); res.redirect('/zoekwoorden'); });
  app.post('/zoekwoorden/:id/standaard', (req, res) => { synonyms.resetGroup(Number(req.params.id)); res.redirect(`/zoekwoorden#groep-${req.params.id}`); });
};
