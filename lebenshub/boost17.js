/* Lebenshub – Ausbaustufe 17: Finanzen 2.
   1 Vermögensverlauf (12 Monate) · 2 Ausgaben je Kategorie gegen Ø 3 Monate · 3 Versteckte Abos aus Kontoumsätzen · 4 Tatsächliche Sparrate gegen Ziel
   5 Notfall-Ordner · 6 Zu viel Bargeld (Opportunitätskosten) · 7 Aktienquote gegen Zielquote · 8 Freistellungsaufträge (1.000 €)
   9 Tagesbudget für den Rest des Monats · 10 Finanz-Monatsbericht für Odi
   Daten: S.fin.tx (Kontoumsätze, a < 0 = Ausgabe), S.settings.eqTarget, S.fsa = {Bank: €}, S.emerg = [i] – nur Bankname, keine Nummern. */
'use strict';
const b17E = v => b8Eur(v);
function b17Tx() { return typeof bank === 'function' ? bank().tx : []; }
function b17Month(off) { const d = new Date(H.today() + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() - (off || 0)); return d.toISOString().slice(0, 7); }
/* ---------- 1 Vermögensverlauf ---------- */
function b17Hist() { if (typeof fin !== 'function') return []; const by = {}; fin().history.forEach(h => { if (h && h.d && h.total != null) by[h.d.slice(0, 7)] = h; }); return Object.keys(by).sort().slice(-12).map(k => by[k]); }
function netWorthCard() {
  const Hs = b17Hist(); if (Hs.length < 2) return '';
  const v = Hs.map(h => h.total), lo = Math.min(...v), hi = Math.max(...v), W = 300, Hh = 70, sx = i => i / (v.length - 1) * W, sy = x => hi === lo ? Hh / 2 : Hh - 6 - (x - lo) / (hi - lo) * (Hh - 12);
  const last = v[v.length - 1], prev = v[v.length - 2], ytd = Hs.find(h => h.d.slice(0, 4) === H.today().slice(0, 4)), dy = ytd ? last - ytd.total : null;
  return `<section class="card b17-nw"><h2>Vermögensverlauf<small>${Hs.length} Monate</small></h2><svg viewBox="0 0 ${W} ${Hh}" class="b5-spark" role="img" aria-label="Vermögen von ${b17E(v[0])} auf ${b17E(last)}"><polyline fill="none" stroke="var(--ac)" stroke-width="2.5" stroke-linejoin="round" points="${v.map((x, i) => sx(i).toFixed(1) + ',' + sy(x).toFixed(1)).join(' ')}"/></svg>
    <div class="kv"><span>zum Vormonat</span><span class="${last >= prev ? 'b14-ok' : 'b14-lo'}">${last >= prev ? '+' : '−'}${b17E(Math.abs(last - prev))}</span></div>${dy != null ? `<div class="kv"><span>seit Jahresbeginn</span><span class="${dy >= 0 ? 'b14-ok' : 'b14-lo'}">${dy >= 0 ? '+' : '−'}${b17E(Math.abs(dy))}</span></div>` : ''}</section>`;
}
/* ---------- 2 Kategorien ---------- */
function b17Cat(mk) { const o = {}; b17Tx().filter(t => t.a < 0 && t.d && t.d.startsWith(mk)).forEach(t => { o[t.c || 'sonstiges'] = (o[t.c || 'sonstiges'] || 0) - t.a; }); return o; }
function catCard() {
  const T = b17Tx(); if (!T.length) return '';
  const cur = b17Cat(b17Month(0)), prev = [1, 2, 3].map(i => b17Cat(b17Month(i))), cats = Array.from(new Set(Object.keys(cur).concat(...prev.map(Object.keys))));
  const avg = c => prev.reduce((s, p) => s + (p[c] || 0), 0) / 3, day = +H.today().slice(8, 10), dim = new Date(+H.today().slice(0, 4), +H.today().slice(5, 7), 0).getDate(), f = dim / Math.max(1, day);
  const rows = cats.map(c => ({ c, v: cur[c] || 0, a: avg(c), proj: (cur[c] || 0) * f })).filter(r => r.v || r.a).sort((x, y) => y.v - x.v).slice(0, 8);
  if (!rows.length) return '';
  return `<section class="card b17-cat"><h2>Ausgaben ${b17Month(0)}<small>gegen Ø 3 Monate</small></h2>${rows.map(r => `<div class="kv ${r.a && r.proj > r.a * 1.3 && r.v > 50 ? 'warn' : ''}"><span>${esc(r.c)}</span><span>${b17E(r.v)} <small>/ Ø ${b17E(r.a)}</small></span></div>`).join('')}<div class="hint">Orange: auf Kurs, über 30 % mehr als üblich auszugeben (hochgerechnet).</div></section>`;
}
/* ---------- 3 Versteckte Abos ---------- */
function b17Recurring() {
  const T = b17Tx().filter(t => t.a < 0 && t.p && t.p !== 'Privat'), by = {};
  T.forEach(t => { const k = t.p.toLowerCase(); (by[k] = by[k] || { p: t.p, m: new Set(), a: [] }).m.add(t.d.slice(0, 7)); by[k].a.push(-t.a); });
  const known = (typeof life === 'function' ? life().items : []).map(it => ((it.provider || '') + ' ' + it.name).toLowerCase());
  return Object.values(by).filter(x => x.m.size >= 3).map(x => { const s = x.a.slice().sort((a, b) => a - b), med = s[Math.floor(s.length / 2)]; return { p: x.p, months: x.m.size, med, steady: s.every(v => Math.abs(v - med) <= Math.max(2, med * 0.15)) }; })
    .filter(x => x.steady && !known.some(k => k.includes(x.p.toLowerCase().split(/\s+/)[0]))).sort((a, b) => b.med - a.med).slice(0, 6);
}
function aboFindCard() {
  const L = b17Recurring(); if (!L.length) return '';
  return `<section class="card b17-abo"><h2>Regelmäßige Abbuchungen<small>nicht in deinen Verträgen</small></h2>${L.map(x => `<div class="row"><div class="t">${esc(x.p)}<small>~${b17E(x.med)} · ${x.months} Monate</small></div><button class="chip" data-act="b17AboAdd" data-v="${esc(x.p)}" data-a="${x.med.toFixed(2)}">+ Vertrag</button></div>`).join('')}<div class="hint">Brauchst du das noch? Übernehmen, dann siehst du Kündigungsfristen.</div></section>`;
}
/* ---------- 4 Sparrate tatsächlich ---------- */
function b17Saved(mk) { const T = b17Tx().filter(t => t.d && t.d.startsWith(mk)); if (!T.length) return null; return T.reduce((s, t) => s + t.a, 0); }
function saveRateCard() {
  const M = [1, 2, 3].map(i => b17Saved(b17Month(i))).filter(x => x != null); if (!M.length) return '';
  const avg = M.reduce((s, x) => s + x, 0) / M.length, goal = (typeof bxMio === 'function' ? bxMio().rate : 0) || 750;
  return `<section class="card b17-sr"><h2>Tatsächlich gespart<small>Ø ${M.length} Monate, laut Girokonto</small></h2><div class="kv ${avg >= goal ? 'ok' : 'warn'}"><span>Überschuss pro Monat</span><span>${b17E(avg)}</span></div><div class="kv"><span>Ziel (Millionen-Plan)</span><span>${b17E(goal)}</span></div>
    <div class="hint">${avg >= goal ? 'Ziel erreicht – Dauerauftrag aufs Depot prüfen, damit es nicht auf dem Giro liegen bleibt.' : 'Lücke ' + b17E(goal - avg) + '/Monat. Größte Hebel: Fixkosten und Kategorien mit Orange.'}</div></section>`;
}
/* ---------- 5 Notfall-Ordner ---------- */
const B17_EMERG = ['Vorsorgevollmacht', 'Patientenverfügung', 'Testament oder bewusste Entscheidung dagegen', 'Übersicht Konten & Versicherungen (nur Namen, an sicherem Ort)', 'Notfallzugang Passwort-Manager', 'Organspendeausweis (Entscheidung)', 'Ansprechperson informiert, wo alles liegt'];
function emergCard() {
  const E = S.emerg = S.emerg || [], n = E.length; if (n >= B17_EMERG.length) return '';
  return `<section class="card b17-em"><h2>Notfall-Ordner<small>${n} von ${B17_EMERG.length}</small></h2><div class="hint">Keine Nummern hier eintragen – nur abhaken, was erledigt ist.</div>${B17_EMERG.map((x, i) => `<label class="b8-chk"><input type="checkbox" data-act="b17Em" data-v="${i}" ${E.includes(i) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</section>`;
}
/* ---------- 6 Zu viel Bargeld + 7 Aktienquote ---------- */
function cashCard() {
  const h = typeof b8Health === 'function' ? b8Health() : null; if (!h || !(h.month > 0) || h.months <= 9) return '';
  const extra = h.cash - h.month * 6, loss = extra * 0.03;
  return `<section class="card b17-cash"><h2>Bargeld arbeitet nicht<small>${h.months.toFixed(1)} Monatskosten</small></h2><div class="hint">${b17E(extra)} liegen über dem 6-Monats-Polster. Bei ~3 % Renditeunterschied sind das ~${b17E(loss)} pro Jahr. Für geplante Ausgaben (Auto, Gründung) bewusst parken – den Rest über Sparplan investieren. Keine Anlageberatung.</div></section>`;
}
function eqCard() {
  if (typeof finTotals !== 'function') return ''; const F = finTotals(); if (!(F.total > 0) || !F.depot) return '';
  const q = F.depot / F.total, tgt = (S.settings.eqTarget || 70) / 100, dev = q - tgt;
  return `<section class="card b17-eq"><h2>Aktienquote<small>Ziel ${Math.round(tgt * 100)} %</small></h2><div class="bx-bar"><span style="width:${Math.round(q * 100)}%"></span></div><div class="kv ${Math.abs(dev) > 0.1 ? 'warn' : ''}"><span>aktuell (Depot / Gesamt)</span><span>${Math.round(q * 100)} %</span></div>
    <div class="hint">${Math.abs(dev) <= 0.1 ? 'Im Rahmen (±10 Prozentpunkte).' : dev > 0 ? 'Über Ziel – Sparplan in Cash/Anleihen lenken statt zu verkaufen.' : 'Unter Ziel – neue Sparraten ins Depot.'}</div><div class="btns"><button class="btn ghost" data-act="b17Eq">Zielquote ändern</button></div></section>`;
}
/* ---------- 8 Freistellungsaufträge ---------- */
function fsaCard() {
  const F = S.fsa = S.fsa || {}, sum = Object.values(F).reduce((s, x) => s + (+x || 0), 0);
  return `<section class="card b17-fsa"><h2>Freistellungsaufträge<small>${b17E(sum)} von 1.000 €</small></h2><div class="bx-bar"><span style="width:${Math.min(100, sum / 10)}%"></span></div>${Object.entries(F).map(([b, v]) => `<div class="row"><div class="t">${esc(b)}</div><span>${b17E(+v)}</span><button class="chip" data-act="b17FsaDel" data-v="${esc(b)}">✕</button></div>`).join('')}
    <div class="hint ${sum > 1000 ? 'warn' : ''}">${sum > 1000 ? 'Über 1.000 € – das Finanzamt kann nachfordern. Einen Auftrag senken.' : sum < 1000 ? 'Rest ' + b17E(1000 - sum) + ' – dort einsetzen, wo Zinsen/Dividenden anfallen.' : 'Voll verteilt.'}</div>
    <div class="btns"><button class="btn ghost" data-act="b17FsaAdd">+ Bank</button></div></section>`;
}
/* ---------- 9 Tagesbudget ---------- */
function b17Daily() {
  const L = typeof lifeTotals === 'function' ? lifeTotals() : null, inc = Number((typeof life === 'function' ? life() : {}).income) || 0; if (!L || !inc) return null;
  const goal = (typeof bxMio === 'function' ? bxMio().rate : 0) || 0, free = inc - L.month - goal;
  const mk = b17Month(0), fixNames = (life().items || []).map(it => (it.provider || it.name || '').toLowerCase().split(/\s+/)[0]).filter(Boolean);
  const varSpent = b17Tx().filter(t => t.a < 0 && t.d && t.d.startsWith(mk) && !fixNames.some(f => (t.p || '').toLowerCase().includes(f))).reduce((s, t) => s - t.a, 0);
  const day = +H.today().slice(8, 10), dim = new Date(+mk.slice(0, 4), +mk.slice(5, 7), 0).getDate(), left = dim - day + 1;
  return { free, varSpent, perDay: (free - varSpent) / left, left };
}
function dailyCard() {
  const D = b17Daily(); if (!D || !b17Tx().length) return '';
  return `<section class="card b17-day"><h2>Tagesbudget<small>noch ${D.left} Tage</small></h2><div class="b9-q ${D.perDay < 0 ? 'b14-lo' : ''}">${b17E(Math.max(0, D.perDay))} pro Tag</div><div class="hint">Frei verfügbar ${b17E(D.free)} (Netto − Fixkosten − Sparrate), davon schon ${b17E(D.varSpent)} ausgegeben.${D.perDay < 0 ? ' Monat überzogen – Rest aus dem Puffer, nicht aus der Sparrate.' : ''}</div></section>`;
}
/* ---------- 10 Monatsbericht ---------- */
function b17Report() {
  const Hs = b17Hist(), last = Hs[Hs.length - 1], prev = Hs[Hs.length - 2], s = b17Saved(b17Month(1)), cat = b17Cat(b17Month(1)), top = Object.entries(cat).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return 'Finanz-Monatsbericht ' + b17Month(1) + ':\n' + (last && prev ? 'Vermögen ' + (last.total >= prev.total ? '+' : '−') + Math.round(Math.abs(last.total - prev.total)) + ' €\n' : '') + (s != null ? 'Überschuss Giro: ' + Math.round(s) + ' €\n' : '') + (top.length ? 'Top-Ausgaben: ' + top.map(([c, v]) => c + ' ' + Math.round(v) + ' €').join(', ') + '\n' : '') + 'Ziel-Sparrate: ' + ((typeof bxMio === 'function' ? bxMio().rate : 0) || 750) + ' €';
}
function reportCard17() { if (+H.today().slice(8, 10) > 7) return ''; return `<section class="card b17-rep"><h2>Finanz-Monatsbericht<small>${b17Month(1)}</small></h2><pre class="b9-pre">${esc(b17Report().split('\n').slice(1).join('\n'))}</pre><div class="btns"><button class="btn ghost" data-act="b17Rep">Mit Odi besprechen</button></div></section>`; }

function b17Act(act, b) {
  const v = b && b.dataset.v;
  switch (act) {
    case 'b17AboAdd': if (typeof life === 'function') { life().items.push({ id: uid(), cat: 'vertrag', name: v, provider: v, cost: +b.dataset.a, per: 'monat', start: '', end: '', notice: '', next: '', status: 'aktiv', note: 'aus Kontoumsätzen erkannt' }); save('Als Vertrag übernommen'); } return true;
    case 'b17Em': { const E = S.emerg = S.emerg || [], i = +v; S.emerg = E.includes(i) ? E.filter(x => x !== i) : E.concat(i); save(); return true; }
    case 'b17Eq': askText('Ziel-Aktienquote in % (vom Gesamtvermögen)', String(S.settings.eqTarget || 70)).then(x => { const n = parseInt(x, 10); if (n >= 0 && n <= 100) { S.settings.eqTarget = n; save('Zielquote ' + n + ' %'); } }); return true;
    case 'b17FsaAdd': openDlg(`<h3>Freistellungsauftrag</h3><label class="f">Bank (nur Name)<input name="b"></label><label class="f">Betrag €<input name="v" type="number" min="0" max="1000"></label>` + dlgBtns(), (_, f) => { const bn = f.b.value.trim().slice(0, 40); if (bn && /^\d+$/.test(f.v.value)) { S.fsa = S.fsa || {}; S.fsa[bn] = +f.v.value; save(); } }); return true;
    case 'b17FsaDel': if (S.fsa) { delete S.fsa[v]; save(); } return true;
    case 'b17Rep': TAB = 'chat'; render(); setTimeout(() => { const c = $('chatIn'); if (c) { c.value = b17Report() + '\nWas fällt dir auf? Nenne eine Sache, die ich diesen Monat ändern sollte. Keine Anlageberatung, nur Haushaltsführung.'; c.focus(); } }, 50); return true;
  }
  return false;
}
HUB_CARDS.money = (HUB_CARDS.money || []).concat([netWorthCard, dailyCard, saveRateCard, catCard, aboFindCard, cashCard, eqCard, fsaCard, reportCard17]);
HUB_CARDS.life = (HUB_CARDS.life || []).concat([emergCard]);
HUB_ACTS.push(b17Act);
B3_CARDS.push(['netWorthCard', 'Vermögensverlauf'], ['catCard', 'Ausgaben je Kategorie'], ['aboFindCard', 'Versteckte Abos'], ['saveRateCard', 'Tatsächlich gespart'], ['emergCard', 'Notfall-Ordner'], ['cashCard', 'Zu viel Bargeld'], ['eqCard', 'Aktienquote'], ['fsaCard', 'Freistellungsaufträge'], ['dailyCard', 'Tagesbudget'], ['reportCard17', 'Finanz-Monatsbericht']);
