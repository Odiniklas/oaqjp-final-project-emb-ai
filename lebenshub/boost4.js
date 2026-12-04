/* Lebenshub – Ausbaustufe 4: Karriere & Netzwerk.
   1 Gesprächsvorbereitung (Status „Termin“) · 2 Erfolgsgeschichten-Bank (Liste „st“, STAR) · 3 Anschreiben-Bausteine kopieren
   4 Brutto-Netto-Schätzung für Angebote · 5 Kontakte mit Tagen seit letztem Kontakt · 6 Absage-Gründe sammeln
   7 Fristen-Wächter für Bewerbungsentwürfe · 8 Wochenziel Direktkontakte · 9 Passungs-Check einer Stellenanzeige (Claude über das Abo)
   10 Bewerbungen als CSV. Daten: Liste st (Titel = Geschichte, Notiz = STAR-Text), it.why (Absagegrund), S.direct = {wk, n} */
'use strict';

/* ---------- 1 Gesprächsvorbereitung ---------- */
function interviewCard() {
  const L = (S.lists.b || []).filter(it => it.s === 2); if (!L.length) return '';
  const st = (S.lists.st || []).filter(x => x.s === 1).length;
  return `<section class="card b4-int"><h2>Gesprächsvorbereitung<small>${L.length}</small></h2>
    ${L.slice(0, 4).map(it => { const P = (S.prep4 || {})[it.id] || {}; const steps = [['firma', 'Firma, Projekte, Zahlen recherchiert'], ['story', '3 Geschichten passend ausgewählt'], ['fragen', '3 eigene Fragen notiert'], ['gehalt', 'Gehaltsrahmen festgelegt'], ['logistik', 'Ort/Link, Zeit, Unterlagen bereit']];
      return `<div class="b4-int-it"><b>${esc(it.n)}</b>${it.d ? ` <small>${rel(it.d, H.today())}</small>` : ''}${steps.map(([k, l]) => `<label class="b4-chk"><input type="checkbox" data-b4prep="${it.id}|${k}" ${P[k] ? 'checked' : ''}> ${l}</label>`).join('')}
        <div class="btns"><button class="chip" data-act="b2Ask" data-v="${esc('Bereite mich auf mein Gespräch vor: ' + it.n + '. Nutze meine Erfolgsgeschichten und mein Wissen, gib 5 wahrscheinliche Fragen mit Antwortskizze und 3 kluge Rückfragen.')}">Briefing mit Odi</button></div></div>`; }).join('')}
    ${st < 3 ? '<div class="hint">Tipp: Lege mindestens drei fertige Erfolgsgeschichten an (Bereich Arbeit).</div>' : ''}</section>`;
}
document.addEventListener('change', e => { const v = e.target && e.target.dataset && e.target.dataset.b4prep; if (!v) return; const [id, k] = v.split('|'); S.prep4 = S.prep4 || {}; S.prep4[id] = S.prep4[id] || {}; S.prep4[id][k] = e.target.checked; save(); });

/* ---------- 2+3 Geschichten-Bank mit Kopierknopf ---------- */
function storyCard() {
  const L = S.lists.st || []; if (!L.length) return '';
  return `<section class="card b4-story"><h2>Bausteine für Anschreiben<small>${L.length} Geschichten</small></h2><div class="hint">Antippen kopiert den Text – in Anschreiben oder Gesprächsnotizen einfügen.</div>
    ${L.slice(0, 8).map(it => `<div class="row"><div class="t">${esc(it.n)}<small>${esc((it.t || '').slice(0, 110))}${(it.t || '').length > 110 ? '…' : ''}</small></div><button class="chip" data-act="b4Copy" data-id="${it.id}" title="Text kopieren">⧉</button></div>`).join('')}</section>`;
}

