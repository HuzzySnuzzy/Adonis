'use strict';
/**
 * Gedeelde Claude-instellingen: de inspanning (per plek ingesteld door de ADONIS-beheerder) en een kostenschatting.
 *
 * Inspanning = hoe diep Claude nadenkt (API: output_config.effort). Meer inspanning kost meer tokens
 * (denken telt als uitvoer) en duurt langer, maar is grondiger. De schatting is bewust een bandbreedte:
 * hoeveel Claude nadenkt hangt af van de opdracht en is vooraf niet precies te weten.
 */
const MODEL = 'claude-opus-5-5';
// Prijzen per miljoen tokens in USD (invoer, uitvoer) – alleen voor schattingen en het verbruiksoverzicht.
const PRICES = { 'claude-opus-5-5': [4, 20] };
const DEFAULT_PRICE = [5, 25]; // voor een eventueel fallback-model: liever iets te hoog geschat
const EUR_PER_USD = Number(process.env.EUR_PER_USD) || 0.92;

/** Keuzes voor de gebruiker. think = geschatte denk-tokens per aanroep [min, max]. */
const LEVELS = {
  laag: { effort: 'low', label: 'Snel', uitleg: 'Weinig nadenken: snel en goedkoop. Prima voor eenvoudige gevallen.', think: [200, 2500] },
  normaal: { effort: 'medium', label: 'Normaal', uitleg: 'Goede balans tussen kosten en kwaliteit.', think: [1200, 7000] },
  hoog: { effort: 'high', label: 'Grondig', uitleg: 'Denkt het langst na: het beste resultaat, maar duurder en trager.', think: [3500, 18000] },
};
const LEVEL_KEYS = Object.keys(LEVELS);
function level(key, fallback = 'normaal') {
  return LEVELS[key] ? key : fallback;
}

/** Ruwe tokenschatting voor (Nederlandse) tekst. */
function tokensForText(text) {
  return Math.ceil(String(text || '').length / 3.2);
}
function usdOf(model, input, output) {
  const [inP, outP] = PRICES[model] || DEFAULT_PRICE;
  return (input * inP + output * outP) / 1e6;
}
const eur = (usd) => usd * EUR_PER_USD;

/**
 * Schatting per inspanningsniveau.
 * input: invoertokens per aanroep; answer: [min, max] antwoordtokens per aanroep; calls: aantal aanroepen.
 */
function estimate({ input, answer = [300, 1500], calls = 1 }) {
  return LEVEL_KEYS.map((key) => {
    const l = LEVELS[key];
    const lo = calls * usdOf(MODEL, input, answer[0] + l.think[0]);
    const hi = calls * usdOf(MODEL, input, answer[1] + l.think[1]);
    return { key, label: l.label, uitleg: l.uitleg, eurMin: eur(lo), eurMax: eur(hi), seconds: Math.round(calls * (key === 'laag' ? 8 : key === 'normaal' ? 20 : 45)) };
  });
}

/** "€ 0,03" (kleine bedragen met twee decimalen, "< € 0,01" als het minder is). */
function formatEur(n) {
  if (n < 0.005) return '< € 0,01';
  const d = n < 10 ? 2 : 0; // vanaf € 10 hele euro's (min mag nooit groter zijn dan max)
  return '€ ' + n.toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });
}
function formatRange(a, b) {
  if (b < 0.005) return formatEur(b);
  const d = b < 10 ? 2 : 0; // dezelfde precisie links en rechts ("€ 9,80 – 12" wordt "€ 10 – 12")
  const f = (n) => n.toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });
  const x = f(Math.max(0, a)); const y = f(b);
  return x === y ? '€ ' + x : `€ ${x} – ${y}`;
}

/* ---------- Inspanning per plek (in te stellen door de ADONIS-beheerder bij Systeem → Claude) ----------
 * Gebruikers kiezen niets meer: ze bevestigen alleen dat iets naar Claude gaat. */
const TASKS = [
  { key: 'foto', label: 'Papieren werkopdracht uitlezen', help: 'Importeren: foto van een handgeschreven werkopdracht.', def: 'hoog' },
  { key: 'notities', label: 'Snelle notities verwerken', help: 'Notities van monteurs op de werkopdrachten zetten.', def: 'normaal' },
  { key: 'bandenfotos', label: "Banden importeren met foto's", help: 'Labels (klantbanden) of de band zelf (overige opslag) lezen.', def: 'normaal' },
  { key: 'excel', label: 'Excel-lijst beoordelen', help: 'Importeren: een Excel-lijst laten nakijken.', def: 'hoog' },
  { key: 'lijst', label: 'Lijsten opschonen', help: 'Klanten, banden, voorraad en werkzaamheden laten nakijken.', def: 'normaal' },
  { key: 'aandachtspunten', label: 'Aandachtspunten per klant', help: 'De werkopdrachten van een klant doorlezen (ook "voor alle klanten").', def: 'normaal' },
  { key: 'apk-model', label: 'APK-aandachtspunten per automodel', help: 'Zwakke plekken en afkeurpunten van een model opzoeken.', def: 'normaal' },
  { key: 'autokennis', label: 'Autokennis: type opzoeken', help: 'Olie, vloeistoffen en bekende problemen van een automodel opzoeken, met bronnen.', def: 'normaal' },
  { key: 'apkvraag', label: 'APK-vraag', help: 'Opzoeken in de keuringseisen van de RDW.', def: 'normaal' },
  { key: 'apktekst', label: 'RDW-tekst voor APK-punten', help: 'Punten op de werkopdracht in de bewoording van de keuringseisen. Bekende punten komen uit ADONIS.', def: 'normaal' },
  { key: 'voertuig', label: 'AI-analyse van een auto', help: 'Alles over een auto opzoeken op internet.', def: 'normaal' },
  { key: 'chat', label: 'Hulp rechtsonder', help: 'Vragen over motoren en techniek, en iets opzoeken.', def: 'laag' },
];
// Welke instelling hoort bij een taak uit het bevestigingsvenster.
const TASK_OF = { klant: 'aandachtspunten', alle: 'aandachtspunten', model: 'apk-model', 'apk-modellen': 'apk-model' };
function efforts() {
  const saved = require('./settings').get('ai-inspanning', {}) || {};
  return Object.fromEntries(TASKS.map((t) => [t.key, LEVELS[saved[t.key]] ? saved[t.key] : t.def]));
}
/** De ingestelde inspanning voor een taak ('laag' | 'normaal' | 'hoog'). */
function effortFor(taak) {
  const key = TASK_OF[taak] || taak;
  return efforts()[key] || 'normaal';
}
function saveEfforts(body) {
  const cur = efforts();
  for (const t of TASKS) if (LEVELS[body['e_' + t.key]]) cur[t.key] = body['e_' + t.key];
  require('./settings').set('ai-inspanning', cur);
}

module.exports = { MODEL, PRICES, LEVELS, LEVEL_KEYS, level, tokensForText, usdOf, eur, estimate, formatEur, formatRange, EUR_PER_USD, TASKS, efforts, effortFor, saveEfforts };
