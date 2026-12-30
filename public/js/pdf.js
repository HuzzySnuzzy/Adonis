'use strict';
/* Zelf een PDF maken in de browser (zonder server of bibliotheek): tekst, lijnen en tabellen op A4, met de standaardletters
 * die elke PDF-lezer heeft. window.adonisPdf = { Doc, geef }. Zo werkt "PDF" ook waar afdrukken niet kan (telefoon, app op het beginscherm). */
(() => {
  const NORMAAL = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number);
  const VET = '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584'.split(' ').map(Number);
  const CP = { '€': 128, '‚': 130, '„': 132, '…': 133, '‹': 139, 'Š': 138, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153, 'š': 154, '›': 155, 'ž': 158, 'Ÿ': 159, '−': 45, '‑': 45, '✓': 86, '✔': 86 };
  /** Naar de tekens die de standaardletters kennen (Windows-1252). */
  const codeer = (s) => [...String(s ?? '').normalize('NFC')].map((c) => {
    const n = c.codePointAt(0);
    if (CP[c]) return String.fromCharCode(CP[c]);
    if (n === 9 || n === 10 || n === 13) return ' ';
    if ((n >= 32 && n < 127) || (n >= 160 && n < 256)) return c;
    const kaal = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); if (/^[ -~]+$/.test(kaal)) return kaal;
    return n > 0x2000 ? '' : '?';
  }).join('');
  const num = (n) => String(Math.round(n * 100) / 100);

  class Doc {
    constructor({ titel = 'ADONIS', liggend = false, mono = false, voet = '' } = {}) {
      this.b = liggend ? 841.89 : 595.28; this.h = liggend ? 595.28 : 841.89; this.m = 40; this.mono = mono; this.titel = titel; this.voet = voet;
      this.paginas = []; this.nieuw();
    }
    get breed() { return this.b - 2 * this.m; }
    nieuw() { this.paginas.push([]); this.y = this.m; if (this.opNieuw) this.opNieuw(); }
    /** Past dit nog op de bladzijde? Anders verder op de volgende. */
    ruimte(n) { if (this.y + n > this.h - this.m - 16) { this.nieuw(); return true; } return false; }
    maat(s, size, vet) {
      if (this.mono) return s.length * 0.6 * size;
      const T = vet ? VET : NORMAAL; let w = 0; for (const c of s) w += T[c.charCodeAt(0) - 32] || 556; return w * size / 1000;
    }
    regels(tekst, w, size, vet) {
      const uit = [];
      for (const deel of String(tekst ?? '').split('\n')) {
        let r = '';
        for (let woord of codeer(deel).split(/\s+/).filter(Boolean)) {
          while (this.maat(woord, size, vet) > w && woord.length > 1) {
            let n = woord.length - 1; while (n > 1 && this.maat(woord.slice(0, n), size, vet) > w) n--;
            if (r) { uit.push(r); r = ''; } uit.push(woord.slice(0, n)); woord = woord.slice(n);
          }
          const p = r ? r + ' ' + woord : woord; if (r && this.maat(p, size, vet) > w) { uit.push(r); r = woord; } else r = p;
        }
        if (r) uit.push(r);
      }
      return uit;
    }
    zet(s, x, y, { size = 10, vet = false, grijs = 0, rechts = false } = {}) { // s is al gecodeerd; y = grondlijn van boven
      const px = rechts ? x - this.maat(s, size, vet) : x;
      this.paginas.at(-1).push(`BT /${vet ? 'V' : 'N'} ${num(size)} Tf ${grijs} g ${num(px)} ${num(this.h - y)} Td (${s.replace(/[\\()]/g, '\\$&')}) Tj ET`);
    }
    tekst(t, { x = this.m, w = this.breed, size = 10, na = 0, ...o } = {}) {
      for (const r of this.regels(t, w, size, o.vet)) { this.ruimte(size * 1.35); this.y += size * 1.35; this.zet(r, o.rechts ? x + w : x, this.y - size * .3, { size, ...o }); }
      this.y += na; return this;
    }
    lijn({ dik = .8, grijs = 0, na = 6 } = {}) { this.paginas.at(-1).push(`${grijs} g ${num(this.m)} ${num(this.h - this.y - dik)} ${num(this.breed)} ${dik} re f`); this.y += dik + na; return this; }
    vak(x, y, w, h, grijs = .5) { this.paginas.at(-1).push(`${grijs} G .8 w ${num(x)} ${num(this.h - y - h)} ${num(w)} ${num(h)} re S`); }
    kop(t) { this.ruimte(48); this.y += 8; this.tekst(t, { vet: true, size: 11.5, na: 2 }); return this.lijn({ na: 3 }); }
    /** Naam: waarde, in twee kolommen; lege waarden vallen weg. */
    velden(lijst, { size = 10, naamBreed = 92, kolommen = 2 } = {}) {
      const L = lijst.filter((r) => String(r[1] ?? '').trim()); const kb = (this.breed - 14 * (kolommen - 1)) / kolommen;
      for (let i = 0; i < L.length; i += kolommen) {
        const rij = L.slice(i, i + kolommen).map(([n, w]) => [codeer(n + ':'), this.regels(w, kb - naamBreed, size, true)]);
        const h = Math.max(...rij.map((r) => r[1].length)) * size * 1.4; this.ruimte(h);
        rij.forEach(([n, w], k) => { const x = this.m + k * (kb + 14); this.zet(n, x, this.y + size, { size, grijs: .35 }); w.forEach((r, j) => this.zet(r, x + naamBreed, this.y + size + j * size * 1.4, { size, vet: true })); });
        this.y += h;
      }
      return this;
    }
    /** Tabel. kolommen: [{ t, w (deel van de breedte), rechts, vet, vakje }]; cellen: tekst of [{ t, vet, grijs, size }]. Kop komt op elke bladzijde terug. */
    tabel(kolommen, rijen, { size = 9.5 } = {}) {
      const som = kolommen.reduce((s, k) => s + k.w, 0); let x = this.m; const K = kolommen.map((k) => { const w = k.w / som * this.breed; const r = { ...k, x, w: w - 8 }; x += w; return r; });
      const kop = () => { K.forEach((k) => this.zet(codeer(k.t || ''), k.rechts ? k.x + k.w : k.x, this.y + 9, { size: 8, vet: true, grijs: .35, rechts: k.rechts })); this.y += 13; this.lijn({ dik: .6, na: 0 }); };
      this.ruimte(40); kop();
      for (const rij of rijen) {
        const C = K.map((k, i) => (Array.isArray(rij[i]) ? rij[i] : [{ t: rij[i] }]).flatMap((d) => { const o = { size: d.size || size, vet: d.vet ?? k.vet, grijs: d.grijs || 0 }; return this.regels(d.t, k.w, o.size, o.vet).map((r) => ({ r, ...o })); }));
        let van = 0; const max = Math.max(1, ...C.map((c) => c.length)); const rh = size * 1.32;
        if (max * rh + 8 < this.h / 2) { if (this.ruimte(max * rh + 8)) kop(); }
        while (van < max) { // een heel lange rij loopt door op de volgende bladzijde
          const past = Math.max(1, Math.floor((this.h - this.m - 16 - this.y - 8) / rh)); const tot = Math.min(max, van + past);
          this.y += 4; K.forEach((k, i) => { if (k.vakje && !van) this.vak(k.x, this.y, 9, 9); C[i].slice(van, tot).forEach((d, j) => this.zet(d.r, k.rechts ? k.x + k.w : k.x, this.y + size * .95 + j * rh, { ...d, rechts: k.rechts })); });
          this.y += (tot - van) * rh + 3; van = tot; if (van < max) { this.nieuw(); kop(); }
        }
        this.lijn({ dik: .4, grijs: .75, na: 0 });
      }
      this.y += 4; return this;
    }
    blob() {
      const N = this.paginas.length; const uit = []; const plek = []; let len = 0; const add = (s) => { uit.push(s); len += s.length; };
      const obj = (n, s) => { plek[n] = len; add(`${n} 0 obj\n${s}\nendobj\n`); };
      add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); const F = this.mono ? ['Courier', 'Courier-Bold'] : ['Helvetica', 'Helvetica-Bold'];
      obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, `<< /Type /Pages /Count ${N} /Kids [${this.paginas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`);
      F.forEach((f, i) => obj(3 + i, `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`));
      obj(5, `<< /Title (${codeer(this.titel).replace(/[\\()]/g, '\\$&')}) /Producer (ADONIS) >>`);
      this.paginas.forEach((p, i) => {
        const oud = this.paginas; this.paginas = [p]; // voettekst
        this.zet(codeer(this.voet), this.m, this.h - this.m + 8, { size: 8, grijs: .4 }); if (N > 1) this.zet(`${i + 1} / ${N}`, this.b - this.m, this.h - this.m + 8, { size: 8, grijs: .4, rechts: true });
        const s = p.join('\n'); p.length -= N > 1 ? 2 : 1; this.paginas = oud;
        obj(6 + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.b} ${this.h}] /Resources << /Font << /N 3 0 R /V 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`);
        obj(7 + i * 2, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
      });
      const x = len; const n = plek.length; add(`xref\n0 ${n}\n0000000000 65535 f \n${plek.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${n} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF\n`);
      const s = uit.join(''); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
      return new Blob([a], { type: 'application/pdf' });
    }
  }

  const naamVan = (t) => String(t).normalize('NFD').replace(/[^\w .-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) + '.pdf';
  const kanDelen = (() => { try { return matchMedia('(pointer: coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch { return false; } })();
  /** Telefoon/tablet: deelscherm (bewaren, mailen, WhatsApp of afdrukken). Computer: downloaden. */
  async function geef(doc) {
    const f = new File([doc.blob()], naamVan(doc.titel), { type: 'application/pdf' });
    if (kanDelen) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if (window.adonisToast) window.adonisToast(`${f.name} is gedownload.`);
  }

  /* ---------- pagina's met een tabel: historie van de auto en dagblad ---------- */
  const t = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
  function historie(hoofd) {
    const auto = [...hoofd.querySelectorAll('.print-doc-car > p')].map(t).filter(Boolean); const kent = hoofd.dataset.kenteken || ''; const zaak = t(hoofd.querySelector('.print-doc-shop'));
    const d = new Doc({ titel: `Onderhoudshistorie ${kent}`, voet: zaak }); d.tekst(zaak, { size: 9, grijs: .35 }).tekst('Onderhoudshistorie', { size: 18, vet: true, na: 2 }).tekst([kent, ...auto].join('  ·  '), { size: 11, na: 4 }).lijn();
    d.tabel([{ t: 'Datum', w: 15 }, { t: 'Km-stand', w: 13, rechts: true }, { t: 'Uitgevoerd', w: 72 }], [...hoofd.querySelectorAll('.hist-table tbody tr')].map((tr) => {
      const [a, b, c] = tr.cells; const nr = a.querySelector('.hist-nr');
      return [[{ t: a.firstChild.textContent.trim(), vet: true }, { t: t(nr), size: 8, grijs: .4 }], t(b), [...c.querySelectorAll('p, li')].map((e) => ({ t: (e.tagName === 'LI' ? '• ' : '') + t(e), vet: !!e.querySelector('b'), grijs: e.matches('.hist-parts, .hist-busy') ? .35 : 0 }))];
    }));
    return d;
  }
  function dagblad(hoofd) {
    const zaak = t(hoofd.querySelector('.print-doc-shop')); const titel = t(hoofd.querySelector('h1'));
    const d = new Doc({ titel, liggend: true, voet: zaak }); d.tekst(titel, { size: 16, vet: true }).tekst(t(hoofd.querySelector('.print-doc-head > p')), { size: 9, grijs: .35, na: 4 }).lijn();
    d.tabel([{ t: '', w: 3, vakje: true }, { t: 'Tijd', w: 8 }, { t: 'Kenteken', w: 11 }, { t: 'Auto / klant', w: 21 }, { t: 'Werkzaamheden', w: 32 }, { t: 'Monteur', w: 10 }, { t: 'Aantekeningen', w: 15 }], [...hoofd.querySelectorAll('.sheet-table tbody tr')].map((tr) => [...tr.cells].map((c, i) => {
      if (!i) return '';
      const lis = [...c.querySelectorAll('.sh-wait-tag, .sh-klacht, li')]; if (i === 4 && lis.length) return lis.map((e) => ({ t: (e.tagName === 'LI' ? '• ' : '') + t(e), vet: e.matches('.sh-wait-tag') }));
      return c.innerText.split('\n').map((r, j) => ({ t: r, vet: !j && i < 4, grijs: j ? .35 : 0 }));
    })));
    return d;
  }
  document.addEventListener('click', (e) => {
    const k = e.target.closest('[data-pdf]'); if (!k) return;
    const hoofd = document.querySelector('main.print-doc'); if (hoofd) geef(k.dataset.pdf === 'dagblad' ? dagblad(hoofd) : historie(hoofd));
  });
  if (kanDelen) document.querySelectorAll('[data-pdf-knop]').forEach((k) => { k.textContent = 'PDF delen of bewaren'; });
  window.adonisPdf = { Doc, geef };
})();
