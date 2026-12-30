'use strict';
/* Knop "RDW-tekst" op de werkopdracht: de punten in de bewoording van de RDW. Bekende punten komen uit ADONIS, nieuwe pas na bevestiging van Claude. */
(() => {
  const form = document.getElementById('orderForm'); const knoppen = document.querySelectorAll('[data-rdw-tekst]'); if (!form || !knoppen.length) return;
  const csrf = (form.querySelector('[name=_csrf]') || {}).value || '';
  const veld = (i, k) => form.querySelector(`[name="d[achter][advies][${i}][${k}]"]`);
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dmy = (s) => String(s || '').split('-').reverse().join('-');
  const SOORT = { afkeur: 'noodzaak', advies: 'geen' }; const SOORT_TEKST = { noodzaak: 'noodzaak', geen: 'geen noodzaak' };
  let dlg; let rijen = []; let antwoord = null; let beurt = 0;
  async function stuur(url, body) {
    const r = await fetch(url, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': csrf }, body: body && JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Dit lukte niet. Probeer het opnieuw.'); return j;
  }
  const kenteken = () => (form.querySelector('[name="d[kenteken]"]') || {}).value || '';
  const gekozen = (i) => (form.querySelector(`[name="d[achter][advies][${i}][soort]"]:checked`) || {}).value || '';
  function venster() {
    if (dlg) return;
    dlg = document.createElement('dialog'); dlg.className = 'swap-dialog rt-dialog no-print';
    dlg.innerHTML = `<form method="dialog" class="swap-form"><h1>RDW-tekst</h1><p class="muted small" data-rt-info></p><div data-rt-lijst></div>
      <p class="alert" data-rt-fout hidden></p><div class="rt-nieuw" data-rt-nieuw hidden><p data-rt-nieuw-tekst aria-live="polite"></p><button type="button" class="btn" data-rt-claude>Opzoeken met Claude</button></div>
      <div class="swap-actions"><a class="btn btn-ghost rt-alle" href="/apk-teksten" target="_blank">Bewaarde teksten</a><button class="btn" value="">Sluiten</button><button type="button" class="btn btn-primary" data-rt-neem>Overnemen</button></div></form>`;
    document.body.append(dlg);
    dlg.querySelector('[data-rt-claude]').addEventListener('click', opzoeken); dlg.querySelector('[data-rt-neem]').addEventListener('click', neem);
    dlg.addEventListener('change', tel); dlg.addEventListener('close', () => { beurt++; });
  }
  const $ = (s) => dlg.querySelector(s);
  const fout = (t) => { $('[data-rt-fout]').hidden = !t; $('[data-rt-fout]').textContent = t || ''; };
  const nieuwe = () => rijen.filter((r, n) => { const p = antwoord.punten[n]; return p && !p.id && !p.intern; });
  function tel() { const n = dlg.querySelectorAll('[data-rt]:checked').length; $('[data-rt-neem]').disabled = !n; $('[data-rt-neem]').textContent = n ? `${n} overnemen` : 'Overnemen'; }
  function toon() {
    $('[data-rt-info]').textContent = rijen.length ? `Punten in de bewoording van de keuringseisen voor: ${antwoord.soort}${antwoord.toelating ? ', eerste toelating ' + dmy(antwoord.toelating) : ''}.` : 'Er staan nog geen punten op deze werkopdracht. Vul ze eerst in bij de aantekeningen.';
    $('[data-rt-lijst]').innerHTML = rijen.map((r, n) => {
      const p = antwoord.punten[n] || {}; const oud = `<span class="rt-oud">${esc(r.tekst)}</span>`;
      if (!p.id) return `<div class="rt-punt is-stil">${oud}<span class="muted small">${p.intern ? 'Interne notitie, blijft zoals het is' : 'Nog niet bekend'}</span></div>`;
      if (p.zelfde) return `<div class="rt-punt is-stil">${oud}<span class="muted small">Staat al goed · ${esc(p.label)}</span></div>`;
      const s = !gekozen(r.i) && SOORT[p.oordeel];
      return `<label class="rt-punt"><input type="checkbox" data-rt="${n}"${p.oordeel === 'onbekend' ? '' : ' checked'}><span>${oud}<b class="rt-tekst">${esc(p.tekst)}</b>
        <span class="small"><b class="rt-oordeel is-${esc(p.oordeel)}">${esc(p.label)}</b>${s ? ` · zet “${SOORT_TEKST[s]}” aan` : ''}${p.eisNr ? ' · ' + esc(p.eisNr) : ''}${p.bron ? ` · <a href="${esc(p.bron)}" target="_blank" rel="noopener">Bron</a>` : ''}</span>
        ${p.voorwaarde ? `<span class="small">Hangt af van: ${esc(p.voorwaarde)}</span>` : ''}${p.oordeel === 'onbekend' ? '<span class="small">Niet teruggevonden bij de RDW. Controleer de tekst zelf.</span>' : ''}</span></label>`;
    }).join('');
    const n = nieuwe().length; $('[data-rt-nieuw]').hidden = !n; $('[data-rt-claude]').hidden = !antwoord.claude;
    $('[data-rt-nieuw-tekst]').textContent = `${n} ${n === 1 ? 'punt staat' : 'punten staan'} nog niet in ADONIS.${antwoord.claude ? '' : ' Alleen iemand met toegang tot Claude kan die opzoeken.'}`;
    tel();
  }
  async function haal() { antwoord = await stuur('/apk-teksten/bekend', { kenteken: kenteken(), punten: rijen.map((r) => r.tekst) }); toon(); }
  async function open() {
    venster(); fout(''); rijen = []; beurt++; $('[data-rt-claude]').disabled = false;
    for (let i = 0; veld(i, 'tekst'); i++) if (veld(i, 'tekst').value.trim()) rijen.push({ i, tekst: veld(i, 'tekst').value.trim() });
    antwoord = { punten: [], soort: '' }; $('[data-rt-info]').textContent = ''; $('[data-rt-lijst]').innerHTML = ''; $('[data-rt-nieuw]').hidden = true; tel();
    if (!dlg.open) dlg.showModal();
    try { await haal(); } catch (e) { fout(e.message); }
  }
  async function opzoeken() {
    const n = nieuwe(); fout(''); if (!n.length || !await window.adonisAi.choose({ taak: 'apktekst', params: { n: n.length }, title: 'RDW-tekst opzoeken' })) return;
    const knop = $('[data-rt-claude]'); const mijn = beurt; knop.disabled = true;
    $('[data-rt-nieuw-tekst]').textContent = 'Claude zoekt het op bij de RDW. Dit duurt meestal een halve tot twee minuten. U kunt dit venster sluiten; het resultaat wordt bewaard.';
    try {
      const { taak } = await stuur('/apk-teksten/opzoeken', { kenteken: kenteken(), punten: n.map((r) => r.tekst) }); let mis = 0;
      for (;;) {
        await new Promise((ok) => setTimeout(ok, 2000)); if (mijn !== beurt) return;
        let t; try { t = await stuur('/apk-teksten/taak/' + taak); mis = 0; } catch (e) { if (++mis < 4) continue; throw e; }
        if (t.status === 'mislukt') throw new Error(t.error); if (t.status === 'klaar') break;
      }
      await haal(); if (nieuwe().length) fout('Niet alle punten konden worden omgezet. U kunt het nog eens proberen.');
    } catch (e) { if (mijn !== beurt) return; toon(); fout(e.message); } finally { if (mijn === beurt) knop.disabled = false; }
  }
  function neem() {
    const ids = []; let anders = 0; const meld = (el) => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    for (const b of dlg.querySelectorAll('[data-rt]:checked')) {
      const r = rijen[b.dataset.rt]; const p = antwoord.punten[b.dataset.rt]; const el = veld(r.i, 'tekst');
      if (el.disabled || el.value.trim() !== r.tekst) { anders++; continue; } // intussen door een collega gewijzigd
      el.value = p.tekst; el.title = 'Was: ' + r.tekst; meld(el); ids.push(p.id);
      const s = !gekozen(r.i) && SOORT[p.oordeel]; const radio = s && form.querySelector(`[name="d[achter][advies][${r.i}][soort]"][value="${s}"]`); if (radio) { radio.checked = true; meld(radio); }
    }
    dlg.close(); if (ids.length) stuur('/apk-teksten/gebruikt', { ids }).catch(() => {});
    if (window.adonisToast) window.adonisToast(`${ids.length} ${ids.length === 1 ? 'punt' : 'punten'} in RDW-tekst gezet.${anders ? ` ${anders} overgeslagen: intussen gewijzigd.` : ''}`);
  }
  knoppen.forEach((k) => k.addEventListener('click', open));
  if (new URLSearchParams(location.search).has('rdwtekst')) { const u = new URL(location.href); u.searchParams.delete('rdwtekst'); history.replaceState(history.state, '', u); open(); }
})();
