'use strict';

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { db } = require('./db');

const MIN_PASSWORD = 8;
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 12);

function userCount() {
  return db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
}

// Persoonlijke voorkeuren (thema enz.) per gebruiker.
if (!db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'preferences')) {
  db.exec("ALTER TABLE users ADD COLUMN preferences TEXT NOT NULL DEFAULT '{}'");
}

const PREF_OPTIONS = {
  theme: ['system', 'light', 'dark', 'oled', 'vcds', 'neon', 'ice', 'adonis', 'aero', 'w98'],
  fx: ['full', 'calm'],
  ink: ['hand', 'plain'],
  start: ['/start', '/', '/?toon=actief', '/werkopdrachten', '/importeren', '/werkopdracht/nieuw', '/bandenhotel', '/voorraad', '/portaal', '/rekenhulp'],
  secret: ['off', 'on'],
  mscale: ['100', '90', '80', '70', '60'], // weergave op telefoon (procent)
  simple: ['off', 'on'], // eenvoudige weergave: grote knoppen, alleen het belangrijkste in het menu
  carimg: ['on', 'off'], // foto van het automodel op de klantpagina (Wikipedia)
  desktop: ['off', 'on'], // bureaubladmodus: pagina's als vensters (alleen op de computer)
  partimg: ['on', 'off'], // voorbeeldfoto van de soort onderdeel in de voorraad (Wikipedia)
  layout: ['zijbalk', 'boven'], // menu als zijbalk links (standaard) of als balk bovenaan
  wo_sort: ['recent', 'tijd'], // Werkopdrachten per dag: laatst bezig bovenaan, of op tijd van de afspraak
  wo_view: ['dag', 'kalender', 'lijst'], // Werkopdrachten: laatst gebruikte weergave (zo opent de pagina de volgende keer)
  wo_tel: ['', 'klassiek', 'modern'], wo_pc: ['', 'klassiek', 'modern'], // zelf gekozen werkopdrachtformulier op de telefoon en op de pc ('' = zoals ingesteld bij Systeem)
  klok: ['off', 'on'], // in- en uitklokken
  links: ['adonis', 'browser'], // ADONIS-app: links naar andere websites in ADONIS (ingebouwde browser) of in de eigen browser
  feest: ['on', 'off'], // feestelijke achtergronden (sneeuw met Kerst enz., zie Systeem → Feestdagen)
  // Meldingen (rechtsonder) over wat collega's doen, per soort aan/uit.
  n_werkopdrachten: ['on', 'off'], n_banden: ['on', 'off'], n_voorraad: ['on', 'off'],
  n_klanten: ['on', 'off'], n_notities: ['on', 'off'], n_herinneringen: ['on', 'off'],
};
const NOTIFY_KINDS = [
  ['werkopdrachten', 'Werkopdrachten', 'Nieuwe werkopdrachten, klaar voor facturatie, gefactureerd of verwijderd'],
  ['banden', 'Bandenhotel', 'Banden ingeslagen, gewisseld, uitgegeven of gebeld om te komen wisselen'],
  ['voorraad', 'Voorraad', 'Onderdelen of banden toegevoegd, gewijzigd, verwijderd of op'],
  ['klanten', 'Klanten en APK', 'Klantgegevens of kenteken gewijzigd, klant gebeld voor de APK'],
  ['notities', 'Plaknotities', 'Nieuwe gedeelde plaknotities van collega\'s'],
  ['herinneringen', 'Herinneringen', 'Eén keer per dag: welke klanten gebeld moeten worden voor de APK of de bandenwissel'],
];
const PREF_DEFAULTS = { wo_tel: '', wo_pc: '', klok: 'off', wo_sort: 'recent', wo_view: 'dag', theme: 'system', ink: 'plain', start: '/', fx: 'full', secret: 'off', mscale: '90', simple: 'off', carimg: 'on', partimg: 'on', desktop: 'off', layout: 'zijbalk', feest: 'on', links: 'adonis',
  n_werkopdrachten: 'on', n_banden: 'on', n_voorraad: 'on', n_klanten: 'on', n_notities: 'on', n_herinneringen: 'on' };
