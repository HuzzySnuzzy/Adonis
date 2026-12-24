'use strict';
/**
 * Hulpje rechtsonder: snel iets vragen (motoren, techniek) of iets opzoeken en ernaartoe gaan.
 *
 * Opzoeken (kenteken, werkopdrachtnummer, "klant Jansen", "bandenhotel") gaat zonder Claude: direct en gratis.
 * Echte vragen gaan naar Claude, met twee eigen hulpmiddelen: in ADONIS zoeken en een pagina openen.
 * Claude kan niets veranderen: alleen zoeken en de gebruiker ergens naartoe sturen.
 */
const { db, plateKey } = require('./db');
const orders = require('./orders');
const ai = require('./ai');
const importer = require('./import');
const plates = require('./plates');
// Bewaarde kentekens staan al goed (met streepjes); alleen kale invoer opmaken.
const formatPlate = (k) => (/-/.test(String(k || '')) ? String(k) : plates.formatPlate(String(k || '')));

class ChatError extends Error {}

const likeTerm = (q) => '%' + String(q).replace(/[\\%_]/g, (c) => '\\' + c) + '%';
const clean = (s, n = 200) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const nlDate = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso || '') ? `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}` : '');
const STATUS = { open: 'Open', wacht: 'Wacht op onderdelen', klaar: 'Klaar voor facturatie', gefactureerd: 'Gefactureerd' };

/* ---------- pagina's waar de hulp naartoe kan ---------- */
function pages(F, user) {
  return [
    { url: '/', label: 'Overzicht', words: ['overzicht', 'home', 'begin'] },
    { url: '/start', label: 'Start', words: ['start', 'startscherm'] },
    { url: '/klanten', label: 'Klanten', words: ['klanten', 'klantenlijst'] },
    { url: '/klant/nieuw', label: 'Nieuwe klant', words: ['nieuwe klant', 'klant toevoegen'] },
    F.werkopdrachten && { url: '/werkopdrachten', label: 'Werkopdrachten (vandaag)', words: ['werkopdrachten', 'agenda', 'vandaag'] },
    F.werkopdrachten && { url: '/werkopdracht/nieuw', label: 'Nieuwe werkopdracht', words: ['nieuwe werkopdracht', 'werkopdracht maken'] },
    F.werkopdrachten && { url: '/werkopdrachten?weergave=kalender', label: 'Kalender', words: ['kalender'] },
    F.werkopdrachten && { url: '/werkopdrachten/notities', label: 'Snelle notities', words: ['notities', 'snelle notities', 'notitie'] },
    F.werkopdrachten && { url: '/mijn-werk', label: 'Mijn werk', words: ['mijn werk'] },
    F.apk && { url: '/apk', label: 'APK-lijst', words: ['apk', 'apk-lijst', 'apk lijst'] },
    F.bandenhotel && { url: '/bandenhotel', label: 'Bandenhotel', words: ['bandenhotel', 'banden'] },
    F.bandenhotel && { url: '/bandenhotel?soort=opslag', label: 'Overige bandenopslag', words: ['overige opslag', 'noodbanden'] },
    F.bandenhotel && { url: '/bandenhotel/nieuw', label: 'Banden inslaan', words: ['banden inslaan'] },
    F.voorraad && { url: '/voorraad', label: 'Voorraad', words: ['voorraad', 'onderdelen'] },
    F.werkopdrachten && { url: '/sjablonen', label: 'Sjablonen', words: ['sjablonen', 'sjabloon'] },
    F.portaal && { url: '/portaal', label: 'Portaal', words: ['portaal'] },
    F.rekenhulp && { url: '/rekenhulp', label: 'Rekenhulp', words: ['rekenhulp', 'rekenen'] },
    { url: '/verkenner', label: "Foto's (Verkenner)", words: ['fotos', "foto's", 'verkenner'] },
    F.autokennis && { url: '/autokennis', label: 'Autokennis', words: ['autokennis', 'kennis', 'oplossingen'] },
    F.ai && { url: '/apk-vraag', label: 'APK-vraag', words: ['apk-vraag', 'apk vraag'] },
    F.ai && { url: '/ai-analyse', label: 'AI-analyse van een auto', words: ['ai-analyse', 'ai analyse'] },
    { url: '/zoeken', label: 'Zoeken', words: ['zoeken'] },
    { url: '/hulp', label: 'Hulp', words: ['hulp', 'help', 'handleiding'] },
    { url: '/instellingen', label: 'Instellingen', words: ['instellingen'] },
    user.is_admin && { url: '/gebruikers', label: 'Gebruikers', words: ['gebruikers'] },
    user.is_admin && F.werkopdrachten && { url: '/drukte', label: 'Drukte', words: ['drukte'] },
    user.is_admin && { url: '/prullenbak', label: 'Prullenbak', words: ['prullenbak'] },
    user.is_owner && { url: '/systeem', label: 'Systeem', words: ['systeem', 'backup', 'backups'] },
  ].filter(Boolean);
}

