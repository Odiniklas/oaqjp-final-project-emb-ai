/* Startup-Reiter: Weg, Phasen, Gates, Ideen, Aufgaben */
const SU_PH = [
  { id: 1, n: 'Klären', w: 'Dez 2026 – Q1 2027', c: '#0e7c66', goals: ['Nebentätigkeit schriftlich klären', 'IPMA-Prüfung 19.12.', 'Antrag Konsortium Hochschule (Jan)', 'Karriereentscheidung bis 31.03.', 'Pilotkunde festlegen'] },
  { id: 2, n: 'Beweisen', w: '2027', c: '#2f80ed', goals: ['Bezahlter Pilot (Vorprüfung)', 'Gate 1 im Juni: Partner + 3 Betriebe', 'Förderanträge (Start?Zuschuss!, Horizon)', 'Promotion Start Ende 2027/2028'] },
  { id: 3, n: 'Aufbauen', w: '2028 – 2030', c: '#9b51e0', goals: ['Gate 2 im Juni 2028', 'Mandate als Projektentwickler', 'Erstes SPV / Projektgesellschaft', 'Speicher spätestens Juli 2029', 'Vermögen ca. 220 T€ (2030)'] },
  { id: 4, n: 'Skalieren', w: '2031 – 2033', c: '#e2862b', goals: ['Portfolio mehrerer Projekte', 'Beteiligungen halten', '1 Mio. € am 31.12.2033'] }
];
const SU_MS = [['2026-12-11', 'Nebentätigkeit klären, Dank-Mails, Hub öffnen'], ['2026-12-19', 'IPMA-Prüfung'], ['2026-12-27', 'Pilot Heideck oder Ersatz, Angebot, Fragebogen'], ['2027-01-10', 'Start?Zuschuss! Einreichung'], ['2027-01-13', 'Horizon Infotage (13.–14.01.)'], ['2027-03-31', 'Karriereentscheidung'], ['2027-06-30', 'Gate 1: Partner + 3 Betriebe'], ['2028-06-30', 'Gate 2'], ['2029-07-31', 'Speicher spätestens'], ['2033-12-31', '1 Mio. €']];
const SU_ID = [
  ['Energie-Vorprüfung / Lastspitzen-Check Gewerbegebiete', 5, 'Schnell startklar, wenig Kapital, passt zu EnHyTech. Erster bezahlter Pilot möglich.'],
  ['KI-Automatisierung für Energie-KMU (Energy-AI, mit EnHyTech gebündelt)', 4, 'Aus dem KI-Karriereradar: erst Mitarbeit bei einer Nürnberger KI-Agentur, dann eigene Workflows (Energy Intelligence Agent, Project Scout, BESS-Assistent). Teilt sich das Zeitbudget mit EnHyTech.'],
  ['Projektentwickler/Betriebsführer für Energiegenossenschaft', 5, 'Regionale Verankerung (Roth), wiederkehrende Mandate.'],
  ['Hof-Energiehub nach EEG-Ende mit Biogas-Partner', 4, 'Reale Anschlussbedarfe, Partner vorhanden.'],
  ['Lkw-Depotladen + Speicher mit Logistik-Anker', 4, 'Größerer Hebel, braucht Anker-Kunden und Kapital.'],
  ['FlexGrid Intelligence', 4, 'Software/Flexibilität; Skalierung, aber längerer Weg.'],
  ['Übernahme PV-/Elektrobetrieb', 3, 'Nachfolge-Radar läuft; Prüfung bei Gelegenheit.'],
  ['Second-Life / Diagnostik Batterien', 3, 'Forschungsnah, Markt noch früh.'],
  ['KI-Assistenz Energieberatung/Einkauf', 3, 'Ergänzung, kein Kerngeschäft.']
];
const SU_TASKS = [
  ['bis 11.12.', ['Nebentätigkeit schriftlich klären', 'Dank-/Folgemails: Biogas-Partner, Regierung von Mittelfranken, Konsortium Hochschule (nur Entwürfe)', 'Förderlotse anrufen 0800 0268724', 'Heideck: Datengespräch', 'Hub öffnen (Inbox übernehmen)']],
  ['bis 27.12.', ['Pilot Heideck oder Ersatz entscheiden', 'Angebot Vorprüfung 1 Seite', 'regenos / Rothsee Gespräch', 'Fragebogen Betriebe']],
  ['Jan – Mär 2027', ['Antrag Konsortium Hochschule (Jan)', 'Start?Zuschuss! (10.01.)', 'Horizon Infotage 13.–14.01.', 'Karriereentscheidung bis 31.03.']],
  ['90 Tage', ['Erster bezahlter Pilot', 'Referenz + Fallstudie', 'Partnerliste für Gate 1']]
];
const SU_DEC = ['Zeitbudget 5–10 Std./Woche: wie viel davon KI-Strang, wie viel EnHyTech?', 'Hauptberuf behalten oder wechseln (Q1 2027)?', 'Promotion mit Hochschulzugehörigkeit (FLÜGGE-Skizze 18.12. nur dann)', 'Pilotkunde: Heideck oder Ersatz', 'Rechtsform / Gesellschaft für Projektentwicklung'];
const SU_Q = [
  ['Nebentätigkeit', 'Ist sie schriftlich geklärt oder beantragt? Davon hängen Pilot, Honorar und Gründung ab.', 'bis 11.12.'],
  ['Pilotkunde', 'Heideck oder ein anderer Betrieb? Wer ist Ansprechpartner, gibt es Lastgangdaten?', 'bis 27.12.'],
  ['Karriere & Promotion', 'Hauptberuf behalten oder wechseln? Promotion mit Hochschulzugehörigkeit (FLÜGGE-Skizze 18.12.)?', 'Q1 2027'],
  ['Einklang 26.11.', 'Wie ist es gelaufen, welche Zusagen oder nächsten Schritte gab es?', 'jetzt'],
  ['Depot-Stückzahlen', 'Stückzahlen der Trade-Republic-ETFs und der Kryptos aus der App, dann rechnet der Hub exakt.', 'einmalig'],
  ['Unterlagen', 'Gesamtkonzept 8.0, Excel-Finanzmodell und Python-Modell hochladen, dann ordne ich sie ein.', 'wenn Zeit'],
  ['Dank-Mails', 'Entwürfe für Biogas-Partner, Regierung von Mittelfranken und Konsortium Hochschule gewünscht?', 'jetzt'],
  ['Feedback', '👍/👎 bei den Job-Ergebnissen: so lernen die Agenten, was dir hilft.', 'laufend']
];
function suDays(d) { const a = new Date(d + 'T12:00:00'), b = new Date(H.today() + 'T12:00:00'); return Math.round((a - b) / 864e5); }
function suRoad() {
  const W = 760, w = 175, g = 20;
  let s = `<svg viewBox="0 0 ${W} 150" width="100%" role="img" aria-label="Vier Phasen bis 2033" style="display:block">`;
  SU_PH.forEach((p, i) => {
    const x = i * (w + g) + 5;
    s += `<g><rect x="${x}" y="10" width="${w}" height="110" rx="14" fill="${p.c}" opacity=".14" stroke="${p.c}" stroke-width="2"/>
    <circle cx="${x + 24}" cy="36" r="14" fill="${p.c}"/><text x="${x + 24}" y="41" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${p.id}</text>
    <text x="${x + 46}" y="40" font-size="16" font-weight="700" fill="currentColor">${p.n}</text>
    <text x="${x + 14}" y="66" font-size="12" fill="currentColor" opacity=".75">${p.w}</text>
    <text x="${x + 14}" y="92" font-size="11" fill="currentColor" opacity=".9">${esc(p.goals[0])}</text>
    <text x="${x + 14}" y="108" font-size="11" fill="currentColor" opacity=".9">${esc(p.goals[1] || '')}</text></g>`;
    if (i < 3) s += `<path d="M${x + w + 2} 65 l${g - 4} 0" stroke="currentColor" stroke-width="2" opacity=".5" marker-end="url(#suar)"/>`;
  });
  s += `<defs><marker id="suar" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="currentColor" opacity=".5"/></marker></defs>`;
  s += `<text x="5" y="143" font-size="11" fill="currentColor" opacity=".7">Vermögensziele: 40 → 75 → 130 → 220 → 350 → 550 T€ → 1 Mio. €</text></svg>`;
  return s;
}