/** Thema's die alleen zichtbaar zijn met de voorkeur "Geheime thema's". */
// Alleen Systeem, Licht en Donker staan altijd in de lijst; de rest is te zien met "Geheime thema's".
const SECRET_THEMES = ['adonis', 'aero', 'w98', 'oled', 'vcds', 'neon', 'ice'];
/** Thema's die iemand met deze voorkeuren kan kiezen (in volgorde van het menu). */
function visibleThemes(prefs) {
  return PREF_OPTIONS.theme.filter((t) => prefs.secret === 'on' || !SECRET_THEMES.includes(t));
}

function parsePrefs(json) {
  let raw = {};
  try { raw = JSON.parse(json || '{}'); } catch { /* standaard */ }
  const out = {};
  for (const [k, opts] of Object.entries(PREF_OPTIONS)) out[k] = opts.includes(raw[k]) ? raw[k] : PREF_DEFAULTS[k];
  // Wie al een geheim thema gebruikte (van vóór deze voorkeur), houdt het: geheime thema's staan dan aan.
  // Ook wie een thema gebruikt dat later geheim werd (OLED, VCDS, ADONIS), houdt het.
  if (out.secret !== 'on' && SECRET_THEMES.includes(out.theme)) out.secret = 'on';
  return out;
}

function savePrefs(userId, changes) {
  const row = db.prepare('SELECT preferences FROM users WHERE id = ?').get(userId);
  const prefs = parsePrefs(row && row.preferences);
  const before = prefs.theme;
  for (const [k, v] of Object.entries(changes)) if (PREF_OPTIONS[k] && PREF_OPTIONS[k].includes(v)) prefs[k] = v;
  // Geheime thema's uit: een geheim thema kan niet worden gekozen (het huidige thema blijft),
  // en wie de voorkeur uitzet terwijl een geheim thema actief is, gaat naar Systeem.
  if (prefs.secret !== 'on' && SECRET_THEMES.includes(prefs.theme)) prefs.theme = SECRET_THEMES.includes(before) ? 'system' : before;
  db.prepare('UPDATE users SET preferences = ? WHERE id = ?').run(JSON.stringify(prefs), userId);
  return prefs;
}

// Eenmalig (1.45): gewone letters op de werkopdracht voor iedereen; handschrift was de standaard en is nu een keuze.
try {
  const settings = require('./settings');
  if (!settings.get('migr-ink-plain')) {
    for (const u of db.prepare('SELECT id, preferences FROM users').all()) {
      let p = {}; try { p = JSON.parse(u.preferences || '{}') || {}; } catch { /* leeg */ }
      if (p.ink !== 'plain') { p.ink = 'plain'; db.prepare('UPDATE users SET preferences = ? WHERE id = ?').run(JSON.stringify(p), u.id); }
    }
    settings.set('migr-ink-plain', true);
  }
} catch (err) { console.error('Voorkeur letters bijwerken:', err.message); }

// Eigenaar ("ADONIS-beheerder"): het eerste account. Kan niet worden verwijderd of gedegradeerd
// en is de enige die de systeeminstellingen (zoals Cloudflare) ziet.
if (!db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'is_owner')) {
  db.exec('ALTER TABLE users ADD COLUMN is_owner INTEGER NOT NULL DEFAULT 0');
}
if (!db.prepare('SELECT 1 FROM users WHERE is_owner = 1').get()) {
  // Bestaande installatie: de eerst aangemaakte beheerder wordt eigenaar.
  const first = db.prepare('SELECT id FROM users ORDER BY is_admin DESC, id ASC LIMIT 1').get();
  if (first) db.prepare('UPDATE users SET is_owner = 1, is_admin = 1 WHERE id = ?').run(first.id);
}