/* ---------- zoeken in ADONIS ---------- */
function orderItem(o) {
  let d = {};
  try { d = JSON.parse(o.data || '{}'); } catch { /* leeg */ }
  const werk = clean(String(d.werk_omschrijving || '').split('\n').map((l) => l.replace(/^[-•\s]+/, '')).filter(Boolean).slice(0, 2).join(', '), 90);
  return {
    soort: 'werkopdracht', url: `/werkopdracht/${o.id}`,
    titel: `Werkopdracht ${orders.fmtNr(o.nummer)}`,
    info: [o.kenteken ? formatPlate(o.kenteken) : 'geen kenteken', clean(o.naam, 40), clean(o.merk_type, 40), nlDate(o.datum_invoer), STATUS[o.status] || o.status, werk].filter(Boolean).join(' · '),
  };
}
const ORDER_SEL = `SELECT o.id, o.nummer, o.status, o.datum_invoer, o.data, c.kenteken, c.naam, c.merk_type
  FROM orders o JOIN customers c ON c.id = o.customer_id`;

function search(q, soort = 'alles', F = {}, limit = 8) {
  q = clean(q, 120);
  if (!q) return [];
  const want = (k) => soort === 'alles' || soort === k;
  const term = likeTerm(q); const pk = plateKey(q);
  const out = [];
  if (want('klanten')) {
    for (const c of db.prepare(`SELECT id, kenteken, naam, merk_type, plaats FROM customers WHERE plate_key <> '' AND (
        (? <> '' AND plate_key LIKE ? ESCAPE '\\') OR naam LIKE ? ESCAPE '\\' OR merk_type LIKE ? ESCAPE '\\' OR klantnr LIKE ? ESCAPE '\\' OR chassisnummer LIKE ? ESCAPE '\\')
        ORDER BY (plate_key = ?) DESC, updated_at DESC LIMIT ?`).all(pk, likeTerm(pk), term, term, term, term, pk, limit)) {
      out.push({ soort: 'klant', url: `/klant/${c.id}`, titel: c.naam || formatPlate(c.kenteken), info: [formatPlate(c.kenteken), clean(c.merk_type, 40), clean(c.plaats, 30)].filter(Boolean).join(' · ') });
    }
  }
  if (want('werkopdrachten') && F.werkopdrachten) {
    const nr = /^\d{1,9}$/.test(q) ? Number(q) : -1;
    for (const o of db.prepare(`${ORDER_SEL} WHERE o.nummer = ? OR (? <> '' AND c.plate_key LIKE ? ESCAPE '\\') OR o.search_text LIKE ? ESCAPE '\\'
        ORDER BY (o.nummer = ?) DESC, o.datum_invoer DESC, o.nummer DESC LIMIT ?`).all(nr, pk, likeTerm(pk), likeTerm(q.toLowerCase()), nr, limit)) out.push(orderItem(o));
  }
  if (want('documenten') && F.werkopdrachten) {
    for (const d of db.prepare(`SELECT d.id, d.name, d.created_at, o.id AS oid, o.nummer, c.kenteken FROM documents d
        JOIN orders o ON d.owner_type = 'order' AND o.id = d.owner_id JOIN customers c ON c.id = o.customer_id
        WHERE d.name LIKE ? ESCAPE '\\' OR o.nummer = ? OR (? <> '' AND c.plate_key LIKE ? ESCAPE '\\')
        ORDER BY d.created_at DESC LIMIT ?`).all(term, /^\d{1,9}$/.test(q) ? Number(q) : -1, pk, likeTerm(pk), limit)) {
      out.push({ soort: 'document', url: `/werkopdracht/${d.oid}/documenten/${d.id}`, titel: d.name || 'Document',
        info: [`bij werkopdracht ${orders.fmtNr(d.nummer)}`, d.kenteken ? formatPlate(d.kenteken) : '', nlDate(d.created_at)].filter(Boolean).join(' · ') });
    }
  }
  if (want('banden') && F.bandenhotel) {
    for (const t of db.prepare(`SELECT id, soort, label, klant_naam, kenteken, maat, merk, locatie, status FROM tyre_storage
        WHERE search_text LIKE ? ESCAPE '\\' OR (? <> '' AND plate_key LIKE ? ESCAPE '\\') OR label = ?
        ORDER BY CASE status WHEN 'opgeslagen' THEN 0 WHEN 'op_auto' THEN 1 ELSE 2 END, id DESC LIMIT ?`).all(likeTerm(q.toLowerCase()), pk, likeTerm(pk), q, limit)) {
      out.push({ soort: 'banden', url: `/bandenhotel/${t.id}`, titel: t.soort === 'opslag' ? `Banden ${t.maat || ''}`.trim() : `Banden van ${t.klant_naam || formatPlate(t.kenteken) || 'onbekend'}`,
        info: [t.label ? `label ${t.label}` : '', t.kenteken ? formatPlate(t.kenteken) : '', clean(t.maat, 30), clean(t.merk, 30), t.locatie ? `locatie ${clean(t.locatie, 30)}` : '', t.status === 'uitgegeven' ? 'uitgegeven' : ''].filter(Boolean).join(' · ') });
    }
  }
  if (want('onderdelen') && F.voorraad) {
    for (const s of db.prepare(`SELECT id, merk, nummer, type, omschrijving, aantal, locatie FROM stock_items WHERE soort = 'onderdeel'
        AND (omschrijving LIKE ? ESCAPE '\\' OR nummer LIKE ? ESCAPE '\\' OR oe_nummer LIKE ? ESCAPE '\\' OR merk LIKE ? ESCAPE '\\' OR type LIKE ? ESCAPE '\\')
        ORDER BY beschikbaar DESC, id DESC LIMIT ?`).all(term, term, term, term, term, limit)) {
      out.push({ soort: 'onderdeel', url: `/voorraad/${s.id}`, titel: clean([s.merk, s.omschrijving || s.type].filter(Boolean).join(' '), 80) || 'Onderdeel',
        info: [s.nummer ? `nr ${s.nummer}` : '', `${s.aantal} op voorraad`, s.locatie ? `locatie ${clean(s.locatie, 30)}` : ''].filter(Boolean).join(' · ') });
    }
  }
  if (want('autokennis') && F.autokennis) {
    for (const t of require('./car-knowledge').searchTips(q, limit)) {
      out.push({ soort: 'autokennis', url: `/autokennis/oplossing/${t.id}`, titel: t.titel,
        info: [`${t.merk_naam} ${t.model_naam || '(alle modellen)'}`, t.foutcodes, t.status === 'controle' ? 'nog niet gecontroleerd' : '', clean(t.oplossing || t.oorzaken, 160)].filter(Boolean).join(' · ') });
    }
  }
  return out;
}

