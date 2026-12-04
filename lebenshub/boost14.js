/* Lebenshub – Ausbaustufe 14: Gesundheit 2.
   1 Wasser (Gläser à 250 ml) · 2 Hand-Reha-Log (Übungen ohne Stützen, Schmerz 0–10) · 3 Schritte-Wochenschnitt · 4 Eiweiß-Schnellwahl (~30 g)
   5 Kalorienbilanz der Woche · 6 Schlaf-Regelmäßigkeit · 7 5-Minuten-Mobility (handschonend) · 8 Vorsorge-Termine mit Fälligkeit
   9 Gewichts-Prognose (Trend 21 Tage → 72 kg) · 10 Coach-Check mit Odi
   Daten: day.water, day.mob, day.pain, day.rehab, S.prev = [{id, n, every (Monate), last}] – Orientierung, keine Diagnose. */
'use strict';
function b14D(d) { return typeof hday === 'function' ? hday(d) : b5Day(d); }
function b14Days(n, f) { const t = H.today(), out = []; for (let i = n - 1; i >= 0; i--) { const d = H.add(t, -i), x = (hl().days || {})[d] || {}; out.push(f(x, d)); } return out; }
const b14Avg = a => { const v = a.filter(x => x != null && !isNaN(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
/* ---------- 1 Wasser ---------- */
function waterCard() {
  if (typeof hl !== 'function') return '';
  const d = (hl().days || {})[H.today()] || {}, w = d.water || 0, goal = 10;
  return `<section class="card b14-water"><h2>💧 Wasser<small>${(w * 0.25).toLocaleString('de-DE')} von 2,5 l</small></h2><div class="b14-glasses">${Array.from({ length: goal }, (_, i) => `<span class="${i < w ? 'on' : ''}"></span>`).join('')}</div>
    <div class="btns"><button class="btn ghost" data-act="b14Water" data-v="1">+1 Glas</button>${w ? '<button class="btn ghost" data-act="b14Water" data-v="-1">−1</button>' : ''}</div></section>`;
}
/* ---------- 2 Hand-Reha ---------- */
const B14_REHAB = ['Faust schließen/öffnen 10×', 'Finger einzeln strecken 10×', 'Handgelenk kreisen ohne Last 10×', 'Daumen zu jeder Fingerspitze 10×', 'Knete/Schwamm drücken (nur wenn schmerzfrei)'];
function rehabCard() {
  if (S.settings.handOk || typeof hl !== 'function') return '';
  const t = H.today(), d = (hl().days || {})[t] || {}, R = d.rehab || [], P = b14Days(14, x => x.pain), pv = P.filter(x => x != null);
  return `<section class="card b14-rehab"><h2>Hand-Reha<small>${R.length} von ${B14_REHAB.length} heute</small></h2><div class="hint">Nur Bewegung ohne Stützen und Gewicht – bis die Physio freigibt. Schmerz über 3 → aufhören.</div>
    ${B14_REHAB.map((x, i) => `<label class="b8-chk"><input type="checkbox" data-act="b14Rehab" data-v="${i}" ${R.includes(i) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}
    <div class="b5-row"><span>Schmerz</span><div class="b3-toggles">${[0, 1, 2, 3, 4, 5, 6].map(n => `<button class="chip ${d.pain === n ? 'on' : ''}" data-act="b14Pain" data-v="${n}">${n}</button>`).join('')}</div></div>
    ${pv.length >= 3 ? `<div class="hint">Schmerz 14 Tage: ${pv.join(' · ')} ${pv[pv.length - 1] < pv[0] ? '↘ wird besser' : pv[pv.length - 1] > pv[0] ? '↗ beobachten, Physio fragen' : ''}</div>` : ''}</section>`;
}
/* ---------- 3+5 Woche: Schritte, Kalorien ---------- */
function weekBodyCard() {
  if (typeof hl !== 'function') return '';
  const G = hl().goals || {}, st = b14Avg(b14Days(7, x => x.steps)), kc = b14Days(7, x => (x.meals || []).reduce((s, m) => s + (m.kcal || 0), 0) || null), ka = b14Avg(kc), pr = b14Avg(b14Days(7, x => (x.meals || []).reduce((s, m) => s + (m.p || 0), 0) || null));
  if (st == null && ka == null) return '';
  const r = (v, g) => g ? `<span class="${v >= g ? 'b14-ok' : 'b14-lo'}">${Math.round(v).toLocaleString('de-DE')}</span> / ${g.toLocaleString('de-DE')}` : Math.round(v).toLocaleString('de-DE');
  return `<section class="card b14-week"><h2>Körper · 7 Tage Ø</h2>${st != null ? `<div class="kv"><span>Schritte</span><span>${r(st, G.steps || 8000)}</span></div>` : ''}${ka != null ? `<div class="kv"><span>kcal (erfasste Tage)</span><span>${r(ka, G.kcal || 0)}</span></div>` : ''}${pr != null ? `<div class="kv"><span>Eiweiß g</span><span>${r(pr, G.protein || 150)}</span></div>` : ''}
    <div class="hint">${kc.filter(Boolean).length < 4 ? 'Weniger als 4 Tage Essen erfasst – Bilanz ist grob.' : 'Für 72 kg bis Ende Januar: leichtes Defizit, Eiweiß hoch halten.'}</div></section>`;
}
/* ---------- 4 Eiweiß-Schnellwahl ---------- */
const B14_PRO = [['Skyr 250 g', 28, 160], ['Magerquark 250 g', 30, 170], ['3 Eier', 20, 230], ['Hähnchen 150 g', 35, 170], ['Thunfisch-Dose', 28, 130], ['Protein-Shake', 25, 120], ['Linsen 200 g gekocht', 18, 230], ['Hüttenkäse 200 g', 24, 180]];
function proteinCard() {
  if (typeof hl !== 'function' || typeof healthTool !== 'function') return '';
  const d = (hl().days || {})[H.today()] || {}, p = (d.meals || []).reduce((s, m) => s + (m.p || 0), 0), g = (hl().goals && hl().goals.protein) || 150; if (p >= g) return '';
  return `<section class="card b14-pro"><h2>Eiweiß nachlegen<small>noch ${g - p} g</small></h2><div class="b3-toggles">${B14_PRO.map(([n, pp, k], i) => `<button class="chip" data-act="b14Pro" data-v="${i}">${esc(n)} · ${pp} g</button>`).join('')}</div></section>`;
}
/* ---------- 6 Schlaf-Regelmäßigkeit ---------- */
function sleepRegCard() {
  if (typeof hl !== 'function') return '';
  const S7 = b14Days(7, x => x.sleep).filter(x => x != null); if (S7.length < 4) return '';
  const a = b14Avg(S7), sd = Math.sqrt(S7.reduce((s, x) => s + (x - a) * (x - a), 0) / S7.length), short = S7.filter(x => x < 6.5).length;
  return `<section class="card b14-sleep"><h2>Schlaf · 7 Tage<small>Ø ${a.toLocaleString('de-DE', { maximumFractionDigits: 1 })} h · ±${sd.toLocaleString('de-DE', { maximumFractionDigits: 1 })}</small></h2>
    <div class="hint">${sd > 1 ? 'Sehr schwankend – feste Bettzeit bringt mehr als ein langer Samstag.' : short >= 3 ? short + ' kurze Nächte (< 6,5 h). Heute 30 Min. früher ins Bett.' : 'Gleichmäßig – weiter so.'}</div></section>`;
}
/* ---------- 7 Mobility ---------- */
const B14_MOB = ['Katze-Kuh im Stehen (Hände auf Oberschenkel)', 'Hüftbeuger-Dehnung je Seite 30 s', 'Brustwirbelsäule rotieren im Sitzen', 'Nacken seitlich dehnen', 'Wadendehnung an der Wand (Unterarme, nicht Hände)'];
function mobCard() {
  if (typeof hl !== 'function') return '';
  const d = (hl().days || {})[H.today()] || {}, M = d.mob || []; if (M.length >= B14_MOB.length) return '';
  return `<section class="card b14-mob"><h2>5 Min. Mobility<small>${M.length}/${B14_MOB.length}</small></h2><div class="hint">Handschonend – ideal nach langem Sitzen.</div>${B14_MOB.map((x, i) => `<label class="b8-chk"><input type="checkbox" data-act="b14Mob" data-v="${i}" ${M.includes(i) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</section>`;
}
/* ---------- 8 Vorsorge ---------- */
function b14Prev() { if (!Array.isArray(S.prev)) S.prev = [['Zahnarzt-Kontrolle', 6], ['Professionelle Zahnreinigung', 12], ['Hausarzt Check-up', 36], ['Hautkrebs-Screening', 24], ['Augenarzt / Sehtest', 24], ['Impfstatus prüfen (Tetanus, Grippe)', 12]].map(([n, e]) => ({ id: uid(), n, every: e, last: '' })); return S.prev; }
function b14PrevDue(p) { if (!p.last) return null; const d = new Date(p.last + 'T12:00:00'); d.setMonth(d.getMonth() + p.every); return d.toISOString().slice(0, 10); }
function prevCard() {
  const t = H.today(), P = b14Prev().map(p => ({ p, due: b14PrevDue(p) })), over = P.filter(x => !x.due || x.due <= H.add(t, 30));
  return `<section class="card b14-prev"><h2>Vorsorge<small>${over.length} fällig/unbekannt</small></h2>${P.map(({ p, due }) => `<div class="row"><div class="t">${esc(p.n)}<small>${p.last ? 'zuletzt ' + H.fd(p.last) + ' · fällig ' + H.fd(due) : 'wann zuletzt? – antippen'}${due && due <= t ? ' · überfällig' : ''}</small></div><button class="chip" data-act="b14PrevSet" data-id="${p.id}">Datum</button></div>`).join('')}</section>`;
}
function prevTodayCard() { const t = H.today(), L = b14Prev().filter(p => { const d = b14PrevDue(p); return d && d <= t; }); if (!L.length) return ''; return `<section class="card b14-prevt"><h2>Vorsorge fällig<small>${L.length}</small></h2><div class="hint">${L.map(p => esc(p.n)).join(' · ')} – Termin ausmachen.</div><div class="btns"><button class="btn ghost" data-act="tab" data-v="health">Ansehen</button></div></section>`; }
/* ---------- 9 Gewichts-Prognose ---------- */
function b14Forecast(target) {
  const pts = []; b14Days(21, (x, d) => { if (x.weight != null) pts.push([bxDays(H.today(), d), x.weight]); });
  if (pts.length < 5) return null;
  const n = pts.length, sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0), sxx = pts.reduce((s, p) => s + p[0] * p[0], 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0);
  const k = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1), b = (sy - k * sx) / n, now = b;
  const days = k < 0 ? Math.ceil((target - now) / k) : null;
  return { perWeek: k * 7, now, date: days != null && days >= 0 && days < 730 ? H.add(H.today(), days) : null };
}
function forecastCard() {
  const F = b14Forecast(72); if (!F) return '';
  const ok = F.date && F.date <= '2027-01-26';
  return `<section class="card b14-fc"><h2>Gewichts-Trend<small>${F.perWeek > 0 ? '+' : ''}${F.perWeek.toLocaleString('de-DE', { maximumFractionDigits: 2 })} kg/Woche</small></h2><div class="hint">${F.date ? '72 kg erreicht etwa am <b>' + H.fd(F.date) + '</b> – ' + (ok ? 'im Plan (26.01.).' : 'später als geplant; 200 kcal weniger oder 2.000 Schritte mehr pro Tag.') : 'Aktuell kein Abwärtstrend – Kalorien eine Woche ehrlich erfassen.'}</div></section>`;
}
/* ---------- 10 Coach-Check ---------- */
function b14CoachText() { return 'Coach-Check für meine letzte Woche. ' + (typeof b5WeekHealth === 'function' ? b5WeekHealth() : '') + '. Schritte Ø ' + Math.round(b14Avg(b14Days(7, x => x.steps)) || 0) + '. Wasser Ø ' + ((b14Avg(b14Days(7, x => x.water)) || 0) * 0.25).toFixed(1) + ' l. Hand: ' + (S.settings.handOk ? 'freigegeben' : 'noch keine Physio-Freigabe – keine Stütz-Übungen') + '. Ziel 72 kg bis 26.01. Gib mir für die nächste Woche genau 3 konkrete Änderungen (Training, Essen, Schlaf), realistisch neben Job und IPMA.'; }
function coachCheckCard() { if (new Date().getDay() !== 0 && new Date().getDay() !== 1) return ''; return `<section class="card b14-coach"><h2>Coach-Check<small>Wochenstart</small></h2><div class="hint">Odi schaut auf deine Woche und schlägt 3 Änderungen vor.</div><div class="btns"><button class="btn ghost" data-act="b14Coach">Coach-Check starten</button></div></section>`; }

function b14Act(act, b) {
  const v = b && b.dataset.v, t = H.today();
  switch (act) {
    case 'b14Water': { const d = b14D(t); d.water = Math.max(0, (d.water || 0) + (+v)); save(d.water >= 10 ? '💧 Ziel erreicht' : '💧 ' + d.water + ' Gläser'); return true; }
    case 'b14Rehab': { const d = b14D(t), i = +v, R = d.rehab || []; d.rehab = R.includes(i) ? R.filter(x => x !== i) : R.concat(i); save(); return true; }
    case 'b14Pain': { const d = b14D(t); d.pain = +v; save(+v > 3 ? 'Notiert – heute Übungen pausieren' : 'Notiert'); return true; }
    case 'b14Pro': { const x = B14_PRO[+v]; if (x) { healthTool('add_meal', { description: x[0], protein: x[1], kcal: x[2] }); save('+' + x[1] + ' g Eiweiß'); } return true; }
    case 'b14Mob': { const d = b14D(t), i = +v, M = d.mob || []; d.mob = M.includes(i) ? M.filter(x => x !== i) : M.concat(i); if (d.mob.length === B14_MOB.length) { d.train = (d.train || 0) + 5; } save(d.mob.length === B14_MOB.length ? 'Mobility erledigt (+5 Min.)' : ''); return true; }
    case 'b14PrevSet': { const p = b14Prev().find(x => x.id === b.dataset.id); if (p) openDlg(`<h3>${esc(p.n)}</h3><label class="f">Zuletzt am<input type="date" name="d" value="${p.last}"></label><label class="f">Alle … Monate<input type="number" name="e" value="${p.every}" min="1" max="120"></label>` + dlgBtns(), (_, f) => { if (/^\d{4}-/.test(f.d.value)) p.last = f.d.value; p.every = +f.e.value || p.every; save('Gespeichert'); }); return true; }
    case 'b14Coach': TAB = 'chat'; render(); setTimeout(() => { const c = $('chatIn'); if (c) { c.value = b14CoachText(); c.focus(); } }, 50); return true;
  }
  return false;
}
HUB_CARDS.health = (HUB_CARDS.health || []).concat([forecastCard, waterCard, rehabCard, proteinCard, mobCard, weekBodyCard, sleepRegCard, prevCard, coachCheckCard]);
HUB_CARDS.today.push(waterCard, prevTodayCard, coachCheckCard);
HUB_ACTS.push(b14Act);
B3_CARDS.push(['waterCard', 'Wasser'], ['rehabCard', 'Hand-Reha'], ['weekBodyCard', 'Körper 7 Tage'], ['proteinCard', 'Eiweiß nachlegen'], ['sleepRegCard', 'Schlaf-Regelmäßigkeit'], ['mobCard', 'Mobility'], ['prevCard', 'Vorsorge'], ['prevTodayCard', 'Vorsorge fällig'], ['forecastCard', 'Gewichts-Trend'], ['coachCheckCard', 'Coach-Check']);