/* ---------- Rollen ----------
 * monteur:    werkopdrachten maken/wijzigen en naar facturatie sturen
 * facturatie: daarnaast werkopdrachten afronden (factuurnummer) en heropenen
 * beheerder:  alles, plus gebruikers beheren en werkopdrachten verwijderen
 * De eigenaar (ADONIS-beheerder) is altijd beheerder.
 */
const ROLES = {
  monteur: 'Monteur',
  facturatie: 'Facturatie',
  beheerder: 'Beheerder',
};
if (!db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'role')) {
  db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'monteur'");
  db.exec("UPDATE users SET role = 'beheerder' WHERE is_admin = 1 OR is_owner = 1");
}

/* AI-toegang: Claude-functies kosten geld per gebruik. Beheerders mogen altijd; anderen alleen als een beheerder
 * het aanzet. Opgeslagen resultaten bekijken mag iedereen (dat kost niets). Standaard uit. */
if (!db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'ai_access')) {
  db.exec('ALTER TABLE users ADD COLUMN ai_access INTEGER NOT NULL DEFAULT 0');
}

/* ---------- Profielfoto ----------
 * Iedereen kiest zelf: de eerste letter (standaard), een pictogram met een achtergrondkleur, of een eigen foto.
 * Kleuren zijn vaste klassen (av-c1 … av-c12), zodat er geen inline stijl nodig is (beveiligingsregels van de pagina). */