/* ---------- snel opzoeken zonder Claude ---------- */
const LEAD = /^(?:(?:ga|ik wil)\s+naar|open(?:en)?|toon|laat\s+zien|zoek(?:en)?(?:\s+naar)?|vind|waar\s+(?:is|staat|zijn|staan))\s+(?:de\s+|het\s+|een\s+)?/i;
const KIND = [
  [/^(?:klant|klanten)\s+/i, 'klanten'], [/^(?:werkopdracht(?:en)?|wo|order|opdracht)\s*(?:nr\.?|nummer)?\s*/i, 'werkopdrachten'],
  [/^(?:document(?:en)?|bestand(?:en)?|pdf|factuur)\s+(?:van\s+|bij\s+|voor\s+)?/i, 'documenten'],
  [/^(?:banden(?:set)?|bandenset)\s+(?:van\s+|voor\s+)?/i, 'banden'], [/^(?:onderdeel|onderdelen|artikel)\s+/i, 'onderdelen'],
];
function isPlate(s) { const k = plateKey(s); return k.length === 6 && /\d/.test(k) && /[A-Z]/.test(k) && s.replace(/[\s-]/g, '').length === 6; }

/** Iets wat direct kan zonder Claude? Geeft { reply, items, navigate } of null. */
function quick(text, F, user) {
  let t = clean(text, 200).replace(/[?.!]+$/, '');
  if (!t) return null;
  const P = pages(F, user);
  const lower = t.toLowerCase().replace(LEAD, '').replace(/^(?:pagina|scherm)\s+/, '');
  const page = P.find((p) => p.words.includes(lower));
  if (page) return { reply: `${page.label} openen…`, items: [], navigate: page.url };
  const led = LEAD.test(t);
  let rest = t.replace(LEAD, ''); let soort = 'alles'; let typed = false;
  for (const [re, k] of KIND) if (re.test(rest)) { rest = rest.replace(re, '').trim(); soort = k; typed = true; break; }
  // Kort en geen vraag (bijv. "Ilse", "Jansen Peugeot", "205/55R16"): eerst gewoon opzoeken.
  const shortNoQuestion = !/[?]/.test(text) && rest.split(/\s+/).length <= 3 && rest.length <= 40
    && !/^(wat|waarom|hoe|wanneer|welke?|wie|kan|kun|moet|is|zijn|heeft|hebben|mag|wordt)\b/i.test(rest);
  const lookupLike = led || typed || isPlate(rest) || /^\d{1,6}$/.test(rest) || shortNoQuestion;
  if (!lookupLike || !rest) return null;
  if (/^\d{1,6}$/.test(rest) && soort === 'alles') soort = 'werkopdrachten';
  const items = search(rest, soort, F);
  if (items.length === 1) return { reply: `${items[0].titel} openen…`, items, navigate: items[0].url };
  if (items.length) {
    // Precies één klant met dit kenteken: die is bedoeld.
    if (isPlate(rest) && soort === 'alles') { const k = items.filter((i) => i.soort === 'klant'); if (k.length === 1) return { reply: `${k[0].titel} openen…`, items, navigate: k[0].url }; }
    return { reply: `Ik vond ${items.length === 8 ? 'meer dan 7' : items.length} resultaten voor "${rest}". Welke bedoelt u?`, items, navigate: '' };
  }
  // Alleen gezocht omdat het kort was? Dan mag het alsnog een vraag voor Claude zijn.
  return { reply: `Niets gevonden voor "${rest}".`, items: [], navigate: '', empty: true, soft: !(led || typed) };
}

