/* Lebenshub – Ausbaustufe 5: Gesundheit & Training ohne Uhr-Zwang.
   1 Training mit einem Tipp buchen · 2 Laufplan Geh-Lauf (8 Wochen ab 07.12.) · 3 Physio-Freigabe für die Hand · 4 Gewicht schnell
   5 Bettzeit aus Weckzeit + Schlafziel · 6 Eiweiß +20 g · 7 Gesundheit im Wochenbericht · 8 Gewichtsverlauf (30 Tage)
   9 Trainingstage gegen Plan · 10 Erholungswarnung bei zwei schwachen Tagen. Daten: S.settings.wake, S.settings.handOk */
'use strict';
const B5_RUN_START = '2026-12-07';
const B5_RUN = ['8× (1 Min. laufen / 2 Min. gehen)', '8× (1,5 / 1,5)', '6× (2 / 1)', '5× (3 / 1)', '4× (5 / 1)', '3× (7 / 1)', '2× (10 / 1)', '20 Min. am Stück locker'];
function b5RunToday(t) { const w = Math.floor(bxDays(B5_RUN_START, t) / 7); return w < 0 ? null : B5_RUN[Math.min(w, B5_RUN.length - 1)] + (w >= B5_RUN.length ? ' – danach steigern' : ' (Woche ' + (w + 1) + ')'); }
/* Laufplan und Hand-Freigabe in den Tagesvorschlag der Brücke einbauen */
if (typeof brToday === 'function') {
  const b5BrOrig = brToday;
  brToday = function (t, rd) {
    let s = b5BrOrig(t, rd); const r = b5RunToday(t);
    if (r && /Laufen|lockerer Lauf/.test(s)) s = s.replace(/Laufen: Geh-Lauf-Intervalle|Optional: lockerer Lauf/, m => m + ' · ' + r);
    if (S.settings.handOk) s = s.replace(' · Hand schonen: keine Stütz-Übungen ohne Physio-Freigabe.', ' · Hand freigegeben: Stütz-Übungen langsam steigern.');
    return s;
  };
}
const B5_TRAIN = [['Home A', 15], ['Home B', 15], ['Gym', 50], ['Laufen', 30], ['Spaziergang', 30], ['Rad', 40]];
function b5Day(d) { return typeof hday === 'function' ? hday(d || H.today()) : ((hl().days[d || H.today()] = hl().days[d || H.today()] || { meals: [] })); }
function quickHealthCard() {
  if (typeof hl !== 'function') return '';
  const t = H.today(), d = hl().days[t] || {}, prot = (d.meals || []).reduce((s, m) => s + (m.p || 0), 0), goalP = (hl().goals && hl().goals.protein) || 150;
  return `<section class="card wide b5-quick"><h2>Schnell erfassen<small>heute</small></h2>
    <div class="b5-row"><span>Training</span><div class="b3-toggles">${B5_TRAIN.map(([n, m]) => `<button class="chip" data-act="b5Tr" data-v="${m}" data-n="${n}">${n} ${m}′</button>`).join('')}</div></div>
    <div class="b5-row"><span>Gewicht</span><div class="askbar"><input id="b5W" type="number" step="0.1" inputmode="decimal" placeholder="${d.weight ? String(d.weight).replace('.', ',') : 'kg'}"><button class="btn ghost" data-act="b5Wsave">OK</button></div></div>
    <div class="b5-row"><span>Eiweiß</span><div><b>${prot} g</b> von ${goalP} g <button class="chip" data-act="b5P">+20 g</button></div></div>
    ${d.train ? `<div class="hint">Heute schon ${d.train} Min. Training gebucht.</div>` : ''}</section>`;
}
function b5Spark(field, days) {
  const t = H.today(), pts = []; for (let i = days - 1; i >= 0; i--) { const d = H.add(t, -i), v = (hl().days[d] || {})[field]; if (v != null) pts.push([days - 1 - i, v]); }
  if (pts.length < 3) return '';
  const vs = pts.map(p => p[1]), lo = Math.min(...vs), hi = Math.max(...vs), W = 300, Hh = 60, sx = x => x / (days - 1) * W, sy = v => hi === lo ? Hh / 2 : Hh - 6 - (v - lo) / (hi - lo) * (Hh - 12);
  return `<svg viewBox="0 0 ${W} ${Hh}" class="b5-spark" role="img" aria-label="Verlauf ${field} ${days} Tage, von ${vs[0]} bis ${vs[vs.length - 1]}"><polyline fill="none" stroke="var(--ac)" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => sx(p[0]).toFixed(1) + ',' + sy(p[1]).toFixed(1)).join(' ')}"/><circle cx="${sx(pts[pts.length - 1][0]).toFixed(1)}" cy="${sy(vs[vs.length - 1]).toFixed(1)}" r="3.5" fill="var(--ac)"/></svg><div class="b5-spark-l"><span>${String(lo).replace('.', ',')}</span><span>${String(hi).replace('.', ',')}</span></div>`;
}
function weightCard() {
  const sp = b5Spark('weight', 30); if (!sp) return '';
  return `<section class="card"><h2>Gewicht · 30 Tage<small>Ziel 72 kg bis 26.01.</small></h2>${sp}</section>`;
}
/* ---------- 5 Bettzeit ---------- */
function bedCard() {
  const hr = new Date().getHours(); if (hr < 19) return '';
  const wake = S.settings.wake || '06:30', goal = (hl().goals && hl().goals.sleep) || 7.5, [h, m] = wake.split(':').map(Number);
  let mins = h * 60 + m - Math.round(goal * 60) - 20; if (mins < 0) mins += 1440;
  const bed = String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  return `<section class="card b5-bed"><h2>Bettzeit ${bed}<small>Wecker ${wake} · ${String(goal).replace('.', ',')} Std.</small></h2><div class="hint">20 Min. zum Einschlafen eingerechnet. Ab jetzt: Bildschirm dimmen, kein Koffein, Zimmer kühl.</div>
    <div class="btns"><button class="btn ghost" data-act="b5Wake">Weckzeit ändern</button></div></section>`;
}
/* ---------- 9 Trainingstage + 10 Erholungswarnung ---------- */
function coachExtraCard() {
  if (typeof brReadiness !== 'function') return '';
  const t = H.today(), wk = bxWeekKey(t), plan = 5; let tr = 0;
  for (let i = 0; i < 7; i++) { const d = H.add(wk, i); if (d > t) break; const x = hl().days[d] || {}; if ((x.train || 0) >= 10) tr++; }
  const r0 = brReadiness(t), r1 = brReadiness(H.add(t, -1)), low = r0 && r1 && r0.v < 40 && r1.v < 40;
  const hand = S.settings.handOk;
  return `<section class="card b5-coach"><h2>Trainingswoche<small>${tr} von ${plan} Tagen</small></h2><div class="bx-bar"><span style="width:${Math.min(100, tr / plan * 100)}%"></span></div>
    ${low ? '<div class="hint" style="color:var(--wr)"><b>Zwei Tage in Folge niedrige Bereitschaft.</b> Heute Erholung: Spaziergang, früh schlafen, viel trinken.</div>' : ''}
    <div class="kv"><span>Hand</span><span>${hand ? 'Physio-Freigabe erteilt' : 'noch keine Physio-Freigabe – keine Stütz-Übungen'}</span></div>
    <div class="btns"><button class="btn ghost" data-act="b5Hand">${hand ? 'Freigabe zurücknehmen' : 'Physio hat freigegeben'}</button></div></section>`;
}
function b5WeekHealth() {
  const t = H.today(); let tr = 0, sl = [], w = [];
  for (let i = 0; i < 7; i++) { const x = hl().days[H.add(t, -i)] || {}; if ((x.train || 0) >= 10) tr++; if (x.sleep != null) sl.push(x.sleep); if (x.weight != null) w.push(x.weight); }
  const avg = a => a.length ? (a.reduce((s, v) => s + v, 0) / a.length).toLocaleString('de-DE', { maximumFractionDigits: 1 }) : '–';
  return 'Gesundheit: ' + tr + ' Trainingstage · Ø ' + avg(sl) + ' h Schlaf · Ø ' + avg(w) + ' kg';
}
if (typeof b2WeekText === 'function') { const b5WtOrig = b2WeekText; b2WeekText = function () { return b5WtOrig().replace('\nÜberfällig:', '\n' + b5WeekHealth() + '\nÜberfällig:'); }; }

