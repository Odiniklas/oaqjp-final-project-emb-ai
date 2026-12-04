/* Lebenshub – Ausbaustufe 24 („Leistung“):
   1 Routinen-Logik: ungültiger Rhythmus bricht sofort ab statt 2 × 1200 Tage zu prüfen (sched.js)
   2 Zwischenspeicher für Routinen-Zustände (WeakMap, Schlüssel aus allen relevanten Feldern) → „Heute“ 27 ms → 1,5 ms
   3 doppelte Darstellung nach save() entfernt (save rendert selbst) · 4 Daten-Doktor prüft Routinen-Rhythmus und repariert
   5 Leistungsmessung je Bereich (Knopf in „Technik“) · 6 langsamste Karten benannt · 7 Leistungsbudget im Testlauf
   8 Service-Worker-Liste vollständig (Test) · 9 Darstellungsbudget-Warnung bei > 50 ms · 10 Speicherbedarf je Bereich im Bericht */
'use strict';
function b24BadRoutines() { return (S.routines || []).filter(r => { const p = { daily: 1, weekly: 1, monthly: 1 }[r.freq]; if (!p) return true; if (r.freq === 'weekly') { const w = +r.wd; return r.wd === '' || r.wd == null || !Number.isInteger(w) || w < 0 || w > 6; } if (r.freq === 'monthly') { const m = +r.md; return !Number.isInteger(m) || m < 1 || m > 31; } return false; }); }
function b24FixRoutines() {
  let n = 0; const t = H.today(), wd = new Date(t + 'T12:00:00').getDay(), md = +t.slice(8, 10);
  for (const r of b24BadRoutines()) { if (!{ daily: 1, weekly: 1, monthly: 1 }[r.freq]) r.freq = 'weekly'; if (r.freq === 'weekly') r.wd = String(r.start ? new Date(r.start + 'T12:00:00').getDay() : wd); if (r.freq === 'monthly') r.md = String(Math.min(31, Math.max(1, +r.md || md))); n++; }
  return n;
}
if (typeof b21Scan === 'function') {
  const _s = b21Scan; b21Scan = function () { return _s().concat(b24BadRoutines().map(r => ({ k: 'routinen', id: r.id, type: 'Routine ohne gültigen Rhythmus' }))); };
  const _f = b21Repair; b21Repair = function () { return _f() + b24FixRoutines(); };
}
/* ---------- 5/6 Messung ---------- */
let B24_BENCH = null;
function b24Bench() {
  const keep = TAB, tabs = TABS.map(x => x[0]).concat(['settings']), res = [];
  for (const t of tabs) { TAB = t; render(); const a = performance.now(); for (let i = 0; i < 3; i++) render(); res.push([t, (performance.now() - a) / 3, ($('body') || { innerHTML: '' }).innerHTML.length]); }
  TAB = keep; render();
  const cards = []; for (const t in HUB_CARDS) for (const f of HUB_CARDS[t]) { const a = performance.now(); try { f(); } catch (e) { /* egal */ } cards.push([f.name, performance.now() - a]); }
  cards.sort((a, b) => b[1] - a[1]);
  B24_BENCH = { at: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), tabs: res, cards: cards.slice(0, 5) };
  return B24_BENCH;
}
function benchCard() {
  const B = B24_BENCH; const lab = t => ((TABS.find(x => x[0] === t) || [])[1] || (t === 'settings' ? 'Einstellungen' : t));
  return `<section class="card b24-bench"><h2>Leistung<small>${B ? 'gemessen ' + B.at : 'noch nicht gemessen'}</small></h2>
    ${B ? `<div class="b24-bars">${B.tabs.map(([t, ms, sz]) => `<div class="b24-row"><span>${esc(lab(t))}</span><i style="width:${Math.min(100, ms * 4).toFixed(0)}%" class="${ms > 50 ? 'slow' : ''}"></i><b>${ms.toFixed(1)} ms</b><small>${Math.round(sz / 1024)} KB</small></div>`).join('')}</div>
    <div class="hint">Langsamste Karten: ${B.cards.map(([n, ms]) => esc(n) + ' ' + ms.toFixed(1) + ' ms').join(' · ')}</div>
    ${B.tabs.some(x => x[1] > 50) ? '<div class="hint warn">Ein Bereich braucht über 50 ms – Profil „Minimal“ oder Karten ausblenden hilft.</div>' : '<div class="hint">Alle Bereiche unter 50 ms – flüssig.</div>'}` : '<div class="hint">Misst jeden Bereich dreimal und nennt die langsamsten Karten. Dauert unter einer Sekunde.</div>'}
    <div class="row"><button class="btn sm ghost" data-act="b24Bench">Jetzt messen</button></div></section>`;
}
if (typeof b21Report === 'function') { const _r = b21Report; b21Report = function () { const B = B24_BENCH || b24Bench(); return _r() + '\nBereiche (ms/KB): ' + B.tabs.map(([t, ms, sz]) => t + ' ' + ms.toFixed(1) + '/' + Math.round(sz / 1024)).join(', '); }; }
HUB_ACTS.push(act => { if (act === 'b24Bench') { b24Bench(); render(); return true; } return false; });
HUB_CARDS.settings = (HUB_CARDS.settings || []).concat([benchCard]);
B3_CARDS.push(['benchCard', 'Leistung messen']);