/* ---------- wat de gebruiker nu voor zich heeft ---------- */
function context(path) {
  const m = /^\/(werkopdracht|klant|bandenhotel)\/(\d+)/.exec(String(path || ''));
  if (!m) return '';
  const id = Number(m[2]);
  if (m[1] === 'werkopdracht') {
    const o = db.prepare(`${ORDER_SEL} WHERE o.id = ?`).get(id);
    if (!o) return '';
    let d = {};
    try { d = JSON.parse(o.data || '{}'); } catch { /* leeg */ }
    return `De gebruiker heeft nu werkopdracht ${orders.fmtNr(o.nummer)} open: ${[o.kenteken && formatPlate(o.kenteken), o.merk_type, d.km_stand_in && `km-stand ${d.km_stand_in}`].filter(Boolean).join(', ')}. `
      + `Werk: ${clean(d.werk_omschrijving, 400) || '(nog niets)'}.`;
  }
  if (m[1] === 'klant') {
    const c = db.prepare('SELECT kenteken, merk_type FROM customers WHERE id = ?').get(id);
    return c ? `De gebruiker heeft nu de klantpagina open van ${formatPlate(c.kenteken)} (${clean(c.merk_type, 60) || 'auto onbekend'}).` : '';
  }
  const t = db.prepare('SELECT maat, merk, auto FROM tyre_storage WHERE id = ?').get(id);
  return t ? `De gebruiker heeft nu een bandenset open: ${[t.maat, t.merk, t.auto].filter(Boolean).join(', ')}.` : '';
}

