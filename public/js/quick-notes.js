'use strict';
/* Snelle notities: notitie met foto's opslaan, met Claude verwerken, wachten en controleren. */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 1. nieuwe notitie (met foto's) ---------- */
  const form = document.querySelector('[data-qn-new]');
  if (form) {
    const max = Number(form.dataset.max) || 6;
    const thumbs = form.querySelector('[data-qn-thumbs]');
    const err = form.querySelector('[data-qn-error]');
    const text = form.querySelector('[data-qn-text]');
    const list = [];
    const say = (t) => { err.textContent = t; err.hidden = !t; };
    // Met een foto mag de tekst leeg blijven.
    const sync = () => { text.required = !list.length; };
    async function add(file) {
      const P = window.adonisPhotoCanvas;
      const bmp = await P.loadBitmap(file);
      const big = P.canvasOf(bmp, 1600); const small = P.canvasOf(bmp, 360);
      if (bmp.close) bmp.close();
      const item = { full: big.toDataURL('image/jpeg', 0.82), thumb: small.toDataURL('image/jpeg', 0.75), name: file.name || 'foto' };
      list.push(item);
      const fig = document.createElement('figure'); fig.className = 'tp-thumb';
      const img = document.createElement('img'); img.src = item.thumb; img.alt = item.name;
      const del = document.createElement('button'); del.type = 'button'; del.className = 'thumb-del'; del.textContent = '×'; del.setAttribute('aria-label', 'Foto weghalen');
      del.addEventListener('click', () => { list.splice(list.indexOf(item), 1); fig.remove(); sync(); });
      fig.append(img, del); thumbs.append(fig);
      sync();
    }
    form.addEventListener('change', async (e) => {
      const input = e.target.closest('[data-qn-photo]');
      if (!input) return;
      const files = [...input.files]; input.value = '';
      say('');
      for (const f of files) {
        if (list.length >= max) { say(`Maximaal ${max} foto's per notitie.`); break; }
        try { await add(f); } catch (ex) { say(`${f.name}: ${ex.message}`); }
      }
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!text.value.trim() && !list.length) { say('Schrijf eerst iets op (of voeg een foto toe).'); return; }
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true; say('');
      try {
        const r = await fetch(form.action, {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': form.dataset.csrf },
          body: JSON.stringify({ text: text.value, images: list }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'Opslaan lukte niet.');
        window.adonisLeaving = true; location.reload();
      } catch (ex) { say(ex.message); btn.disabled = false; }
    });
  }

  /* ---------- 2. aangevinkte notities met Claude verwerken ---------- */
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-qn-process]');
    if (!btn) return;
    const box = document.getElementById('qn-live');
    const errEl = box.querySelector('[data-qn-perror]');
    const say = (t) => { if (errEl) { errEl.textContent = t; errEl.hidden = !t; } };
    const ids = [...box.querySelectorAll('.qn-pick:checked')].map((c) => c.value);
    const max = Number((box.querySelector('[data-qn-list]') || {}).dataset?.max) || 30;
    if (!ids.length) { say('Vink eerst een of meer notities aan.'); return; }
    if (ids.length > max) { say(`Maximaal ${max} notities tegelijk; vink er een paar uit.`); return; }
    say('');
    const effort = await window.adonisAi.choose({ taak: 'notities', params: { ids: ids.join(',') }, title: 'Notities verwerken' });
    if (!effort) return;
    btn.disabled = true;
    try {
      const r = await fetch('/werkopdrachten/notities/verwerken', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': document.querySelector('[data-qn-new]').dataset.csrf },
        body: JSON.stringify({ ids, effort }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Starten lukte niet.');
      window.adonisLeaving = true; location.href = j.url;
    } catch (ex) { say(ex.message); btn.disabled = false; }
  });

  /* ---------- 3. wachten op Claude ---------- */
  const wait = document.querySelector('[data-qn-wait]');
  if (wait) {
    const tick = async () => {
      try {
        const s = await (await fetch(`/werkopdrachten/notities/verwerken/${wait.dataset.qnWait}/status`, { credentials: 'same-origin' })).json();
        if (s.status !== 'bezig') { window.adonisLeaving = true; location.reload(); return; }
      } catch { /* even geen verbinding */ }
      setTimeout(tick, 2000);
    };
    setTimeout(tick, 2000);
  }

  /* ---------- 4. controleren ---------- */
  const review = document.querySelector('[data-qn-review]');
  if (review) {
    // Kenteken of nummer aangepast: opnieuw kijken op welke werkopdracht het hoort.
    review.addEventListener('change', async (e) => {
      const field = e.target.closest('[data-qn-key]');
      if (!field) return;
      const item = field.closest('[data-qn-item]');
      const kenteken = item.querySelector('[data-qn-key="kenteken"]').value;
      const nummer = item.querySelector('[data-qn-key="nummer"]').value;
      const meldcode = item.querySelector('[data-qn-key="meldcode"]').value;
      try {
        const m = await (await fetch('/werkopdrachten/notities/doel?' + new URLSearchParams({ kenteken, nummer, meldcode }), { credentials: 'same-origin' })).json();
        const sel = item.querySelector('[data-qn-doel]');
        sel.innerHTML = m.opts.map((o) => `<option value="${esc(o.value)}"${o.value === m.def ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
        const st = item.querySelector('[data-qn-status]');
        let h = '';
        if (m.klant) h += `<span class="tp-tag tp-known">Bekende klant</span> <a href="/klant/${m.klant.id}" target="_blank" rel="noopener">${esc([m.klant.naam, m.klant.auto].filter(Boolean).join(' · ') || kenteken)}</a>${m.meld === 'ok' ? ' <span class="tp-tag tp-known">Meldcode klopt</span>' : ''}`;
        else if (kenteken.trim()) h += '<span class="tp-tag tp-new">Nieuwe klant</span> nog niet in ADONIS';
        for (const t of m.info || []) h += `<br><span class="tp-tag tp-known">Al open</span> ${esc(t)}`;
        for (const w of m.warns) h += `<br><span class="tp-tag tp-warn">Let op</span> ${esc(w)}`;
        st.innerHTML = h;
        item.classList.remove('is-unsure');
      } catch { /* niet erg */ }
    });
    // Een regel toevoegen.
    review.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-qn-addline]');
      if (!btn) return;
      const ul = btn.closest('[data-qn-item]').querySelector('[data-qn-lines]');
      const i = ul.dataset.i; const j = Date.now() % 1e7;
      const li = document.createElement('li'); li.className = 'qn-line';
      li.innerHTML = `<input type="checkbox" name="a[${i}][r][n${j}][mee]" value="on" checked aria-label="Regel meenemen">`
        + `<textarea name="a[${i}][r][n${j}][tekst]" rows="1" maxlength="200" aria-label="Regel"></textarea>`
        + `<select name="a[${i}][r][n${j}][soort]" aria-label="Waar op de werkopdracht"><option value="aantekening">Aantekening</option><option value="werk">Werkzaamheden</option></select>`;
      ul.append(li); li.querySelector('textarea').focus();
    });
    // Regels groeien mee met de tekst (lange regels op de telefoon); Enter = geen nieuwe regel.
    const fit = (t) => { t.style.setProperty('height', 'auto'); t.style.setProperty('height', t.scrollHeight + 2 + 'px'); };
    review.querySelectorAll('.qn-line textarea').forEach(fit);
    window.addEventListener('resize', () => review.querySelectorAll('.qn-line textarea').forEach(fit));
    review.addEventListener('input', (e) => { if (e.target.matches('.qn-line textarea')) fit(e.target); });
    review.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.qn-line textarea')) e.preventDefault(); });
    // Uitgevinkte regels grijs.
    review.addEventListener('change', (e) => {
      const c = e.target.closest('.qn-line > input[type=checkbox]');
      if (c) c.parentElement.classList.toggle('is-off', !c.checked);
    });
  }
})();
