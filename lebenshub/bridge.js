/* Lebenshub – Health-Brücke (eigener Ersatz für athletedata, kostenlos):
   Apple Health → iPhone-Kurzbefehl → Google Drive → Hub (Import in health.js) und hier die Auswertung:
   Bereitschaft (HRV/Ruhepuls gegen eigene 30-Tage-Basis), Belastung (akut 7 Tage / chronisch 28 Tage),
   Gewichtstrend gegen Ziel, Wochenbilanz und ein Trainingsvorschlag für heute aus dem Wochenplan.
   Alles rechnet lokal aus S.health.days – keine Fremd-App, kein Abo. */
'use strict';
const BR_PLAN = { 1: 'Home-Workout A (15 Min.)', 2: 'Gym: Rad locker + Beine', 3: 'Laufen: Geh-Lauf-Intervalle', 4: 'Home-Workout B (15 Min.)', 5: 'Gym: Rad-Intervalle', 6: 'Optional: lockerer Lauf', 0: 'Ruhetag / Spaziergang' };
const BR_GOAL = { weight: 72, by: '2027-01-26', start: 75, from: '2026-12-01' };
function brStats(field, days) {
  const v = days.map(d => (hl().days[d] || {})[field]).filter(x => x != null && isFinite(x));
  if (!v.length) return null;
  const m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length);
  return { m, sd, n: v.length };
}
/* Tagesbelastung: Trainingsminuten zählen voll, sonst Aktivenergie als Ersatz (≈ 10 kcal je Belastungsminute) */
function brLoad(d) { const x = hl().days[d] || {}; if (x.train != null) return x.train + (x.active != null ? Math.max(0, x.active - 400) / 20 : 0); if (x.active != null) return x.active / 10; return null; }
function brReadiness(t) {
  const d = hl().days[t] || {}, base = lastDays(30, H.add(t, -1)), parts = [], why = [];
  const hb = brStats('hrv', base), rb = brStats('rhr', base), sb = brStats('sleep', base);
  if (d.hrv != null && hb && hb.n >= 5) { const z = (d.hrv - hb.m) / (hb.sd || 5); parts.push(clamp(60 + z * 18, 0, 100)); why.push('HRV ' + d.hrv + ' ms (Ø ' + Math.round(hb.m) + ')'); }
  if (d.rhr != null && rb && rb.n >= 5) { const z = (d.rhr - rb.m) / (rb.sd || 2); parts.push(clamp(60 - z * 18, 0, 100)); why.push('Ruhepuls ' + d.rhr + ' (Ø ' + Math.round(rb.m) + ')'); }
  if (d.sleep != null) { parts.push(clamp(d.sleep / (hl().goals.sleep || 8) * 100, 0, 100)); why.push('Schlaf ' + d.sleep.toLocaleString('de-DE') + ' h'); }
  if (d.sore != null) { parts.push(clamp(100 - (d.sore - 1) * 25, 0, 100)); why.push('Muskelkater ' + d.sore + '/5'); }
  if (!parts.length) return null;
  const v = Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
  const verdict = v >= 75 ? 'Hart möglich' : v >= 55 ? 'Normal trainieren' : v >= 40 ? 'Locker bleiben' : 'Erholung zuerst';
  return { v, verdict, why, basis: Math.max(hb ? hb.n : 0, rb ? rb.n : 0) };
}
function brLoadRatio(t) {
  const a = lastDays(7, t).map(brLoad), c = lastDays(28, t).map(brLoad);
  const av = a.filter(x => x != null), cv = c.filter(x => x != null);
  if (av.length < 3 || cv.length < 10) return null;
  const acute = av.reduce((x, y) => x + y, 0) / 7, chronic = cv.reduce((x, y) => x + y, 0) / 28;
  if (!chronic) return null;
  const r = acute / chronic;
  return { r: Math.round(r * 100) / 100, acute: Math.round(acute), chronic: Math.round(chronic), band: r < 0.8 ? 'unter Gewohntem' : r <= 1.3 ? 'im grünen Bereich' : r <= 1.5 ? 'erhöht – vorsichtig steigern' : 'zu schnell gesteigert' };
}
function brWeight(t) {
  const w7 = brStats('weight', lastDays(7, t)), p7 = brStats('weight', lastDays(7, H.add(t, -7)));
  if (!w7) return null;
  const total = (new Date(BR_GOAL.by) - new Date(BR_GOAL.from)) / 864e5, done = clamp((new Date(t) - new Date(BR_GOAL.from)) / 864e5, 0, total);
  const target = BR_GOAL.start - (BR_GOAL.start - BR_GOAL.weight) * done / total;
  return { avg: Math.round(w7.m * 10) / 10, diff: p7 ? Math.round((w7.m - p7.m) * 10) / 10 : null, target: Math.round(target * 10) / 10, onTrack: w7.m <= target + 0.4 };
}
function brWeek(t) {
  const days = lastDays(7, t), H0 = hl().days;
  const trainDays = days.filter(d => (H0[d] || {}).train >= 10 || (H0[d] || {}).active >= 500).length;
  const s = brStats('sleep', days), st = brStats('steps', days);
  return { trainDays, sleep: s ? Math.round(s.m * 10) / 10 : null, steps: st ? Math.round(st.m) : null, have: days.filter(d => H0[d] && Object.keys(H0[d]).some(k => k !== 'meals')).length };
}
function brToday(t, rd) {
  const wd = new Date(t + 'T12:00:00').getDay();
  let plan = BR_PLAN[wd];
  if (wd === 3 && t < '2026-12-07') plan = 'Spaziergang 30 Min. (Laufen startet am 07.12.)';
  if (rd && rd.v < 40) plan = 'Erholung: Spaziergang oder Mobility statt ' + plan;
  else if (rd && rd.v < 55 && /Gym|Laufen|Intervalle/.test(plan)) plan += ' – heute nur locker';
  return plan + ' · Hand schonen: keine Stütz-Übungen ohne Physio-Freigabe.';
}
function brLastSync() {
  const H0 = hl().days, keys = Object.keys(H0).filter(d => /^\d{4}-/.test(d) && H0[d] && (H0[d].src === 'Apple Health' || H0[d].steps != null || H0[d].sleep != null)).sort();
  return keys.length ? keys[keys.length - 1] : '';
}
function bridgeCard() {
  if (typeof hl !== 'function') return '';
  const t = H.today(), rd = brReadiness(t), lr = brLoadRatio(t), wt = brWeight(t), wk = brWeek(t), last = brLastSync();
  const fresh = last && last >= H.add(t, -1);
  const cell = (title, val, sub, cls) => `<div class="br-cell ${cls || ''}"><small>${esc(title)}</small><b>${esc(val)}</b><span>${esc(sub || '')}</span></div>`;
  return `<section class="card wide br"><h2>🔗 Health-Brücke · Coach<small>${fresh ? 'Daten aktuell' : last ? 'letzte Daten ' + H.fd(last) : 'noch keine Uhrdaten'}</small></h2>
    <div class="hint">Dein eigener Ersatz für athletedata: Apple Health → Kurzbefehl → Google Drive → Hub. Kostenlos, ohne Abo; ausgewertet wird nur hier im Hub.</div>
    <div class="br-grid">
      ${cell('Bereitschaft', rd ? rd.v + '/100' : '–', rd ? rd.verdict : 'braucht HRV/Ruhepuls oder Schlaf', rd ? (rd.v >= 55 ? 'good' : rd.v >= 40 ? 'warn' : 'bad') : '')}
      ${cell('Belastung 7 ↔ 28 Tage', lr ? lr.r.toLocaleString('de-DE') : '–', lr ? lr.band : 'ab ca. 10 Tagen mit Training/Aktivenergie', lr ? (lr.r <= 1.3 && lr.r >= 0.8 ? 'good' : lr.r <= 1.5 ? 'warn' : 'bad') : '')}
      ${cell('Gewicht Ø 7 Tage', wt ? wt.avg.toLocaleString('de-DE') + ' kg' : '–', wt ? 'Pfad heute ' + wt.target.toLocaleString('de-DE') + ' kg' + (wt.diff != null ? ' · ' + (wt.diff > 0 ? '+' : '') + wt.diff.toLocaleString('de-DE') + ' kg zur Vorwoche' : '') : 'Ziel 72 kg bis 26.01.2027', wt ? (wt.onTrack ? 'good' : 'warn') : '')}
      ${cell('Woche', wk.trainDays + ' Trainingstage', (wk.sleep != null ? 'Ø ' + wk.sleep.toLocaleString('de-DE') + ' h Schlaf' : 'Schlaf fehlt') + (wk.steps != null ? ' · Ø ' + wk.steps.toLocaleString('de-DE') + ' Schritte' : ''), wk.trainDays >= 4 ? 'good' : wk.trainDays >= 2 ? 'warn' : '')}
    </div>
    <div class="br-today"><b>Heute:</b> ${esc(brToday(t, rd))}</div>
    ${rd && rd.why.length ? `<div class="hint">Grundlage: ${esc(rd.why.join(' · '))}${rd.basis < 14 ? ' – Basis noch dünn (' + rd.basis + ' Tage), wird mit jedem Tag genauer.' : ''}</div>` : ''}
    <div class="btns">${ART.mcp ? `<button class="btn" data-act="hdrive">${S.settings.driveHealth ? 'Jetzt abrufen' : 'Brücke einschalten'}</button>` : ''}<button class="btn ghost" data-act="brHelp">Einrichtung</button></div></section>`;
}
function bridgeHelp() {
  openDlg(`<h3>Health-Brücke einrichten</h3><ol class="steps">
    <li><b>Uhr → Apple Health:</b> Mi Fitness bzw. Garmin Connect → Apple Health einschalten.</li>
    <li><b>Kurzbefehl „Lebenshub Gesundheit“</b> bauen (Anleitung ANLEITUNG-APPLE-HEALTH.md): liest Schlaf, Ruhepuls, HRV, Schritte, Aktivenergie, Gewicht, Trainingsminuten, VO₂max, Körperfett und Distanz und speichert <i>lebenshub-gesundheit-JJJJ-MM-TT.txt</i> in Google Drive.</li>
    <li><b>Automation</b> in Kurzbefehle: täglich 08:00 „Sofort ausführen“.</li>
    <li><b>Verlauf nachholen</b> (einmalig): Kurzbefehl „Lebenshub Verlauf“ schreibt die letzten 30 Tage in <i>lebenshub-gesundheit-verlauf.txt</i> – der Hub übernimmt alle Tage auf einmal.</li>
    <li>Hier „Brücke einschalten“ antippen und Google Drive erlauben. Danach holt der Hub die Werte beim Öffnen einmal täglich.</li></ol>
    <div class="hint">Fehlende Werte sind kein Problem – jede Kennzahl erscheint, sobald genug Tage da sind.</div><div class="btns"><button class="btn" value="cancel" formnovalidate>Schließen</button></div>`, () => {});
}
function bridgeAct(act) {
  if (act === 'brHelp') { bridgeHelp(); return true; }
  return false;
}
/* Kurzfassung für Claude-Jobs und Odi */
function bridgeSnapshotText() {
  const t = H.today(), rd = brReadiness(t), lr = brLoadRatio(t), wt = brWeight(t), wk = brWeek(t);
  return JSON.stringify({ bereitschaft: rd && { wert: rd.v, urteil: rd.verdict }, belastung: lr && { verhaeltnis: lr.r, einordnung: lr.band }, gewicht: wt, woche: wk, heute: brToday(t, rd), letzteDaten: brLastSync() });
}