if (!db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'avatar')) {
  db.exec("ALTER TABLE users ADD COLUMN avatar TEXT NOT NULL DEFAULT ''");
}
db.exec(`CREATE TABLE IF NOT EXISTS user_avatars (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  mime TEXT NOT NULL, data BLOB NOT NULL, hash TEXT NOT NULL
);`);
const AVATAR_ICONS = {
  moersleutel: ['Moersleutel', '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.5 17.2a1.8 1.8 0 0 0 2.5 2.5l5.8-5.8a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.3-.5-.5-2.3z"/>'],
  auto: ['Auto', '<path d="M4 16.5v-4l2-5h12l2 5v4z"/><path d="M6.5 16.5V19M17.5 16.5V19"/><circle cx="8" cy="13.2" r="1"/><circle cx="16" cy="13.2" r="1"/>'],
  band: ['Band', '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3.5v5M12 15.5v5M3.5 12h5M15.5 12h5"/>'],
  tandwiel: ['Tandwiel', '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'],
  bliksem: ['Bliksem', '<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>'],
  druppel: ['Olie', '<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/>'],
  accu: ['Accu', '<rect x="3.5" y="7.5" width="17" height="11" rx="1.5"/><path d="M7 7.5v-2h3v2M14 7.5v-2h3v2M6.5 13h3.5M14 13h3.5M15.75 11.25v3.5"/>'],
  sleutel: ['Sleutel', '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l2 2M15 8l2 2"/>'],
  vlag: ['Finishvlag', '<path d="M5 21V4M5 4h13l-2.5 4L18 12H5"/>'],
  teller: ['Toerenteller', '<path d="M4 16a8 8 0 1 1 16 0"/><path d="m12 16 4-5"/><circle cx="12" cy="16" r="1.2"/>'],
  ster: ['Ster', '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'],
  hart: ['Hart', '<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>'],
  koffie: ['Koffie', '<path d="M4.5 9h12v5.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M16.5 10.5h1.5a2.5 2.5 0 0 1 0 5h-1.6M8 3.5c-.6 1 .6 1.6 0 2.6M12 3.5c-.6 1 .6 1.6 0 2.6"/>'],
  raket: ['Raket', '<path d="M12 2.5c3.5 2.3 5 6 4.5 10.5l-2 3.5h-5l-2-3.5C7 8.5 8.5 4.8 12 2.5z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M9.5 16.5 7 20l3-1M14.5 16.5 17 20l-3-1"/>'],
  blad: ['Blad', '<path d="M5 19c0-8 5-13.5 14.5-14-.2 9.6-5.7 14.5-13.5 14.5zM5 19l7-7"/>'],
  schild: ['Schild', '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/>'],
};
const AVATAR_COLORS = ['Blauw', 'Indigo', 'Paars', 'Roze', 'Rood', 'Oranje', 'Goud', 'Groen', 'Petrol', 'Turquoise', 'Leisteen', 'Bruin'];
function parseAvatar(json) {
  let a = {};
  try { a = JSON.parse(json || '{}') || {}; } catch { /* standaard */ }
  const color = Number.isInteger(a.color) && a.color >= 1 && a.color <= AVATAR_COLORS.length ? a.color : 0;
  if (a.type === 'img' && /^[0-9a-f]{8,40}$/.test(a.hash || '')) return { type: 'img', hash: a.hash, color };
  if (a.type === 'icon' && AVATAR_ICONS[a.icon]) return { type: 'icon', icon: a.icon, color };
  return { type: 'letter', color };
}
const escHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Het rondje met de profielfoto, het pictogram of de eerste letter. */
function avatarHtml(user, cls = '') {
  if (!user) return '';
  const a = user.avatar || { type: 'letter', color: 0 };
  const c = `avatar user-avatar av-c${a.color || 0}${cls ? ' ' + cls : ''}`;
  if (a.type === 'img') return `<span class="${c} av-img" aria-hidden="true"><img src="/profielfoto/${Number(user.id)}?v=${a.hash}" alt="" loading="lazy"></span>`;
  if (a.type === 'icon') return `<span class="${c} av-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${AVATAR_ICONS[a.icon][1]}</svg></span>`;
  return `<span class="${c}" aria-hidden="true">${escHtml((user.name || '?').trim().charAt(0).toUpperCase())}</span>`;
}
function setAvatar(userId, { type, icon, color }) {
  const cur = parseAvatar((db.prepare('SELECT avatar FROM users WHERE id = ?').get(userId) || {}).avatar);
  const next = { type: type === 'icon' && AVATAR_ICONS[icon] ? 'icon' : type === 'img' && cur.type === 'img' ? 'img' : 'letter', icon, color: Number(color) || 0, hash: cur.hash };
  if (next.type !== 'img') db.prepare('DELETE FROM user_avatars WHERE user_id = ?').run(userId);
  db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(JSON.stringify(parseAvatar(JSON.stringify(next))), userId);
}
function setAvatarImage(userId, mime, buf) {
  const hash = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);
  db.prepare(`INSERT INTO user_avatars (user_id, mime, data, hash) VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET mime = excluded.mime, data = excluded.data, hash = excluded.hash`).run(userId, mime, buf, hash);
  const cur = parseAvatar((db.prepare('SELECT avatar FROM users WHERE id = ?').get(userId) || {}).avatar);
  db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(JSON.stringify({ type: 'img', hash, color: cur.color }), userId);
}
function avatarImage(userId) {
  return db.prepare('SELECT mime, data, hash FROM user_avatars WHERE user_id = ?').get(userId);
}

function findUserById(id) {
  const row = db.prepare('SELECT id, username, name, is_admin, is_owner, role, ai_access, avatar, preferences FROM users WHERE id = ?').get(id);
  if (!row) return row;
  const { preferences, ...user } = row;
  if (user.is_owner) user.role = 'beheerder';
  if (!ROLES[user.role]) user.role = 'monteur';
  user.is_admin = user.role === 'beheerder' ? 1 : 0;
  user.can_invoice = user.role === 'facturatie' || user.role === 'beheerder';
  user.can_ai = user.is_admin === 1 || user.ai_access === 1;
  user.avatar = parseAvatar(user.avatar);
  return { ...user, prefs: parsePrefs(preferences) };
}

function setAiAccess(userId, on) {
  db.prepare('UPDATE users SET ai_access = ? WHERE id = ?').run(on ? 1 : 0, userId);
}