/* ---------- 4 Brutto-Netto-Schätzung (Steuerklasse I, ohne Kirchensteuer, gesetzlich versichert; grobe Näherung 2026) ---------- */
function b4Net(gross) {
  const g = Math.max(0, +gross || 0), bbgKV = 66150, bbgRV = 96600;
  const sv = Math.min(g, bbgRV) * (0.093 + 0.013) + Math.min(g, bbgKV) * (0.0855 + 0.018);
  const zvE = Math.max(0, g - sv * 0.8 - 1230), x = zvE;
  let tax = 0;
  if (x <= 12096) tax = 0; else if (x <= 17443) { const y = (x - 12096) / 1e4; tax = (932.3 * y + 1400) * y; } else if (x <= 68480) { const z = (x - 17443) / 1e4; tax = (176.64 * z + 2397) * z + 1015.13; } else if (x <= 277825) tax = 0.42 * x - 10911.92; else tax = 0.45 * x - 19246.67;
  const soli = tax > 19950 ? Math.min(tax * 0.055, (tax - 19950) * 0.119) : 0;
  const net = g - sv - tax - soli;
  return { net: Math.round(net), month: Math.round(net / 12), sv: Math.round(sv), tax: Math.round(tax + soli) };
}
function salaryCard() {
  const a = +(S.settings.salA || 0), b = +(S.settings.salB || 0);
  const ra = a ? b4Net(a) : null, rb = b ? b4Net(b) : null;
  return `<section class="card b4-sal"><h2>Gehalt vergleichen<small>netto, grob</small></h2>
    <div class="b4-sal-in"><label class="f">Heute (brutto/Jahr)<input type="number" inputmode="numeric" id="b4SalA" value="${a || ''}" placeholder="z. B. 55000"></label><label class="f">Angebot (brutto/Jahr)<input type="number" inputmode="numeric" id="b4SalB" value="${b || ''}" placeholder="z. B. 75000"></label></div>
    ${ra || rb ? `<div class="br-grid">${ra ? `<div class="br-cell"><small>Heute</small><b>${eur(ra.month, 0)}</b><span>netto/Monat</span></div>` : ''}${rb ? `<div class="br-cell good"><small>Angebot</small><b>${eur(rb.month, 0)}</b><span>netto/Monat</span></div>` : ''}${ra && rb ? `<div class="br-cell"><small>Unterschied</small><b>${eur(rb.month - ra.month, 0)}</b><span>pro Monat · ${eur(rb.net - ra.net, 0)}/Jahr</span></div>` : ''}</div>` : ''}
    <div class="hint">Näherung: Steuerklasse I, ohne Kirche und Zuschläge, gesetzlich versichert. Für Verhandlungen genügt die Größenordnung.</div></section>`;
}
document.addEventListener('change', e => { if (e.target.id === 'b4SalA' || e.target.id === 'b4SalB') { S.settings[e.target.id === 'b4SalA' ? 'salA' : 'salB'] = +e.target.value || 0; save(); } });

/* ---------- 5 Kontakte mit Tagen seit letztem Kontakt ---------- */
function b4LastContact(it) { const m = String(it.t || '').match(/Kontakt (\d\d)\.(\d\d)\./); if (!m) return null; let d = H.today().slice(0, 4) + '-' + m[2] + '-' + m[1]; if (d > H.today()) d = (+d.slice(0, 4) - 1) + d.slice(4); return d; }
function contactsCard() {
  const L = S.lists.c || []; if (L.length < 2) return '';
  const t = H.today(), rows = L.map(it => ({ it, last: b4LastContact(it) })).sort((a, b) => (a.last || '0').localeCompare(b.last || '0'));
  return `<section class="card"><h2>Netzwerk-Wärme<small>${L.length} Kontakte</small></h2><div class="hint">Wer am längsten nichts von dir gehört hat, steht oben. „✓“ bei „Kontakte pflegen“ notiert ein Gespräch.</div>
    ${rows.slice(0, 8).map(({ it, last }) => { const n = last ? bxDays(last, t) : null; return `<div class="row"><button class="t" data-act="iedit" data-k="c" data-id="${it.id}">${esc(it.n)}<small>${n == null ? 'noch kein Kontakt notiert' : 'vor ' + n + ' Tag' + (n === 1 ? '' : 'en')}</small></button><span class="chip ${n == null || n > 60 ? 'bad' : n > 30 ? 'warn' : 'good'}">${n == null ? '–' : n + ' T'}</span></div>`; }).join('')}</section>`;
}

