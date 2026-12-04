/* Lebenshub – Ausbaustufe 6: Projekte, Gründung, Promotion.
   1 Gate-Wächter Nebentätigkeit · 2 Monatsmeilenstein · 3 Fortschritt nach Themen · 4 Entscheidungslog · 5 Exposé-Arbeitspakete
   6 veraltete nächste Schritte in Projekten · 7 Lastspitzen-Schnellrechner · 8 Förder-Fristen · 9 Discovery-Zähler · 10 Vorlaufkosten-Konto (≤ 1.000 €)
   Daten: S.ms = {<JJJJ-MM>: {t, done}}, S.ap = {AP1: 0..2}, S.disc = {<JJJJ-MM>: n}, S.spend = [{d, eur, what}] */
'use strict';
const B6_GATE = /angebot|honorar|auftrag|rechnung|vertrag|zusage|versand|senden|verschick|gründen|gewerbe anmelden/i;
const B6_PROJ = /enhytech|heideck|kohlbuck|flexgrid|ladepark|biogas|speicher|gründung|energy sharing|lastspitzen/i;
function gateCard() {
  const c = bxList('n'), L = (S.lists.n || []).filter(it => !isDone(c, it) && B6_PROJ.test(it.n) && B6_GATE.test(it.n));
  const ok = S.settings.sideOk;
  return `<section class="card b6-gate ${ok ? '' : 'warn'}"><h2>Gate: Nebentätigkeit<small>${ok ? 'genehmigt' : 'noch nicht genehmigt'}</small></h2>
    <div class="hint">${ok ? 'Genehmigt – Angebote und Aufträge sind im genehmigten Rahmen möglich.' : 'Bis zur schriftlichen Genehmigung: nur Sondierung. Keine Angebote, Honorare oder Zusagen an Dritte.'}</div>
    ${!ok && L.length ? `<div class="hint"><b>${L.length} Schritt${L.length === 1 ? ' wartet' : 'e warten'} auf das Gate:</b></div>${L.slice(0, 5).map(it => `<div class="row"><button class="t" data-act="iedit" data-k="n" data-id="${it.id}">🔒 ${esc(it.n)}</button></div>`).join('')}` : ''}
    <div class="btns"><button class="btn ghost" data-act="b6Side">${ok ? 'Zurück auf „nicht genehmigt“' : 'Genehmigung liegt schriftlich vor'}</button></div></section>`;
}
/* ---------- 2 Monatsmeilenstein ---------- */
function msCard() {
  const mk = H.today().slice(0, 7), M = (S.ms = S.ms || {}), m = M[mk];
  const prev = Object.keys(M).filter(k => k < mk).sort().slice(-3).map(k => (M[k].done ? '✓ ' : '✗ ') + M[k].t);
  return `<section class="card b6-ms"><h2>Meilenstein ${new Date(mk + '-15').toLocaleDateString('de-DE', { month: 'long' })}<small>einer pro Monat</small></h2>
    ${m ? `<div class="b6-ms-t ${m.done ? 'done' : ''}">${m.done ? '✓ ' : ''}${esc(m.t)}</div>` : '<div class="empty">Noch kein Meilenstein für diesen Monat.</div>'}
    ${prev.length ? `<div class="hint">Vormonate: ${prev.map(esc).join(' · ')}</div>` : ''}
    <div class="btns"><button class="btn ghost" data-act="b6Ms">${m ? 'Ändern' : 'Festlegen'}</button>${m && !m.done ? '<button class="btn" data-act="b6MsDone">Erreicht</button>' : ''}</div></section>`;
}
/* ---------- 3 Fortschritt nach Themen ---------- */
const B6_TOPICS = [['Heideck/Kohlbuck', /heideck|kohlbuck/i], ['EnHyTech/FlexGrid', /enhytech|flexgrid|lastspitzen|biogas/i], ['Ladepark A9', /ladepark|allersberg|a9/i], ['Promotion', /promotion|exposé|ap\d|paper|konsortium|utn/i], ['Karriere', /bewerb|lebenslauf|ipma|stelle/i], ['Gesundheit', /physio|arzt|fitness|gesundheit|training/i]];
function topicCard() {
  const c = bxList('n'), all = (S.lists.n || []).concat((S.archive || []).filter(a => a.k === 'n').map(a => a.it));
  const rows = B6_TOPICS.map(([n, re]) => { const L = all.filter(it => re.test(it.n)); const done = L.filter(it => isDone(c, it)).length; return { n, open: L.length - done, done }; }).filter(r => r.open + r.done);
  if (!rows.length) return '';
  const max = Math.max(...rows.map(r => r.open + r.done));
  return `<section class="card b6-topics"><h2>Schritte nach Themen<small>offen · erledigt</small></h2>
    ${rows.map(r => `<div class="b6-tr"><span>${esc(r.n)}</span><div class="b6-bar" role="img" aria-label="${esc(r.n)}: ${r.open} offen, ${r.done} erledigt"><i style="width:${r.done / max * 100}%" class="d"></i><i style="width:${r.open / max * 100}%"></i></div><small>${r.open} · ${r.done}</small></div>`).join('')}
    <div class="hint">Viele offene Schritte bei einem Thema = zu breit. Im Zweifel archivieren oder auf einen Meilenstein bündeln.</div></section>`;
}
/* ---------- 4 Entscheidungslog ---------- */
function decisionCard() {
  const F = ((S.brain && S.brain.facts) || []).filter(f => /entscheid/i.test(f.kind || ''));
  if (!F.length) return '';
  return `<section class="card b6-dec"><h2>Entscheidungen<small>${F.length}</small></h2><div class="hint">Was du festgelegt hast – damit du es nicht neu verhandelst. Ändern über Odi („merke dir …“).</div>
    ${F.slice(0, 10).map(f => `<div class="b6-dec-it">${esc(f.text)}${f.at ? `<small>${H.fd(String(f.at).slice(0, 10))}</small>` : ''}</div>`).join('')}</section>`;
}
/* ---------- 5 Exposé-Arbeitspakete ---------- */
const B6_AP = [['AP1', 'Datenkatalog Multi-Energy-Hub'], ['AP2', 'Baseline (3 Referenzfälle)'], ['AP3', 'Dispatch-Varianten'], ['AP4', 'Alterung × Betriebsstrategie'], ['AP5', 'Taxonomie (Review)'], ['AP6', 'Geschäftsmodelle'], ['AP7', 'Zuständigkeit/Partner'], ['AP8', 'Robustheit (Budget, MGA)']];
const B6_APST = ['offen', 'in Arbeit', 'Entwurf steht'];
function apCard() {
  const A = (S.ap = S.ap || {}), done = B6_AP.filter(([k]) => A[k] === 2).length;
  return `<section class="card b6-ap"><h2>Exposé · Arbeitspakete<small>${done}/${B6_AP.length} mit Entwurf</small></h2>
    <div class="bx-bar"><span style="width:${done / B6_AP.length * 100}%"></span></div>
    ${B6_AP.map(([k, l]) => `<div class="row"><div class="t">${k} · ${esc(l)}</div><button class="chip ${A[k] === 2 ? 'good' : A[k] === 1 ? 'warn' : 'd'}" data-act="b6Ap" data-v="${k}">${B6_APST[A[k] || 0]}</button></div>`).join('')}</section>`;
}
/* ---------- 6 Veraltete nächste Schritte ---------- */
function staleCard() {
  if (typeof projects !== 'function') return '';
  const t = H.today(), L = projects().filter(p => p.stage !== 'Pausiert' && p.nextDate && p.nextDate < H.add(t, -3));
  if (!L.length) return '';
  return `<section class="card"><h2>Projekte ohne aktuellen Schritt<small>${L.length}</small></h2><div class="hint">Der nächste Schritt ist überfällig – erledigen, neu datieren oder Projekt pausieren.</div>
    ${L.slice(0, 6).map(p => `<div class="row"><div class="t">${esc(p.title)}<small>${esc(String(p.next || '').slice(0, 90))} · fällig ${H.fd(p.nextDate)}</small></div><button class="chip" data-act="b6Pause" data-id="${p.id}">Pausieren</button></div>`).join('')}</section>`;
}
/* ---------- 7 Lastspitzen-Schnellrechner ---------- */
function peakCard() {
  const P = (S.peak = Object.assign({ kw: 100, price: 120, capex: 60000 }, S.peak || {})), save1 = P.kw * P.price, pay = save1 ? P.capex / save1 : 0;
  return `<section class="card b6-peak"><h2>Lastspitzen-Rechner<small>Speicher grob</small></h2>
    <div class="b4-sal-in"><label class="f">Spitze senken um (kW)<input type="number" id="b6kw" value="${P.kw}"></label><label class="f">Leistungspreis (€/kW·a)<input type="number" id="b6pr" value="${P.price}"></label><label class="f">Speicher-Invest (€)<input type="number" id="b6cx" value="${P.capex}"></label></div>
    <div class="br-grid"><div class="br-cell good"><small>Ersparnis</small><b>${eur(save1, 0)}</b><span>pro Jahr (nur Leistungspreis)</span></div><div class="br-cell ${pay && pay <= 8 ? 'good' : 'warn'}"><small>Amortisation</small><b>${pay ? pay.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' J.' : '–'}</b><span>ohne Förderung, Zins, Alterung</span></div></div>
    <div class="hint">Erster Plausibilitätscheck für Gespräche. Für Angebote: Lastgang (15 Min.), Netzentgelt-Regeln 2027 und Alterung rechnen.</div></section>`;
}
document.addEventListener('change', e => { const m = { b6kw: 'kw', b6pr: 'price', b6cx: 'capex' }[e.target.id]; if (m) { S.peak = S.peak || {}; S.peak[m] = +e.target.value || 0; save(); } });
/* ---------- 8 Förder-Fristen ---------- */
function fundCard() {
  const t = H.today(), L = [];
  C.forEach(c => (S.lists[c.k] || []).forEach(it => { if (it.d && it.d >= t && it.d <= H.add(t, 60) && !isDone(c, it) && /förder|zuschuss|antrag|wettbewerb|programm|start\?zuschuss|kfw|lfa/i.test(it.n + ' ' + (it.t || ''))) L.push(it); }));
  if (!L.length) return '';
  L.sort((a, b) => a.d.localeCompare(b.d));
  return `<section class="card"><h2>Förderung & Anträge<small>60 Tage</small></h2>${L.slice(0, 6).map(it => `<div class="row"><div class="t">${esc(it.n)}</div><span class="chip ${bxDays(t, it.d) <= 7 ? 'due' : ''}">${rel(it.d, t)}</span></div>`).join('')}</section>`;
}
/* ---------- 9 Discovery-Zähler ---------- */
function discCard() {
  const mk = H.today().slice(0, 7), D = (S.disc = S.disc || {}), n = D[mk] || 0;
  return `<section class="card b6-disc"><h2>Discovery-Gespräche<small>${n} diesen Monat · Ziel 1</small></h2><div class="hint">Ein echtes Gespräch mit einem Betrieb über sein Energieproblem pro Monat – das ist der Beleg, den FlexGrid braucht. Nur Sondierung, kein Angebot.</div>
    <div class="btns"><button class="btn ghost" data-act="b6Disc">+1 Gespräch</button></div></section>`;
}
/* ---------- 10 Vorlaufkosten-Konto ---------- */
function spendCard() {
  const L = S.spend || [], sum = L.reduce((s, x) => s + (+x.eur || 0), 0), cap = 1000;
  return `<section class="card b6-spend"><h2>Vorlaufkosten<small>${eur(sum, 0)} von ${eur(cap, 0)}</small></h2><div class="bx-bar"><span style="width:${Math.min(100, sum / cap * 100)}%;${sum > cap ? 'background:var(--wr)' : ''}"></span></div>
    <div class="hint">Deine Regel: höchstens 1.000 € externe Kosten bis zum ersten bezahlten Auftrag, keine private Bürgschaft.${sum > cap ? ' <b>Grenze überschritten.</b>' : ''}</div>
    ${L.slice(-4).reverse().map(x => `<div class="kv"><span>${esc(x.what)} · ${H.fd(x.d)}</span><span>${eur(+x.eur, 0)}</span></div>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b6Spend">+ Ausgabe</button></div></section>`;
}

