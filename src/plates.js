'use strict';
/**
 * Kentekens herkennen en netjes weergeven: Nederlands (geel, met streepjes volgens de sidecode)
 * of Duits (wit, "KLE JB 789" met keurmerken tussen stad en letters). Anders: zoals getypt.
 * Andere landen lijken te veel op elkaar om te raden: die kiest men op de klantpagina (customers.land).
 */
const { db, plateKey } = require('./db');

/**
 * Landen: [code op de plaat, naam, EU, vormen]. Een vorm is [patroon zonder scheidingstekens, nette schrijfwijze];
 * past er geen, dan blijft het kenteken zoals getypt.
 */
const LANDEN = [
  ['NL', 'Nederland', true, []],
  ['B', 'België', true, [[/^(\d)([A-Z]{3})(\d{3})$/, '$1-$2-$3'], [/^([A-Z]{3})(\d{3})$/, '$1-$2']]],
  ['BG', 'Bulgarije', true, [[/^([A-Z]{1,2})(\d{4})([A-Z]{2})$/, '$1 $2 $3']]],
  ['CY', 'Cyprus', true, [[/^([A-Z]{3})(\d{3})$/, '$1 $2']]],
  ['DK', 'Denemarken', true, [[/^([A-Z]{2})(\d{2})(\d{3})$/, '$1 $2 $3']]],
  ['D', 'Duitsland', true, []],
  ['EST', 'Estland', true, [[/^(\d{3})([A-Z]{3})$/, '$1 $2']]],
  ['FIN', 'Finland', true, [[/^([A-Z]{2,3})(\d{1,3})$/, '$1-$2']]],
  ['F', 'Frankrijk', true, [[/^([A-Z]{2})(\d{3})([A-Z]{2})$/, '$1-$2-$3']]],
  ['GR', 'Griekenland', true, [[/^([A-Z]{3})(\d{4})$/, '$1-$2']]],
  ['H', 'Hongarije', true, [[/^([A-Z]{2})([A-Z]{2})(\d{3})$/, '$1 $2-$3'], [/^([A-Z]{3})(\d{3})$/, '$1-$2']]],
  ['IRL', 'Ierland', true, [[/^(\d{2,3})([A-Z]{1,2})(\d{1,6})$/, '$1-$2-$3']]],
  ['I', 'Italië', true, [[/^([A-Z]{2})(\d{3})([A-Z]{2})$/, '$1 $2$3']]],
  ['HR', 'Kroatië', true, [[/^([A-Z]{2})(\d{3,4})([A-Z]{1,2})$/, '$1 $2-$3']]],
  ['LV', 'Letland', true, [[/^([A-Z]{2})(\d{1,4})$/, '$1-$2']]],
  ['LT', 'Litouwen', true, [[/^([A-Z]{3})(\d{3})$/, '$1 $2']]],
  ['L', 'Luxemburg', true, [[/^([A-Z]{2})(\d{4})$/, '$1 $2']]],
  ['M', 'Malta', true, [[/^([A-Z]{3})(\d{3})$/, '$1 $2']]],
  ['A', 'Oostenrijk', true, []],
  ['PL', 'Polen', true, []],
  ['P', 'Portugal', true, [[/^([A-Z]{2}|\d{2})([A-Z]{2}|\d{2})([A-Z]{2}|\d{2})$/, '$1-$2-$3']]],
  ['RO', 'Roemenië', true, [[/^([A-Z]{1,2})(\d{2,3})([A-Z]{3})$/, '$1 $2 $3']]],
  ['SLO', 'Slovenië', true, []],
  ['SK', 'Slowakije', true, [[/^([A-Z]{2})(\d{3})([A-Z]{2})$/, '$1 $2$3']]],
  ['E', 'Spanje', true, [[/^(\d{4})([A-Z]{3})$/, '$1 $2']]],
  ['CZ', 'Tsjechië', true, []],
  ['S', 'Zweden', true, [[/^([A-Z]{3})(\d{2}[A-Z0-9])$/, '$1 $2']]],
  ['CH', 'Zwitserland', false, [[/^([A-Z]{2})(\d{1,6})$/, '$1 $2']]],
  ['FL', 'Liechtenstein', false, [[/^FL(\d{1,6})$/, 'FL $1']]],
  ['N', 'Noorwegen', false, [[/^([A-Z]{2})(\d{4,5})$/, '$1 $2']]],
  ['IS', 'IJsland', false, [[/^([A-Z]{2})([A-Z0-9]\d{2})$/, '$1 $2']]],
  ['UK', 'Verenigd Koninkrijk', false, [[/^([A-Z]{2}\d{2})([A-Z]{3})$/, '$1 $2']]],
  ['UA', 'Oekraïne', false, [[/^([A-Z]{2})(\d{4})([A-Z]{2})$/, '$1 $2 $3']]],
  ['TR', 'Turkije', false, [[/^(\d{2})([A-Z]{1,3})(\d{2,5})$/, '$1 $2 $3']]],
].map(([code, naam, eu, vormen]) => ({ code, naam, eu, vormen }));
const LAND = new Map(LANDEN.map((l) => [l.code, l]));
/** Een geldige landcode, of '' (zelf herkennen). */
const cleanLand = (v) => (LAND.has(String(v || '').trim().toUpperCase()) ? String(v).trim().toUpperCase() : '');
const landStmt = db.prepare('SELECT land FROM customers WHERE plate_key = ?');
/** Het land dat bij de klant met dit kenteken is gekozen. */
function gekozenLand(input) {
  const k = plateKey(input);
  return k ? cleanLand((landStmt.get(k) || {}).land) : '';
}

