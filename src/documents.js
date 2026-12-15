'use strict';
/**
 * Documenten (PDF, Word, Excel, tekst, foto's …) bij een werkopdracht: bijv. een factuur van de leverancier,
 * een uitdraai van de diagnosecomputer of een offerte. De bestanden staan in <datamap>/documenten;
 * de database onthoudt bij welke werkopdracht ze horen. Zit ook in de backup.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { db, DATA_DIR } = require('./db');

const DIR = path.join(DATA_DIR, 'documenten');
fs.mkdirSync(DIR, { recursive: true });
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_PER_RECORD = 50;
const OWNERS = { order: 'orders' };

db.exec(`
CREATE TABLE IF NOT EXISTS documents (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_type  TEXT NOT NULL,              -- 'order'
  owner_id    INTEGER NOT NULL,
  file        TEXT NOT NULL,              -- bestandsnaam in de map documenten (willekeurig, zonder extensie)
  name        TEXT NOT NULL DEFAULT '',   -- oorspronkelijke bestandsnaam
  media_type  TEXT NOT NULL DEFAULT 'application/octet-stream',
  bytes       INTEGER NOT NULL DEFAULT 0,
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS documents_owner ON documents(owner_type, owner_id);
`);

class DocumentError extends Error {}

/* Welke bestanden mogen erbij (op extensie): gewone documenten, geen programma's of webpagina's. */
const TYPES = {
  pdf: 'application/pdf',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet',
  rtf: 'application/rtf', txt: 'text/plain', csv: 'text/csv', log: 'text/plain',
  eml: 'message/rfc822', msg: 'application/vnd.ms-outlook',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', jxl: 'image/jxl', gif: 'image/gif', tif: 'image/tiff', tiff: 'image/tiff',
  zip: 'application/zip', '7z': 'application/x-7z-compressed', rar: 'application/vnd.rar',
  xml: 'application/xml', json: 'application/json',
  mp4: 'video/mp4', mov: 'video/quicktime', m4a: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav',
};
/** In het venster tonen (in plaats van downloaden): alleen PDF en gewone foto's. */
const INLINE = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const extOf = (name) => (/\.([a-z0-9]{1,5})$/i.exec(String(name || '')) || [])[1]?.toLowerCase() || '';
function cleanName(name) {
  const base = path.posix.basename(String(name || '').replace(/\\/g, '/'));
  return base.replace(/[\u0000-\u001f\u007f"<>|*?:]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160) || 'document';
}
function allowed(name) { return Object.hasOwn(TYPES, extOf(name)); }

function ownerExists(type, id) {
  if (!OWNERS[type]) return false;
  return Boolean(db.prepare(`SELECT 1 FROM ${OWNERS[type]} WHERE id = ?`).get(id));
}

function add({ type, id, buf, name, userId }) {
  if (!ownerExists(type, id)) throw new DocumentError('Deze werkopdracht bestaat niet (meer).');
  const n = db.prepare('SELECT COUNT(*) AS n FROM documents WHERE owner_type = ? AND owner_id = ?').get(type, id).n;
  if (n >= MAX_PER_RECORD) throw new DocumentError(`Maximaal ${MAX_PER_RECORD} documenten per werkopdracht.`);
  const nice = cleanName(name);
  const ext = extOf(nice);
  if (!allowed(nice)) throw new DocumentError(`Dit soort bestand (${ext ? '.' + ext : 'zonder extensie'}) kan niet worden toegevoegd. Wel o.a. PDF, Word, Excel, tekst, e-mail, foto's en zip.`);
  if (!Buffer.isBuffer(buf) || !buf.length) throw new DocumentError('Het bestand is leeg.');
  if (buf.length > MAX_BYTES) throw new DocumentError(`Het bestand is te groot (maximaal ${MAX_BYTES / 1024 / 1024} MB).`);
  // Een "PDF" moet ook echt een PDF zijn (die wordt in het venster getoond).
  if (ext === 'pdf' && buf.subarray(0, 1024).indexOf('%PDF') < 0) throw new DocumentError('Dit bestand is geen geldige PDF.');
  const file = crypto.randomBytes(12).toString('hex');
  fs.writeFileSync(path.join(DIR, file), buf);
  const r = db.prepare('INSERT INTO documents (owner_type, owner_id, file, name, media_type, bytes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(type, id, file, nice, TYPES[ext], buf.length, userId || null);
  return get(Number(r.lastInsertRowid));
}

function get(id) {
  return db.prepare('SELECT d.*, u.name AS created_by_name FROM documents d LEFT JOIN users u ON u.id = d.created_by WHERE d.id = ?').get(id);
}
function filePath(doc) { return path.join(DIR, doc.file); }
function list(type, id) {
  return db.prepare('SELECT d.*, u.name AS created_by_name FROM documents d LEFT JOIN users u ON u.id = d.created_by WHERE owner_type = ? AND owner_id = ? ORDER BY d.id').all(type, id);
}
/** Aantal documenten per werkopdracht (voor lijsten): Map(ownerId -> n). */
function counts(type) {
  return new Map(db.prepare('SELECT owner_id, COUNT(*) AS n FROM documents WHERE owner_type = ? GROUP BY owner_id').all(type).map((r) => [r.owner_id, r.n]));
}
function remove(id) {
  const d = get(id);
  if (!d) return null;
  db.prepare('DELETE FROM documents WHERE id = ?').run(id);
  fs.rmSync(filePath(d), { force: true });
  return d;
}
function removeFor(type, id) {
  for (const d of list(type, id)) remove(d.id);
}

/** Voor in de lijst: soort (pictogram) en grootte. */
function kindOf(d) {
  const e = extOf(d.name);
  if (e === 'pdf') return 'pdf';
  if (/^(doc|docx|odt|rtf|txt|log)$/.test(e)) return 'tekst';
  if (/^(xls|xlsx|ods|csv)$/.test(e)) return 'rekenblad';
  if (/^(eml|msg)$/.test(e)) return 'mail';
  if (String(d.media_type).startsWith('image/')) return 'foto';
  if (/^(zip|7z|rar)$/.test(e)) return 'zip';
  return 'bestand';
}
function sizeText(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} kB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}
function view(d) {
  return { id: d.id, name: d.name, kind: kindOf(d), size: sizeText(d.bytes), inline: INLINE.has(d.media_type), created_at: d.created_at, by: d.created_by_name || '' };
}

module.exports = { DocumentError, MAX_BYTES, MAX_PER_RECORD, TYPES, INLINE, DIR, add, get, filePath, list, counts, remove, removeFor, view, allowed, extOf };
