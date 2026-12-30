'use strict';
/**
 * Snelle notities: monteurs schrijven kort op wat ze aan een auto zien (zoals een WhatsApp-bericht:
 * "26nzl6 3500 170895 kentekenlamp la kapot, koelvloeistof op minimaal …"), eventueel met een foto
 * (bijv. van het smeerkaartje). Daarna laat iemand met AI-toegang ze door Claude verwerken: kenteken,
 * werkopdrachtnummer, km-stand en losse regels. Na controle komen ze op de juiste werkopdracht
 * (of een nieuwe): bevindingen bij de aantekeningen, werk bij de werkzaamheden, foto's erbij.
 */
const { db, plateKey } = require('./db');
const ai = require('./ai');
const importer = require('./import');
const orders = require('./orders');
const events = require('./events');
const { formatPlate } = require('./plates');

db.exec(`
  CREATE TABLE IF NOT EXISTS quick_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL DEFAULT '',
    images TEXT NOT NULL DEFAULT '[]',          -- [{ full, thumb, name }] (data:-adressen, JPEG)
    user_id INTEGER,
    status TEXT NOT NULL DEFAULT 'open',        -- open | verwerkt
    order_ids TEXT NOT NULL DEFAULT '[]',       -- werkopdrachten waarop hij is verwerkt
    verwerkt_by INTEGER,
    verwerkt_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS quick_note_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    note_ids TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'bezig',       -- bezig | klaar | mislukt | verwerkt
    result TEXT NOT NULL DEFAULT '[]',
    error TEXT NOT NULL DEFAULT '',
    effort TEXT NOT NULL DEFAULT '',
    eur REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);
db.prepare("UPDATE quick_note_runs SET status = 'mislukt', error = 'Onderbroken door een herstart van ADONIS. Begin opnieuw.' WHERE status = 'bezig'").run();
db.prepare("DELETE FROM quick_note_runs WHERE created_at < datetime('now', '-7 days')").run();
// Verwerkte notities een half jaar bewaren (de foto's staan dan al op de werkopdracht).
db.prepare("DELETE FROM quick_notes WHERE status = 'verwerkt' AND verwerkt_at < datetime('now', '-180 days')").run();

class QuickNoteError extends Error {}
const MAX_TEXT = 4000;
const MAX_IMAGES = 6;
const MAX_NOTES = 30;
const clean = (s, n = 300) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
// Kenteken netjes: zoals de klant al in ADONIS staat (zonder streepjes is de indeling soms niet te raden), anders zelf opmaken.
function nicePlate(raw) {
  const pk = plateKey(clean(raw, 16));
  if (!pk) return '';
  const c = db.prepare('SELECT kenteken FROM customers WHERE plate_key = ?').get(pk);
  return c ? c.kenteken : formatPlate(pk);
}
// Meldcode: de laatste 4 tekens van het chassisnummer (VIN).
const meldcodeOf = (s) => { const m = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return m.length === 4 ? m : ''; };
const okImage = (u) => typeof u === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u) && u.length < 7e6;

/* ---------- notities ---------- */
function parseImages(list) {
  if (!Array.isArray(list)) return [];
  if (list.length > MAX_IMAGES) throw new QuickNoteError(`Maximaal ${MAX_IMAGES} foto's per notitie.`);
  return list.map((img, i) => {
    if (!img || !okImage(img.full) || (img.thumb && !okImage(img.thumb))) throw new QuickNoteError(`Foto ${i + 1} kon niet worden gelezen.`);
    return { full: img.full, thumb: img.thumb || img.full, name: String(img.name || `foto ${i + 1}`).slice(0, 120) };
  });
}
function add({ text, images, userId }) {
  const t = String(text || '').replace(/\r\n?/g, '\n').trim().slice(0, MAX_TEXT);
  const imgs = parseImages(images);
  if (!t && !imgs.length) throw new QuickNoteError('Schrijf eerst iets op (of voeg een foto toe).');
  const id = Number(db.prepare('INSERT INTO quick_notes (text, images, user_id) VALUES (?, ?, ?)').run(t, JSON.stringify(imgs), userId).lastInsertRowid);
  events.broadcast({ type: 'data', area: 'notities', byId: userId });
  return id;
}
function update(id, text, user) {
  const n = db.prepare('SELECT * FROM quick_notes WHERE id = ?').get(id);
  if (!n || n.status !== 'open') throw new QuickNoteError('Deze notitie bestaat niet meer of is al verwerkt.');
  if (n.user_id !== user.id && !user.can_ai && !user.is_admin) throw new QuickNoteError('Alleen wie de notitie schreef kan hem aanpassen.');
  const t = String(text || '').replace(/\r\n?/g, '\n').trim().slice(0, MAX_TEXT);
  if (!t && n.images === '[]') throw new QuickNoteError('Een notitie zonder tekst en foto kan weg: gebruik Verwijderen.');
  db.prepare('UPDATE quick_notes SET text = ? WHERE id = ?').run(t, id);
  events.broadcast({ type: 'data', area: 'notities', byId: user.id });
}
function remove(id, user) {
  const n = db.prepare('SELECT * FROM quick_notes WHERE id = ?').get(id);
  if (!n) return;
  if (n.user_id !== user.id && !user.can_ai && !user.is_admin) throw new QuickNoteError('Alleen wie de notitie schreef kan hem verwijderen.');
  db.prepare('DELETE FROM quick_notes WHERE id = ?').run(id);
  events.broadcast({ type: 'data', area: 'notities', byId: user.id });
}
function view(n) {
  const imgs = JSON.parse(n.images || '[]');
  return { id: n.id, text: n.text, user_id: n.user_id, by: n.by || '', created_at: n.created_at, status: n.status, fotos: imgs.length,
    orders: JSON.parse(n.order_ids || '[]'), verwerkt_at: n.verwerkt_at, verwerkt_door: n.verwerkt_door || '' };
}
function openNotes() {
  return db.prepare(`SELECT n.*, u.name AS by FROM quick_notes n LEFT JOIN users u ON u.id = n.user_id WHERE n.status = 'open' ORDER BY n.id`).all().map(view);
}
function recentDone(limit = 25) {
  return db.prepare(`SELECT n.*, u.name AS by, v.name AS verwerkt_door FROM quick_notes n LEFT JOIN users u ON u.id = n.user_id LEFT JOIN users v ON v.id = n.verwerkt_by
    WHERE n.status = 'verwerkt' ORDER BY n.verwerkt_at DESC, n.id DESC LIMIT ?`).all(limit).map((n) => {
    const v = view(n);
    v.orderList = v.orders.map((oid) => db.prepare('SELECT id, nummer FROM orders WHERE id = ?').get(oid)).filter(Boolean).map((o) => ({ id: o.id, nr: orders.fmtNr(o.nummer) }));
    return v;
  });
}
function openCount() { return db.prepare("SELECT COUNT(*) AS n FROM quick_notes WHERE status = 'open'").get().n; }
function image(noteId, n, small) {
  const r = db.prepare('SELECT images FROM quick_notes WHERE id = ?').get(noteId);
  const img = r && JSON.parse(r.images || '[]')[n - 1];
  if (!img) return null;
  return Buffer.from((small ? img.thumb : img.full).split(',')[1], 'base64');
}