const LN_W = [
  ['Woche 1', 'bis 04.12.', 'Grundlagen', 'kW vs. kWh, Lastgang (Viertelstundenwerte), Jahreshöchstleistung, Leistungspreis, RLM vs. Standardlastprofil'],
  ['Woche 2', 'bis 11.12.', 'Lastgang auswerten', 'Beispiel-Lastgang in Excel, Spitzen, Grundlast, Benutzungsstunden, Einsparung = kW × Leistungspreis'],
  ['Woche 3', 'bis 18.12.', 'Maßnahmen & Wirtschaftlichkeit', 'Peak Shaving, PV-Eigenverbrauch, Speicher, steuerbare Lasten, Amortisation, Förderung'],
  ['Woche 4', 'bis 08.01.', 'EMS & Praxis', 'EMS-Aufbau, ISO 50001, Partner suchen, Vorprüfungs-Vorlage + Fragebogen']
];
function learnView() {
  const c = C.find(x => x.k === 'ln'), L = S.lists.ln || [], done = L.filter(x => isDone(c, x)).length, pct = L.length ? Math.round(done / L.length * 100) : 0;
  return `<section class="card wide"><h2>📚 Lernen<small>${done}/${L.length} erledigt</small></h2>
    <div class="hint">Ziel: In 4 Wochen eine Energie-Vorprüfung (Lastgang, Leistungspreis, Peak Shaving, EMS) selbst auswerten können. Etwa 5–7 Std./Woche. Technik macht ein Partner.</div>
    <div style="height:10px;border-radius:99px;background:var(--bd);margin:12px 0;overflow:hidden"><div style="height:100%;width:${pct}%;background:var(--ac)"></div></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">${LN_W.map((w, i) => `<div style="border:1px solid var(--bd);border-radius:14px;padding:10px"><div style="font-size:12px;color:var(--ac);font-weight:700">${w[0]} · ${w[1]}</div><div style="font-weight:600;margin:2px 0">${w[2]}</div><div style="font-size:13px;color:var(--mut)">${w[3]}</div></div>`).join('')}</div>
    <div class="hint" style="margin-top:10px">Faktenstände (Netzentgelte, Regeln) vor Kundengesprächen prüfen. Details unter Wissen: „Lernplan 4 Wochen“.</div></section>` + (c ? listCard(c, { wide: true }) : '') + (C.find(x => x.k === 'bv') ? listCard(C.find(x => x.k === 'bv'), { wide: true }) : '');
}