function setRole(userId, role) {
  if (!ROLES[role]) throw new Error('Onbekende rol.');
  db.prepare('UPDATE users SET role = ?, is_admin = ? WHERE id = ? AND is_owner = 0').run(role, role === 'beheerder' ? 1 : 0, userId);
}

async function verifyLogin(username, password) {
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username || '').trim());
  // Always run bcrypt so response time doesn't reveal whether the user exists.
  const hash = row ? row.password_hash : DUMMY_HASH;
  const ok = await bcrypt.compare(String(password || ''), hash);
  return ok && row ? findUserById(row.id) : null;
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    return `Wachtwoord moet minimaal ${MIN_PASSWORD} tekens lang zijn.`;
  }
  if (password.length > 200) return 'Wachtwoord is te lang.';
  return null;
}

async function createUser({ username, name, password, isAdmin, role, simple = false, ai = false }) {
  username = String(username || '').trim();
  name = String(name || '').trim() || username;
  if (!/^[A-Za-z0-9._-]{2,40}$/.test(username)) {
    throw new Error('Gebruikersnaam mag alleen letters, cijfers, punt, streepje en underscore bevatten (2–40 tekens).');
  }
  const pwError = validatePassword(password);
  if (pwError) throw new Error(pwError);
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) {
    throw new Error('Deze gebruikersnaam bestaat al.');
  }
  const hash = await bcrypt.hash(password, 12);
  const first = userCount() === 0; // het allereerste account wordt eigenaar
  let r = ROLES[role] ? role : isAdmin ? 'beheerder' : 'monteur';
  if (first) r = 'beheerder';
  db.prepare('INSERT INTO users (username, name, password_hash, is_admin, is_owner, role, ai_access) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    username, name.slice(0, 80), hash, r === 'beheerder' ? 1 : 0, first ? 1 : 0, r, ai ? 1 : 0
  );
  // Nieuwe gebruikers beginnen in de eenvoudige weergave (startscherm met grote knoppen); niet de eigenaar,
  // die heeft Gebruikers en Systeem nodig om ADONIS in te richten.
  if (simple && !first) {
    const id = db.prepare('SELECT id FROM users WHERE username = ?').get(username).id;
    savePrefs(id, { simple: 'on', start: '/start' });
  }
}

async function setPassword(userId, password) {
  const pwError = validatePassword(password);
  if (pwError) throw new Error(pwError);
  const hash = await bcrypt.hash(password, 12);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, userId);
  // Log the user out everywhere else.
  db.prepare("DELETE FROM sessions WHERE json_extract(data, '$.userId') = ?").run(userId);
}

/** De rol ADONIS-beheerder (eigenaar) overdragen. De vorige eigenaar blijft gewoon beheerder. */
function transferOwnership(fromId, toId) {
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE users SET is_owner = 0, is_admin = 1, role = ? WHERE id = ?').run('beheerder', fromId);
    db.prepare('UPDATE users SET is_owner = 1, is_admin = 1, role = ? WHERE id = ?').run('beheerder', toId);
    db.exec('COMMIT');
  } catch (err) { db.exec('ROLLBACK'); throw err; }
}

async function checkPassword(userId, password) {
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId);
  return row ? bcrypt.compare(String(password || ''), row.password_hash) : false;
}

/* ---------- middleware ---------- */

function loadUser(req, res, next) {
  req.user = req.session.userId ? findUserById(req.session.userId) : null;
  if (req.session.userId && !req.user) delete req.session.userId; // user was deleted
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  res.locals.user = req.user;
  // Thema: van de gebruiker, of (op de inlogpagina) van de laatst gekozen instelling op dit apparaat.
  const cookieTheme = /(?:^|;\s*)wo_theme=(light|dark|system|oled|vcds|neon|ice|adonis|aero|w98)/.exec(req.headers.cookie || '');
  res.locals.prefs = req.user ? req.user.prefs : { ...PREF_DEFAULTS, theme: cookieTheme ? cookieTheme[1] : 'system' };
  res.locals.csrf = req.session.csrf;
  next();
}

