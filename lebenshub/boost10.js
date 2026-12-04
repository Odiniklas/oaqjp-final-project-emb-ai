/* Lebenshub – Ausbaustufe 10: Qualität, Ruhe, Robustheit.
   1 Karten-Budget auf „Heute“ (Rest hinter „Mehr“) · 2 Kartennutzung messen · 3 Ungenutzte Karten zum Ausblenden vorschlagen
   4 Diagnose: Fehler und langsame Karten · 5 „Was ist neu“ (einmalig) · 6 Datenschutz-Wächter (Konto-/Vertragsnummern finden und maskieren)
   7 Selbsttest · 8 Großschrift · 9 Odi-Werkzeuge hide_card/show_card · 10 Tag vorlesen
   Daten: S.settings.maxCards, S.settings.cardUse = {fn: Datum}, S.settings.cardSeen = {fn: Datum}, S.settings.bigText, S.settings.newsSeen */
'use strict';
const B10_ERR = {}, B10_SLOW = {}, B10_ACT = new Set();
/* ---------- 1+2+4 Kartenrenderer mit Budget, Messung, Fehlerprotokoll ---------- */
function b10Run(f) {
  const t0 = performance.now(); let out = '';
  try { out = f() || ''; } catch (e) { B10_ERR[f.name] = String((e && e.message) || e).slice(0, 160); return ''; }
  const ms = performance.now() - t0; if (ms > 30) B10_SLOW[f.name] = Math.round(ms);
  if (!out) return '';
  if (/data-act=/.test(out)) B10_ACT.add(f.name);
  const seen = S.settings.cardSeen = S.settings.cardSeen || {}; if (!seen[f.name]) seen[f.name] = H.today();
  return out.replace(/^(\s*)<section /, `$1<section data-card="${f.name}" `);
}
hubCards = function (tab) {
  const st = S.settings || {}, hid = new Set(st.hideCards || []);
  document.documentElement.classList.toggle('b10-big', !!st.bigText);
  let F = (HUB_CARDS[tab] || []).filter(f => !hid.has(f.name));
  if (st.focusMode && (tab === 'today' || tab === 'todayTop') && typeof B9_FOCUS_KEEP !== 'undefined') F = F.filter(f => B9_FOCUS_KEEP.includes(f.name));
  const outs = F.map(b10Run).filter(Boolean);
  if (tab !== 'today') return outs.join('');
  const max = st.maxCards || 6; if (outs.length <= max) return outs.join('');
  return outs.slice(0, max).join('') + `<details class="card wide b10-more"><summary>Mehr anzeigen (${outs.length - max} Karten)</summary><div class="b10-more-in">${outs.slice(max).join('')}</div></details>`;
};
document.addEventListener('click', e => {
  const c = e.target && e.target.closest && e.target.closest('[data-card]'); if (!c || !e.target.closest('[data-act]')) return;
  const u = S.settings.cardUse = S.settings.cardUse || {}; u[c.dataset.card] = H.today();
}, true);
/* ---------- 3 Ungenutzte Karten ---------- */
function b10Unused() {
  const t = H.today(), U = S.settings.cardUse || {}, Se = S.settings.cardSeen || {}, hid = new Set(S.settings.hideCards || []);
  return B3_CARDS.filter(([f]) => !hid.has(f) && B10_ACT.has(f) && Se[f] && bxDays(Se[f], t) >= 21 && (!U[f] || bxDays(U[f], t) > 30));
}
function unusedCard() {
  const L = b10Unused(); if (!L.length) return '';
  return `<section class="card b10-unused"><h2>Weniger ist mehr<small>${hubN(L.length, 'Karte', 'Karten')} ungenutzt</small></h2><div class="hint">Diese Karten hast du seit über 3 Wochen nicht angetippt. Ausblenden? (In Einstellungen → Karten jederzeit zurückholen.)</div>
    <div class="b3-toggles">${L.map(([f, l]) => `<button class="chip" data-act="b3Card" data-v="${f}">○ ${esc(l)}</button>`).join('')}</div></section>`;
}
function diagCard() {
  const E = Object.entries(B10_ERR), Sl = Object.entries(B10_SLOW);
  return `<section class="card b10-diag"><h2>Diagnose<small>${E.length ? E.length + ' Fehler' : 'keine Fehler'}</small></h2>
    ${E.map(([f, m]) => `<div class="kv warn"><span>${esc(f)}</span><span>${esc(m)}</span></div>`).join('')}
    ${Sl.length ? `<div class="hint">Langsame Karten: ${Sl.map(([f, ms]) => esc(f) + ' ' + ms + ' ms').join(' · ')}</div>` : ''}
    <div class="btns"><button class="btn ghost" data-act="b10Test">Selbsttest starten</button><button class="btn ghost" data-act="b10Big">${S.settings.bigText ? 'Normale Schrift' : 'Großschrift'}</button></div>
    <label class="f">Karten auf „Heute“ (bevor „Mehr“ greift)<select data-act="b10Max">${[4, 6, 8, 12, 99].map(n => `<option value="${n}" ${(S.settings.maxCards || 6) === n ? 'selected' : ''}>${n === 99 ? 'alle' : n}</option>`).join('')}</select></label></section>`;
}
/* ---------- 5 Was ist neu ---------- */
const B10_NEWS = ['Prioritäten, Tagesplan & Fokus-Timer', 'Bewerbungs-Board, STAR-Geschichten, Gehaltsrechner', 'Laufplan, Schnell-Erfassen, Bettzeit', 'Gründungs-Gate, Meilensteine, Entscheidungen', 'Odi-Kurzbefehle „Was jetzt?“ und „Woche planen“', 'Finanz-Gesundheit, Klumpenrisiko, Kündigungs-Wächter', 'Rückgängig (Strg+Z), Morgen vorbereiten, Karteikarten', 'Fokus-Modus, Energie-Check-in, Monatsrückblick', 'Karten-Budget, Datenschutz-Wächter, Selbsttest', 'Wöchentliche Sicherung in Google Drive'];
function newsCard() {
  if (S.settings.newsSeen === 'r10') return '';
  return `<section class="card wide b10-news"><h2>Neu im Lebenshub<small>10 Ausbaustufen</small></h2><ul>${B10_NEWS.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="hint">Zu viel? Einstellungen → Karten, oder den Fokus-Modus oben antippen.</div><div class="btns"><button class="btn" data-act="b10News">Verstanden</button></div></section>`;
}
/* ---------- 6 Datenschutz-Wächter ---------- */
const B10_IBAN = /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}(?:[ ]?[A-Z0-9]{1,3})?\b/g;
const B10_NUM = /((?:konto|depot|kunden|vertrags?|police|policen|versicherungs|mitglieds|steuer-?id|personal)[- ]?(?:n(?:umme)?r\.?|nummer|id)?\s*[:#]?\s*)(\d[\d \-/]{6,}\d)/gi;
function b10Mask(s) { return String(s).replace(B10_IBAN, m => '•••• ' + m.replace(/\s/g, '').slice(-4)).replace(B10_NUM, (m, a, n) => a + '••••' + n.replace(/\D/g, '').slice(-3)); }
function b10Leaks() {
  const hits = [], test = s => { if (!s) return false; B10_IBAN.lastIndex = 0; B10_NUM.lastIndex = 0; const r = B10_IBAN.test(s) || B10_NUM.test(s); B10_IBAN.lastIndex = 0; B10_NUM.lastIndex = 0; return r; };
  C.forEach(c => (S.lists[c.k] || []).forEach(it => { if (test(it.n) || test(it.t)) hits.push({ k: c.k, it }); }));
  if (S.life && Array.isArray(S.life.items)) S.life.items.forEach(it => { if (test(it.note) || test(it.provider) || test(it.name)) hits.push({ k: 'life', it }); });
  return hits;
}
function privacyCard() {
  const L = b10Leaks(); if (!L.length) return '';
  return `<section class="card wide b10-priv"><h2>Datenschutz<small>${hubN(L.length, 'Eintrag', 'Einträge')}</small></h2><div class="hint warn">Hier stehen vermutlich Konto-, IBAN- oder Vertragsnummern. Die gehören nicht in den Hub.</div>
    ${L.slice(0, 4).map(x => `<div class="row"><div class="t">${esc(x.it.n || x.it.name)}<small>${esc(b10Mask(x.it.t || x.it.note || ''))}</small></div></div>`).join('')}
    <div class="btns"><button class="btn" data-act="b10Mask">Alle maskieren (letzte Ziffern bleiben)</button></div></section>`;
}
/* ---------- 7 Selbsttest ---------- */
function b10SelfTest() {
  const tabs = Object.keys(HUB_CARDS); let n = 0; Object.keys(B10_ERR).forEach(k => delete B10_ERR[k]);
  tabs.forEach(tb => HUB_CARDS[tb].forEach(f => { n++; b10Run(f); }));
  const fixed = typeof b7Integrity === 'function' ? b7Integrity() : 0, size = JSON.stringify(S).length;
  return { cards: n, errors: Object.keys(B10_ERR).length, fixed, kb: Math.round(size / 1024), leaks: b10Leaks().length };
}
/* ---------- 10 Tag vorlesen ---------- */
function b10DayText() {
  const t = H.today(), P = bxPrio().ids.map(id => (S.lists.n || []).find(x => x.id === id)).filter(Boolean).map(x => x.n);
  const T = (S.lists.t || []).filter(x => x.d === t).map(x => x.n), plan = typeof b3DayPlan === 'function' ? b3DayPlan().map(x => x[1]) : [];
  const tm = S.tomorrow && S.tomorrow.d === t ? S.tomorrow.ids.map(id => (S.lists.n || []).find(x => x.id === id)).filter(Boolean).map(x => x.n) : [];
  return ['Guten Morgen. Heute ist ' + new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) + '.', T.length ? 'Termine: ' + T.join(', ') + '.' : 'Keine Termine.', tm.length ? 'Deine drei für heute: ' + tm.join(', ') + '.' : '', P.length ? 'Prioritäten der Woche: ' + P.join(', ') + '.' : '', plan.length ? 'Vorschlag: ' + plan.slice(0, 3).join(', ') + '.' : ''].filter(Boolean).join(' ');
}
function readCard() {
  const hr = new Date().getHours(); if (hr > 11 || !(ART.tts || window.speechSynthesis)) return '';
  return `<section class="card wide b10-read"><div class="b3-toggles"><button class="chip on" data-act="b10Read">▶ Tag vorlesen</button></div></section>`;
}
/* ---------- 9 Werkzeuge ---------- */
BOOST_TOOLS.push({ name: 'hide_card', description: 'Eine Karte im Hub ausblenden (umkehrbar). Namen: ' + B3_CARDS.map(x => x[0]).join(', '), input_schema: { type: 'object', additionalProperties: false, required: ['card'], properties: { card: { type: 'string' } } } },
  { name: 'show_card', description: 'Eine ausgeblendete Karte wieder anzeigen.', input_schema: { type: 'object', additionalProperties: false, required: ['card'], properties: { card: { type: 'string' } } } });
function b10Tool(name, x) {
  if (name !== 'hide_card' && name !== 'show_card') return null;
  const c = String(x.card || ''), row = B3_CARDS.find(r => r[0] === c || r[1].toLowerCase() === c.toLowerCase()); if (!row) return { label: '⚠︎ Unbekannte Karte: ' + c, result: 'unbekannt' };
  const H0 = new Set(S.settings.hideCards || []); if (name === 'hide_card') H0.add(row[0]); else H0.delete(row[0]); S.settings.hideCards = Array.from(H0);
  const m = row[1] + (name === 'hide_card' ? ' ausgeblendet' : ' wieder sichtbar'); return { label: '🗂 ' + m, result: m };
}
function b10Act(act, b) {
  switch (act) {
    case 'b10News': S.settings.newsSeen = 'r10'; save(); return true;
    case 'b10Big': S.settings.bigText = !S.settings.bigText; save(S.settings.bigText ? 'Großschrift an' : 'Normale Schrift'); return true;
    case 'b10Max': return true;
    case 'b10Test': { const r = b10SelfTest(); toast(`Selbsttest: ${hubN(r.cards, 'Karte', 'Karten')}, ${r.errors} Fehler, ${r.fixed} repariert, ${r.kb} KB, ${r.leaks} Datenschutz-Funde`); if (r.fixed) save(); else render(); return true; }
    case 'b10Mask': { let n = 0; b10Leaks().forEach(({ it }) => { ['n', 't', 'note', 'provider', 'name'].forEach(f => { if (typeof it[f] === 'string') { const m = b10Mask(it[f]); if (m !== it[f]) { it[f] = m; n++; } } }); }); save(n + ' Felder maskiert'); return true; }
    case 'b10Read': { const s = b10DayText(); if (ART.tts) ART.tts.speak(s.slice(0, 1900), { voice: 'rounded' }).catch(() => toast('Vorlesen nicht möglich')); else { const u = new SpeechSynthesisUtterance(s); u.lang = 'de-DE'; speechSynthesis.cancel(); speechSynthesis.speak(u); } return true; }
  }
  return false;
}
document.addEventListener('change', e => { const s = e.target; if (s && s.dataset && s.dataset.act === 'b10Max') { S.settings.maxCards = +s.value; save('Karten-Budget ' + (+s.value === 99 ? 'aus' : s.value)); } });
HUB_CARDS.todayTop.unshift(newsCard, privacyCard);
HUB_CARDS.todayTop.push(readCard);
HUB_CARDS.settings.unshift(unusedCard);
HUB_CARDS.settings.push(diagCard);
HUB_ACTS.push(b10Act); HUB_TOOLS.push(b10Tool);
B3_CARDS.push(['newsCard', 'Was ist neu'], ['privacyCard', 'Datenschutz-Wächter'], ['readCard', 'Tag vorlesen'], ['unusedCard', 'Ungenutzte Karten']);
