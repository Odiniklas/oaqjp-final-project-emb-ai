/* Lebenshub – Ausbaustufe 19: Rituale & Automatik.
   1 Morgen-Start in 60 Sekunden (geführt) · 2 Abend-Abschluss (geführt) · 3 Wochen-Review in 6 Schritten · 4 Routinen-Quote (4 Wochen) mit Vorschlag
   5 Wiedervorlage „wartet auf …“ nach 7 Tagen · 6 Automatik: niedrige Energie → Fokus-Modus · 7 Automatik: Wochenende → Arbeitskarten ruhen
   8 Automatik: nach 21 Uhr → Abendmodus · 9 Routine-Retter am Abend · 10 Automatik-Protokoll
   Daten: S.ritual = {<Datum>: {m:[i], e:[i]}}, S.wrev = {<Woche>: [i]}, S.settings.auto = {energy, weekend, evening}, S.autoLog = [{at, what}] */
'use strict';
function b19R(t) { const R = S.ritual = S.ritual || {}; Object.keys(R).sort().slice(0, -14).forEach(k => delete R[k]); R[t] = R[t] || { m: [], e: [] }; return R[t]; }
function b19Log(what) { const L = S.autoLog = S.autoLog || []; if (L.length && L[L.length - 1].what === what && L[L.length - 1].at.slice(0, 10) === H.today()) return; L.push({ at: new Date().toISOString(), what }); S.autoLog = L.slice(-30); }
/* ---------- 1 Morgen ---------- */
function b19MorningSteps() {
  const t = H.today(), en = (S.energy || {})[t], tm = S.tomorrow && S.tomorrow.d === t && S.tomorrow.ids.length, pr = bxPrio().ids.length;
  return [['Energie eintragen', !!en, 'b9En'], ['Termine heute ansehen', null, 'cal'], [tm ? 'Deine 3 für heute ansehen' : 'Die 3 wichtigsten Dinge heute wählen', !!tm, 'n'], ['Ein Glas Wasser', ((hl().days || {})[t] || {}).water > 0, 'water'], ['Ersten Fokusblock starten', null, 'focus']].map((s, i) => ({ i, n: s[0], auto: s[1], k: s[2] }));
}
function morningCard() {
  const hr = new Date().getHours(); if (hr < 5 || hr >= 11) return '';
  const R = b19R(H.today()), St = b19MorningSteps(), done = St.filter(s => s.auto || R.m.includes(s.i)).length; if (done >= St.length) return '';
  return `<section class="card wide b19-ritual"><h2>☀️ Startklar<small>${done}/${St.length}</small></h2><div class="b19-steps">${St.map(s => { const ok = s.auto || R.m.includes(s.i); return `<button class="b19-step ${ok ? 'ok' : ''}" data-act="b19M" data-v="${s.i}" data-k="${s.k}">${ok ? '✓' : s.i + 1} ${esc(s.n)}</button>`; }).join('')}</div></section>`;
}
/* ---------- 2 Abend ---------- */
const B19_EVE = [['Tagesbilanz ansehen', 'bal'], ['Morgen vorbereiten (3 wählen)', 'tm'], ['Einen Erfolg notieren', 'win'], ['Einkaufsliste prüfen', 'shop'], ['Bettzeit im Blick', 'bed']];
function eveningCard() {
  const hr = new Date().getHours(); if (hr < 19) return '';
  const t = H.today(), R = b19R(t), tmOk = S.tomorrow && S.tomorrow.d === H.add(t, 1) && S.tomorrow.ids.length, winOk = (S.wins || []).some(w => w.d === t);
  const St = B19_EVE.map(([n, k], i) => ({ i, n, k, auto: k === 'tm' ? !!tmOk : k === 'win' ? winOk : null })), done = St.filter(s => s.auto || R.e.includes(s.i)).length;
  if (done >= St.length) return '';
  return `<section class="card wide b19-ritual"><h2>🌙 Feierabend<small>${done}/${St.length}</small></h2><div class="b19-steps">${St.map(s => { const ok = s.auto || R.e.includes(s.i); return `<button class="b19-step ${ok ? 'ok' : ''}" data-act="b19E" data-v="${s.i}" data-k="${s.k}">${ok ? '✓' : s.i + 1} ${esc(s.n)}</button>`; }).join('')}</div></section>`;
}
/* ---------- 3 Wochen-Review ---------- */
const B19_WREV = [['Posteingang & Notizen leeren', 'chat'], ['Letzte Woche: Erledigtes und Erfolge ansehen', 'routines'], ['Kalender der nächsten Woche prüfen', 'cal'], ['3 Prioritäten für die Woche setzen', 'today'], ['Ausgaben & Kontostände kurz checken', 'money'], ['Training & Schlaf der Woche ansehen', 'health']];
function weekReviewCard() {
  const d = new Date().getDay(); if (!(d === 0 || (d === 6 && new Date().getHours() >= 16) || (d === 1 && new Date().getHours() < 12))) return '';
  const wk = bxWeekKey(H.today()), W = (S.wrev = S.wrev || {})[wk] || [], n = W.length; if (n >= B19_WREV.length) return '';
  return `<section class="card wide b19-wrev"><h2>Wochen-Review<small>${n}/6 · 20 Minuten</small></h2>${B19_WREV.map(([x, tab], i) => `<div class="row"><label class="b8-chk" style="flex:1"><input type="checkbox" data-act="b19W" data-v="${i}" ${W.includes(i) ? 'checked' : ''}> ${esc(x)}</label><button class="chip d" data-act="tab" data-v="${tab}">öffnen</button></div>`).join('')}</section>`;
}
/* ---------- 4 Routinen-Quote ---------- */
function b19Rate(r) { const t = H.today(); let occ = 0, done = 0; const hs = new Set(r.hist || []); for (let i = 1; i <= 28; i++) { const d = H.add(t, -i); if (r.start && d < r.start) break; if (H.isOcc(r, d)) { occ++; if (hs.has(d)) done++; } } return occ >= 3 ? { occ, done, q: done / occ } : null; }
function rateCard() {
  const L = (S.routines || []).filter(r => !r.claude).map(r => ({ r, x: b19Rate(r) })).filter(o => o.x).sort((a, b) => a.x.q - b.x.q);
  if (L.length < 2) return '';
  const weak = L.filter(o => o.x.q < 0.5);
  return `<section class="card b19-rate"><h2>Routinen · 4 Wochen<small>${weak.length} unter 50 %</small></h2>${L.slice(0, 8).map(o => `<div class="kv ${o.x.q < 0.5 ? 'warn' : o.x.q >= 0.8 ? 'ok' : ''}"><span>${esc(o.r.n)}</span><span>${o.x.done}/${o.x.occ} · ${Math.round(o.x.q * 100)} %</span></div>`).join('')}
    ${weak.length ? `<div class="hint">Was dauerhaft unter 50 % liegt, ist zu ehrgeizig: Rhythmus halbieren oder streichen – ein machbares Ritual schlägt ein perfektes, das nie stattfindet.</div><div class="btns">${weak.slice(0, 2).map(o => `<button class="btn ghost" data-act="b19Half" data-id="${o.r.id}">„${esc(o.r.n.slice(0, 24))}“ seltener</button>`).join('')}</div>` : ''}</section>`;
}
/* ---------- 5 Wiedervorlage ---------- */
function b19Waiting() { const t = H.today(), c = bxList('n'); return (S.lists.n || []).filter(it => !isDone(c, it) && /wart(e|en) auf|warte|wartet|nachfragen bei|rückmeldung von/i.test(it.n + ' ' + (it.t || ''))).map(it => { it.wf = it.wf || t; return { it, age: bxDays(it.wf, t) }; }).filter(x => x.age >= 7); }
function waitCard() {
  const L = b19Waiting(); if (!L.length) return '';
  return `<section class="card b19-wait"><h2>Wartet seit über einer Woche<small>${L.length}</small></h2>${L.slice(0, 4).map(x => `<div class="row"><div class="t">${esc(x.it.n)}<small>seit ${x.age} Tagen</small></div><button class="chip" data-act="b19Nudge" data-id="${x.it.id}">nachhaken</button></div>`).join('')}</section>`;
}
/* ---------- 6–8 Automatik ---------- */
function b19Auto() { S.settings.auto = Object.assign({ energy: true, weekend: false, evening: false }, S.settings.auto || {}); return S.settings.auto; }
const B19_WORK = ['pipelineCard', 'followCard', 'deadlineCard', 'directCard', 'coverCard', 'debriefCard', 'interviewCard', 'gateCard', 'msCard', 'discCard', 'hypCard'];
const B19_EVE_KEEP = ['eveningCard', 'tomorrowCard', 'dayBalanceCard', 'bedCard', 'journalCard', 'winsNudgeCard', 'rescueCard', 'focusModeCard', 'newsCard', 'privacyCard', 'blocksCard'];
function b19Apply() {
  const A = b19Auto(), t = H.today(), d = new Date().getDay(), hr = new Date().getHours(), en = (S.energy || {})[t];
  if (A.energy && en && en <= 2 && !S.settings.focusMode && S.settings.autoFocusDay !== t) { S.settings.focusMode = true; S.settings.autoFocusDay = t; b19Log('Energie ' + en + '/5 → Fokus-Modus eingeschaltet'); }
  return { weekend: A.weekend && (d === 0 || d === 6), evening: A.evening && hr >= 21 };
}
if (typeof hubCards === 'function') {
  const o = hubCards;
  hubCards = function (tab) {
    if (tab !== 'today' && tab !== 'todayTop') return o(tab);
    const st = b19Apply(); if (!st.weekend && !st.evening) return o(tab);
    const hid = S.settings.hideCards || [], extra = st.evening ? (HUB_CARDS[tab] || []).map(f => f.name).filter(n => !B19_EVE_KEEP.includes(n)) : B19_WORK;
    S.settings.hideCards = hid.concat(extra.filter(n => !hid.includes(n)));
    try { return o(tab); } finally { S.settings.hideCards = hid; }
  };
}
function b19AutoCard() {
  const A = b19Auto(), L = (S.autoLog || []).slice(-5).reverse();
  return `<section class="card b19-auto"><h2>Automatik</h2>
    ${[['energy', 'Energie ≤ 2 → Fokus-Modus einschalten'], ['weekend', 'Wochenende → Arbeits- und Gründungskarten ruhen'], ['evening', 'Ab 21 Uhr → nur Abendkarten']].map(([k, l]) => `<label class="b8-chk"><input type="checkbox" data-act="b19Auto" data-v="${k}" ${A[k] ? 'checked' : ''}> ${l}</label>`).join('')}
    ${L.length ? `<div class="hint">Zuletzt: ${L.map(x => H.fd(x.at.slice(0, 10)) + ' ' + esc(x.what)).join(' · ')}</div>` : ''}</section>`;
}
/* ---------- 9 Routine-Retter ---------- */
function rescueCard() {
  const hr = new Date().getHours(); if (hr < 18) return '';
  const t = H.today(), L = (S.routines || []).filter(r => !r.claude && H.isOcc(r, t) && r.last !== t && H.state(r, t).due).slice(0, 3); if (!L.length) return '';
  return `<section class="card b19-rescue"><h2>Heute noch offen<small>${hubN(L.length, 'Routine', 'Routinen')}</small></h2>${L.map(r => `<div class="row"><div class="t">${esc(r.n)}</div><button class="chip" data-act="rdone" data-id="${r.id}">✓ erledigt</button></div>`).join('')}<div class="hint">Auch eine Mini-Version zählt (2 Minuten statt 20).</div></section>`;
}
function b19Act(act, b) {
  const v = b && b.dataset.v, k = b && b.dataset.k, t = H.today();
  switch (act) {
    case 'b19M': { const R = b19R(t), i = +v; if (!R.m.includes(i)) R.m.push(i); save(); if (k === 'cal') { TAB = 'cal'; render(); } else if (k === 'focus' && typeof b2Tick === 'function') { const f = document.querySelector('[data-act=b2Focus]'); if (f) f.click(); } else if (k === 'water') { const d = b14D(t); d.water = (d.water || 0) + 1; save('💧 +1'); } return true; }
    case 'b19E': { const R = b19R(t), i = +v; if (!R.e.includes(i)) R.e.push(i); save(); if (k === 'shop') { TAB = 'life'; render(); } return true; }
    case 'b19W': { const wk = bxWeekKey(t), W = S.wrev[wk] = S.wrev[wk] || [], i = +v; S.wrev[wk] = W.includes(i) ? W.filter(x => x !== i) : W.concat(i); save(S.wrev[wk].length === 6 ? 'Wochen-Review fertig – gute Woche!' : ''); return true; }
    case 'b19Half': { const r = S.routines.find(x => x.id === b.dataset.id); if (r) { if (r.freq === 'daily') { r.freq = 'weekly'; r.every = 1; r.wd = new Date().getDay(); } else r.every = Math.min(52, (+r.every || 1) * 2); save('„' + r.n + '“ jetzt seltener'); } return true; }
    case 'b19Nudge': { const it = (S.lists.n || []).find(x => x.id === b.dataset.id); if (it) { it.wf = t; it.d = t; save('Für heute zum Nachhaken eingeplant'); } return true; }
    case 'b19Auto': { const A = b19Auto(); A[v] = !A[v]; b19Log((A[v] ? 'an: ' : 'aus: ') + v); save(); return true; }
  }
  return false;
}
HUB_CARDS.todayTop.unshift(morningCard, eveningCard);
HUB_CARDS.today.push(weekReviewCard, waitCard, rescueCard);
HUB_CARDS.routines = (HUB_CARDS.routines || []).concat([rateCard, b19AutoCard]);
HUB_CARDS.settings.push(b19AutoCard);
HUB_ACTS.push(b19Act);
if (typeof B9_FOCUS_KEEP !== 'undefined') B9_FOCUS_KEEP.push('morningCard', 'eveningCard', 'rescueCard');
B3_CARDS.push(['morningCard', 'Startklar (Morgen)'], ['eveningCard', 'Feierabend (Abend)'], ['weekReviewCard', 'Wochen-Review'], ['rateCard', 'Routinen-Quote'], ['waitCard', 'Wiedervorlage'], ['rescueCard', 'Routine-Retter'], ['b19AutoCard', 'Automatik']);