/* ---------- Claude ---------- */
const SYSTEM = `Je bent de hulp in ADONIS, het werkplaatsprogramma van een Nederlandse autogarage. Je praat met monteurs en de baas.

Twee soorten vragen:
1. Technische vragen (motoren, storingen, foutcodes, onderhoud, vloeistoffen, banden, elektronica): geef een kort, praktisch antwoord zoals een ervaren collega. Noem de waarschijnlijkste oorzaken eerst en hoe je ze controleert. Bij aanhaalmomenten, afstellingen, vulhoeveelheden en specificaties: geef je beste waarde, maar zeg erbij dat die moet worden gecontroleerd in de fabrieksgegevens (bijv. HaynesPro/Autodata), want een verkeerde waarde kan schade geven. Weet je het niet zeker, zeg dat.
2. Iets vinden of ergens naartoe gaan (een klant, werkopdracht, document, bandenset, onderdeel of pagina): gebruik "zoeken" en daarna "pagina_openen" als er één duidelijk resultaat is. Bij meer resultaten: noem ze kort en laat de gebruiker kiezen (open dan niets). Je kunt alleen zoeken en een pagina openen: je kunt niets aanmaken, wijzigen of verwijderen. Vraagt iemand dat, zeg welke pagina daarvoor is en open die.

Regels:
- Antwoord in het Nederlands, kort: meestal 1 tot 6 zinnen of een korte opsomming. Geen kopjes. Spreek de gebruiker aan met "u".
- Bij een storing of foutcode: kijk eerst met "zoeken" (soort "autokennis", op foutcode of trefwoord) of de garage het al eens heeft opgelost, en noem dat dan eerst.
- Verzin geen klanten, werkopdrachten of documenten: alleen wat "zoeken" teruggeeft bestaat.
- Kentekens schrijf je met streepjes (bijv. 57-LJB-P).
- Is de vraag over "deze auto" of "deze werkopdracht", gebruik dan wat er over de geopende pagina staat.`;

const TOOLS = [
  {
    name: 'zoeken', strict: true,
    description: 'Zoek in de gegevens van de garage. Geeft hooguit 8 resultaten met soort, titel, info en url. Zoek op kenteken, naam, werkopdrachtnummer, bestandsnaam, bandenmaat, label, artikelnummer, foutcode of klacht. Soort "autokennis" = eigen oplossingen van de garage.',
    input_schema: {
      type: 'object', additionalProperties: false, required: ['vraag', 'soort'],
      properties: {
        vraag: { type: 'string', description: 'Zoekterm, bijv. "57-LJB-P", "Jansen", "6184", "factuur", "205/55R16"' },
        soort: { type: 'string', enum: ['alles', 'klanten', 'werkopdrachten', 'documenten', 'banden', 'onderdelen', 'autokennis'] },
      },
    },
  },
  {
    name: 'pagina_openen', strict: true,
    description: 'Stuur de gebruiker naar een pagina in ADONIS. Alleen een url uit de lijst met pagina\'s of uit een zoekresultaat.',
    input_schema: { type: 'object', additionalProperties: false, required: ['url'], properties: { url: { type: 'string' } } },
  },
];