// Nederlandse sidecodes 1–14 (X = letter, 9 = cijfer).
const NL_SIDECODES = new Set([
  'XX-99-99', '99-99-XX', '99-XX-99', 'XX-99-XX', 'XX-XX-99', '99-XX-XX', '99-XXX-9',
  '9-XXX-99', 'XX-999-X', 'X-999-XX', 'XXX-99-X', 'X-99-XXX', '9-XX-999', '999-XX-9',
]);
const shape = (groups) => groups.map((g) => g.replace(/[A-Z]/g, 'X').replace(/\d/g, '9')).join('-');

/** "SB846S" -> ["SB", "846", "S"]: splitsen waar letters en cijfers wisselen (en een blok van 4 in tweeën). */
function splitTransitions(key) {
  let groups = key.match(/[A-Z]+|\d+/g) || [];
  if (groups.length === 2) groups = groups.flatMap((g) => (g.length === 4 ? [g.slice(0, 2), g.slice(2)] : [g]));
  return groups;
}

const DE_CITY = /^[A-ZÄÖÜ]{1,3}$/;
const DE_LETTERS = /^[A-Z]{1,2}$/;
const DE_DIGITS = /^\d{1,4}[EH]?$/;

/**
 * Kenteken -> { country: 'NL' | 'D' | andere landcode | '', text, parts, key }. Het land komt van de klant met dit
 * kenteken, of uit `land` als dat is meegegeven ('' = alleen zelf herkennen).
 *  - NL: text "SB-846-S"
 *  - D:  parts [stad, letters, cijfers], text "KLE-JB 789"
 */
