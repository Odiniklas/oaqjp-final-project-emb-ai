/* Lebenshub – Ausbaustufe 20: Qualität 2 – Übersicht und Tempo.
   1 Budget auch für die oberen Karten (max. 4, Rest unter „Mehr“) · 2 Kalender-Zwischenspeicher pro Darstellung · 3 Darstellungszeit messen
   4 Profile: Prüfung, Jobsuche, Gründung, Gesundheit, Minimal · 5 Funktionen finden (Suche über alle Karten, springen, ein-/ausblenden)
   6 Datenmenge je Bereich · 7 Fehlerprotokoll für unerwartete Fehler · 8 Bedienbarkeit (Fokus-Rahmen, größere Chips, Live-Region)
   9 Offline-Hinweis · 10 „Was ist neu“ für die Stufen 11–20
   Daten: S.settings.maxTop, S.settings.profile */
'use strict';
const B20_ERR = []; let b20Ms = 0;
/* ---------- 2 Zwischenspeicher ---------- */
let B20_CAL = {}, b20CalT = 0;
if (typeof calDay === 'function') { const o = calDay; calDay = function (d) { if (!b20CalT) b20CalT = setTimeout(() => { B20_CAL = {}; b20CalT = 0; }, 0); if (!B20_CAL[d]) B20_CAL[d] = o(d); return B20_CAL[d].slice(); }; }
/* ---------- 3 Zeit messen (nach dem Laden von app.js) ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if (typeof render !== 'function') return;
  const o = render;
  render = function () { B20_CAL = {}; const t0 = performance.now(); try { return o.apply(this, arguments); } finally { b20Ms = Math.round(performance.now() - t0); } };
});
/* ---------- 1 Budget oben ---------- */
if (typeof hubCards === 'function') {
  const o = hubCards; let b20Over = '';
  hubCards = function (tab) {
    if (tab === 'todayTop') {
      const html = o(tab), max = S.settings.maxTop || 4, parts = html.split(/(?=<section data-card=)/).filter(x => x.trim());
      if (parts.length <= max || (S.settings.maxCards || 6) >= 99) { b20Over = ''; return html; }
      b20Over = parts.slice(max).join(''); return parts.slice(0, max).join('');
    }
    if (tab === 'today' && b20Over) {
      const extra = b20Over; b20Over = ''; const html = o(tab);
      if (html.includes('class="card wide b10-more"')) return html.replace('<div class="b10-more-in">', '<div class="b10-more-in">' + extra);
      return html + `<details class="card wide b10-more"><summary>Mehr anzeigen (${(extra.match(/<section data-card=/g) || []).length} Karten)</summary><div class="b10-more-in">${extra}</div></details>`;
    }
    return o(tab);
  };
}
/* ---------- 4 Profile ---------- */
const B20_ALLC = () => B3_CARDS.map(x => x[0]);
const B20_PROF = {
  pruefung: { n: '📘 Prüfung', keep: ['todayExamCard', 'restCard11', 'checkCard11', 'planCard11', 'compCard', 'mockCard', 'flashCard', 'prioStrip', 'focusModeCard', 'morningCard', 'eveningCard', 'bedCard', 'nextAppt', 'nextApptCard', 'tomorrowCard', 'energyCard', 'quickHealthCard', 'waterCard', 'privacyCard', 'newsCard'] },
  job: { n: '💼 Jobsuche', keep: ['pipelineCard', 'followCard', 'deadlineCard', 'interviewCard', 'debriefCard', 'coverCard', 'statsCard13', 'careerCard', 'salaryPrepCard', 'qbankCard', 'winsCard', 'winsNudgeCard', 'storyCard', 'contactsCard', 'networkCard', 'cvCard', 'prioStrip', 'nextApptCard', 'morningCard', 'eveningCard', 'privacyCard', 'newsCard'] },
  gruendung: { n: '🚀 Gründung', keep: ['gateCard', 'msCard', 'discCard', 'hypCard', 'guideCard', 'ideasCard', 'canvasCard', 'pitchCard', 'killCard', 'riskRegCard', 'retroCard', 'hoursCard', 'spendCard', 'fundCard', 'decisionCard', 'prioStrip', 'focusCard', 'morningCard', 'eveningCard', 'privacyCard', 'newsCard'] },
  gesund: { n: '💪 Gesundheit', keep: ['quickHealthCard', 'coachExtraCard', 'weightCard', 'bedCard', 'waterCard', 'rehabCard', 'proteinCard', 'mobCard', 'weekBodyCard', 'sleepRegCard', 'prevCard', 'prevTodayCard', 'forecastCard', 'coachCheckCard', 'healthNudgeCard', 'energyCard', 'morningCard', 'eveningCard', 'privacyCard', 'newsCard'] },
  minimal: { n: '🍃 Minimal', keep: ['prioStrip', 'nextApptCard', 'tomorrowCard', 'morningCard', 'eveningCard', 'privacyCard', 'backupCard', 'cardsCard', 'findCard'] },
  alles: { n: '🌐 Alles', keep: null }
};
function profileCard() {
  const cur = S.settings.profile || '';
  return `<section class="card wide b20-prof"><h2>Profil<small>${cur ? esc(B20_PROF[cur].n) : 'eigene Auswahl'}</small></h2><div class="hint">Ein Tipp blendet ein, was für die aktuelle Lebensphase zählt. Einzelne Karten kannst du danach weiter anpassen.</div>
    <div class="b3-toggles">${Object.entries(B20_PROF).map(([k, p]) => `<button class="chip ${cur === k ? 'on' : ''}" data-act="b20Prof" data-v="${k}">${p.n}</button>`).join('')}</div></section>`;
}
/* ---------- 5 Funktionen finden ---------- */
let b20Q = '';
function b20TabOf(fn) { const T = Object.keys(HUB_CARDS).filter(t => (HUB_CARDS[t] || []).some(f => f.name === fn)); const map = { todayTop: 'today' }; return T.map(t => map[t] || t)[0] || 'today'; }
const B20_TABN = { today: 'Heute', cal: 'Kalender', chat: 'Odi', routines: 'Routinen', work: 'Arbeit', startup: 'Startup', learn: 'Lernen', research: 'Forschung', money: 'Finanzen', life: 'Leben', health: 'Gesundheit', files: 'Wissen', settings: 'Einstellungen' };
function findCard() {
  const hid = new Set(S.settings.hideCards || []), q = b20Q.toLowerCase(), L = q.length > 1 ? B3_CARDS.filter(([f, l]) => l.toLowerCase().includes(q) || f.toLowerCase().includes(q)) : [];
  return `<section class="card wide b20-find"><h2>Funktionen finden<small>${B3_CARDS.length} Karten</small></h2><div class="askbar"><input id="b20Q" placeholder="z. B. Urlaub, Eiweiß, Pitch …" value="${esc(b20Q)}"><button class="btn ghost" data-act="b20Find">Suchen</button></div>
    ${L.map(([f, l]) => { const tb = b20TabOf(f); return `<div class="row"><div class="t">${esc(l)}<small>${esc(B20_TABN[tb] || tb)}${hid.has(f) ? ' · ausgeblendet' : ''}</small></div><button class="chip" data-act="b3Card" data-v="${f}">${hid.has(f) ? 'einblenden' : 'ausblenden'}</button><button class="chip d" data-act="tab" data-v="${tb}">öffnen</button></div>`; }).join('') || (q.length > 1 ? '<div class="hint">Nichts gefunden.</div>' : '')}</section>`;
}
/* ---------- 6 Datenmenge + 7 Fehler ---------- */
window.addEventListener('error', e => { B20_ERR.push({ at: new Date().toTimeString().slice(0, 8), m: String(e.message || 'Fehler').slice(0, 160) }); if (B20_ERR.length > 20) B20_ERR.shift(); });
window.addEventListener('unhandledrejection', e => { const r = e.reason; B20_ERR.push({ at: new Date().toTimeString().slice(0, 8), m: 'Promise: ' + String((r && r.message) || r || '').slice(0, 150) }); if (B20_ERR.length > 20) B20_ERR.shift(); });
function b20Sizes() { return Object.keys(S).map(k => { let n = 0; try { n = JSON.stringify(S[k]).length; } catch (e) { /* egal */ } return [k, n]; }).sort((a, b) => b[1] - a[1]); }
function healthDiagCard() {
  const sz = b20Sizes(), tot = sz.reduce((s, x) => s + x[1], 0);
  return `<section class="card b20-diag"><h2>Technik<small>Darstellung ${b20Ms} ms · ${Math.round(tot / 1024)} KB</small></h2>
    <div class="hint">Größte Bereiche: ${sz.slice(0, 5).map(([k, n]) => esc(k) + ' ' + Math.round(n / 1024) + ' KB').join(' · ')}</div>
    ${b20Ms > 200 ? '<div class="hint warn">Darstellung langsam – Profil „Minimal“ oder weniger Karten helfen.</div>' : ''}
    ${B20_ERR.length ? `<div class="hint warn">Unerwartete Fehler: ${B20_ERR.slice(-3).map(x => x.at + ' ' + esc(x.m)).join(' · ')}</div>` : '<div class="hint">Keine unerwarteten Fehler seit dem Öffnen.</div>'}
    <label class="f">Obere Karten auf „Heute“<select data-act="b20MaxTop">${[2, 3, 4, 6, 99].map(n => `<option value="${n}" ${(S.settings.maxTop || 4) === n ? 'selected' : ''}>${n === 99 ? 'alle' : n}</option>`).join('')}</select></label></section>`;
}
/* ---------- 9 Offline ---------- */
function offlineCard() { return navigator.onLine === false ? '<section class="card wide b20-off"><b>Offline</b> – Änderungen bleiben auf dem Gerät und werden synchronisiert, sobald du wieder online bist. Odi und Connectoren pausieren.</section>' : ''; }
window.addEventListener('online', () => { try { render(); } catch (e) { /* egal */ } });
window.addEventListener('offline', () => { try { render(); } catch (e) { /* egal */ } });
/* ---------- 10 Was ist neu ---------- */
const B20_NEWS = ['IPMA-Endspurt: Kompetenz-Ampel, Plan, Probeklausur, Checkliste', 'Kalender: Feiertage Bayern, freie Fenster, Konflikte, Urlaubskonto, Brückentage', 'Karriere: Anschreiben, Nachbereitung, Entscheidungs-Matrix, Erfolgs-Log', 'Gesundheit: Wasser, Hand-Reha, Vorsorge, Gewichts-Trend', 'Odi: Leitplanken, Antwortlänge, Bereiche ausblenden, Antwort übernehmen', 'Gründung: Annahmen, Lean Canvas, Pitch, Abbruch-Kriterien', 'Finanzen: Vermögensverlauf, versteckte Abos, Tagesbudget, Freistellung', 'Alltag: Einkaufsliste, Essensplan, Menschen pflegen, Käufe & Fristen', 'Rituale: Startklar, Feierabend, Wochen-Review, Automatik', 'Profile und „Funktionen finden“ – so bleibt es übersichtlich'];
function news20Card() {
  if (S.settings.newsSeen === 'r20') return '';
  return `<section class="card wide b10-news"><h2>Neu: Stufen 11–20<small>100 Verbesserungen</small></h2><ul>${B20_NEWS.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="hint">Tipp: Unter Einstellungen → Profil wählst du mit einem Tipp, was gerade zählt (z. B. „Prüfung“ bis 19.12.).</div><div class="btns"><button class="btn" data-act="b20News">Verstanden</button><button class="btn ghost" data-act="b20Prof" data-v="pruefung">Profil „Prüfung“</button></div></section>`;
}
function b20Act(act, b) {
  const v = b && b.dataset.v;
  switch (act) {
    case 'b20Prof': { const P = B20_PROF[v]; if (!P) return true; S.settings.profile = v; const keepAlways = new Set((HUB_CARDS.settings || []).map(f => f.name).concat(['privacyCard', 'offlineCard', 'news20Card'])); S.settings.hideCards = P.keep ? B20_ALLC().filter(f => !P.keep.includes(f) && !keepAlways.has(f)) : []; S.settings.newsSeen = 'r20'; save('Profil ' + P.n); return true; }
    case 'b20Find': { const i = $('b20Q'); b20Q = (i && i.value.trim()) || ''; render(); setTimeout(() => { const j = $('b20Q'); if (j) { j.focus(); j.setSelectionRange(j.value.length, j.value.length); } }, 30); return true; }
    case 'b20News': S.settings.newsSeen = 'r20'; save(); return true;
    case 'b20MaxTop': return true;
  }
  return false;
}
document.addEventListener('change', e => { const s = e.target; if (s && s.dataset && s.dataset.act === 'b20MaxTop') { S.settings.maxTop = +s.value; save('Obere Karten: ' + (+s.value === 99 ? 'alle' : s.value)); } });
document.addEventListener('keydown', e => { if (e.target && e.target.id === 'b20Q' && e.key === 'Enter') { e.preventDefault(); const bt = document.querySelector('[data-act=b20Find]'); if (bt) bt.click(); } });
/* Was-ist-neu von Stufe 10 nicht doppelt zeigen */
if (typeof newsCard === 'function') { const i = HUB_CARDS.todayTop.indexOf(newsCard); if (i >= 0) HUB_CARDS.todayTop.splice(i, 1); }
HUB_CARDS.todayTop.unshift(offlineCard, news20Card);
HUB_CARDS.settings.unshift(profileCard, findCard);
HUB_CARDS.settings.push(healthDiagCard);
HUB_ACTS.push(b20Act);
if (typeof B9_FOCUS_KEEP !== 'undefined') B9_FOCUS_KEEP.push('offlineCard');
B3_CARDS.push(['news20Card', 'Was ist neu (11–20)'], ['profileCard', 'Profil'], ['findCard', 'Funktionen finden'], ['healthDiagCard', 'Technik']);