async function askClaude({ history, text, F, user, path, effort }) {
  const client = importer.getClient();
  const usage = { model: ai.MODEL, input: 0, output: 0, extraUsd: 0 };
  const P = pages(F, user);
  const ctx = context(path);
  const pageList = P.map((p) => `- ${p.label}: ${p.url}`).join('\n');
  const system = `${SYSTEM}\n\nPagina's in ADONIS die deze gebruiker kan openen:\n${pageList}`;
  const msgs = [];
  for (const h of history.slice(-10)) {
    const role = h.role === 'assistant' ? 'assistant' : 'user';
    const content = clean(h.text, 2000);
    if (!content) continue;
    if (msgs.length && msgs[msgs.length - 1].role === role) msgs[msgs.length - 1].content += '\n' + content;
    else msgs.push({ role, content });
  }
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  const question = (ctx ? `[${ctx}]\n\n` : '') + clean(text, 2000);
  if (msgs.length && msgs[msgs.length - 1].role === 'user') msgs.push({ role: 'assistant', content: '(geen antwoord)' });
  msgs.push({ role: 'user', content: question });

  const allowed = new Set(P.map((p) => p.url));
  const found = [];
  let navigate = '';
  let response;
  for (let i = 0; i < 5; i++) {
    try {
      response = await client.beta.messages.create({
        model: ai.MODEL, max_tokens: 4000,
        betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        system, tools: TOOLS, output_config: { effort: ai.LEVELS[ai.level(effort, 'laag')].effort },
        messages: msgs,
      });
    } catch (err) {
      throw Object.assign(importer.apiError(err, 'claude'), usage.input ? { usage } : {});
    }
    const u = importer.usageOf(response);
    usage.model = u.model; usage.input += u.input; usage.output += u.output;
    msgs.push({ role: 'assistant', content: response.content });
    if (response.stop_reason !== 'tool_use') break;
    const results = [];
    for (const b of response.content) {
      if (b.type !== 'tool_use') continue;
      const input = b.input && typeof b.input === 'object' ? b.input : {};
      if (b.name === 'zoeken' && typeof input.vraag === 'string') {
        const items = search(input.vraag, ['alles', 'klanten', 'werkopdrachten', 'documenten', 'banden', 'onderdelen', 'autokennis'].includes(input.soort) ? input.soort : 'alles', F);
        for (const it of items) { allowed.add(it.url); if (!found.some((x) => x.url === it.url)) found.push(it); }
        results.push({ type: 'tool_result', tool_use_id: b.id, content: items.length ? JSON.stringify(items) : 'Niets gevonden.' });
      } else if (b.name === 'pagina_openen' && typeof input.url === 'string') {
        const url = input.url.trim();
        if (allowed.has(url)) { navigate = url; results.push({ type: 'tool_result', tool_use_id: b.id, content: 'De pagina wordt geopend zodra u klaar bent met antwoorden.' }); }
        else results.push({ type: 'tool_result', tool_use_id: b.id, is_error: true, content: 'Onbekende url: gebruik een url uit de lijst met pagina\'s of uit een zoekresultaat.' });
      } else {
        results.push({ type: 'tool_result', tool_use_id: b.id, is_error: true, content: 'Ongeldige invoer.' });
      }
    }
    msgs.push({ role: 'user', content: results });
  }
  if (response.stop_reason === 'refusal') throw Object.assign(new ChatError('Daar kan ik niet mee helpen.'), { usage });
  const reply = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  // Wat Claude vond, als knoppen (bij een geopende pagina alleen die).
  const items = navigate ? found.filter((it) => it.url === navigate) : found.slice(0, 6);
  return { usage, result: { reply: reply || (navigate ? 'Ik open de pagina.' : 'Ik heb hier geen antwoord op.'), items, navigate } };
}

/** Een bericht beantwoorden: eerst zonder Claude proberen. */
async function answer({ text, history = [], F = {}, user, path = '', canClaude = false }) {
  const t = clean(text, 2000);
  if (!t) throw new ChatError('Typ een vraag.');
  const q = quick(t, F, user);
  if (q && !(q.empty && q.soft && canClaude)) return { ...q, via: 'zoeken' };
  if (!canClaude) {
    const items = search(t, 'alles', F);
    return items.length
      ? { reply: 'Vragen beantwoorden kan alleen met AI-toegang. Wel gevonden:', items, navigate: '', via: 'zoeken' }
      : { reply: 'Ik vond niets. Vragen beantwoorden kan alleen met AI-toegang (vraag de beheerder). Opzoeken lukt wel: typ bijvoorbeeld een kenteken, een werkopdrachtnummer of "klant Jansen".', items: [], navigate: '', via: 'zoeken' };
  }
  const effort = ai.effortFor('chat');
  const r = await importer.metered(user.id, () => askClaude({ history, text: t, F, user, path, effort }), { kind: 'chat', effort, limited: false });
  return { ...r.result, via: 'claude' };
}

module.exports = { answer, quick, search, pages, context, ChatError };