/* ---------- Claude ---------- */
const SYSTEM = `Je verwerkt korte notities van monteurs in een Nederlandse autogarage. Ze lijken op WhatsApp-berichten, bijv.:
"26nzl6 3500 170895 (volgens smeerkaartje dus toe aan beurt qua tijd en afstand, kentekenlamp la kapot, knoek in het stuur"
"57ljbp 6184 113239 loopt op 3 poten, achterbank ondeugdelijk bevestigd, band lv AC profiel 175/65r14"
Opbouw: eerst het kenteken (vaak zonder streepjes, in kleine letters), dan meestal de meldcode (4 tekens: de laatste 4 van het
chassisnummer/VIN, bijv. 3500 of 6184) en de km-stand (5 of 6 cijfers, het grootste getal), en daarna de bevindingen. Eén notitie kan meerdere auto's bevatten (bijv. meerdere
geplakte WhatsApp-berichten); geef dan per auto een aparte regel in "autos". Negeer WhatsApp-kopjes zoals "[15-12 09:14] Jan:".
Regels:
- "notitie": het nummer van de notitie waar het uit komt.
- "kenteken": zoals geschreven, alleen letters en cijfers (bijv. 26NZL6). Geen kenteken: leeg.
- "meldcode": de 4 tekens van de meldcode, zoals geschreven (meestal cijfers), anders leeg. Een los getal van 4 tekens direct na het
  kenteken is de meldcode.
- "werkopdracht": alleen als er uitdrukkelijk een werkopdrachtnummer staat (bijv. "wo 6923", "werkorder 6923", "#6923"), anders leeg.
- "km": alleen cijfers van de km-stand, anders leeg.
  Is bij één los getal niet duidelijk wat het is: zet het bij wat het meest waarschijnlijk is, "zeker" op false en noem het in "opmerking".
- "regels": elke bevinding of klus als aparte korte regel. Verbeter spelling en hoofdletters (eerste letter hoofdletter, geen punt
  aan het eind), schrijf afkortingen uit (la = linksachter, ra = rechtsachter, lv = linksvoor, rv = rechtsvoor, l = links,
  r = rechts, v = voor, a = achter, AC = afkeurcriterium), maar verander de betekenis niet en voeg niets toe of weg. Maten, codes,
  getallen en vakjargon blijven zoals ze zijn (bijv. 175/65R14, "loopt op 3 poten").
  "soort": "werk" voor werk dat gedaan is of nog moet gebeuren (bijv. "Remleidingen beoordeeld en getectyleerd",
  "Nog 4 gastesten", "Koplamphoogte controleren"); "aantekening" voor wat de monteur aantreft (kapot, versleten, lekt,
  op minimum, toe aan beurt, enz.).
- Foto's: staat er een smeerkaartje / onderhoudssticker op, voeg dan één aantekening toe met wat erop staat, bijv.
  "Smeerkaartje: laatste beurt 15-12-2025 bij 28.746 km, volgende bij 58.000 km of 15-12-2026, olie 0W-20".
  De km-stand van het smeerkaartje is NIET de km-stand van de auto. Andere foto's: alleen gebruiken als ze iets toevoegen.
- Twijfel je over het kenteken of een getal: "zeker" op false en zeg het kort in "opmerking". Verzin niets.`;