const AUTO = [
  { n: 'Themenbriefing', w: 'täglich', t: '06:35', g: 'd', re: /themenbriefing/i, rk: 'themenbriefing', a: '8 Meldungen des Tages (Energie, KI, Tech, Wirtschaft), Startup- & Zukunftsradar und 10 Quizfragen. Du antwortest im Format „1B, 2D, 3A …“.' },
  { n: 'Wetter', w: 'täglich', t: '05:52', g: 'd', re: /wetter/i, a: 'Morgenwetter für Hilpoltstein mit Warnlage und einem Tipp für Alltag/Training (Quelle DWD/AccuWeather).' },
  { n: 'Wissensagent', w: 'Mo · Mi · Fr', t: '07:23', g: 'w', re: /wissensagent/i, a: '5–8 neue Paper, mindestens 2 für die Promotionsfrage (AP1–AP8), dazu die Top 5 des Tages. Nur belegte Quellen.' },
  { n: 'Kurse (Alpha Vantage)', w: 'Mo – Fr', t: '22:41', g: 'w', re: /kurs/i, a: 'Depot-Kurse über Alpha Vantage. Mo–Do Kurzlauf, Freitag Wochenlauf mit Watchlist. Keine Anlageberatung.' },
  { n: 'Content-Agent', w: 'montags', t: '17:37', g: 'w', re: /content/i, a: '2 LinkedIn-Entwürfe und 1 Newsletter-Entwurf. Nichts wird veröffentlicht, du gibst im Hub frei.' },
  { n: 'Wissens-Synthese', w: 'mittwochs', t: '17:41', g: 'w', re: /synthese/i, a: 'Verdichtet die Woche, schließt bis zu 3 Lücken mit geprüften Quellen, schlägt Gründungsimpulse vor.' },
  { n: 'Akquise-Agent', w: 'donnerstags', t: '17:41', g: 'w', re: /akquise/i, a: 'Nachfass- und Dank-Mails als Entwurf (max. 4) und Briefings für Termine der nächsten 7 Tage. Nichts wird gesendet.' },
  { n: 'FlexGrid/Heideck-Validierung', w: 'donnerstags', t: '18:37', g: 'w', re: /validierung|flexgrid/i, a: 'Ein Validierungsschritt pro Woche (60–90 Min.): Leitfaden, Datenanfrage, Baseline-Rechnung oder Regulatorik-Check, mit Erfolgs- und Kill-Kriterium.' },
  { n: 'Aktienradar', w: 'samstags', t: '08:47', g: 'w', re: /aktienradar|aktienliste/i, rk: 'aktienradar', a: 'Globaler Aktienradar mit Beobachtungsliste und Einstiegszonen als Doc. Keine Anlageberatung.' },
  { n: 'Gesundheits-Check', w: 'sonntags', t: '18:23', g: 'w', re: /gesundheits-check/i, a: 'Gewicht im Wochenschnitt, Training x/Soll, Ernährung, Schlaf, Muster; passt Kalorien oder Laufstufe nur begründet an.' },
  { n: 'Wochenreview', w: 'sonntags', t: '19:08', g: 'w', re: /wochenreview/i, a: 'Rückblick, 5 wichtigste Aufgaben der Woche, Finanzen, Wissen/Promotion, Qualität der Jobs (👍/👎) und Verbesserungsvorschläge.' },
  { n: 'Belege & Steuer', w: 'monatlich am 4.', t: '16:47', g: 'm', re: /beleg/i, a: 'Belege-Check und Werbungskosten-Sammlung als Entwurf, höchstens 3 nächste Schritte. Keine Steuerberatung.' },
  { n: 'Gesamtkonzept-Pflege', w: 'monatlich am 2.', t: '16:23', g: 'm', re: /konzept/i, a: 'Hält das Gesamtkonzept-Doc aktuell: Kennzahlen, Entscheidungen, Fristen und Förderrunden neu prüfen.' },
  { n: 'Karriere- & Promotionsradar', w: 'monatlich am 1.', t: '19:12', g: 'm', re: /karriere/i, rk: 'karriereradar', a: 'Stellen und Promotionsoptionen: Top 3 zum sofortigen Bewerben, Doc „Karriere- und Promotionsradar“.' },
  { n: 'Synergie-Agent', w: 'monatlich am 15.', t: '17:19', g: 'm', re: /synergie/i, a: '3–5 neue Zusammenhänge zwischen Wissen, Projekten, Zielen und Gesundheit, je mit nächstem Schritt; Leseempfehlungen aus dem Lesestau.' },
  { n: 'Lebenshub-Check', w: '8. und 22.', t: '17:43', g: 'm', re: /lebenshub-check/i, a: 'Reifegrad je Bereich (0–100), 5 Verbesserungen, Risiken und Angriffspunkte. Ändert nichts an der App.' },
  { n: 'Startup- & Zukunftsradar', w: 'quartalsweise am 3.', t: '18:46', g: 'm', re: /startup-|zukunftsradar/i, rk: 'startupradar', a: 'Top-3-Gründungskandidaten, Mitgründerrollen, Doc „Startup- & Zukunftsradar“ (Mär/Jun/Sep/Dez).' },
  { n: 'Übernahme- & Nachfolgeradar', w: 'quartalsweise am 5.', t: '09:12', g: 'm', re: /übernahme|nachfolge/i, a: 'Firmen in Landkreis Roth/Mittelfranken mit Nachfolgesignal, Passung zu PV/Energie, Übernahmewege und Finanzierung. Nur Firmenebene, keine privaten Daten.' }
];
const AUTO_G = [['d', 'Täglich'], ['w', 'Wöchentlich'], ['m', 'Monatlich & quartalsweise']];
function autoRuns(a) { return (S.jobLog || []).filter(j => a.re.test(String(j.source))).sort((x, y) => String(y.at).localeCompare(String(x.at))); }
function autoCard() {
  const t = H.today();
  const row = a => {
    const runs = autoRuns(a), j = runs[0], rt = a.rk ? S.routines.find(r => r.claude && r.claude.key === a.rk) : null, due = rt && H.state(rt, t).due;
    const fb = j && typeof jobFbButtons === 'function' ? jobFbButtons(j, S.jobLog.indexOf(j)) : '';
    return `<details class="job" data-job="${esc(a.n)}"${JOBOPEN === a.n || (j && JOBOPEN === jobName(j)) ? ' open' : ''}><summary><span class="job-n"><b>${esc(a.n)}</b><small>${esc(a.w)} · ${esc(a.t)}${j ? ' · zuletzt ' + esc(jobWhen(j.at)) : ' · noch kein Ergebnis'}${due ? ' · <b style="color:var(--wr)">lesen fällig</b>' : ''}</small></span><span class="job-x">›</span></summary>
      <div class="job-b"><div class="job-h">Auftrag</div><p>${esc(a.a)}</p>
      ${j ? `<div class="job-h">Letztes Ergebnis · ${esc(jobWhen(j.at))}</div><p style="white-space:pre-wrap;word-break:break-word">${esc(String(j.summary || ''))}</p>${j.labels && j.labels.length ? `<div class="job-h">Im Hub übernommen (${j.labels.length})</div><ul class="acts">${j.labels.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}`
        : '<p style="color:var(--mut)">Noch kein Ergebnis im Hub. Der Job schreibt nach dem Lauf; du siehst es, nachdem du den Hub geöffnet hast.</p>'}
      <div class="job-f">${j && j.doc ? `<a class="btn ghost" href="${esc(j.doc)}" target="_blank" rel="noopener">Bericht öffnen</a>` : ''}${j ? `<button class="btn ghost" data-act="jobAsk" data-v="${esc(jobName(j))}">Mit Odi besprechen</button>` : ''}${fb}</div>
      ${rt ? `<div class="job-h">Erinnerung</div>${routineRow(rt, t)}` : ''}
      ${runs.length > 1 ? `<div class="job-h">Frühere Läufe</div>${runs.slice(1, 8).map(o => `<details class="job-o"><summary><b>${esc(jobWhen(o.at))}</b> ${esc(String(o.summary || '').slice(0, 90))} …</summary><p style="white-space:pre-wrap;word-break:break-word">${esc(String(o.summary || ''))}</p>${o.labels && o.labels.length ? `<ul class="acts">${o.labels.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}${o.doc ? `<a class="btn ghost" href="${esc(o.doc)}" target="_blank" rel="noopener">Bericht öffnen</a>` : ''}</details>`).join('')}` : ''}</div></details>`;
  };
  const withRes = AUTO.filter(a => autoRuns(a).length).length;
  return `<section class="card wide jobs"><h2>Automationen<small>${AUTO.length} Jobs · ${withRes} mit Ergebnis</small></h2>
    <div class="hint">Tippe auf einen Job: Auftrag, letztes Ergebnis, im Hub übernommene Änderungen und Bericht auf einen Blick. Den vollständigen Auftragstext ändert Claude auf Zuruf.</div>
    ${AUTO_G.map(([g, l]) => `<div class="job-h" style="margin:12px 0 4px">${l}</div>${AUTO.filter(a => a.g === g).map(row).join('')}`).join('')}</section>`;
}