/* ---------- 6 Absage-Gründe ---------- */
const B4_WHY = ['Keine Rückmeldung', 'Profil passt nicht', 'Zu wenig Erfahrung', 'Intern besetzt', 'Gehalt', 'Unbekannt'];
function rejectCard() {
  const L = (S.lists.b || []).filter(it => it.s === 4); if (!L.length) return '';
  const open = L.filter(it => !it.why), cnt = {}; L.forEach(it => { if (it.why) cnt[it.why] = (cnt[it.why] || 0) + 1; });
  return `<section class="card"><h2>Absagen auswerten<small>${L.length}</small></h2>
    ${Object.keys(cnt).length ? `<div class="hint">${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, v]) => esc(k) + ': ' + v).join(' · ')}</div>` : ''}
    ${open.slice(0, 3).map(it => `<div class="b4-why"><div>${esc(it.n)}</div><div class="b3-toggles">${B4_WHY.map(w => `<button class="chip d" data-act="b4Why" data-id="${it.id}" data-v="${w}">${w}</button>`).join('')}</div></div>`).join('')}
    ${!open.length ? '<div class="hint">Alle Absagen eingeordnet. Häufigster Grund zeigt, wo du ansetzt: Profil schärfen, Direktkontakt, Erfahrung belegen.</div>' : ''}</section>`;
}

/* ---------- 7 Fristen-Wächter ---------- */
function deadlineCard() {
  const t = H.today(), L = (S.lists.b || []).filter(it => it.s === 0 && it.d && it.d >= t && it.d <= H.add(t, 5)).sort((a, b) => a.d.localeCompare(b.d));
  if (!L.length) return '';
  return `<section class="card b4-dl"><h2>Bewerbungsfrist naht<small>${L.length}</small></h2>${L.map(it => `<div class="row"><button class="t" data-act="iedit" data-k="b" data-id="${it.id}">${esc(it.n)}<small>Entwurf · Frist ${rel(it.d, t)}</small></button></div>`).join('')}</section>`;
}

/* ---------- 8 Wochenziel Direktkontakte ---------- */
function b4Direct() { const wk = bxWeekKey(H.today()); if (!S.direct || S.direct.wk !== wk) S.direct = { wk, n: 0 }; return S.direct; }
function directCard() {
  const D = b4Direct(), goal = 2;
  return `<section class="card b4-direct"><h2>Direktkontakte<small>${D.n} von ${goal} diese Woche</small></h2><div class="bx-bar"><span style="width:${Math.min(100, D.n / goal * 100)}%"></span></div>
    <div class="hint">Dein Muster: Gespräche entstehen über direkte Kontakte, nicht über Portale. Ein Anruf, eine persönliche Nachricht, ein Kaffee zählt.</div>
    <div class="btns"><button class="btn ghost" data-act="b4Dir">+1 Kontakt</button></div></section>`;
}

