'use strict';
/* Hulp rechtsonder: een klein rond knopje dat meeschuift met de pagina. Klik erop en typ een vraag
 * ("Waarom tikt een 1.2 PureTech koud?") of iets om op te zoeken ("57-LJB-P", "werkopdracht 6184", "bandenhotel").
 * Opzoeken gaat direct en zonder Claude. Een echte vraag gaat pas naar Claude na één keer bevestigen (per tabblad). */
(function () {
  const root = document.querySelector('[data-hc]');
  if (!root || document.documentElement.classList.contains('in-window')) return;
  root.hidden = false;
  const csrf = root.dataset.csrf || '';
  const fab = root.querySelector('[data-hc-toggle]');
  const panel = root.querySelector('[data-hc-panel]');
  const log = root.querySelector('[data-hc-log]');
  const form = root.querySelector('[data-hc-form]');
  const input = form.querySelector('textarea');
  const send = form.querySelector('button[type=submit]');
  const KEY = 'adonis-hc'; const OK_KEY = 'adonis-hc-claude';
  const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* geen opslag */ } } };
  let state = { open: false, msgs: [] };
  try { state = { ...state, ...JSON.parse(ss.get(KEY) || '{}') }; } catch { /* leeg */ }
  const save = () => ss.set(KEY, JSON.stringify({ open: state.open, msgs: state.msgs.slice(-30) }));
  const narrow = () => window.matchMedia('(max-width: 640px)').matches;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Een klein beetje opmaak: **vet**, opsommingen met - of 1., regels.
  function format(text) {
    const lines = esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n');
    let html = ''; let list = '';
    for (const raw of lines) {
      const l = raw.trim();
      const m = /^(?:[-•*]|\d+[.)])\s+(.*)$/.exec(l);
      if (m) { if (!list) { list = /^\d/.test(l) ? 'ol' : 'ul'; html += `<${list}>`; } html += `<li>${m[1]}</li>`; continue; }
      if (list) { html += `</${list}>`; list = ''; }
      if (l) html += `<p>${l.replace(/^#+\s*/, '')}</p>`;
    }
    return html + (list ? `</${list}>` : '');
  }
  const TAG = { klant: 'Klant', werkopdracht: 'Werkopdracht', document: 'Document', banden: 'Banden', onderdeel: 'Onderdeel' };
  function itemsHtml(items) {
    if (!items || !items.length) return '';
    return `<div class="hc-items">${items.map((i) => `<a class="hc-item" href="${esc(i.url)}" data-hc-go><span class="hc-item-txt"><b>${esc(i.titel)}</b><small>${esc([String(i.titel).startsWith(TAG[i.soort] || '\u0000') ? '' : TAG[i.soort], i.info].filter(Boolean).join(' · '))}</small></span></a>`).join('')}</div>`;
  }
  function render() {
    if (!state.msgs.length) {
      log.innerHTML = `<div class="hc-empty"><p><b>Waarmee kan ik helpen?</b></p>
        <p class="muted small">Vraag iets over een motor of storing, of zoek iets op. Bijvoorbeeld:</p>
        <div class="hc-sugg">${['57-LJB-P', 'Werkopdracht 6184', 'Bandenhotel', 'Wat is de oorzaak van een P0300?'].map((s) => `<button type="button" class="hc-chip" data-hc-ask="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`;
      return;
    }
    log.innerHTML = state.msgs.map((m) => m.role === 'user'
      ? `<div class="hc-msg hc-me"><p>${esc(m.text)}</p></div>`
      : `<div class="hc-msg hc-bot${m.error ? ' hc-err' : ''}">${format(m.text)}${itemsHtml(m.items)}${m.via === 'claude' ? '<span class="hc-via">Claude</span>' : ''}</div>`).join('');
    log.scrollTop = log.scrollHeight; log.scrollLeft = 0;
  }
  function setOpen(open, focus = true) {
    state.open = open; save();
    panel.hidden = !open;
    fab.setAttribute('aria-expanded', String(open));
    root.classList.toggle('is-open', open);
    if (open) { render(); if (focus) setTimeout(() => input.focus(), 30); }
  }

  function go(url) {
    if (narrow()) { state.open = false; save(); }
    const shell = window.adonisDesktop;
    if (shell && shell.open && !/\/documenten\//.test(url)) { shell.open(url); return; }
    if (/\/documenten\//.test(url)) { window.open(url, '_blank', 'noopener'); return; }
    window.adonisLeaving = false; location.assign(url);
  }
  log.addEventListener('click', (e) => {
    const a = e.target.closest('[data-hc-go]');
    if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); go(a.getAttribute('href')); return; }
    const c = e.target.closest('[data-hc-ask]');
    if (c) ask(c.dataset.hcAsk);
  });

  const post = async (url, body) => {
    const res = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf, Accept: 'application/json' }, body: JSON.stringify(body) });
    let r;
    try { r = await res.json(); } catch { throw new Error(res.status === 401 || res.redirected ? 'U bent uitgelogd. Log opnieuw in.' : 'Dit lukte niet (de server gaf een fout).'); }
    if (!res.ok) throw new Error(r.error || 'Dit lukte niet.');
    return r;
  };

  // Eén keer per tabblad: "U staat op het punt dit naar Claude te sturen."
  function confirmClaude(effort) {
    return new Promise((resolve) => {
      const box = document.createElement('div');
      box.className = 'hc-msg hc-bot hc-confirm';
      box.innerHTML = `<p><b>U staat op het punt dit naar Claude te sturen.</b></p>
        <p class="muted small">Opzoeken (kenteken, nummer, naam) gaat zonder Claude. ${effort ? `Inspanning: ${esc(effort)} (Systeem → Claude).` : ''}</p>
        <div class="hc-confirm-btns"><button type="button" class="btn btn-small" data-no>Annuleren</button><button type="button" class="btn btn-primary btn-small" data-yes>Versturen</button></div>`;
      log.append(box); log.scrollTop = log.scrollHeight;
      box.querySelector('[data-yes]').focus();
      box.addEventListener('click', (e) => {
        const yes = e.target.closest('[data-yes]'); const no = e.target.closest('[data-no]');
        if (!yes && !no) return;
        box.remove(); if (yes) ss.set(OK_KEY, '1'); resolve(!!yes);
      });
    });
  }

  let busy = false;
  async function ask(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    busy = true; send.disabled = true;
    const history = state.msgs.filter((m) => !m.error).map((m) => ({ role: m.role, text: m.text }));
    state.msgs.push({ role: 'user', text }); save(); render();
    input.value = ''; autosize();
    const dots = document.createElement('div');
    dots.className = 'hc-msg hc-bot hc-typing'; dots.innerHTML = '<i></i><i></i><i></i>';
    try {
      let claude = ss.get(OK_KEY) === '1';
      if (!claude) {
        const s = await post('/hulp/chat/snel', { text });
        if (!s.quick && s.canClaude) {
          claude = await confirmClaude(s.effort);
          if (!claude) { state.msgs.push({ role: 'assistant', text: 'Niet verstuurd.', error: true }); return; }
        }
      }
      log.append(dots); log.scrollTop = log.scrollHeight;
      const r = await post('/hulp/chat', { text, history, path: location.pathname, claude });
      state.msgs.push({ role: 'assistant', text: r.reply, items: r.items || [], via: r.via });
      if (r.navigate) { save(); render(); setTimeout(() => go(r.navigate), 650); }
    } catch (e) {
      state.msgs.push({ role: 'assistant', text: e.message, error: true });
    } finally {
      dots.remove(); busy = false; send.disabled = false; save(); render();
      if (!narrow()) input.focus();
    }
  }

  function autosize() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; }
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  fab.addEventListener('click', () => setOpen(panel.hidden));
  root.querySelector('[data-hc-close]').addEventListener('click', () => { setOpen(false); fab.focus(); });
  root.querySelector('[data-hc-new]').addEventListener('click', () => { state.msgs = []; save(); render(); input.focus(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden && root.contains(document.activeElement)) { setOpen(false); fab.focus(); } });
  if (state.open && !narrow()) setOpen(true, false);
})();
