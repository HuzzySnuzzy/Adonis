'use strict';
/*
 * Klaar melden in stappen, als een korte vragenlijst:
 *  1. Staat er een APK op de werkopdracht? Dan eerst de uitslag: goedgekeurd (en afgemeld bij de RDW) afgekeurd,
 *     of geen APK gedaan (alleen genoemd, of niet uitgevoerd). Zonder uitslag kan hij niet klaar worden gemeld (de server controleert dat ook).
 *  2. Gewerkte uren: per monteur datum, van, tot en uren. Niet verplicht (Overslaan kan), wel handig.
 * Daarna gaat het formulier gewoon door (opslaan + status), net als eerst.
 * Ook te openen via de APK-knop bovenaan (window.adonisApk.open), zonder klaar te melden.
 */
(function () {
  const form = document.getElementById('orderForm');
  if (!form || /\/importeren\//.test(form.getAttribute('action') || '')) return;
  const status = form.dataset.status || 'open';
  const userName = form.dataset.userName || '';
  const csrf = (form.querySelector('[name=_csrf]') || {}).value || '';
  const liveId = document.getElementById('live-order') ? document.getElementById('live-order').dataset.id : '';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f = (name) => form.querySelector(`[name="${CSS.escape(name)}"]`);
  const checked = (name) => { const el = f(name); return !!(el && el.checked); };
  const editable = () => !form.querySelector('fieldset.order-fieldset:disabled');

  /** Staat er een APK op (zelfde regels als de server: vinkje APK/afmeldkosten/keuring, of "APK" in de werkzaamheden). */
  function isApk() {
    if (checked('d[achter][keuring][geen]')) return false;
    if (checked('d[diversen][apk]') || checked('d[diversen][afmeldkosten]') || checked('d[achter][keuring][apk]')) return true;
    return [...form.querySelectorAll('textarea[name^="d[werk_omschrijving]"], textarea[name="d[afspraken]"], input[name^="d[werk_regels]"][name$="[omschrijving]"]')]
      .some((el) => /\bapk\b/i.test(el.value));
  }
  function uitslag() { return checked('d[achter][keuring][goed]') ? 'goed' : checked('d[achter][keuring][af]') ? 'af' : checked('d[achter][keuring][geen]') ? 'geen' : ''; }
  function setBox(name, on) {
    const el = f(name); if (!el || el.checked === on) return;
    el.checked = on; el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function setUitslag(u) {
    setBox('d[achter][keuring][apk]', u !== 'geen');
    setBox('d[achter][keuring][goed]', u === 'goed');
    setBox('d[achter][keuring][af]', u === 'af');
    setBox('d[achter][keuring][geen]', u === 'geen');
    document.dispatchEvent(new CustomEvent('adonis:apk', { detail: { uitslag: u } }));
  }

  /* ---------- het venster ---------- */
  let dlg = null;
  function dialog() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.className = 'finish-dlg';
    dlg.setAttribute('aria-labelledby', 'finish-title');
    document.body.append(dlg);
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(null); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(null); });
    return dlg;
  }
  let resolver = null;
  // Antwoord geven zonder het venster te sluiten (de volgende stap komt in hetzelfde venster); hide() sluit het.
  function close(v) { const r = resolver; resolver = null; if (r) r(v); }
  function hide() { if (dlg && dlg.open) dlg.close(); }
  function show(html, wire) {
    const d = dialog();
    d.innerHTML = html;
    if (!d.open) d.showModal();
    wire(d);
    return new Promise((res) => { resolver = res; });
  }
  const steps = (n, total) => total > 1 ? `<ol class="finish-steps" aria-label="Stap ${n} van ${total}">${Array.from({ length: total }, (_, i) => `<li class="${i + 1 === n ? 'on' : i + 1 < n ? 'done' : ''}"></li>`).join('')}</ol>` : '';
  const plate = () => { const k = (f('d[kenteken]') || {}).value || form.dataset.kenteken || ''; return k ? `<span class="finish-plate">${esc(k)}</span>` : ''; };

  /* Nog niet klaar, maar er komt een nieuwe afspraak: knop in elke stap. */
  const NIEUW = { afspraak: true };
  const AFSPRAAK = (slim = '') => `<button type="button" class="finish-opt is-afspraak${slim}" data-afspraak>
        <span class="finish-opt-ic" aria-hidden="true">↻</span>
        <span class="finish-opt-txt"><b>Nieuwe afspraak maken</b><small>Nog niet klaar: de werkopdracht blijft open</small></span></button>`;
  /** Stap nieuwe afspraak. Geeft { datum, tekst }, 'weg' (afspraak weghalen) of null (terug). */
  function askAfspraak({ datum = '', tekst = '', bestaat = false } = {}) {
    const n = new Date(); const min = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
    return show(`
      <form method="dialog" class="finish-body">
        <h2 id="finish-title">Nieuwe afspraak ${plate()}</h2>
        <p class="muted">De werkopdracht blijft open. Maakt iemand later een nieuwe werkopdracht op dit kenteken, dan verwijst ADONIS naar deze.</p>
        <label class="finish-veld"><span>Datum (als die al bekend is)</span><input type="date" data-a="datum" min="${min}" value="${esc(datum)}"></label>
        <label class="finish-veld"><span>Wat moet er nog gebeuren? (niet verplicht)</span><textarea data-a="tekst" rows="2" maxlength="500">${esc(tekst)}</textarea></label>
        <div class="finish-foot">
          <button type="button" class="btn" data-terug>${bestaat ? 'Annuleren' : 'Terug'}</button>
          <span class="finish-gap"></span>
          ${bestaat ? '<button type="button" class="btn btn-ghost" data-weg>Afspraak weghalen</button>' : ''}
          <button type="submit" class="btn btn-primary">${bestaat ? 'Opslaan' : 'Opslaan en open laten'}</button>
        </div>
      </form>`, (d) => {
      d.querySelector('[data-terug]').addEventListener('click', () => close(null));
      const weg = d.querySelector('[data-weg]'); if (weg) weg.addEventListener('click', () => close('weg'));
      d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); close({ datum: d.querySelector('[data-a=datum]').value, tekst: d.querySelector('[data-a=tekst]').value.trim() }); });
      d.querySelector('[data-a=datum]').focus();
    });
  }

  /** Stap APK. Geeft 'goed', 'af', 'geen', '' (nog geen uitslag; alleen vanuit de APK-knop) of null (terug). */
  function askApk({ n = 1, total = 1, standalone = false } = {}) {
    const cur = uitslag();
    const afgemeld = document.querySelector('[data-apk-chip]') && document.querySelector('[data-apk-chip]').dataset.afgemeld === '1';
    const kosten = checked('d[diversen][apk]') || checked('d[diversen][afmeldkosten]');
    const opt = (v, cls, title, sub) => `<button type="button" class="finish-opt ${cls}${cur === v ? ' is-current' : ''}" data-v="${v}">
        <span class="finish-opt-ic" aria-hidden="true">${{ goed: '✓', af: '✕', geen: '–' }[v]}</span>
        <span class="finish-opt-txt"><b>${title}</b><small>${sub}</small></span></button>`;
    return show(`
      <form method="dialog" class="finish-body">
        ${steps(n, total)}
        <h2 id="finish-title">APK-uitslag ${plate()}</h2>
        <p class="muted">${standalone ? 'Wat is de uitslag van de APK?' : 'Op deze werkopdracht staat een APK. Kies eerst wat ermee is gebeurd; daarna kan hij klaar worden gemeld.'}</p>
        <div class="finish-opts">
          ${opt('goed', 'is-goed', 'Goedgekeurd en afgemeld', 'De APK is goedgekeurd en bij de RDW afgemeld' + (afgemeld ? ' (staat al op afgemeld)' : ''))}
          ${opt('af', 'is-af', 'Afgekeurd', 'De auto is afgekeurd; niet afgemeld')}
          ${opt('geen', 'is-geen', 'Geen APK gedaan', 'De APK is alleen genoemd of niet uitgevoerd' + (kosten ? '. <b>Let op: APK of afmeldkosten staat nog bij Diversen aan</b>' : ''))}
          ${standalone ? '' : AFSPRAAK()}
        </div>
        <div class="finish-foot">
          <button type="button" class="btn" data-terug>${standalone ? 'Annuleren' : 'Terug'}</button>
          ${standalone && cur ? '<button type="button" class="btn btn-ghost" data-v="">Uitslag wissen</button>' : ''}
        </div>
      </form>`, (d) => {
      const na = d.querySelector('[data-afspraak]'); if (na) na.addEventListener('click', () => close(NIEUW));
      d.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => close(b.dataset.v)));
      d.querySelector('[data-terug]').addEventListener('click', () => close(null));
      (d.querySelector('.finish-opt.is-current') || d.querySelector('.finish-opt')).focus();
    });
  }

  /* Uren: de rijen op de achterkant (d[achter][uren][i][...]). */
  const UREN = ['datum', 'naam', 'uren'];
  const urenRows = () => {
    const out = [];
    for (let i = 0; i < 40; i++) {
      const el = f(`d[achter][uren][${i}][naam]`); if (!el) break;
      const r = { i }; for (const k of UREN) r[k] = (f(`d[achter][uren][${i}][${k}]`) || {}).value || '';
      out.push(r);
    }
    return out;
  };
  const num = (v) => window.adonisHours(v); // ook "2 1/2" (order.js)
  const nl = (n) => n.toLocaleString('nl-NL', { maximumFractionDigits: 2 });
  const today = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`; };
  const isoToNl = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('-') : iso;
  const nlToIso = (v) => { const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(String(v || '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };

  /** Stap uren. Geeft een lijst nieuwe regels ([] = overslaan) of null (terug). */
  function askHours({ n = 1, total = 1, label = 'Klaar melden', start = [] } = {}) {
    const rows = urenRows();
    const filled = rows.filter((r) => UREN.some((k) => r[k].trim()));
    const free = rows.length - filled.length;
    const already = filled.reduce((s, r) => s + (num(r.uren) || 0), 0);
    const monteur = ((f('d[monteur]') || {}).value || '').trim() || userName;
    const names = [...new Set([monteur, userName].filter(Boolean))];
    const rowHtml = (r = {}) => `<div class="finish-uur" data-row>
        <label><span>Datum</span><input type="date" data-k="datum" value="${esc(nlToIso(r.datum || today()))}"></label>
        <label class="wide"><span>Monteur</span><input type="text" data-k="naam" value="${esc(r.naam || monteur)}" list="finish-names" autocomplete="off"></label>
        <label><span>Uren</span><input type="text" data-k="uren" value="${esc(r.uren || '')}" placeholder="bijv. 1,5" maxlength="12"></label>
        <button type="button" class="finish-x" data-del title="Regel weghalen" aria-label="Regel weghalen">×</button>
      </div>`;
    return show(`
      <form method="dialog" class="finish-body finish-wide">
        ${steps(n, total)}
        <h2 id="finish-title">Gewerkte uren ${plate()}</h2>
        <p class="muted">Hoeveel uur is er aan gewerkt? Niet verplicht, maar wel handig. ${filled.length ? `Al ingevuld op de werkopdracht: <b>${nl(already)} uur</b> (${filled.length} regel${filled.length === 1 ? '' : 's'}).` : ''}</p>
        <datalist id="finish-names">${names.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
        <div class="finish-uren" data-rows>${free > 0 ? (start.length ? start : [{}]).map((r) => rowHtml(r)).join('') : ''}</div>
        ${free > 0 ? `<button type="button" class="btn btn-small btn-ghost" data-add${free < 2 ? ' hidden' : ''}>+ Nog een regel</button>` : '<p class="muted small">Alle regels voor uren op de werkopdracht zijn al gebruikt.</p>'}
        <p class="finish-total" data-total></p>
        ${AFSPRAAK(' is-slim')}
        <div class="finish-foot">
          <button type="button" class="btn" data-terug>Terug</button>
          <span class="finish-gap"></span>
          <button type="button" class="btn btn-ghost" data-skip>Overslaan</button>
          <button type="submit" class="btn btn-primary" data-ok>${esc(label)}</button>
        </div>
      </form>`, (d) => {
      const box = d.querySelector('[data-rows]');
      const total = d.querySelector('[data-total]');
      const read = () => [...box.querySelectorAll('[data-row]')].map((el) => {
        const r = {}; el.querySelectorAll('[data-k]').forEach((i) => { r[i.dataset.k] = i.value.trim(); }); return r;
      });
      const sum = () => {
        let s = 0; box.querySelectorAll('[data-k=uren]').forEach((u) => { const v = num(u.value); u.setCustomValidity(u.value.trim() && isNaN(v) ? 'Vul een aantal uren in, bijv. 1,5 of 2 1/2.' : ''); if (!isNaN(v)) s += v; });
        total.textContent = s ? `Samen ${nl(s)} uur${already ? ` · met wat er al stond ${nl(s + already)} uur` : ''}` : '';
      };
      box.addEventListener('input', sum);
      box.addEventListener('click', (e) => { const x = e.target.closest('[data-del]'); if (x) { x.closest('[data-row]').remove(); sum(); upd(); } });
      const add = d.querySelector('[data-add]');
      const upd = () => { if (add) add.hidden = box.querySelectorAll('[data-row]').length >= free; };
      if (add) add.addEventListener('click', () => { box.insertAdjacentHTML('beforeend', rowHtml()); upd(); box.lastElementChild.querySelector('[data-k=uren]').focus(); });
      d.querySelector('[data-terug]').addEventListener('click', () => close(null));
      // Datum als dd-mm-jjjj; alleen regels met uren tellen.
      const lees = () => read().map((r) => ({ ...r, datum: isoToNl(r.datum) })).filter((r) => r.uren);
      d.querySelector('[data-skip]').addEventListener('click', () => close([]));
      d.querySelector('[data-afspraak]').addEventListener('click', () => close({ ...NIEUW, list: lees() }));
      d.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const out = lees();
        close(out);
      });
      upd(); sum();
      const first = box.querySelector('[data-k=uren]'); if (first) first.focus(); else d.querySelector('[data-ok]').focus();
    });
  }

  /** Nieuwe uren in de lege regels van de werkopdracht zetten (en Totaal gewerkte uren bijwerken). */
  function writeHours(list) {
    if (!list.length) return;
    const rows = urenRows();
    const before = rows.reduce((s, r) => s + (num(r.uren) || 0), 0);
    const freeRows = rows.filter((r) => !UREN.some((k) => r[k].trim()));
    list.slice(0, freeRows.length).forEach((r, j) => {
      const i = freeRows[j].i;
      for (const k of UREN) {
        const el = f(`d[achter][uren][${i}][${k}]`);
        if (el) { el.value = r[k] || ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
      }
      const tr = f(`d[achter][uren][${i}][naam]`).closest('tr'); if (tr) tr.hidden = false;
    });
    const tot = f('d[totaal_uren]');
    const after = urenRows().reduce((s, r) => s + (num(r.uren) || 0), 0);
    if (tot && after && (!tot.value.trim() || Math.abs(num(tot.value) - before) < 0.01)) {
      tot.value = nl(after); tot.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  /* ---------- Klaar / Gefactureerd: eerst de vragen ---------- */
  let passing = false;
  document.addEventListener('submit', async (e) => {
    if (e.target !== form || passing) return;
    const btn = e.submitter;
    if (!btn || btn.name !== 'next_status' || !['klaar', 'gefactureerd'].includes(btn.value) || !['open', 'wacht'].includes(status)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    for (const n of ['vervolg', 'vervolg_datum', 'vervolg_tekst']) { const x = form.querySelector(`input[name=${n}]`); if (x) x.remove(); }
    const apk = isApk();
    const total = apk ? 2 : 1;
    const label = btn.value === 'klaar' ? 'Klaar voor facturatie' : 'Gefactureerd afronden';
    let step = apk ? 'apk' : 'uren'; let vorige = step;
    let gekozen = ''; let list = []; let afspraak = null;
    for (;;) {
      if (step === 'apk') {
        const u = await askApk({ n: 1, total });
        if (!u) { hide(); return; }
        if (u === NIEUW) { gekozen = ''; vorige = 'apk'; step = 'afspraak'; continue; }
        gekozen = u; setUitslag(u); step = 'uren';
      } else if (step === 'uren') {
        const r = await askHours({ n: total, total, label, start: list });
        if (r === null) { if (apk) { step = 'apk'; continue; } hide(); return; }
        if (r.afspraak) { list = r.list; vorige = 'uren'; step = 'afspraak'; continue; }
        list = r; break;
      } else {
        afspraak = await askAfspraak();
        if (!afspraak) { step = vorige; continue; }
        break;
      }
    }
    writeHours(list);
    hide();
    const put = (name, value) => { let h = form.querySelector(`input[name=${name}]`); if (!h) { h = document.createElement('input'); h.type = 'hidden'; h.name = name; form.append(h); } h.value = value; };
    if (gekozen) put('apk_uitslag', gekozen);
    if (afspraak) { put('vervolg', '1'); put('vervolg_datum', afspraak.datum); put('vervolg_tekst', afspraak.tekst); }
    passing = true;
    // Nieuwe afspraak: gewoon opslaan (zonder statusknop), de werkopdracht blijft open.
    try { if (afspraak) form.requestSubmit(); else form.requestSubmit(btn); } finally { passing = false; }
  }, true);

  /* ---------- nieuwe afspraak wijzigen of weghalen (balk bovenaan) ---------- */
  const vb = document.querySelector('[data-vervolg-edit]');
  if (vb) vb.addEventListener('click', async () => {
    const r = await askAfspraak({ datum: vb.dataset.datum, tekst: vb.dataset.tekst, bestaat: true });
    hide();
    if (!r) return;
    try {
      const res = await fetch(`/werkopdracht/${liveId}/vervolg`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams(r === 'weg' ? { _csrf: csrf, aan: '0' } : { _csrf: csrf, aan: '1', datum: r.datum, tekst: r.tekst }) });
      if (!res.ok) throw new Error();
      location.reload();
    } catch { window.alert('Dit lukte niet. Probeer het opnieuw.'); }
  });

  /* ---------- de APK-knop bovenaan ---------- */
  window.adonisApk = {
    isApk,
    uitslag,
    async open() {
      const chip = document.querySelector('[data-apk-chip]');
      if (!editable()) {
        // Vergrendeld (klaar of gefactureerd): alleen afgemeld aan/uit.
        if (!chip || !liveId) return;
        if (uitslag() === 'geen') { window.alert('Er is geen APK gedaan op deze werkopdracht. Klopt dat niet? Zet hem dan eerst terug naar Open.'); return; }
        const on = chip.dataset.afgemeld !== '1';
        if (!window.confirm(on ? 'De APK markeren als afgemeld bij de RDW?' : 'APK terugzetten naar nog niet afgemeld?')) return;
        await post(on);
        return;
      }
      const u = await askApk({ standalone: true });
      hide();
      if (u === null) return;
      setUitslag(u);
      if (liveId) { const want = u === 'goed'; if ((chip && chip.dataset.afgemeld === '1') !== want) await post(want); }
    },
  };
  /* De APK-knop bijwerken: verschijnt zodra er een APK op staat, en laat de uitslag zien. */
  const chip = document.querySelector('[data-apk-chip]');
  const LABEL = { leeg: 'APK-uitslag invullen', goed: 'APK goedgekeurd · nog afmelden', afgemeld: 'APK goedgekeurd en afgemeld', af: 'APK afgekeurd', geen: 'Geen APK gedaan' };
  function renderChip() {
    if (!chip) return;
    const u = uitslag();
    const on = isApk() || u === 'geen' || chip.dataset.afgemeld === '1';
    chip.hidden = !on; const af = chip.dataset.afgemeld === '1';
    const st = u === 'geen' ? 'geen' : u === 'af' ? 'af' : u === 'goed' ? (af ? 'afgemeld' : 'goed') : af ? 'afgemeld' : 'leeg';
    chip.className = chip.className.replace(/\bapk-(leeg|goed|afgemeld|af|geen)\b/g, '').trim() + ' apk-' + st;
    const lbl = chip.querySelector('[data-apk-label]'); if (lbl) lbl.textContent = st === 'afgemeld' && !u ? 'APK afgemeld' : LABEL[st];
  }
  if (chip) {
    chip.addEventListener('click', () => window.adonisApk.open());
    // Vinkt iemand daarna toch een APK aan, dan vervalt "Geen APK gedaan".
    form.addEventListener('change', (e) => {
      if (e.isTrusted && e.target.checked && /^d\[(diversen\]\[(apk|afmeldkosten)|achter\]\[keuring\]\[(apk|goed|af))\]$/.test(e.target.name || '')) setBox('d[achter][keuring][geen]', false);
      renderChip();
    });
    form.addEventListener('input', (e) => { if (/werk_(omschrijving|regels)/.test(e.target.name || '')) renderChip(); });
    document.addEventListener('adonis:apk', renderChip);
    setInterval(renderChip, 2000); // wijzigingen van collega's (live)
    renderChip();
  }
  async function post(on) {
    try {
      const res = await fetch(`/werkopdracht/${liveId}/apk-afgemeld`, { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({ _csrf: csrf, aan: on ? '1' : '0' }) });
      if (!res.ok) throw new Error();
      const chip = document.querySelector('[data-apk-chip]');
      if (chip) chip.dataset.afgemeld = on ? '1' : '0';
      document.dispatchEvent(new CustomEvent('adonis:apk', { detail: { afgemeld: on } }));
    } catch { window.alert('Dit lukte niet. Probeer het opnieuw.'); }
  }
})();
