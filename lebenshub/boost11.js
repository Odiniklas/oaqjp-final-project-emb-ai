/* Lebenshub – Ausbaustufe 11: Prüfungs-Endspurt (IPMA Level D).
   Grundsatz: Prüfungsinhalte und Testfragen gehen NICHT an die KI. Diese Stufe arbeitet nur mit Selbsteinschätzung, Zeiten und Checklisten.
   1 Kompetenz-Ampel (28 ICB4-Elemente) · 2 Endspurt-Plan bis zur Prüfung (Rot zuerst) · 3 Thema heute oben · 4 Lernzeit-Timer mit Minuten-Log
   5 Probeklausur-Timer · 6 Prüfungstag-Checkliste · 7 Erholung in den letzten 2 Tagen · 8 Fokus-Modus-Vorschlag in der Prüfungswoche
   9 IPMA-Stapel in den Karteikarten · 10 Lernstand im Wochenbericht (nur Zahlen)
   Daten: S.exam.comp = {Element: 0|1|2}, S.exam.min = {Datum: Minuten}, S.exam.check = [i], S.exam.mock = [{d, min}] */
'use strict';
const B11_ICB = [
  ['Perspektive', ['Strategie', 'Governance, Strukturen und Prozesse', 'Compliance, Standards und Regularien', 'Macht und Interessen', 'Kultur und Werte']],
  ['Menschen', ['Selbstreflexion und Selbstmanagement', 'Persönliche Integrität und Verlässlichkeit', 'Persönliche Kommunikation', 'Beziehungen und Engagement', 'Führung', 'Teamarbeit', 'Konflikte und Krisen', 'Vielseitigkeit', 'Verhandlungen', 'Ergebnisorientierung']],
  ['Praxis', ['Projektdesign', 'Anforderungen und Ziele', 'Leistungsumfang und Lieferobjekte', 'Ablauf und Termine', 'Organisation, Information und Dokumentation', 'Qualität', 'Kosten und Finanzierung', 'Ressourcen', 'Beschaffung', 'Planung und Steuerung', 'Chancen und Risiken', 'Stakeholder', 'Change und Transformation']]];