function b5Act(act, b) {
  const v = b && b.dataset.v, t = H.today();
  switch (act) {
    case 'b5Tr': { const d = b5Day(t); d.train = (d.train || 0) + (+v || 0); d.note = ((d.note ? d.note + ' · ' : '') + b.dataset.n).slice(0, 500); save(b.dataset.n + ' gebucht (' + v + ' Min.)'); return true; }
    case 'b5Wsave': { const x = parseFloat(String(($('b5W') || {}).value || '').replace(',', '.')); if (x > 35 && x < 250) { healthTool('set_health_day', { weight: x }); save('Gewicht ' + String(x).replace('.', ',') + ' kg'); } else toast('Bitte Gewicht in kg.'); return true; }
    case 'b5P': healthTool('add_meal', { description: 'Eiweiß-Snack', protein: 20, kcal: 120 }); save('+20 g Eiweiß'); return true;
    case 'b5Wake': askText('Weckzeit (HH:MM)', '06:30').then(x => { x = (x || '').trim(); if (/^\d{1,2}:\d{2}$/.test(x)) { S.settings.wake = x.padStart(5, '0'); save('Weckzeit ' + S.settings.wake); } }); return true;
    case 'b5Hand': S.settings.handOk = !S.settings.handOk; save(S.settings.handOk ? 'Freigabe notiert – langsam steigern' : 'Zurückgenommen'); return true;
  }
  return false;
}
document.addEventListener('keydown', e => { if (e.target && e.target.id === 'b5W' && e.key === 'Enter') { e.preventDefault(); const bt = document.querySelector('[data-act=b5Wsave]'); if (bt) bt.click(); } });
HUB_CARDS.health = (HUB_CARDS.health || []).concat([quickHealthCard, coachExtraCard, weightCard]);
HUB_CARDS.today.push(bedCard);
HUB_ACTS.push(b5Act);
B3_CARDS.push(['quickHealthCard', 'Gesundheit schnell erfassen'], ['coachExtraCard', 'Trainingswoche'], ['weightCard', 'Gewichtsverlauf'], ['bedCard', 'Bettzeit']);