const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['autos'],
  properties: {
    autos: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['notitie', 'kenteken', 'meldcode', 'werkopdracht', 'km', 'regels', 'zeker', 'opmerking'],
        properties: {
          notitie: { type: 'integer' }, kenteken: { type: 'string' }, meldcode: { type: 'string' }, werkopdracht: { type: 'string' }, km: { type: 'string' },
          regels: {
            type: 'array',
            items: { type: 'object', additionalProperties: false, required: ['tekst', 'soort'],
              properties: { tekst: { type: 'string' }, soort: { type: 'string', enum: ['aantekening', 'werk'] } } },
          },
          zeker: { type: 'boolean' }, opmerking: { type: 'string' },
        },
      },
    },
  },
};

function notesFor(ids) {
  const want = [...new Set((ids || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, MAX_NOTES);
  return want.map((id) => db.prepare("SELECT n.*, u.name AS by FROM quick_notes n LEFT JOIN users u ON u.id = n.user_id WHERE n.id = ? AND n.status = 'open'").get(id)).filter(Boolean);
}
function estimate(nNotes, nPhotos) {
  return ai.estimate({ input: 1500 + nNotes * 250 + nPhotos * 1700, answer: [150 + nNotes * 180, 400 + nNotes * 450] });
}
function estimateFor(ids) {
  const list = notesFor(ids);
  const photos = list.reduce((s, n) => s + JSON.parse(n.images || '[]').length, 0);
  return { n: list.length, photos, levels: estimate(list.length, photos) };
}

async function read(list, effortKey) {
  const client = importer.getClient();
  const content = [];
  list.forEach((n, i) => {
    const when = String(n.created_at || '').slice(0, 16);
    content.push({ type: 'text', text: `Notitie ${i + 1}${n.by ? ` (van ${n.by}` : ' ('}${when ? `, ${when} UTC` : ''}):\n${n.text || '(alleen foto)'}` });
    JSON.parse(n.images || '[]').forEach((img, j) => {
      content.push({ type: 'text', text: `Notitie ${i + 1}, foto ${j + 1}:` });
      content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img.full.split(',')[1] } });
    });
  });
  content.push({ type: 'text', text: `Verwerk deze ${list.length} notitie${list.length === 1 ? '' : 's'}.` });
  let response;
  try {
    response = await client.beta.messages.create({
      model: ai.MODEL,
      max_tokens: 12000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      output_config: { effort: ai.LEVELS[ai.level(effortKey)].effort, format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content }],
    });
  } catch (err) {
    throw importer.apiError(err, 'claude');
  }
  const used = importer.usageOf(response);
  const billed = (msg) => Object.assign(new QuickNoteError(msg), { usage: used });
  if (response.stop_reason === 'refusal') throw billed('Claude kon deze notities niet verwerken.');
  if (response.stop_reason === 'max_tokens') throw billed('Het antwoord van Claude werd afgebroken. Verwerk minder notities tegelijk.');
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  let parsed;
  try { parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { throw billed('Het antwoord van Claude kon niet worden gelezen. Probeer het opnieuw.'); }
  return { usage: used, autos: Array.isArray(parsed.autos) ? parsed.autos : [] };
}

