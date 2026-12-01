/* Lebenshub – Lernen & Muster (Ideen aus Readwise und Exist.io, ohne Fremd-App):
   1) „Wissen auffrischen“: täglich bis zu 3 Wissenseinträge in wachsenden Abständen (1, 3, 7, 14, 30, 60, 120 Tage) – so bleibt Gelesenes hängen.
   2) „Heute lesen“: ein Eintrag aus „Zu lesen“ pro Tag (Promotion und eigene Projekte zuerst) gegen den Lesestau.
   3) „Muster“: Zusammenhänge in den Gesundheitsdaten (z. B. Schlaf ↔ Energie) aus den letzten 60 Tagen, erst ab 7 gemeinsamen Tagen.
   Daten: S.review = { k: { <knowId>: { n, next, last } }, day, pick: [ids], readDay, readPick } */
'use strict';
const RV_GAPS = [1, 3, 7, 14, 30, 60, 120];
const RV_SKIP = /Briefing|Deal-Radar|Themenbriefing|Wochenstand|Zahlenlieferung|Lebenshub-Check|Gesendete Mails|Antworten Akquise|Verdienstabrechnung/i;
function rv() { if (!S.review || typeof S.review !== 'object') S.review = {}; if (!S.review.k || typeof S.review.k !== 'object') S.review.k = {}; return S.review; }
function rvCandidates() {
  const K = typeof know === 'function' ? know() : [];
  return K.filter(k => k && k.id && (k.status === 'Gelesen' || k.status === 'Verarbeitet') && !RV_SKIP.test(k.title || '') && ((k.points && k.points.length) || (k.summary || '').length > 80));
}
function rvToday() {
  const R = rv(), t = H.today();
  if (R.day === t && Array.isArray(R.pick)) return R.pick.map(id => know().find(k => k.id === id)).filter(Boolean);
  const C2 = rvCandidates();
  const due = C2.filter(k => R.k[k.id] && R.k[k.id].next <= t).sort((a, b) => R.k[a.id].next.localeCompare(R.k[b.id].next));
  const fresh = C2.filter(k => !R.k[k.id]).sort((a, b) => String(b.added || '').localeCompare(String(a.added || '')));
  const pick = due.concat(fresh).slice(0, 3);
  R.day = t; R.pick = pick.map(k => k.id);
  return pick;
}
function rvRead() {
  const R = rv(), t = H.today(), K = typeof know === 'function' ? know() : [];
  if (R.readDay === t && R.readPick) { const k = K.find(x => x.id === R.readPick); if (k && k.status === 'Zu lesen') return k; }
  const prio = k => ((k.tags || []).some(x => /Promotion|Heideck|EnHyTech|FlexGrid|BESS/i.test(x)) ? 0 : 1);
  const q = K.filter(k => k.status === 'Zu lesen' && !RV_SKIP.test(k.title || '')).sort((a, b) => prio(a) - prio(b) || String(a.added || '').localeCompare(String(b.added || '')));
  R.readDay = t; R.readPick = q[0] ? q[0].id : '';
  return q[0] || null;
}
function rvMark(id, ok) {
  const R = rv(), t = H.today(), cur = R.k[id] || { n: 0 };
  const n = ok ? Math.min(cur.n + 1, RV_GAPS.length) : 0;
  R.k[id] = { n, last: t, next: H.add(t, RV_GAPS[Math.max(0, n - 1)] || 1) };
  R.pick = (R.pick || []).filter(x => x !== id);
}
function reviewCard() {
  const K = typeof know === 'function' ? know() : [];
  if (!K.length) return '';
  const items = rvToday(), rd = rvRead(), toRead = K.filter(k => k.status === 'Zu lesen').length;
  const pts = k => (k.points && k.points.length ? k.points.slice(0, 3) : [String(k.summary || '').slice(0, 220)]).map(p => `<li>${esc(String(p).slice(0, 220))}</li>`).join('');
  const rows = items.map(k => `<details class="rv"><summary><b>${esc(k.title)}</b><small>${esc((k.tags || []).slice(0, 3).join(' · '))}</small></summary>
      <div class="hint">Erinnerst du dich an die Kernaussagen? Erst überlegen, dann aufklappen lesen.</div><ul>${pts(k)}</ul>
      <div class="btns"><button class="btn" data-act="rvOk" data-v="${esc(k.id)}">Wusste ich ✓</button><button class="btn ghost" data-act="rvAgain" data-v="${esc(k.id)}">Nochmal</button></div></details>`).join('');
  return `<section class="card wide"><h2>🔁 Wissen auffrischen<small>${items.length ? items.length + ' heute' : 'erledigt'}</small></h2>
    <div class="hint">Wie Readwise: Gelesenes kommt in wachsenden Abständen wieder (1, 3, 7, 14 … Tage), damit es hängen bleibt.</div>
    ${rows || '<div class="empty">Für heute alles wiederholt.</div>'}
    ${rd ? `<div class="rv-read"><div class="job-h">Heute lesen · ${toRead} im Lesestau</div><b>${esc(rd.title)}</b>${rd.summary ? `<p class="hint">${esc(String(rd.summary).slice(0, 260))}</p>` : ''}
      <div class="btns">${/^https:\/\//.test(rd.url || '') ? `<a class="btn ghost" href="${esc(rd.url)}" target="_blank" rel="noopener">Öffnen</a>` : ''}<button class="btn" data-act="rvRead" data-v="${esc(rd.id)}">Gelesen</button><button class="btn ghost" data-act="rvSkip">Anderer</button></div></div>` : ''}</section>`;
}
/* Muster in den Gesundheitsdaten (Pearson-Korrelation, mindestens 7 gemeinsame Tage) */
const RV_PAIRS = [['sleep', 'energy', 'Schlaf', 'Energie'], ['sleep', 'mood', 'Schlaf', 'Stimmung'], ['steps', 'mood', 'Schritte', 'Stimmung'], ['active', 'sleep', 'Aktivenergie', 'Schlaf des Tages'], ['stress', 'sleep', 'Stress', 'Schlaf'], ['hrv', 'energy', 'HRV', 'Energie'], ['sore', 'energy', 'Muskelkater', 'Energie']];
function rvCorr(a, b) {
  const n = a.length; if (n < 7) return null;
  const ma = a.reduce((s, x) => s + x, 0) / n, mb = b.reduce((s, x) => s + x, 0) / n;
  let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const da = a[i] - ma, db = b[i] - mb; sab += da * db; saa += da * da; sbb += db * db; }
  return saa && sbb ? sab / Math.sqrt(saa * sbb) : null;
}
function rvPatterns() {
  if (typeof hl !== 'function' || typeof lastDays !== 'function') return [];
  const D = hl().days || {}, days = lastDays(60), out = [];
  RV_PAIRS.forEach(([x, y, lx, ly]) => {
    const A = [], B = [];
    days.forEach(d => { const v = D[d] || {}; if (v[x] != null && v[y] != null && isFinite(v[x]) && isFinite(v[y])) { A.push(+v[x]); B.push(+v[y]); } });
    const r = rvCorr(A, B);
    if (r != null && Math.abs(r) >= 0.3) out.push({ lx, ly, r: Math.round(r * 100) / 100, n: A.length });
  });
  return out.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
}
function patternCard() {
  if (typeof hl !== 'function') return '';
  const P = rvPatterns(), have = Object.keys(hl().days || {}).length;
  const txt = p => `Mehr ${p.lx} geht bei dir mit ${p.r > 0 ? 'mehr' : 'weniger'} ${p.ly} einher`;
  return `<section class="card"><h2>📈 Muster<small>letzte 60 Tage</small></h2>
    <div class="hint">Wie Exist.io: Der Hub sucht Zusammenhänge in deinen Tageswerten. Das sind Hinweise, keine Beweise für Ursache und Wirkung.</div>
    ${P.length ? P.map(p => `<div class="row"><div class="t">${esc(txt(p))}<small>r = ${p.r.toLocaleString('de-DE')} · ${p.n} Tage · ${Math.abs(p.r) >= 0.5 ? 'deutlich' : 'leicht'}</small></div></div>`).join('')
      : `<div class="empty">Noch zu wenig Daten (${have} Tage erfasst). Ab etwa 7 Tagen mit Check-in (Stimmung, Energie) und Uhrwerten erscheinen hier deine Muster.</div>`}</section>`;
}
function reviewAct(act, b) {
  if (act === 'rvOk' || act === 'rvAgain') { rvMark(b.dataset.v, act === 'rvOk'); save(act === 'rvOk' ? 'Weiter so – kommt später wieder' : 'Kommt morgen nochmal'); return true; }
  if (act === 'rvRead') { const k = know().find(x => x.id === b.dataset.v); if (k) { k.status = 'Gelesen'; rv().readPick = ''; rv().readDay = ''; } save('Als gelesen markiert'); return true; }
  if (act === 'rvSkip') { const R = rv(), K = know().filter(k => k.status === 'Zu lesen' && !RV_SKIP.test(k.title || '')); const i = K.findIndex(k => k.id === R.readPick); R.readPick = (K[(i + 1) % Math.max(1, K.length)] || {}).id || ''; save(); return true; }
  return false;
}
