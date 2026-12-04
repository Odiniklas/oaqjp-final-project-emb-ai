/* Lebenshub – Ausbaustufe 9: Bedienung & Alltag.
   1 Rückgängig (5 Schritte, Strg+Z) · 2 Tastenkürzel („/“ Frage, „?“ Hilfe) · 3 Morgen vorbereiten (abends 3 wählen, morgens anzeigen)
   4 Karteikarten nach Leitner (selbst geschrieben, ohne KI) · 5 Erledigt-Kalender (12 Wochen) · 6 Energie-Check-in
   7 Wiederentdecken (ein alter Eintrag pro Tag) · 8 Tagesbilanz am Abend · 9 Fokus-Modus · 10 Monatsrückblick (Tag 1–3)
   Daten: S.tomorrow = {d, ids}, S.cards = [{id,q,a,box,due}], S.energy = {<Datum>: 1–5}, S.settings.focusMode */
'use strict';
/* ---------- 1 Rückgängig ---------- */
const B9_UNDO = []; let b9Last = null, b9Restoring = false;
function b9Snap() { return JSON.stringify({ lists: S.lists, archive: S.archive || [], prio: S.prio || null, tomorrow: S.tomorrow || null }); }
function b9Undo() {
  const prev = B9_UNDO.pop(); if (!prev) { toast('Nichts zum Rückgängigmachen'); return false; }
  const o = JSON.parse(prev); S.lists = o.lists; S.archive = o.archive; if (o.prio) S.prio = o.prio; S.tomorrow = o.tomorrow || undefined;
  b9Restoring = true; try { save('Rückgängig gemacht'); } finally { b9Restoring = false; } return true;
}
document.addEventListener('DOMContentLoaded', () => {
  if (typeof save !== 'function') return;
  const orig = save;
  save = function (msg) {
    try { const now = b9Snap(); if (!b9Restoring && b9Last && b9Last !== now) { B9_UNDO.push(b9Last); if (B9_UNDO.length > 5) B9_UNDO.shift(); } b9Last = now; } catch (e) { /* egal */ }
    return orig.apply(this, arguments);
  };
  setTimeout(() => { try { b9Last = b9Snap(); } catch (e) { /* egal */ } }, 1500);
});
/* ---------- 2 Tastenkürzel ---------- */
document.addEventListener('keydown', e => {
  const tg = e.target, typing = tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable);
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'z' && !typing) { e.preventDefault(); b9Undo(); return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '/') { const i = document.getElementById('askIn'); if (i) { e.preventDefault(); i.focus(); } }
  else if (e.key === '?') toast('Kürzel: / Frage an Odi · Strg+Z rückgängig · Esc schließen');
});
/* ---------- 3 Morgen vorbereiten ---------- */
function b9Open() { const c = bxList('n'); return (S.lists.n || []).filter(it => !isDone(c, it)); }
function tomorrowCard() {
  const hr = new Date().getHours(), t = H.today(), T = S.tomorrow || {};
  if (T.d === t && (T.ids || []).length) {
    const L = T.ids.map(id => (S.lists.n || []).find(x => x.id === id)).filter(Boolean), c = bxList('n');
    if (!L.length) return '';
    return `<section class="card wide b9-tm"><h2>Deine 3 für heute<small>gestern Abend gewählt</small></h2>${L.map(it => `<div class="row ${isDone(c, it) ? 'done' : ''}"><div class="t">${esc(it.n)}</div>${isDone(c, it) ? '<span class="chip on">✓</span>' : `<button class="chip" data-act="bxDone" data-id="${it.id}">Erledigt</button>`}</div>`).join('')}</section>`;
  }
  if (hr < 17) return '';
  const tm = H.add(t, 1), sel = T.d === tm ? T.ids : [], O = b9Open().slice(0, 12);
  if (!O.length) return '';
  return `<section class="card wide b9-tm"><h2>Morgen vorbereiten<small>${sel.length} von 3</small></h2><div class="hint">Wähle heute Abend die 3 Dinge für morgen – dann startest du ohne Nachdenken.</div>
    <div class="b3-toggles">${O.map(it => `<button class="chip ${sel.includes(it.id) ? 'on' : ''}" data-act="b9Tm" data-id="${it.id}">${esc(it.n.slice(0, 40))}</button>`).join('')}</div></section>`;
}
/* ---------- 4 Karteikarten (Leitner) ---------- */
const B9_BOX = [0, 1, 3, 7, 16, 35];
function b9Cards() { if (!Array.isArray(S.cards)) S.cards = []; return S.cards; }
function b9Due() { const t = H.today(); return b9Cards().filter(c => !c.due || c.due <= t); }
let b9Show = false;
function flashCard() {
  const C0 = b9Cards(), D = b9Due(), c = D[0];
  return `<section class="card b9-fc"><h2>Karteikarten<small>${D.length} fällig · ${C0.length} gesamt</small></h2>
    ${c ? `<div class="b9-q">${esc(c.q)}</div>${b9Show ? `<div class="b9-a">${esc(c.a)}</div><div class="btns"><button class="btn ghost" data-act="b9Grade" data-id="${c.id}" data-v="0">Nochmal</button><button class="btn" data-act="b9Grade" data-id="${c.id}" data-v="1">Gewusst</button></div>` : '<div class="btns"><button class="btn ghost" data-act="b9Flip">Antwort zeigen</button></div>'}` : `<div class="hint">${C0.length ? 'Heute alles gelernt.' : 'Eigene Karten aus deinen Unterlagen – du schreibst sie selbst, ohne KI.'}</div>`}
    <div class="btns"><button class="btn ghost" data-act="b9Add">+ Karte</button></div></section>`;
}
/* ---------- 5 Erledigt-Kalender ---------- */
function b9DoneByDay() {
  const m = {}; C.forEach(c => (S.lists[c.k] || []).forEach(it => { if (it.done && /^\d{4}-/.test(it.done)) m[it.done] = (m[it.done] || 0) + 1; }));
  (S.archive || []).forEach(a => { const d = a.it && a.it.done; if (d && /^\d{4}-/.test(d)) m[d] = (m[d] || 0) + 1; });
  return m;
}
function heatCard() {
  const m = b9DoneByDay(), t = H.today(), start = H.add(bxWeekKey(t), -77); let tot = 0, cells = '';
  for (let w = 0; w < 12; w++) for (let d = 0; d < 7; d++) { const day = H.add(start, w * 7 + d), v = day > t ? -1 : (m[day] || 0); if (v > 0) tot += v; cells += `<i class="l${v < 0 ? 'x' : Math.min(4, v)}" style="grid-column:${w + 1};grid-row:${d + 1}" title="${H.fd(day)}: ${Math.max(0, v)}"></i>`; }
  if (!tot) return '';
  return `<section class="card b9-heat"><h2>Erledigt · 12 Wochen<small>${tot} Einträge</small></h2><div class="b9-grid" role="img" aria-label="${tot} erledigte Einträge in 12 Wochen">${cells}</div></section>`;
}
/* ---------- 6 Energie-Check-in ---------- */
function b9Energy() { if (!S.energy || typeof S.energy !== 'object') S.energy = {}; return S.energy; }
function energyCard() {
  const t = H.today(), v = b9Energy()[t], hr = new Date().getHours(); if (v || hr < 5 || hr > 13) return '';
  return `<section class="card wide b9-en"><h2>Wie ist deine Energie?<small>1 Tipp</small></h2><div class="b3-toggles">${['😫', '😕', '😐', '🙂', '⚡'].map((e, i) => `<button class="chip" data-act="b9En" data-v="${i + 1}" aria-label="Energie ${i + 1} von 5">${e} ${i + 1}</button>`).join('')}</div></section>`;
}
function b9EnergyWeek() { const E = b9Energy(), t = H.today(), v = []; for (let i = 0; i < 7; i++) { const x = E[H.add(t, -i)]; if (x) v.push(x); } return v.length ? (v.reduce((s, x) => s + x, 0) / v.length).toLocaleString('de-DE', { maximumFractionDigits: 1 }) : null; }
if (typeof b2WeekText === 'function') { const b9WtOrig = b2WeekText; b2WeekText = function () { const e = b9EnergyWeek(), s = b9WtOrig(); return e ? s.replace('\nÜberfällig:', '\nEnergie Ø ' + e + '/5\nÜberfällig:') : s; }; }
/* ---------- 7 Wiederentdecken ---------- */
function rediscoverCard() {
  const O = b9Open().filter(it => !it.d), U = (S.lists.u || []).filter(it => it.s === 2).map(it => Object.assign({ _k: 'u' }, it)), P = O.map(it => Object.assign({ _k: 'n' }, it)).concat(U);
  if (P.length < 5) return '';
  const it = P[parseInt(H.today().replace(/-/g, ''), 10) % P.length];
  return `<section class="card b9-rd"><h2>Wiederentdeckt<small>noch relevant?</small></h2><div class="b9-q">${esc(it.n)}</div>${it.t ? `<div class="hint">${esc(String(it.t).slice(0, 140))}</div>` : ''}
    <div class="btns"><button class="btn ghost" data-act="b9Keep" data-k="${it._k}" data-id="${it.id}">Diese Woche angehen</button><button class="btn ghost" data-act="b9Arch" data-k="${it._k}" data-id="${it.id}">Archivieren</button></div></section>`;
}
/* ---------- 8 Tagesbilanz ---------- */
function dayBalanceCard() {
  const hr = new Date().getHours(); if (hr < 18) return '';
  const t = H.today(), done = b9DoneByDay()[t] || 0, min = (S.hours || {})[t] || 0, tr = typeof hl === 'function' ? ((hl().days[t] || {}).train || 0) : 0;
  if (!done && !min && !tr) return '';
  return `<section class="card b9-bal"><h2>Tagesbilanz<small>${H.fd(t)}</small></h2><div class="kv"><span>erledigt</span><span>${done}</span></div>${min ? `<div class="kv"><span>Gründung</span><span>${min} Min.</span></div>` : ''}${tr ? `<div class="kv"><span>Training</span><span>${tr} Min.</span></div>` : ''}<div class="hint">${done >= 3 ? 'Starker Tag. Jetzt abschalten.' : 'Jeder Schritt zählt. Morgen geht weiter.'}</div></section>`;
}
/* ---------- 9 Fokus-Modus ---------- */
const B9_FOCUS_KEEP = ['prioStrip', 'tomorrowCard', 'energyCard', 'planCard', 'focusCard', 'odiChipsCard', 'focusModeCard'];
function focusModeCard() {
  const on = !!S.settings.focusMode;
  return `<section class="card wide b9-fm"><div class="b3-toggles"><button class="chip ${on ? 'on' : ''}" data-act="b9Focus" aria-pressed="${on}">${on ? '🔕 Fokus-Modus an – nur das Wichtigste' : '🔔 Fokus-Modus'}</button></div></section>`;
}
if (typeof hubCards === 'function') {
  const b9HcOrig = hubCards;
  hubCards = function (tab) {
    if (!(S.settings && S.settings.focusMode) || (tab !== 'today' && tab !== 'todayTop')) return b9HcOrig(tab);
    const hid = new Set(S.settings.hideCards || []);
    return (HUB_CARDS[tab] || []).filter(f => B9_FOCUS_KEEP.includes(f.name) && !hid.has(f.name)).map(f => { try { return f() || ''; } catch (e) { return ''; } }).join('');
  };
}
/* ---------- 10 Monatsrückblick ---------- */
function b9MonthText() {
  const t = H.today(), d = new Date(t + 'T12:00:00'); d.setDate(0); const pm = d.toISOString().slice(0, 7), m = b9DoneByDay(), Hh = S.hours || {};
  const done = Object.keys(m).filter(k => k.startsWith(pm)).reduce((s, k) => s + m[k], 0), min = Object.keys(Hh).filter(k => k.startsWith(pm)).reduce((s, k) => s + Hh[k], 0);
  let tr = 0; if (typeof hl === 'function') Object.keys(hl().days || {}).forEach(k => { if (k.startsWith(pm) && (hl().days[k].train || 0) >= 10) tr++; });
  const apps = (S.lists.b || []).filter(it => it.sent && String(it.sent).startsWith(pm)).length;
  return { pm, text: 'Monatsrückblick ' + pm + ':\nErledigt: ' + done + '\nBewerbungen: ' + apps + '\nGründung: ' + (min / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Std.\nTrainingstage: ' + tr };
}
function monthReviewCard() {
  const day = +H.today().slice(8, 10); if (day > 3) return '';
  const M = b9MonthText();
  return `<section class="card b9-mr"><h2>Monatsrückblick<small>${M.pm}</small></h2><pre class="b9-pre">${esc(M.text.split('\n').slice(1).join('\n'))}</pre><div class="btns"><button class="btn ghost" data-act="b9MrCopy">Kopieren</button><button class="btn ghost" data-act="b9MrAsk">Mit Odi auswerten</button></div></section>`;
}
function undoCard() {
  return `<section class="card"><h2>Rückgängig<small>${B9_UNDO.length} Schritte</small></h2><div class="hint">Letzte Änderungen an Listen, Archiv und Prioritäten zurücknehmen. Kürzel: Strg+Z.</div><div class="btns"><button class="btn ghost" data-act="b9Undo" ${B9_UNDO.length ? '' : 'disabled'}>Letzten Schritt zurück</button></div></section>`;
}

function b9Act(act, b) {
  const id = b && b.dataset.id, v = b && b.dataset.v, t = H.today();
  switch (act) {
    case 'b9Undo': b9Undo(); return true;
    case 'b9Tm': { const tm = H.add(t, 1); if (!S.tomorrow || S.tomorrow.d !== tm) S.tomorrow = { d: tm, ids: [] }; const I = S.tomorrow.ids; if (I.includes(id)) S.tomorrow.ids = I.filter(x => x !== id); else if (I.length < 3) I.push(id); else toast('Höchstens 3 – weniger ist mehr.'); save(); return true; }
    case 'b9Flip': b9Show = true; render(); return true;
    case 'b9Grade': { const c = b9Cards().find(x => x.id === id); if (c) { c.box = v === '1' ? Math.min(5, (c.box || 0) + 1) : 0; c.due = H.add(t, B9_BOX[c.box] || 1); } b9Show = false; save(v === '1' ? 'Gewusst' : 'Kommt morgen wieder'); return true; }
    case 'b9Add': openDlg(`<h3>Neue Karteikarte</h3><label class="f">Frage<textarea name="q" rows="2"></textarea></label><label class="f">Antwort<textarea name="a" rows="3"></textarea></label><div class="hint">Selbst formuliert – keine Prüfungsfragen abschreiben.</div>` + dlgBtns(), (_, f) => { const q = (f.q.value || '').trim(), a = (f.a.value || '').trim(); if (q && a) { b9Cards().push({ id: uid(), q: q.slice(0, 300), a: a.slice(0, 600), box: 0, due: t }); save('Karte gespeichert'); } }); return true;
    case 'b9En': b9Energy()[t] = +v; save(+v <= 2 ? 'Notiert – heute nur das Nötigste, früh schlafen.' : 'Notiert'); return true;
    case 'b9Keep': { const it = (S.lists[b.dataset.k] || []).find(x => x.id === id); if (it) { if (b.dataset.k === 'u') it.s = 1; else it.d = H.add(t, 3); save('Für diese Woche eingeplant'); } return true; }
    case 'b9Arch': if (bxArchive(b.dataset.k, id)) save('Archiviert'); return true;
    case 'b9Focus': S.settings.focusMode = !S.settings.focusMode; save(S.settings.focusMode ? 'Fokus-Modus an' : 'Fokus-Modus aus'); return true;
    case 'b9MrCopy': { const s = b9MonthText().text; (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(() => toast('Kopiert'), () => toast('Kopieren nicht möglich')); return true; }
    case 'b9MrAsk': { const s = b9MonthText().text + '\nWas lief gut, was ändere ich im neuen Monat? Schlage genau 3 Monatsziele vor.'; TAB = 'chat'; render(); setTimeout(() => { const c = $('chatIn'); if (c) { c.value = s; c.focus(); } }, 50); return true; }
  }
  return false;
}
HUB_CARDS.todayTop.unshift(focusModeCard);
HUB_CARDS.todayTop.push(energyCard, tomorrowCard);
HUB_CARDS.today.push(rediscoverCard, dayBalanceCard, monthReviewCard);
HUB_CARDS.learn.push(flashCard);
HUB_CARDS.routines.push(heatCard);
HUB_CARDS.settings.push(undoCard);
HUB_ACTS.push(b9Act);
B3_CARDS.push(['focusModeCard', 'Fokus-Modus-Schalter'], ['energyCard', 'Energie-Check-in'], ['tomorrowCard', 'Morgen vorbereiten'], ['rediscoverCard', 'Wiederentdecken'], ['dayBalanceCard', 'Tagesbilanz'], ['monthReviewCard', 'Monatsrückblick'], ['flashCard', 'Karteikarten'], ['heatCard', 'Erledigt-Kalender']);