function tidy(a, list) {
  const idx = (Number(a.notitie) || 1) - 1;
  const note = list[Math.min(Math.max(idx, 0), list.length - 1)];
  const digits = (s, max) => { const d = String(s || '').replace(/\D/g, ''); return d.length && d.length <= max ? String(Number(d)) : ''; };
  const regels = (Array.isArray(a.regels) ? a.regels : []).map((r) => ({ tekst: clean(r && r.tekst, 200), soort: r && r.soort === 'werk' ? 'werk' : 'aantekening' }))
    .filter((r) => r.tekst).slice(0, 40);
  return { note: note.id, kenteken: nicePlate(a.kenteken), meldcode: meldcodeOf(a.meldcode), werkopdracht: digits(a.werkopdracht, 9), km: digits(a.km, 7), regels,
    zeker: a.zeker !== false, opmerking: clean(a.opmerking, 200) };
}

function start({ ids, effort, userId }) {
  const list = notesFor(ids);
  if (!list.length) throw new QuickNoteError('Kies eerst een of meer notities.');
  return Number(db.prepare('INSERT INTO quick_note_runs (user_id, note_ids, effort) VALUES (?, ?, ?)')
    .run(userId, JSON.stringify(list.map((n) => n.id)), ai.level(effort)).lastInsertRowid);
}
async function run(id) {
  const r = db.prepare('SELECT * FROM quick_note_runs WHERE id = ?').get(id);
  if (!r) return;
  let eur = 0;
  try {
    if (!importer.isConfigured()) throw new QuickNoteError('Claude is niet ingesteld: vul anthropic-api-key in config.properties in.');
    const list = notesFor(JSON.parse(r.note_ids));
    if (!list.length) throw new QuickNoteError('Deze notities zijn intussen al verwerkt of verwijderd.');
    const res = await importer.metered(r.user_id, () => read(list, r.effort), { kind: 'notities', effort: r.effort, limited: false });
    eur = res.usage.eur || 0;
    const autos = res.autos.map((a) => tidy(a, list)).filter((a) => a.kenteken || a.werkopdracht || a.regels.length);
    // Een notitie waar Claude niets in vond, toch tonen (dan kunt u hem zelf koppelen).
    for (const n of list) if (!autos.some((a) => a.note === n.id)) autos.push({ note: n.id, kenteken: '', meldcode: '', werkopdracht: '', km: '', regels: [], zeker: false, opmerking: 'Claude vond hier geen kenteken of bevindingen in.' });
    autos.sort((a, b) => list.findIndex((n) => n.id === a.note) - list.findIndex((n) => n.id === b.note));
    db.prepare("UPDATE quick_note_runs SET status = 'klaar', result = ?, eur = ? WHERE id = ?").run(JSON.stringify(autos), eur, id);
  } catch (err) {
    if (!(err instanceof QuickNoteError || err instanceof importer.ImportError)) console.error('Snelle notities:', err);
    eur += (err.usage && err.usage.eur) || 0;
    db.prepare("UPDATE quick_note_runs SET status = 'mislukt', error = ?, eur = ? WHERE id = ?").run(String(err.message || 'Er ging iets mis.').slice(0, 400), eur, id);
  }
}
function runStatus(id) {
  const r = db.prepare('SELECT id, status, error, note_ids FROM quick_note_runs WHERE id = ?').get(id);
  return r ? { id: r.id, status: r.status, error: r.error, n: JSON.parse(r.note_ids).length } : null;
}