/* ---------- 9 Passungs-Check ---------- */
let b4FitBusy = false, b4FitRes = '';
function fitCard() {
  if (!ART.sample) return '';
  return `<section class="card wide b4-fit"><h2>Passt die Stelle?<small>Claude über dein Abo</small></h2>
    <div class="hint">Stellenanzeige einfügen – du bekommst Passung (A/B/C), die 3 stärksten Argumente aus deinem Profil, Lücken und ob Direktkontakt lohnt.</div>
    <div class="btns"><button class="btn" data-act="b4Fit" ${b4FitBusy ? 'disabled' : ''}>${b4FitBusy ? 'Prüfe …' : 'Anzeige prüfen'}</button></div>
    ${b4FitRes ? `<div class="b4-fit-res">${esc(b4FitRes).replace(/\n/g, '<br>')}</div>` : ''}</section>`;
}
async function b4Fit() {
  const ad = await askText('Stellenanzeige einfügen', 'Titel, Aufgaben, Anforderungen …'); if (!ad || ad.trim().length < 80) return;
  b4FitBusy = true; render();
  const stories = (S.lists.st || []).map(x => '- ' + x.n + ': ' + (x.t || '')).join('\n').slice(0, 3000);
  const facts = ((S.brain && S.brain.facts) || []).filter(f => /karriere|bewerb|gehalt|ziel|vorliebe/i.test((f.kind || '') + f.text)).slice(0, 12).map(f => '- ' + f.text).join('\n');
  const prompt = 'Du bist ein ehrlicher Karriereberater. Bewerte die Passung dieser Stelle für mich. Mein Profil: M.A. Management (FAU), Junior Consultant Energiewirtschaftliche Abrechnung beim Netzbetreiber (Projektverantwortung Rückstandsabbau), Vorstandsarbeit Automobil (Baureihen-Geschäftsstelle), 3 Jahre Werkstudent Projektanalyse/Due Diligence (H2, Biogas, LNG), privates Projekt Gewerbespeicher mit Netzanschluss-Limit, eigenes KI-Agentensystem, IPMA Level D in Arbeit. Ziele/Vorlieben:\n' + facts + '\nMeine Geschichten:\n' + stories +
    '\n\nStellenanzeige:\n' + ad.slice(0, 8000) + '\n\nAntworte auf Deutsch, knapp, genau in diesem Format:\nPassung: A|B|C – ein Satz warum\nStärkste Argumente: 1) … 2) … 3) …\nLücken: …\nDirektkontakt: ja/nein – wen ansprechen (Rolle)\nNächster Schritt: …';
  try { const r = await ART.sample(prompt, { modelTier: 'default' }); b4FitRes = String(r && r.text || '').trim(); } catch (e) { b4FitRes = typeof sampleErr === 'function' ? sampleErr(e) : 'Claude ist gerade nicht erreichbar.'; }
  b4FitBusy = false; render();
}

/* ---------- 10 CSV ---------- */
function b4Csv() {
  const st = bxList('b').st, q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  return ['Bewerbung;Status;Datum;Versandt;Absagegrund;Notiz'].concat((S.lists.b || []).map(it => [it.n, st[it.s], it.d || '', it.sent && it.sent !== 'alt' ? it.sent : '', it.why || '', (it.t || '').replace(/\n/g, ' ')].map(q).join(';'))).join('\n');
}

function b4Act(act, b) {
  const id = b && b.dataset.id, v = b && b.dataset.v;
  switch (act) {
    case 'b4Copy': { const it = (S.lists.st || []).find(x => x.id === id); if (it) { try { navigator.clipboard.writeText(it.t || it.n).then(() => toast('Kopiert'), () => toast('Kopieren nicht möglich')); } catch (e) { toast('Kopieren nicht möglich'); } } return true; }
    case 'b4Why': { const it = (S.lists.b || []).find(x => x.id === id); if (it) { it.why = v; save('Eingeordnet'); } return true; }
    case 'b4Dir': { b4Direct().n++; save(); return true; }
    case 'b4Fit': b4Fit(); return true;
    case 'b4Csv': { const csv = '﻿' + b4Csv(); if (ART.downloads) artDownload('bewerbungen-' + H.today() + '.csv', 'text/csv', csv); else download('bewerbungen-' + H.today() + '.csv', 'text/csv', csv); return true; }
  }
  return false;
}
/* CSV-Knopf im Board */
const b4PipeOrig = pipelineCard;
HUB_CARDS.work = HUB_CARDS.work.map(f => f === pipelineCard ? function pipelineCard() { const h = b4PipeOrig(); return h ? h.replace(/<\/section>$/, '<div class="btns"><button class="btn ghost" data-act="b4Csv">Als CSV exportieren</button></div></section>') : ''; } : f);
HUB_CARDS.today.push(deadlineCard);
HUB_CARDS.work.push(interviewCard, deadlineCard, directCard, fitCard, rejectCard, contactsCard, storyCard, salaryCard);
HUB_ACTS.push(b4Act);
B3_CARDS.push(['interviewCard', 'Gesprächsvorbereitung'], ['directCard', 'Direktkontakte'], ['fitCard', 'Passungs-Check'], ['rejectCard', 'Absagen auswerten'], ['contactsCard', 'Netzwerk-Wärme'], ['storyCard', 'Anschreiben-Bausteine'], ['salaryCard', 'Gehalt vergleichen'], ['deadlineCard', 'Bewerbungsfrist']);