function requireLogin(req, res, next) {
  if (req.user) return next();
  if (userCount() === 0) return res.redirect('/setup');
  const target = req.method === 'GET' ? req.originalUrl : '/';
  res.redirect('/login?next=' + encodeURIComponent(target));
}

function requireAdmin(req, res, next) {
  if (req.user && req.user.is_admin) return next();
  res.status(403).render('error', { title: 'Geen toegang', message: 'Alleen beheerders hebben toegang tot deze pagina.' });
}

function requireOwner(req, res, next) {
  if (req.user && req.user.is_owner) return next();
  res.status(403).render('error', { title: 'Geen toegang', message: 'Alleen de ADONIS-beheerder (eigenaar) heeft toegang tot deze pagina.' });
}

// Claude-functies die geld kosten. Bekijken van opgeslagen resultaten valt hier niet onder.
const AI_DENIED = 'U heeft geen toestemming om AI-functies te gebruiken (die kosten geld). Vraag een beheerder om AI-toegang voor u aan te zetten bij Gebruikers.';
function requireAi(req, res, next) {
  if (req.user && req.user.can_ai) return next();
  if ((req.get('accept') || '').includes('application/json') || req.is('application/json')) return res.status(403).json({ error: AI_DENIED });
  res.status(403).render('error', { title: 'Geen AI-toegang', message: AI_DENIED });
}

function csrfProtection(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const token = (req.body && req.body._csrf) || req.get('x-csrf-token');
  const expected = req.session.csrf;
  if (typeof token === 'string' && expected) {
    const a = Buffer.from(token); const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  }
  // Meestal: te lang niet gebruikt en daardoor uitgelogd. Leg het rustig uit; een werkopdracht die werd ingevuld
  // is op dit apparaat bewaard en wordt na het inloggen teruggezet (zie order.js).
  const loggedOut = !req.session.userId;
  res.status(403).render('error', {
    title: loggedOut ? 'U bent uitgelogd' : 'De pagina was verlopen',
    message: loggedOut
      ? 'Omdat ADONIS een tijd niet is gebruikt, bent u automatisch uitgelogd. Log opnieuw in. Was u een werkopdracht aan het invullen? Die is op dit apparaat bewaard: open hem opnieuw en kies "Terugzetten".'
      : 'Deze pagina stond te lang open. Ga terug, laad de pagina opnieuw en probeer het nog eens. Een werkopdracht die u aan het invullen was, is op dit apparaat bewaard.',
    action: loggedOut ? { href: '/login', label: 'Opnieuw inloggen' } : null,
  });
}

/* Simple in-memory brute-force protection for the login form. */
const attempts = new Map();
const WINDOW = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function loginBlocked(key) {
  const a = attempts.get(key);
  if (!a || a.reset < Date.now()) return false;
  return a.count >= MAX_ATTEMPTS;
}
function loginFailed(key) {
  const a = attempts.get(key);
  if (!a || a.reset < Date.now()) attempts.set(key, { count: 1, reset: Date.now() + WINDOW });
  else a.count += 1;
}
function loginSucceeded(key) {
  attempts.delete(key);
}
setInterval(() => {
  const now = Date.now();
  for (const [k, a] of attempts) if (a.reset < now) attempts.delete(k);
}, WINDOW).unref();

module.exports = {
  PREF_OPTIONS, SECRET_THEMES, NOTIFY_KINDS, visibleThemes, savePrefs, ROLES, setRole, setAiAccess, requireAi, AI_DENIED,
  transferOwnership, AVATAR_ICONS, AVATAR_COLORS, avatarHtml, setAvatar, setAvatarImage, avatarImage,
  userCount, findUserById, verifyLogin, createUser, setPassword, checkPassword,
  loadUser, requireLogin, requireAdmin, requireOwner, csrfProtection,
  loginBlocked, loginFailed, loginSucceeded,
};