function plateInfo(input, land) {
  const gekozen = land === undefined ? gekozenLand(input) : cleanLand(land);
  const zelf = herken(input);
  if (!gekozen || !zelf.key || zelf.country === gekozen) return zelf;
  const raw = zelf.raw; const key = zelf.key;
  for (const [re, net] of LAND.get(gekozen).vormen) {
    if (re.test(key)) { const text = key.replace(re, net); return { country: gekozen, text, parts: [text], key }; }
  }
  return { country: gekozen, text: raw, parts: [raw], key };
}
function herken(input) {
  const raw = String(input || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const key = raw.replace(/[^A-Z0-9ÄÖÜ]/g, '');
  if (!key) return { country: '', text: raw, parts: [raw], key, raw };
  const typed = raw.split(/[\s.-]+/).filter(Boolean);

  // Nederlands: precies 6 tekens in een bekende sidecode (zoals getypt, of afgeleid zonder streepjes).
  if (key.length === 6 && /^[A-Z0-9]+$/.test(key)) {
    for (const groups of [typed.length === 3 ? typed : null, splitTransitions(key)]) {
      if (groups && groups.length === 3 && NL_SIDECODES.has(shape(groups))) {
        return { country: 'NL', text: groups.join('-'), parts: groups, key, raw };
      }
    }
  }
  // Duits: stad (1–3 letters), 1–2 letters, 1–4 cijfers (+ E/H), samen hooguit 8 tekens. Scheidingstekens nodig.
  let de = null;
  if (typed.length === 3) de = typed;
  else if (typed.length === 2) {
    const m = /^([A-Z]{1,2})(\d{1,4}[EH]?)$/.exec(typed[1]);
    if (m) de = [typed[0], m[1], m[2]];
  }
  if (de && DE_CITY.test(de[0]) && DE_LETTERS.test(de[1]) && DE_DIGITS.test(de[2]) && de.join('').length <= 8) {
    return { country: 'D', text: `${de[0]}-${de[1]} ${de[2]}`, parts: de, key, raw };
  }
  return { country: '', text: raw, parts: [raw], key, raw };
}

/** Voor opslaan: NL met streepjes volgens de sidecode, D als "KLE-JB-789", anders zoals getypt (hoofdletters). */
function formatPlate(input, land) {
  const info = plateInfo(input, land);
  if (info.country) return info.parts.join('-').slice(0, 20);
  return String(input || '').toUpperCase().replace(/\s+/g, ' ').trim().slice(0, 20);
}

/** Alleen Nederlandse kentekens staan bij de RDW. */
function rdwApplicable(input, land) {
  const info = plateInfo(input, land);
  return info.country === 'NL' || (info.country === '' && /^[A-Z0-9]{6}$/.test(info.key));
}

// De twaalf sterren van de Europese vlag (als stipjes; op deze grootte zie je toch geen punten).
const STARS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * 2 * Math.PI;
  return `<circle cx="${(Math.sin(a) * 6.6).toFixed(2)}" cy="${(-Math.cos(a) * 6.6).toFixed(2)}" r="1.45"/>`;
}).join('');
const STARS_SVG = `<svg class="plate-stars" viewBox="-10 -10 20 20" aria-hidden="true" focusable="false"><g fill="#ffcc00">${STARS}</g></svg>`;

/** Alle landen met dit kenteken in de schrijfwijze van dat land (voor het keuzescherm). */
function keuzes(kenteken) {
  return LANDEN.map((l) => ({ ...l, info: plateInfo(kenteken, l.code), past: l.vormen.some(([re]) => re.test(plateKey(kenteken))) || herken(kenteken).country === l.code }));
}
const landNaam = (code) => (LAND.get(code) || {}).naam || '';

// Vlaggetjes voor landen zonder EU-sterren op de plaat.
const vlag = (box, inhoud) => `<svg class="plate-vlag" viewBox="${box}" aria-hidden="true" focusable="false">${inhoud}</svg>`;
const FLAGS = {
  CH: vlag('0 0 20 22', '<path fill="#d52b1e" d="M0 0h20v12q0 7-10 10Q0 19 0 12Z"/><path fill="#fff" d="M8 4h4v4h4v4h-4v4H8v-4H4V8h4z"/>'),
  FL: vlag('0 0 20 22', '<path fill="#002b7f" d="M0 0h20v11H0z"/><path fill="#ce1126" d="M0 11h20v1q0 7-10 10Q0 19 0 12z"/><path fill="#ffd83d" d="M3 7V3l2 2 2-3 2 3 2-2v4z"/>'),
  N: vlag('0 0 22 16', '<path fill="#ba0c2f" d="M0 0h22v16H0z"/><path fill="#fff" d="M6 0h4v16H6zM0 6h22v4H0z"/><path fill="#00205b" d="M7 0h2v16H7zM0 7h22v2H0z"/>'),
  IS: vlag('0 0 25 18', '<path fill="#02529c" d="M0 0h25v18H0z"/><path fill="#fff" d="M7 0h4v18H7zM0 7h25v4H0z"/><path fill="#dc1e35" d="M8 0h2v18H8zM0 8h25v2H0z"/>'),
  UK: vlag('0 0 24 16', '<path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3" d="m0 0 24 16M24 0 0 16"/><path fill="#fff" d="M9 0h6v16H9zM0 5h24v6H0z"/><path fill="#c8102e" d="M10.4 0h3.2v16h-3.2zM0 6.4h24v3.2H0z"/>'),
  UA: vlag('0 0 24 16', '<path fill="#0057b7" d="M0 0h24v8H0z"/><path fill="#ffd700" d="M0 8h24v8H0z"/>'),
  TR: ' ',
};

module.exports = { FLAGS, LANDEN, cleanLand, gekozenLand, keuzes, landNaam, plateInfo, formatPlate, rdwApplicable, STARS_SVG, NL_SIDECODES };