function b6Act(act, b) {
  const v = b && b.dataset.v, id = b && b.dataset.id, mk = H.today().slice(0, 7);
  switch (act) {
    case 'b6Side': askConfirm(S.settings.sideOk ? 'Gate wieder schließen?' : 'Liegt die Genehmigung der Nebentätigkeit wirklich schriftlich vor?', 'Ja').then(ok => { if (ok) { S.settings.sideOk = !S.settings.sideOk; save(); } }); return true;
    case 'b6Ms': askText('Meilenstein für diesen Monat', 'z. B. Nebentätigkeit beantragt und Heideck-Rechnung fertig').then(x => { x = (x || '').trim(); if (x) { S.ms = S.ms || {}; S.ms[mk] = { t: x.slice(0, 160), done: false }; save('Meilenstein gesetzt'); } }); return true;
    case 'b6MsDone': S.ms[mk].done = true; save('Meilenstein erreicht 🎉'); return true;
    case 'b6Ap': { S.ap = S.ap || {}; S.ap[v] = ((S.ap[v] || 0) + 1) % 3; save(); return true; }
    case 'b6Pause': { const p = projects().find(x => x.id === id); if (p) { p.stage = 'Pausiert'; save('Pausiert'); } return true; }
    case 'b6Disc': { S.disc = S.disc || {}; S.disc[mk] = (S.disc[mk] || 0) + 1; save(); return true; }
    case 'b6Spend': openDlg(`<h3>Vorlaufkosten</h3><label class="f">Wofür<input name="w" required></label><label class="f">Betrag (€)<input name="e" type="number" step="0.01" required></label><div class="btns"><button class="btn" value="ok">Speichern</button><button class="btn ghost" value="cancel" formnovalidate>Abbrechen</button></div>`, (r, f) => { if (r === 'ok' && f.w.value && +f.e.value) { S.spend = (S.spend || []).concat([{ d: H.today(), eur: +f.e.value, what: f.w.value.slice(0, 80) }]); save('Gebucht'); } }); return true;
  }
  return false;
}
HUB_CARDS.startup = (HUB_CARDS.startup || []).concat([gateCard, msCard, discCard, spendCard, peakCard, staleCard, fundCard]);
HUB_CARDS.research = (HUB_CARDS.research || []).concat([apCard, topicCard, decisionCard]);
HUB_ACTS.push(b6Act);
B3_CARDS.push(['gateCard', 'Gate Nebentätigkeit'], ['msCard', 'Monatsmeilenstein'], ['topicCard', 'Schritte nach Themen'], ['decisionCard', 'Entscheidungen'], ['apCard', 'Exposé-Arbeitspakete'], ['staleCard', 'Projekte ohne Schritt'], ['peakCard', 'Lastspitzen-Rechner'], ['fundCard', 'Förderung'], ['discCard', 'Discovery-Gespräche'], ['spendCard', 'Vorlaufkosten']);