/* ---------- koppelen aan een werkopdracht ---------- */
const STATUS_LABEL = { open: 'open', wacht: 'wacht op onderdelen', klaar: 'klaar voor facturatie', gefactureerd: 'gefactureerd' };
function orderLabel(o) {
  const d = orders.parseOrderData(o.data);
  return `Werkopdracht ${orders.fmtNr(o.nummer)} · ${d.kenteken || 'geen kenteken'}${d.naam ? ' · ' + d.naam : ''} · ${STATUS_LABEL[o.status] || o.status} · ${String(o.datum_invoer).split('-').reverse().join('-')}`;
}
/** Waar kunnen de regels heen? Standaard: het genoemde nummer (als het bij deze auto hoort), anders de open werkopdracht, anders nieuw. */
function targets({ kenteken, werkopdracht, meldcode }) {
  const pk = plateKey(kenteken);
  const mc = meldcodeOf(meldcode);
  const nr = parseInt(werkopdracht, 10) || null;
  const opts = []; const warns = []; const info = [];
  let byNr = nr ? db.prepare('SELECT o.id, o.nummer, o.status, o.datum_invoer, o.data, c.plate_key FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.nummer = ?').get(nr) : null;
  let def = null;
  if (byNr) {
    const same = !pk || !byNr.plate_key || byNr.plate_key === pk;
    opts.push({ value: 'o:' + byNr.id, label: orderLabel(byNr) });
    if (same) def = 'o:' + byNr.id;
    else warns.push(`Werkopdracht ${orders.fmtNr(nr)} hoort bij ${orders.parseOrderData(byNr.data).kenteken || 'een andere auto'}, niet bij ${kenteken}.`);
    if (same && (byNr.status === 'klaar' || byNr.status === 'gefactureerd')) warns.push(`Werkopdracht ${orders.fmtNr(nr)} is al ${STATUS_LABEL[byNr.status]}.`);
  }
  if (pk) {
    const open = db.prepare(`SELECT o.id, o.nummer, o.status, o.datum_invoer, o.data FROM orders o JOIN customers c ON c.id = o.customer_id
      WHERE c.plate_key = ? AND o.status IN ('open', 'wacht') ORDER BY o.nummer DESC LIMIT 5`).all(pk);
    for (const o of open) if (!opts.some((x) => x.value === 'o:' + o.id)) opts.push({ value: 'o:' + o.id, label: orderLabel(o) });
    if (!def && open.length) {
      // De auto staat al open (bijv. eerder deze week binnengekomen): daar komen de regels bij, geen tweede werkopdracht.
      const o = open[0];
      def = 'o:' + o.id;
      const datum = String(o.datum_invoer).split('-').reverse().join('-');
      info.push(nr && !byNr
        ? `Werkopdracht ${orders.fmtNr(nr)} bestaat nog niet, maar deze auto heeft al een open werkopdracht (${orders.fmtNr(o.nummer)} van ${datum}): de regels komen daarbij. Is het een nieuwe klus, kies dan "Nieuwe werkopdracht ${orders.fmtNr(nr)}".`
        : `Deze auto heeft al een open werkopdracht (${orders.fmtNr(o.nummer)} van ${datum}): de regels komen daarbij.`);
      const days = Math.round((Date.parse(orders.todayISO()) - Date.parse(o.datum_invoer)) / 864e5);
      if (days > 14) warns.push(`Die open werkopdracht is al ${days} dagen oud. Is hij vergeten af te ronden? Kies anders "Nieuwe werkopdracht".`);
      if (open.length > 1) warns.push(`Deze auto heeft ${open.length} open werkopdrachten; controleer welke de goede is.`);
    }
  }
  const free = nr && !byNr;
  opts.push({ value: 'nieuw', label: free ? `Nieuwe werkopdracht ${orders.fmtNr(nr)}` : 'Nieuwe werkopdracht' });
  opts.push({ value: 'overslaan', label: 'Overslaan' });
  if (!def) def = pk || nr ? 'nieuw' : 'overslaan';
  const klant = pk ? db.prepare('SELECT id, kenteken, naam, merk_type, chassisnummer FROM customers WHERE plate_key = ?').get(pk) : null;
  // Meldcode = laatste 4 tekens van het chassisnummer: zo controleert u of het kenteken goed gelezen is.
  let meld = '';
  if (mc && klant) {
    const vin = String(klant.chassisnummer || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (vin.length >= 4 && vin.slice(-4) === mc) meld = 'ok';
    else if (vin.length >= 4) { meld = 'anders'; warns.unshift(`Meldcode ${mc} past niet bij het chassisnummer van ${klant.kenteken} (eindigt op ${vin.slice(-4)}). Klopt het kenteken?`); }
    else meld = 'onbekend';
  }
  return { meld, opts, def, warns, info, klant: klant ? { id: klant.id, naam: klant.naam, auto: klant.merk_type } : null };
}

function getRun(id) {
  const r = db.prepare('SELECT * FROM quick_note_runs WHERE id = ?').get(id);
  if (!r) return null;
  const notes = new Map(notesFor(JSON.parse(r.note_ids)).map((n) => [n.id, view(n)]));
  r.notes = notes;
  r.items = JSON.parse(r.result || '[]').map((a) => ({ ...a, ...targets(a), noteView: notes.get(a.note) || null }));
  return r;
}

/** Nieuwe werkopdracht zoals "Nieuwe werkopdracht" hem voorinvult. */
function newOrderData(kenteken, monteur) {
  const autofill = require('./autofill');
  const data = orders.emptyOrderData();
  const af = autofill.state();
  if (af.on.monteur && monteur) data.monteur = monteur;
  data.voorkant = '2';
  data.tarief = af.vast.tarief || (af.on.tarief ? require('./order-assist').lastTarief() : '');
  if (af.vast.contact_boven) data.contact_boven = af.vast.contact_boven;
  if (af.vast.alle_reparaties) data.alle_reparaties = af.vast.alle_reparaties;
  const c = plateKey(kenteken) ? db.prepare('SELECT * FROM customers WHERE plate_key = ?').get(plateKey(kenteken)) : null;
  if (c) { for (const f of orders.CUSTOMER_FIELDS) data[f] = c[f]; data.achter.motor = require('./motor').motorFor(c, { vorige: af.on.klant, rdw: af.on.rdw }); }
  data.kenteken = kenteken;
  return data;
}

/** Regels op de werkopdracht zetten: aantekeningen in lege regels van de achterkant, werk onder de werkzaamheden. */
function addLines(data, regels) {
  const a = data.achter;
  const notes = regels.filter((r) => r.soort !== 'werk').map((r) => r.tekst);
  const work = regels.filter((r) => r.soort === 'werk').map((r) => r.tekst);
  for (const t of notes) {
    const free = a.advies.find((r) => !r.tekst.trim());
    if (free) free.tekst = t;
    else { const last = a.advies[a.advies.length - 1]; last.tekst = [last.tekst, t].filter(Boolean).join(' · '); }
  }
  if (work.length) {
    const cur = String(data.werk_omschrijving || '').replace(/\s+$/, '');
    const pre = /^\s*[-–•]/m.test(cur) ? '- ' : '';
    data.werk_omschrijving = [cur, ...work.map((t) => pre + t)].filter(Boolean).join('\n');
  }
  return { aantekeningen: notes.length, werk: work.length };
}

/**
 * De gecontroleerde regels verwerken. rows: [{ note, kenteken, doel ('o:<id>' | 'nieuw' | 'overslaan'), nummer, km, fotos, r: [{ mee, tekst, soort }] }].
 * Geeft een samenvatting terug.
 */
function apply(runId, rows, user) {
  const run = db.prepare('SELECT * FROM quick_note_runs WHERE id = ?').get(runId);
  if (!run || run.status === 'verwerkt') throw new QuickNoteError('Deze notities zijn al verwerkt (of de verwerking bestaat niet meer).');
  const photos = require('./photos');
  const done = []; const skipped = []; const notesDone = new Map(); const fotosDone = new Set();
  let nieuw = 0;
  const madeFor = new Map(); // kenteken -> nieuwe werkopdracht uit deze verwerking
  for (const row of rows) {
    const note = db.prepare('SELECT * FROM quick_notes WHERE id = ?').get(Number(row.note));
    if (!note) continue;
    if (row.doel === 'overslaan') continue;
    const regels = Object.values(row.r || {}).filter((x) => x && x.mee === 'on').map((x) => ({ tekst: clean(x.tekst, 200), soort: x.soort === 'werk' ? 'werk' : 'aantekening' })).filter((x) => x.tekst);
    const kenteken = nicePlate(row.kenteken);
    const km = String(row.km || '').replace(/\D/g, '').slice(0, 7);
    let order; let data; let created = false;
    // Tweede notitie over dezelfde auto, terwijl de eerste net een nieuwe werkopdracht maakte: daar ook bij.
    if (row.doel === 'nieuw' && plateKey(kenteken) && madeFor.has(plateKey(kenteken))) row.doel = 'o:' + madeFor.get(plateKey(kenteken));
    if (String(row.doel).startsWith('o:')) {
      order = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(String(row.doel).slice(2)));
      if (!order) { skipped.push(`${kenteken || 'notitie'}: de werkopdracht bestaat niet meer`); continue; }
      if (!orders.canEdit(user, order)) { skipped.push(`${kenteken || 'notitie'}: werkopdracht ${orders.fmtNr(order.nummer)} is afgerond en kan niet worden gewijzigd`); continue; }
      data = orders.parseOrderData(order.data);
    } else if (row.doel === 'nieuw') {
      if (!kenteken) { skipped.push('Notitie zonder kenteken: vul het kenteken in om een nieuwe werkopdracht te maken'); continue; }
      data = newOrderData(kenteken, note.user_id ? (db.prepare('SELECT name FROM users WHERE id = ?').get(note.user_id) || {}).name : user.name);
      created = true;
    } else continue;
    const before = created ? null : orders.formFields(data, { nummer: order.nummer, datumInvoer: order.datum_invoer });
    const added = addLines(data, regels);
    let kmNote = '';
    if (km) {
      if (!String(data.km_in || '').trim()) data.km_in = km;
      else if (String(data.km_in).replace(/\D/g, '') !== km) kmNote = ` (km-stand ${km} niet overgenomen: er stond al ${data.km_in})`;
    }
    let id; let nummer;
    if (created) {
      const want = parseInt(row.nummer, 10);
      nummer = want > 0 && want < 1e9 && !db.prepare('SELECT 1 FROM orders WHERE nummer = ?').get(want) ? want : orders.nextOrderNumber();
      id = orders.saveOrder({ nummer, data, userId: user.id, datumInvoer: orders.todayISO() });
      orders.logAction(id, user, 'aangemaakt vanuit een snelle notitie');
      madeFor.set(plateKey(kenteken), id);
      nieuw++;
      events.broadcast({ type: 'order', action: 'created', id, nummer: orders.fmtNr(nummer), kenteken, status: 'open', by: user.name, byId: user.id });
      try { require('./rdw').refreshInBackground(kenteken); } catch { /* RDW is bijzaak */ }
    } else {
      id = order.id; nummer = order.nummer;
      orders.saveOrder({ id, nummer, data, userId: user.id, datumInvoer: order.datum_invoer });
      orders.logAction(id, user, `snelle notitie verwerkt (${regels.length} regel${regels.length === 1 ? '' : 's'})`);
      // Wie de werkopdracht open heeft, ziet de nieuwe regels meteen.
      const after = orders.formFields(data, { nummer, datumInvoer: order.datum_invoer });
      const fresh = db.prepare('SELECT rev, updated_at FROM orders WHERE id = ?').get(id);
      events.broadcast({ type: 'order-live', id, rev: fresh.rev, prev: order.rev, versie: fresh.updated_at, fields: orders.diffFields(before, after).changed, structure: false, tab: '',
        nummer: orders.fmtNr(nummer), kenteken: data.kenteken, by: user.name, byId: user.id });
    }
    // Foto's van de notitie (bijv. het smeerkaartje) gaan mee naar de werkopdracht (één keer per notitie).
    let nFoto = 0;
    if (row.fotos === 'on' && !fotosDone.has(note.id)) {
      for (const img of JSON.parse(note.images || '[]')) {
        try { photos.add({ type: 'order', id, full: img.full, thumb: img.thumb, name: img.name, ref: `notitie-${note.id}-${nFoto}`, userId: user.id }); nFoto++; } catch { /* foto is bijzaak */ }
      }
      fotosDone.add(note.id);
    }
    if (!notesDone.has(note.id)) notesDone.set(note.id, []);
    notesDone.get(note.id).push(id);
    done.push({ id, nr: orders.fmtNr(nummer), kenteken: data.kenteken, nieuw: created, ...added, fotos: nFoto, kmNote });
  }
  // Notities die (deels) zijn gebruikt, of die u bewust oversloeg, zijn verwerkt.
  const touched = new Set(rows.map((r) => Number(r.note)));
  for (const nid of touched) {
    db.prepare("UPDATE quick_notes SET status = 'verwerkt', order_ids = ?, verwerkt_by = ?, verwerkt_at = datetime('now') WHERE id = ? AND status = 'open'")
      .run(JSON.stringify(notesDone.get(nid) || []), user.id, nid);
  }
  db.prepare("UPDATE quick_note_runs SET status = 'verwerkt' WHERE id = ?").run(runId);
  events.broadcast({ type: 'data', area: 'notities', byId: user.id });
  if (done.length) events.broadcast({ type: 'data', area: 'werkopdrachten', by: user.name, byId: user.id });
  return { done, skipped, nieuw };
}
function cancelRun(id) { db.prepare('DELETE FROM quick_note_runs WHERE id = ?').run(id); }

module.exports = {
  QuickNoteError, MAX_IMAGES, MAX_NOTES, add, update, remove, openNotes, recentDone, openCount, image,
  estimateFor, start, run, runStatus, getRun, targets, apply, cancelRun, addLines,
};
