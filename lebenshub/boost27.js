/* Lebenshub – Ausbaustufe 27 („Navigation“):
   1 Deep-Links: #t-finanzbereich öffnet direkt den Bereich (#odi bleibt für Sprache reserviert)
   2 Zurück-Taste des Browsers/Telefons wechselt in den vorigen Bereich · 3 Scroll-Position je Bereich beim Zurück wiederhergestellt
   4 Badges an Bereichen: Termine heute, fällige Bewerbungs-Nachfassungen, Fristen in Finanzen/Gesundheit
   5 Befehlspalette (Strg/⌘+K): Bereiche und Karten tippen, Enter springt hin · 6 Sprung zur Karte mit Hervorhebung
   7 Alt+1…9 wechselt Bereiche · 8 Wischen links/rechts wechselt Bereiche (Telefon) · 9 Fokus nach Bereichswechsel per Tastatur auf Inhalt · 10 Tests */
'use strict';
const B27_Y = {};
let B27_PREV = null, B27_POP = false;
function b27Tabs() { return TABS.map(t => t[0]).concat(['settings']); }
function b27Hash(t) { return '#t-' + t; }
function b27FromHash() { const m = location.hash.match(/^#t-([a-z]+)/); return m && b27Tabs().includes(m[1]) ? m[1] : null; }
function b27Go(t, opts) {
  if (!b27Tabs().includes(t)) return false;
  if (TAB !== t) B27_Y[TAB] = scrollY;
  TAB = t; try { sessionStorage.setItem(K + '-tab', t); } catch (e) { /* egal */ }
  render();
  if (opts && opts.restore) scrollTo(0, B27_Y[t] || 0); else scrollTo(0, 0);
  if (opts && opts.focus) { const m = $('body'); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); } }
  return true;
}
/* ---------- 4 Badges ---------- */
function b27Badges() {
  const t = H.today(), in14 = H.add(t, 14), in7 = H.add(t, 7), L = k => (S.lists[k] || []).filter(x => x && !(x.done && x.done !== 'alt'));
  const open = (k, it) => { const c = bxList(k); return !(c && typeof isDone === 'function' && isDone(c, it)); };
  return {
    cal: L('t').filter(x => x.d === t).length,
    work: L('b').filter(x => x.d && x.d <= t && open('b', x)).length,
    money: L('z').filter(x => x.d && x.d >= t && x.d <= in14).length,
    health: L('h').filter(x => x.d && x.d >= t && x.d <= in7 && open('h', x)).length
  };
}
function b27Paint() {
  const nav = $('nav'); if (!nav) return; let B; try { B = b27Badges(); } catch (e) { return; }
  for (const [k, n] of Object.entries(B)) { const b = nav.querySelector(`button[data-v="${k}"]`); if (!b || !n || b.querySelector('.badge')) continue; const s = document.createElement('span'); s.className = 'badge b27-b'; s.textContent = n > 9 ? '9+' : n; s.setAttribute('aria-label', n + ' offen'); b.appendChild(s); }
}
/* ---------- 5/6 Befehlspalette ---------- */
function b27Items() {
  const tabs = TABS.map(([id, l]) => ({ k: 'tab', id, l: String(l), sub: 'Bereich' })).concat([{ k: 'tab', id: 'settings', l: 'Einstellungen', sub: 'Bereich' }]);
  const tn = t => (TABS.find(x => x[0] === t) || [, t === 'settings' ? 'Einstellungen' : t])[1];
  const cards = (typeof B3_CARDS !== 'undefined' ? B3_CARDS : []).map(([fn, l]) => { const t = typeof b20TabOf === 'function' ? b20TabOf(fn) : 'today'; return { k: 'card', id: fn, tab: t, l, sub: 'Karte · ' + tn(t) }; });
  return tabs.concat(cards);
}
function b27Match(q) {
  q = q.trim().toLowerCase(); const all = b27Items(); if (!q) return all.slice(0, 8);
  const sc = it => { const l = it.l.toLowerCase(); if (l.startsWith(q)) return 3; if (l.includes(q)) return 2; let i = 0; for (const ch of l) if (ch === q[i]) i++; return i === q.length ? 1 : 0; };
  return all.map(it => [sc(it), it]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || (a[1].k === 'tab' ? -1 : 1)).slice(0, 8).map(x => x[1]);
}
let B27_SEL = 0;
function b27Open() {
  let d = $('b27Pal'); if (!d) { d = document.createElement('dialog'); d.id = 'b27Pal'; d.className = 'b27-pal'; d.setAttribute('aria-label', 'Befehlspalette'); document.body.appendChild(d); }
  d.innerHTML = '<input id="b27Q" type="search" placeholder="Bereich oder Karte … (Enter öffnet)" aria-label="Suchen" autocomplete="off"><ul id="b27L" role="listbox"></ul><div class="hint">↑↓ wählen · Enter öffnen · Esc schließen</div>';
  B27_SEL = 0; b27List(''); if (!d.open) d.showModal(); const q = $('b27Q'); q.focus();
  q.addEventListener('input', () => { B27_SEL = 0; b27List(q.value); });
  q.addEventListener('keydown', e => { const n = $('b27L').children.length; if (e.key === 'ArrowDown') { e.preventDefault(); B27_SEL = Math.min(n - 1, B27_SEL + 1); b27List(q.value); } else if (e.key === 'ArrowUp') { e.preventDefault(); B27_SEL = Math.max(0, B27_SEL - 1); b27List(q.value); } else if (e.key === 'Enter') { e.preventDefault(); const it = b27Match(q.value)[B27_SEL]; if (it) b27Pick(it); } });
  d.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) b27Pick(b27Match($('b27Q').value)[+li.dataset.i]); else if (e.target === d) d.close(); });
}
function b27List(q) { const L = $('b27L'); if (!L) return; L.innerHTML = b27Match(q).map((it, i) => `<li data-i="${i}" role="option" aria-selected="${i === B27_SEL}" class="${i === B27_SEL ? 'on' : ''}"><b>${esc(it.l)}</b><small>${esc(it.sub)}</small></li>`).join('') || '<li class="empty">Nichts gefunden</li>'; }
function b27Pick(it) {
  const d = $('b27Pal'); if (d && d.open) d.close();
  if (it.k === 'tab') return b27Go(it.id, { focus: true });
  const hid = S.settings.hideCards || []; if (hid.includes(it.id)) { S.settings.hideCards = hid.filter(x => x !== it.id); save(); }
  b27Go(it.tab);
  setTimeout(() => { let c = document.querySelector(`[data-card="${it.id}"]`); if (c) { const det = c.closest('details'); if (det) det.open = true; c.scrollIntoView({ block: 'start', behavior: 'smooth' }); c.classList.add('b27-flash'); setTimeout(() => c.classList.remove('b27-flash'), 1600); } }, 30);
}
/* ---------- Tasten, Wischen, Verlauf ---------- */
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); b27Open(); return; }
  if (e.altKey && /^[1-9]$/.test(e.key)) { const t = TABS[+e.key - 1]; if (t) { e.preventDefault(); b27Go(t[0], { focus: true }); } }
});
let B27_TX = null;
document.addEventListener('touchstart', e => { const t = e.touches[0]; B27_TX = e.touches.length === 1 && !e.target.closest('input,textarea,select,[style*="overflow-x"],.b16-grid,svg,dialog') ? { x: t.clientX, y: t.clientY, at: Date.now() } : null; }, { passive: true });
document.addEventListener('touchend', e => {
  if (!B27_TX || S.settings.swipe === false) return; const t = e.changedTouches[0], dx = t.clientX - B27_TX.x, dy = t.clientY - B27_TX.y, dt = Date.now() - B27_TX.at; B27_TX = null;
  if (Math.abs(dx) < 90 || Math.abs(dy) > 40 || dt > 600) return;
  const T = TABS.map(x => x[0]), i = T.indexOf(TAB); if (i < 0) return; const j = i + (dx < 0 ? 1 : -1); if (j >= 0 && j < T.length) b27Go(T[j]);
}, { passive: true });
window.addEventListener('popstate', () => { const t = b27FromHash() || 'today'; if (t !== TAB) { B27_POP = true; b27Go(t, { restore: true }); B27_POP = false; } });
window.addEventListener('hashchange', () => { const t = b27FromHash(); if (t && t !== TAB) b27Go(t); });
document.addEventListener('DOMContentLoaded', () => {
  const t0 = b27FromHash(); if (t0 && t0 !== TAB) { TAB = t0; try { render(); } catch (e) { /* egal */ } }
  B27_PREV = TAB; if (location.hash !== '#odi') try { history.replaceState(null, '', b27Hash(TAB)); } catch (e) { /* egal */ }
  if (typeof render === 'function') {
    const _r = render;
    render = function () {
      const x = _r.apply(this, arguments);
      try {
        b27Paint();
        if (TAB !== B27_PREV) {
          if (location.hash !== '#odi') { const h = b27Hash(TAB); if (B27_PREV == null || B27_POP) history.replaceState(null, '', h); else if (location.hash !== h) history.pushState(null, '', h); }
          B27_PREV = TAB;
        }
      } catch (e) { /* egal */ }
      return x;
    };
  }
});
function navCard27() { return `<section class="card b27-nav"><h2>Navigation<small>Strg/⌘+K</small></h2><div class="hint">Befehlspalette: Strg/⌘+K · Bereiche: Alt+1…9 · Wischen links/rechts auf dem Telefon · Links zu Bereichen teilen: <code>${esc(location.pathname.split('/').pop() || '')}#t-money</code></div><label class="f"><span>Wischen zum Bereichswechsel</span><select data-act="b27Swipe"><option value="1" ${S.settings.swipe !== false ? 'selected' : ''}>an</option><option value="0" ${S.settings.swipe === false ? 'selected' : ''}>aus</option></select></label><div class="row"><button class="btn sm ghost" data-act="b27Pal">Palette öffnen</button></div></section>`; }
HUB_ACTS.push((act, b) => { if (act === 'b27Pal') { b27Open(); return true; } return false; });
document.addEventListener('change', e => { if (e.target && e.target.dataset && e.target.dataset.act === 'b27Swipe') { S.settings.swipe = e.target.value === '1'; save('Wischen ' + (S.settings.swipe ? 'an' : 'aus')); } });
HUB_CARDS.settings = (HUB_CARDS.settings || []).concat([navCard27]);
B3_CARDS.push(['navCard27', 'Navigation & Tastenkürzel']);
