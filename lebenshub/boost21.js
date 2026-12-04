/* Lebenshub – Ausbaustufe 21 („Code innen“): Aufräumen unter der Haube.
   1 Namenskonflikt autoCard behoben (Startup vs. Automatik) + Migration ausgeblendeter Karten
   2 hubChat · 3 hubCopy (mit Dialog-Fallback) · 4 data-enter statt acht Einzel-Handler (alle in boost.js)
   5 CSS-Token --mut statt falschem --mu · 6–8 neue Tests (globale Namen, alle Karten leer/voll, doppelte IDs)
   9 Daten-Doktor: findet und repariert kaputte Einträge · 10 Fehlerbericht kopieren (ohne Inhalte, nur Technik) */
'use strict';
/* ---------- 1 Migration ---------- */
function b21Migrate() {
  const st = S.settings || (S.settings = {}); if (st.mig21) return false;
  if (Array.isArray(st.hideCards)) st.hideCards = st.hideCards.map(n => n === 'autoCard' ? 'b19AutoCard' : n);
  st.mig21 = 1; return true;
}
document.addEventListener('DOMContentLoaded', () => { try { if (typeof S !== 'undefined' && b21Migrate()) save(); } catch (e) { /* State noch nicht geladen */ } });
/* ---------- 9 Daten-Doktor ---------- */
const B21_DATE = /^\d{4}-\d{2}-\d{2}$/;
function b21Scan() {
  const out = []; const L = S.lists || {};
  for (const k of Object.keys(L)) {
    const arr = L[k]; if (!Array.isArray(arr)) { out.push({ k, type: 'keine Liste' }); continue; }
    const seen = new Set();
    arr.forEach((it, i) => {
      if (!it || typeof it !== 'object') { out.push({ k, i, type: 'leerer Eintrag' }); return; }
      if (!it.id) out.push({ k, i, type: 'ohne ID' });
      else if (seen.has(it.id)) out.push({ k, i, type: 'doppelte ID' });
      else seen.add(it.id);
      if (it.d && !B21_DATE.test(String(it.d))) out.push({ k, i, type: 'ungültiges Datum' });
      if (!String(it.t || it.n || '').trim()) out.push({ k, i, type: 'ohne Titel' });
    });
  }
  return out;
}
function b21Repair() {
  const L = S.lists || {}; let n = 0;
  for (const k of Object.keys(L)) {
    if (!Array.isArray(L[k])) { L[k] = []; n++; continue; }
    const seen = new Set();
    L[k] = L[k].filter(it => { const ok = it && typeof it === 'object' && String(it.t || it.n || '').trim(); if (!ok) n++; return ok; });
    for (const it of L[k]) {
      if (!it.id || seen.has(it.id)) { it.id = uid(); n++; }
      seen.add(it.id);
      if (it.d && !B21_DATE.test(String(it.d))) { delete it.d; n++; }
    }
  }
  return n;
}
function doctorCard() {
  const f = b21Scan();
  if (!f.length) return '<section class="card b21-doc"><h2>Daten-Doktor<small>alles gesund</small></h2><div class="hint">Alle Listen geprüft: keine kaputten, doppelten oder datumslosen Fehler.</div></section>';
  const by = {}; f.forEach(x => { by[x.type] = (by[x.type] || 0) + 1; });
  return `<section class="card b21-doc"><h2>Daten-Doktor<small>${f.length} Befund${f.length > 1 ? 'e' : ''}</small></h2>
    <div class="hint warn">${Object.entries(by).map(([t, n]) => n + '× ' + esc(t)).join(' · ')}</div>
    <div class="row"><button class="btn sm" data-act="b21Fix">Reparieren</button><span class="hint">Leere Einträge werden entfernt, IDs neu vergeben, ungültige Daten gelöscht. Rückgängig mit Strg+Z.</span></div></section>`;
}
/* ---------- 10 Fehlerbericht ---------- */
function b21Report() {
  const e10 = Object.entries(typeof B10_ERR !== 'undefined' ? B10_ERR : {}).slice(-10), e20 = (typeof B20_ERR !== 'undefined' ? B20_ERR : []).slice(-10);
  return ['Lebenshub-Fehlerbericht ' + new Date().toISOString(),
    'Gerät: ' + navigator.userAgent.replace(/\s+/g, ' ').slice(0, 160),
    'Bildschirm: ' + innerWidth + '×' + innerHeight + ' · online: ' + navigator.onLine,
    'Karten: ' + Object.values(HUB_CARDS).flat().length + ' · ausgeblendet: ' + ((S.settings && S.settings.hideCards) || []).length + ' · Profil: ' + ((S.settings && S.settings.profile) || '–'),
    'Darstellung: ' + (typeof b20Ms !== 'undefined' ? b20Ms : '?') + ' ms',
    'Datenbefunde: ' + b21Scan().length,
    'Kartenfehler: ' + (e10.length ? e10.map(([f, m]) => f + ': ' + m).join(' | ') : 'keine'),
    'Laufzeitfehler: ' + (e20.length ? e20.map(x => x.m).join(' | ') : 'keine'),
    '(Enthält keine Listeninhalte, Beträge oder Namen.)'].join('\n');
}
function reportCard21() { return '<section class="card b21-rep"><h2>Fehlerbericht<small>nur Technik</small></h2><div class="hint">Kopiert Gerät, Kartenzahl und Fehlermeldungen – ohne deine Inhalte. Praktisch, wenn etwas hakt.</div><div class="row"><button class="btn sm" data-act="b21Rep">Bericht kopieren</button></div></section>'; }
function b21Act(act) {
  switch (act) {
    case 'b21Fix': { const n = b21Repair(); save(n + ' Reparatur' + (n === 1 ? '' : 'en')); render(); return true; }
    case 'b21Rep': hubCopy(b21Report(), 'Fehlerbericht kopiert'); return true;
  }
  return false;
}
HUB_ACTS.push(b21Act);
HUB_CARDS.settings = (HUB_CARDS.settings || []).concat([doctorCard, reportCard21]);
B3_CARDS.push(['doctorCard', 'Daten-Doktor'], ['reportCard21', 'Fehlerbericht']);