const B11_ALL = B11_ICB.flatMap(([a, L]) => L.map(n => ({ a, n })));
const B11_LVL = ['rot', 'gelb', 'grün'];
function b11E() { const E = bxExam(); E.comp = E.comp || {}; E.min = E.min || {}; E.check = E.check || []; E.mock = E.mock || []; return E; }
function b11Left() { return bxDays(H.today(), bxExam().date); }
function b11Active() { const l = b11Left(); return l >= 0 && l <= 30 && !bxExam().result; }
/* ---------- 2 Plan ---------- */
function b11Plan() {
  const E = b11E(), t = H.today(), left = b11Left(); if (left < 0) return [];
  const rk = n => ({ 0: 0, 1: 2, 2: 3 })[E.comp[n]] ?? 1, order = B11_ALL.slice().sort((x, y) => rk(x.n) - rk(y.n)), days = [];
  const studyDays = Math.max(0, left - 2), per = studyDays ? Math.max(1, Math.min(3, Math.ceil(order.filter(x => (E.comp[x.n] ?? -1) < 2).length / studyDays))) : 0;
  let i = 0;
  for (let k = 0; k < studyDays; k++) { const L = []; for (let j = 0; j < per && order.length; j++) { L.push(order[i % order.length].n); i++; } days.push({ d: H.add(t, k), what: L.join(' · '), kind: 'lernen' }); }
  if (left >= 2) days.push({ d: H.add(E.date, -2), what: 'Wiederholung: alle roten und gelben Elemente, eine Probeklausur', kind: 'wdh' });
  if (left >= 1) days.push({ d: H.add(E.date, -1), what: 'Nur leicht: Karteikarten, Checkliste packen, früh schlafen', kind: 'leicht' });
  days.push({ d: E.date, what: 'Prüfung – ruhig frühstücken, 30 Min. früher da sein', kind: 'pruefung' });
  return days;
}
/* ---------- 1 Ampel ---------- */
let b11Open = false;
function compCard() {
  if (!b11Active()) return '';
  const E = b11E(), cnt = [0, 0, 0], un = B11_ALL.filter(x => E.comp[x.n] == null).length; B11_ALL.forEach(x => { if (E.comp[x.n] != null) cnt[E.comp[x.n]]++; });
  return `<section class="card wide b11-comp"><h2>Kompetenz-Ampel<small>🔴 ${cnt[0]} · 🟡 ${cnt[1]} · 🟢 ${cnt[2]}${un ? ' · ' + un + ' offen' : ''}</small></h2>
    <div class="hint">Ehrliche Selbsteinschätzung je ICB4-Element – der Plan nimmt Rot zuerst. Antippen wechselt: offen → rot → gelb → grün.</div>
    <button class="btn ghost" data-act="b11Toggle">${b11Open ? 'Zuklappen' : 'Alle 28 Elemente anzeigen'}</button>
    ${b11Open ? B11_ICB.map(([a, L]) => `<h3 class="b11-h">${a}</h3><div class="b3-toggles">${L.map(n => { const v = E.comp[n]; return `<button class="chip b11-l${v == null ? 'x' : v}" data-act="b11Comp" data-v="${esc(n)}">${v == null ? '○' : ['🔴', '🟡', '🟢'][v]} ${esc(n)}</button>`; }).join('')}</div>`).join('') : ''}</section>`;
}
function planCard11() {
  if (!b11Active()) return '';
  const P = b11Plan(), E = b11E(), t = H.today(), min = Object.keys(E.min).filter(d => d >= H.add(t, -6)).reduce((s, d) => s + E.min[d], 0);
  return `<section class="card wide b11-plan"><h2>Endspurt-Plan<small>noch ${hubN(b11Left(), 'Tag', 'Tage')} · ${min} Min. diese Woche</small></h2>${P.slice(0, 16).map(x => `<div class="kv b11-${x.kind}${x.d === t ? ' b11-now' : ''}"><span>${H.fd(x.d)}</span><span>${esc(x.what)}</span></div>`).join('')}</section>`;
}
/* ---------- 3+4 Heute + Timer ---------- */
let b11Run = null;
function todayExamCard() {
  if (!b11Active()) return '';
  const t = H.today(), x = b11Plan().find(p => p.d === t), E = b11E(), m = E.min[t] || 0; if (!x) return '';
  const run = b11Run ? Math.floor((Date.now() - b11Run) / 60000) : 0;
  return `<section class="card wide b11-today"><h2>📘 IPMA heute<small>${m} Min. gelernt</small></h2><div class="b9-q">${esc(x.what)}</div>
    <div class="btns">${b11Run ? `<button class="btn" data-act="b11Stop">Stopp (${run} Min.)</button>` : '<button class="btn" data-act="b11Start">Lernblock starten</button>'}<button class="btn ghost" data-act="b11Add" data-v="25">+25 Min.</button><button class="btn ghost" data-act="b11Add" data-v="45">+45 Min.</button></div>${b11DeckDue() ? `<div class="hint">${b11DeckDue()} IPMA-Karteikarten fällig – <button class="linkbtn" data-act="tab" data-v="learn">jetzt lernen</button></div>` : '<div class="hint">Tipp: Karteikarten mit „IPMA:“ am Anfang landen im Prüfungsstapel.</div>'}</section>`;
}
/* ---------- 5 Probeklausur ---------- */
let b11Mock = null;
function mockCard() {
  if (!b11Active()) return '';
  const E = b11E(), last = E.mock[E.mock.length - 1];
  if (b11Mock) { const left = Math.max(0, Math.ceil((b11Mock.end - Date.now()) / 60000)); return `<section class="card b11-mock"><h2>Probeklausur läuft<small>noch ${left} Min.</small></h2><div class="hint">Wie in der Prüfung: Handy weg, nur erlaubte Hilfsmittel. Fragen aus deinen Unterlagen, ohne KI.</div><div class="btns"><button class="btn" data-act="b11MockEnd">Beenden</button></div></section>`; }
  return `<section class="card b11-mock"><h2>Probeklausur<small>${E.mock.length ? E.mock.length + '× · zuletzt ' + H.fd(last.d) : 'noch keine'}</small></h2><div class="hint">Einmal unter echten Bedingungen schreiben – Zeitgefühl ist die halbe Miete.</div>
    <div class="btns"><button class="btn ghost" data-act="b11Mock" data-v="60">60 Min.</button><button class="btn ghost" data-act="b11Mock" data-v="120">120 Min.</button><button class="btn ghost" data-act="b11Mock" data-v="180">180 Min.</button></div></section>`;
}
/* ---------- 6 Checkliste ---------- */
const B11_CHECK = ['Personalausweis', 'Anmelde-/Einladungsbestätigung', 'Ort und Anfahrt geprüft (Puffer 30 Min.)', 'Erlaubte Hilfsmittel geklärt', 'Stifte, Uhr ohne Smartfunktionen', 'Wasser und Snack', 'Wecker gestellt', 'Projektbericht/Unterlagen (falls gefordert)'];
function checkCard11() {
  const l = b11Left(); if (l < 0 || l > 7 || bxExam().result) return '';
  const E = b11E(), n = E.check.length;
  return `<section class="card b11-check"><h2>Prüfungstag-Checkliste<small>${n} von ${B11_CHECK.length}</small></h2>${B11_CHECK.map((x, i) => `<label class="b8-chk"><input type="checkbox" data-act="b11Check" data-v="${i}" ${E.check.includes(i) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</section>`;
}
/* ---------- 7+8 Erholung & Fokus ---------- */
function restCard11() {
  const l = b11Left(); if (l < 0 || l > 7 || bxExam().result) return '';
  const fm = S.settings.focusMode, msg = l <= 1 ? 'Kein neuer Stoff mehr. Spaziergang, normales Essen, 8 Std. Schlaf – das bringt mehr als eine Nachtschicht.' : l === 2 ? 'Heute Wiederholung und eine Probeklausur, abends frei.' : 'Prüfungswoche: Gründung und Nebenprojekte ruhen lassen.';
  return `<section class="card wide b11-rest"><h2>Prüfungswoche<small>noch ${l} ${l === 1 ? 'Tag' : 'Tage'}</small></h2><div class="hint">${msg}</div>${fm ? '' : '<div class="btns"><button class="btn ghost" data-act="b9Focus">Fokus-Modus einschalten</button></div>'}</section>`;
}
/* ---------- 9 IPMA-Stapel ---------- */
function b11DeckDue() { const t = H.today(); return (S.cards || []).filter(c => c.deck === 'IPMA' && (!c.due || c.due <= t)).length; }
if (typeof B9_FOCUS_KEEP !== 'undefined') B9_FOCUS_KEEP.push('todayExamCard', 'restCard11', 'checkCard11');
/* ---------- 10 Wochenbericht ---------- */
if (typeof b2WeekText === 'function') { const o = b2WeekText; b2WeekText = function () { const s = o(); if (!b11Active()) return s; const E = b11E(), t = H.today(), m = Object.keys(E.min).filter(d => d >= H.add(t, -6)).reduce((a, d) => a + E.min[d], 0), g = B11_ALL.filter(x => E.comp[x.n] === 2).length; return s.replace('\nÜberfällig:', '\nIPMA: ' + m + ' Min. gelernt · ' + g + '/28 grün · noch ' + b11Left() + ' Tage\nÜberfällig:'); }; }

function b11Act(act, b) {
  const v = b && b.dataset.v, t = H.today();
  switch (act) {
    case 'b11Toggle': b11Open = !b11Open; render(); return true;
    case 'b11Comp': { const E = b11E(), c = E.comp[v]; if (c == null) E.comp[v] = 0; else if (c < 2) E.comp[v] = c + 1; else delete E.comp[v]; save(); return true; }
    case 'b11Start': b11Run = Date.now(); render(); return true;
    case 'b11Stop': { const m = Math.max(1, Math.round((Date.now() - b11Run) / 60000)); b11Run = null; b11Log(m); return true; }
    case 'b11Add': b11Log(+v); return true;
    case 'b11Mock': b11Mock = { end: Date.now() + (+v) * 60000, min: +v }; render(); return true;
    case 'b11MockEnd': { const E = b11E(), used = Math.max(1, b11Mock.min - Math.max(0, Math.ceil((b11Mock.end - Date.now()) / 60000))); E.mock.push({ d: t, min: used }); b11Mock = null; b11Log(used, 'Probeklausur gespeichert'); return true; }
    case 'b11Check': { const E = b11E(), i = +v; E.check = E.check.includes(i) ? E.check.filter(x => x !== i) : E.check.concat(i); save(); return true; }
  }
  return false;
}
function b11Log(m, msg) { const E = b11E(), t = H.today(); E.min[t] = (E.min[t] || 0) + m; if (!E.log.includes(t)) E.log.push(t); E.log = E.log.slice(-60); save(msg || m + ' Min. gelernt'); }
/* Karteikarten: IPMA-Stapel markieren (Karten, deren Frage mit „IPMA:“ beginnt, oder neue Karten in der Prüfungsphase) */
if (typeof b9Cards === 'function') setTimeout(() => { try { (S.cards || []).forEach(c => { if (!c.deck && /^IPMA[:\s]/i.test(c.q)) c.deck = 'IPMA'; }); } catch (e) { /* egal */ } }, 2000);
HUB_CARDS.todayTop.push(todayExamCard, restCard11);
HUB_CARDS.learn.unshift(planCard11, compCard, mockCard, checkCard11);
HUB_CARDS.today.push(checkCard11);
HUB_ACTS.push(b11Act);
B3_CARDS.push(['todayExamCard', 'IPMA heute'], ['compCard', 'Kompetenz-Ampel'], ['planCard11', 'Endspurt-Plan'], ['mockCard', 'Probeklausur'], ['checkCard11', 'Prüfungstag-Checkliste'], ['restCard11', 'Prüfungswoche']);