/* Routine-Schnellansicht: Auftrag, letztes Ergebnis und offene Punkte auf einen Blick */
const RT_LINK = [
  [/lern/i, { lists: [['ln', null]] }],
  [/startup|gate|netzwerk|enhytech/i, { re: /enhytech|startup|validierung/i, lists: [['n', /enhytech|heideck|startup|sindersdorf|biogas/i]] }],
  [/übernahme|nachfolge/i, { re: /übernahme|nachfolge/i, lists: [['u', /übernahme/i]] }],
  [/bewerb/i, { lists: [['b', null, 3]] }],
  [/finanz|depot/i, { re: /zahlen|kurs|depot/i }],
  [/podcast/i, { re: /podcast/i }],
  [/buch|bücher/i, { re: /bücher|buch/i, lists: [['bv', null, 0]] }]
];
function rtRuns(r) {
  if (r.claude && typeof jobsFor === 'function') return jobsFor(r);
  const L = RT_LINK.find(([re]) => re.test(r.n + ' ' + (r.note || '')));
  if (L && L[1].re) return (S.jobLog || []).filter(j => L[1].re.test(String(j.source))).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return [];
}
function rtItems(r) {
  const L = RT_LINK.find(([re]) => re.test(r.n + ' ' + (r.note || '')));
  if (!L || !L[1].lists) return [];
  const out = [];
  L[1].lists.forEach(([k, re, st]) => {
    const c = C.find(x => x.k === k); if (!c || !S.lists[k]) return;
    S.lists[k].filter(it => !isDone(c, it) && (!re || re.test(it.n + ' ' + (it.t || ''))) && (st == null || it.s === st))
      .sort((a, b) => (a.d || '9').localeCompare(b.d || '9')).slice(0, 8).forEach(it => out.push({ c, it }));
  });
  return out;
}
function rtView(id) {
  const r = S.routines.find(x => x.id === id); if (!r) return;
  const t = H.today(), st = H.state(r, t), runs = rtRuns(r), j = runs[0], items = rtItems(r);
  const pre = 'style="white-space:pre-wrap;word-break:break-word;margin:4px 0 10px"';
  openDlg(`<h3>${esc(r.n)}</h3>
    <div class="hint">${esc(H.freqLabel(r))}${r.time ? ' · ' + esc(r.time) : ''} · ${st.due ? (st.overdue ? 'überfällig' : 'heute fällig') : 'nächste: ' + esc(st.next ? rel(st.next, t) : '—')}</div>
    <div class="job-h">Was zu tun ist</div><p ${pre}>${esc((r.claude && r.claude.out ? 'Ergebnis lesen: ' + r.claude.out + '. ' : '') + (r.note || 'Keine Notiz hinterlegt.'))}</p>
    ${j ? `<div class="job-h">Gefunden · ${esc(jobName(j))} · ${esc(jobWhen(j.at))}</div><p ${pre}>${esc(String(j.summary || ''))}</p>${j.labels && j.labels.length ? `<ul class="acts">${j.labels.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}${j.doc ? `<p><a class="btn ghost" href="${esc(j.doc)}" target="_blank" rel="noopener">Bericht öffnen</a></p>` : ''}` : '<div class="hint">Noch kein Ergebnis eines Claude-Jobs zu dieser Routine.</div>'}
    ${items.length ? `<div class="job-h">Offene Punkte</div>${items.map(({ c, it }) => `<div style="padding:5px 0;border-top:1px solid var(--bd)"><b style="font-size:14px">${esc(it.n)}</b>${it.d ? ` <span class="chip d">${esc(rel(it.d, t))}</span>` : ''}${it.t ? `<div style="font-size:13px;color:var(--mut)">${esc(it.t)}</div>` : ''}<div style="font-size:11px;color:var(--mut)">${esc(c.title)}</div></div>`).join('')}` : ''}
    <div class="btns">${st.due ? '<button class="btn" value="done">Erledigt</button>' : ''}<button class="btn ghost" value="edit" formnovalidate>Bearbeiten</button><button class="btn ghost" value="cancel" formnovalidate>Schließen</button></div>`,
    v => {
      if (v === 'done') { r.last = t; r.hist = (r.hist || []).filter(x => x !== t).concat(t).slice(-60); save('„' + r.n + '“ erledigt'); }
      else if (v === 'edit') editRoutine(id);
    });
}
function startupView() {
  const t = H.today();
  const ms = SU_MS.map(([d, l]) => { const n = suDays(d); const past = n < 0; return `<div style="display:flex;gap:10px;align-items:baseline;padding:6px 0;border-bottom:1px solid var(--bd);${past ? 'opacity:.5' : ''}"><b style="min-width:84px;font-size:13px">${esc(H.fdy ? H.fdy(d) : d)}</b><span style="flex:1;min-width:0;font-size:14px">${esc(l)}</span><span class="chip" style="cursor:default;flex:none">${past ? 'vorbei' : n === 0 ? 'heute' : 'in ' + n + ' T'}</span></div>`; }).join('');
  const next = SU_MS.find(([d]) => suDays(d) >= 0);
  const hero = `<section class="card wide"><h2>🚀 Startup · Der Weg<small>Ziel: 1 Mio. € bis 31.12.2033</small></h2>
    <div class="hint">Energie-Projektentwicklung (EnHyTech, Region Roth). Vier Phasen, zwei Gates, klare nächste Schritte. Zeitbudget: 4 Std. pro Woche neben dem Job, ein Meilenstein pro Monat.</div>
    ${next ? `<div style="margin:10px 0;padding:12px;border-radius:14px;background:var(--ac2)"><div style="font-size:12px;color:var(--mut)">Nächster Meilenstein</div><div style="font-size:16px;font-weight:600">${esc(next[1])}</div><div style="color:var(--ac);font-size:13px">${esc(H.fdy ? H.fdy(next[0]) : next[0])} · in ${suDays(next[0])} Tagen</div></div>` : ''}
    <div style="overflow-x:auto" tabindex="0" role="region" aria-label="Fahrplan, seitlich scrollbar"><div style="min-width:560px">${suRoad()}</div></div></section>`;
  const phases = `<section class="card wide"><h2>Phasen im Detail</h2>${SU_PH.map(p => `<details style="margin:6px 0;border-left:4px solid ${p.c};padding-left:10px"><summary style="cursor:pointer;font-weight:600">${p.id}. ${p.n} <span style="color:var(--mut);font-weight:400;font-size:13px">· ${p.w}</span></summary><ul style="margin:6px 0 4px 18px;padding:0">${p.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></details>`).join('')}</section>`;
  const tasks = `<section class="card wide"><h2>Aufgaben<small>nach Frist</small></h2>${SU_TASKS.map(([h, a]) => `<div style="margin:8px 0"><div style="font-weight:700;color:var(--ac);font-size:13px;text-transform:uppercase;letter-spacing:.04em">${esc(h)}</div>${a.map(x => `<div style="padding:4px 0;font-size:14px">☐ ${esc(x)}</div>`).join('')}</div>`).join('')}<div class="hint">Erledigen/Abhaken: in „Nächste Schritte“ (Heute). Mails werden nur als Entwurf vorbereitet.</div></section>`;
  const ideas = `<section class="card wide"><h2>Geschäftsideen im Vergleich<small>Passung 1–5</small></h2>${SU_ID.map(([n, p, d], i) => `<div style="padding:8px 0;border-bottom:1px solid var(--bd)"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14px">${i + 1}. ${esc(n)}</b><span title="Passung" style="white-space:nowrap;color:var(--ac)">${'●'.repeat(p)}<span style="opacity:.25">${'●'.repeat(5 - p)}</span></span></div><div style="color:var(--mut);font-size:13px">${esc(d)}</div></div>`).join('')}</section>`;
  const dec = `<section class="card wide"><h2>Offene Entscheidungen</h2>${SU_DEC.map(x => `<div style="padding:5px 0;font-size:14px">◆ ${esc(x)}</div>`).join('')}</section>`;
  const cal = `<section class="card wide"><h2>Termine &amp; Gates</h2>${ms}</section>`;
  const qs = `<section class="card wide"><h2>Offen: Das brauche ich von dir<small>${SU_Q.length} Punkte</small></h2><div class="hint">Mit diesen Antworten werden Plan, Briefings und Zahlen genauer. Sag sie mir im Chat mit Odi oder hier in Claude.</div>${SU_Q.map(([a, b, c]) => `<div style="padding:7px 0;border-bottom:1px solid var(--bd)"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14px">${esc(a)}</b><span class="chip" style="cursor:default">${esc(c)}</span></div><div style="color:var(--mut);font-size:13px">${esc(b)}</div></div>`).join('')}</section>`;
  /* Projekte mit Tag „Startup“ (per set_project) stehen oben – dort liegen App, Partner und nächste Schritte */
  const own = typeof projects === 'function' && typeof pjCard === 'function' ? projects().filter(p => (p.tags || []).some(x => /^startup$/i.test(String(x)))) : [];
  const top = own.length ? `<section class="card wide"><h2>🧭 Meine Startup-Projekte<small>${own.length}</small></h2><div class="hint">Alles mit dem Tag „Startup“: App, Partner, nächste Schritte. Neue Projekte legt Claude über die Inbox an.</div></section>` + own.map(pjCard).join('') : '';
  return top + hero + qs + cal + phases + tasks + ideas + dec;
}
