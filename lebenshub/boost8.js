/* Lebenshub – Ausbaustufe 8: Finanzen & Leben.
   1 Notgroschen gegen 3–6 Monatskosten · 2 Sparquote · 3 Klumpenrisiko (größte Position, Energie-Anteil) · 4 Hebel-Regel
   5 Steuer-Checkliste (Jan–Jul) · 6 Depotstände am Monatsanfang · 7 Kündigungs-Wächter · 8 Geschenkeliste (Nov/Dez)
   9 Größte Fixkosten · 10 Odi-Werkzeug „set_savings_rate“ (Millionen-Sparrate). Daten: S.tax = {year, done:[]}, S.gifts = [{id,n,done}] */
'use strict';
const b8Eur = (v, d) => (typeof eur === 'function' ? eur(v, d == null ? 0 : d) : Math.round(v) + ' €');
/* ---------- 1+2 Finanz-Gesundheit ---------- */
function b8Health() {
  if (typeof finTotals !== 'function' || typeof lifeTotals !== 'function') return null;
  const F = finTotals(), L = lifeTotals(), inc = Number((life() || {}).income) || 0, m = L.month;
  const months = m > 0 ? F.cash / m : null, quote = inc > 0 ? Math.max(0, inc - m) / inc : null;
  return { cash: F.cash, month: m, months, quote, inc, save: L.save };
}
function finHealthCard() {
  const h = b8Health(); if (!h || !(h.month > 0)) return '';
  const lvl = h.months == null ? '' : h.months < 3 ? 'warn' : h.months < 6 ? '' : 'ok';
  const txt = h.months == null ? '' : h.months < 3 ? 'Unter 3 Monatskosten – erst Notgroschen auffüllen, dann investieren.' : h.months < 6 ? 'Solide. 6 Monatskosten wären das volle Polster.' : 'Volles Polster. Alles darüber darf arbeiten.';
  return `<section class="card b8-fh"><h2>Finanz-Gesundheit<small>Fixkosten ${b8Eur(h.month)}/Monat</small></h2>
    <div class="kv ${lvl}"><span>Notgroschen</span><span>${b8Eur(h.cash)} · ${h.months.toLocaleString('de-DE', { maximumFractionDigits: 1 })} Monate</span></div>
    <div class="bx-bar"><span style="width:${Math.min(100, h.months / 6 * 100)}%"></span></div><div class="hint">${txt}</div>
    ${h.quote != null ? `<div class="kv"><span>Sparquote (nach Fixkosten)</span><span>${Math.round(h.quote * 100)} %</span></div>` : '<div class="hint">Netto-Auszahlung fehlt – im Bereich Leben eintragen, dann rechne ich die Sparquote.</div>'}</section>`;
}
/* ---------- 3+4 Klumpen & Hebel ---------- */
const B8_ENERGY = /energ|solar|wind|power|strom|utilit|eon|rwe|enel|iberdrola|nextera|ørsted|orsted|vestas|siemens energy|wasserstoff|hydrogen|clean/i;
const B8_LEVER = /hebel|lever|\b[2-5]x\b|cfd|turbo|knock|optionsschein|mini.?future/i;
function b8Risk() {
  if (typeof fin !== 'function') return null;
  const P = fin().positions.map(p => ({ p, v: posValue(p) || 0 })).filter(x => x.v > 0), tot = P.reduce((s, x) => s + x.v, 0);
  if (!tot) return null;
  const top = P.slice().sort((a, b) => b.v - a.v)[0], en = P.filter(x => B8_ENERGY.test(x.p.name)).reduce((s, x) => s + x.v, 0), lev = P.filter(x => B8_LEVER.test(x.p.name));
  return { tot, top: top.p.name, topShare: top.v / tot, enShare: en / tot, lev: lev.map(x => x.p.name), levShare: lev.reduce((s, x) => s + x.v, 0) / tot };
}
function riskCard() {
  const r = b8Risk(); if (!r) return '';
  const warn = [];
  if (r.topShare > 0.2 && !/msci|world|all.?country|ftse|s&p|etf/i.test(r.top)) warn.push(`<b>${esc(r.top)}</b> ist ${Math.round(r.topShare * 100)} % des Depots – Einzelwert über 20 %.`);
  if (r.enShare > 0.25) warn.push(`Energie-Titel ${Math.round(r.enShare * 100)} % – dein Gehalt hängt schon an der Energiebranche. Doppeltes Risiko.`);
  if (r.lev.length) warn.push(`Hebelprodukte (${r.lev.map(esc).join(', ')}) ${Math.round(r.levShare * 100)} % – Regel: höchstens 5 %, nur mit Stop.`);
  if (!warn.length) return '';
  return `<section class="card b8-risk"><h2>Klumpenrisiko<small>Depot ${b8Eur(r.tot)}</small></h2>${warn.map(w => `<div class="hint warn">${w}</div>`).join('')}<div class="hint">Nur Hinweis, keine Anlageberatung.</div></section>`;
}
/* ---------- 5 Steuer-Checkliste ---------- */
const B8_TAX = ['Lohnsteuerbescheinigung (Arbeitgeber)', 'Jahressteuerbescheinigungen aller Depots/Banken', 'Fahrtkosten Pendeln (Tage × km)', 'Arbeitsmittel & Fachliteratur (Belege)', 'Fortbildung/Zertifikate (z. B. IPMA)', 'Homeoffice-Tage', 'Versicherungen (Haftpflicht, BU, Kranken)', 'Spenden & Mitgliedsbeiträge', 'Riester/bAV-Bescheinigung', 'Abgabe über ELSTER'];
function b8Tax() { const y = new Date().getFullYear() - 1; if (!S.tax || S.tax.year !== y) S.tax = { year: y, done: [] }; return S.tax; }
function taxCard() {
  const mo = new Date().getMonth(); if (mo > 6) return '';
  const T = b8Tax(), n = T.done.length; if (n >= B8_TAX.length) return '';
  return `<section class="card b8-tax"><h2>Steuererklärung ${T.year}<small>${n} von ${B8_TAX.length}</small></h2><div class="bx-bar"><span style="width:${n / B8_TAX.length * 100}%"></span></div>
    ${B8_TAX.map((x, i) => `<label class="b8-chk"><input type="checkbox" data-act="b8Tax" data-v="${i}" ${T.done.includes(i) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}<div class="hint">Frist ohne Berater: 31.07.</div></section>`;
}
/* ---------- 6 Depotstände am Monatsanfang ---------- */
function monthlyFinCard() {
  if (typeof fin !== 'function') return '';
  const t = H.today(), day = +t.slice(8, 10), F = fin(); if (day > 5 || !F.accounts.length) return '';
  const last = F.history.length ? F.history.map(h => h.d).sort().pop() : '';
  if (last && last.slice(0, 7) === t.slice(0, 7)) return '';
  return `<section class="card wide b8-month"><h2>Monatsanfang: Stände eintragen<small>${F.accounts.length} Konten</small></h2><div class="hint">Letzter Stand: ${last ? H.fd(last) : 'noch keiner'}. Ein Foto oder Screenshot je Depot reicht – Odi liest die Werte aus.</div><div class="btns"><button class="btn ghost" data-act="tab" data-v="money">Zu den Finanzen</button></div></section>`;
}
/* ---------- 7 Kündigungs-Wächter ---------- */
function b8NoticeMonths(s) { const m = String(s || '').match(/(\d+)\s*(Monat|Woche)/i); return m ? (/Woche/i.test(m[2]) ? +m[1] / 4.3 : +m[1]) : 0; }
function b8Cancel() {
  if (typeof life !== 'function') return [];
  const t = H.today();
  return life().items.filter(it => it.status === 'aktiv' && it.end).map(it => { const lastDay = H.add(it.end, -Math.round(b8NoticeMonths(it.notice) * 30.4)); return { it, lastDay, left: bxDays(t, lastDay) }; })
    .filter(x => x.left >= -3 && x.left <= 45).sort((a, b) => a.left - b.left);
}
function cancelCard() {
  const L = b8Cancel(); if (!L.length) return '';
  return `<section class="card b8-cancel"><h2>Kündigen oder verlängern?<small>${L.length}</small></h2>${L.map(x => `<div class="row"><button class="t" data-act="lifeEdit" data-id="${x.it.id}">${esc(x.it.name)}<small>${x.left < 0 ? 'Frist vermutlich verpasst' : 'letzter Kündigungstag ~' + H.fd(x.lastDay) + ' (' + x.left + ' T.)'} · ${esc(x.it.notice || 'Frist unbekannt')}</small></button></div>`).join('')}<div class="hint">Vorher kurz vergleichen – meist gibt es Wechselbonus.</div></section>`;
}
/* ---------- 8 Geschenkeliste ---------- */
function b8Gifts() { if (!Array.isArray(S.gifts)) S.gifts = []; return S.gifts; }
function giftCard() {
  const t = H.today(), md = t.slice(5); if (md < '11-15' || md > '12-24') return '';
  const G = b8Gifts(), open = G.filter(g => !g.done).length, dl = bxDays(t, t.slice(0, 4) + '-12-24');
  return `<section class="card b8-gift"><h2>Geschenke<small>${open} offen · noch ${dl} Tage</small></h2>
    ${G.map(g => `<label class="b8-chk"><input type="checkbox" data-act="b8Gift" data-id="${g.id}" ${g.done ? 'checked' : ''}> ${esc(g.n)}</label>`).join('') || '<div class="hint">Noch leer. Nur Rolle + Idee, z. B. „Bruder – Laufgürtel“.</div>'}
    <div class="askbar"><input id="b8G" placeholder="Für wen – Idee"><button class="btn ghost" data-act="b8GiftAdd">+</button></div></section>`;
}
/* ---------- 9 Größte Fixkosten ---------- */
function topCostCard() {
  if (typeof life !== 'function' || typeof lifeMonthly !== 'function') return '';
  const I = life().items.map(it => ({ it, m: lifeMonthly(it) })).filter(x => x.m > 0).sort((a, b) => b.m - a.m).slice(0, 5);
  if (I.length < 3) return '';
  const sum = I.reduce((s, x) => s + x.m, 0);
  return `<section class="card b8-top"><h2>Größte Fixkosten<small>Top 5 = ${b8Eur(sum)}/Monat</small></h2>${I.map(x => `<div class="kv"><span>${esc(x.it.name)}</span><span>${b8Eur(x.m)}</span></div>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b8Cut">Mit Odi Sparpotenzial prüfen</button></div></section>`;
}
/* ---------- 10 Werkzeug ---------- */
BOOST_TOOLS.push({ name: 'set_savings_rate', description: 'Monatliche Sparrate (€) und optional erwartete Rendite (%) für das Millionen-Ziel setzen.', input_schema: { type: 'object', additionalProperties: false, required: ['rate'], properties: { rate: { type: 'number' }, ret: { type: 'number' } } } },
  { name: 'add_gift', description: 'Geschenkidee speichern (nur Rolle, keine Namen), z. B. „Mutter – Kochbuch“.', input_schema: { type: 'object', additionalProperties: false, required: ['text'], properties: { text: { type: 'string' } } } });
function b8Tool(name, x) {
  const R = m => ({ label: m, result: m });
  if (name === 'set_savings_rate') { const r = Number(x.rate); if (!(r >= 0 && r < 100000)) return R('⚠︎ Ungültige Sparrate'); const M = bxMio(); M.rate = r; if (Number(x.ret) > 0 && Number(x.ret) < 20) M.ret = Number(x.ret); return R('💶 Sparrate ' + r + ' €/Monat gesetzt'); }
  if (name === 'add_gift') { const s = String(x.text || '').trim().slice(0, 120); if (!s) return R('⚠︎ Text fehlt'); b8Gifts().push({ id: uid(), n: s, done: false }); return R('🎁 Geschenkidee gespeichert'); }
  return null;
}
function b8Act(act, b) {
  switch (act) {
    case 'b8Tax': { const T = b8Tax(), i = +b.dataset.v; T.done = T.done.includes(i) ? T.done.filter(x => x !== i) : T.done.concat(i); save(); return true; }
    case 'b8Gift': { const g = b8Gifts().find(x => x.id === b.dataset.id); if (g) { g.done = !g.done; save(); } return true; }
    case 'b8GiftAdd': { const i = $('b8G'), s = ((i && i.value) || '').trim(); if (s) { b8Tool('add_gift', { text: s }); save('Gespeichert'); } return true; }
    case 'b8Cut': { const I = life().items.map(it => ({ it, m: lifeMonthly(it) })).filter(x => x.m > 0).sort((a, b) => b.m - a.m).slice(0, 5);
      const txt = 'Prüfe meine 5 größten Fixkosten auf Sparpotenzial (Tarifwechsel, Kündigung, Bündeln). Keine Vertragsnummern nötig:\n' + I.map(x => '- ' + x.it.name + (x.it.provider ? ' (' + x.it.provider + ')' : '') + ': ' + Math.round(x.m) + ' €/Monat' + (x.it.notice ? ', Kündigung ' + x.it.notice : '')).join('\n');
      TAB = 'chat'; render(); setTimeout(() => { const c = $('chatIn'); if (c) { c.value = txt; c.focus(); } }, 50); return true; }
  }
  return false;
}
document.addEventListener('keydown', e => { if (e.target && e.target.id === 'b8G' && e.key === 'Enter') { e.preventDefault(); const bt = document.querySelector('[data-act=b8GiftAdd]'); if (bt) bt.click(); } });
HUB_CARDS.money = (HUB_CARDS.money || []).concat([monthlyFinCard, finHealthCard, riskCard, taxCard]);
HUB_CARDS.life = (HUB_CARDS.life || []).concat([cancelCard, topCostCard, giftCard]);
HUB_CARDS.today.push(cancelCard, monthlyFinCard);
HUB_ACTS.push(b8Act); HUB_TOOLS.push(b8Tool);
B3_CARDS.push(['finHealthCard', 'Finanz-Gesundheit'], ['riskCard', 'Klumpenrisiko'], ['taxCard', 'Steuer-Checkliste'], ['monthlyFinCard', 'Depotstände Monatsanfang'], ['cancelCard', 'Kündigungs-Wächter'], ['giftCard', 'Geschenkeliste'], ['topCostCard', 'Größte Fixkosten']);
