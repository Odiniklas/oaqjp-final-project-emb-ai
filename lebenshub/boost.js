/* Lebenshub – Ausbaustufe 1 („Boost“): zehn Verbesserungen, die den Hub schlanker, sicherer und nützlicher machen.
   1 Aufräumen (überfällige/undatierte Schritte: erledigt, verschieben, archivieren) · 2 Wochenrückblick mit 3 Prioritäten
   3 Gesundheitsdaten-Hinweis · 4 Automatische Sicherung nach Google Drive (+ Wiederherstellen) · 5 Bewerbungs-Board
   6 Netzwerk-Hinweise (Liste „c“) · 7 Frag dein Gehirn · 8 Agenten-Status · 9 Prüfungs-Countdown (nur Zeitplanung)
   10 Millionen-Cockpit. Erweiterungspunkte: HUB_CARDS[tab] = [fn], HUB_ACTS = [fn], HUB_TOOLS = [fn].
   Daten: S.archive = [{k, it, at}], S.prio = {wk, ids}, S.exam = {name, date, log:[JJJJ-MM-TT]}, S.settings.backupAt, S.mio */
'use strict';
const HUB_CARDS = {}, HUB_ACTS = [], HUB_TOOLS = [];
function hubCards(tab) { const hid = new Set((S.settings && S.settings.hideCards) || []); return (HUB_CARDS[tab] || []).filter(f => !hid.has(f.name)).map(f => { try { return f() || ''; } catch (e) { return ''; } }).join(''); }
function hubActs(act, b) { return HUB_ACTS.some(f => f(act, b)); }
function hubTool(name, x) { for (const f of HUB_TOOLS) { const r = f(name, x || {}); if (r) return r; } return null; }
/* Gemeinsame Helfer (Ausbaustufe 21): Chat vorbefüllen, kopieren mit Fallback-Dialog, Enter-Taste. */
function hubChat(txt) { TAB = 'chat'; render(); setTimeout(() => { const c = $('chatIn'); if (c) { c.value = txt; c.focus(); } }, 50); return true; }
function hubCopy(txt, msg) { return copyText(txt).then(ok => { if (ok) toast(msg || 'Kopiert'); else openDlg(`<h3>Zum Kopieren</h3><textarea rows="12" readonly>${esc(txt)}</textarea><div class="btns"><button class="btn" value="ok">Schließen</button></div>`, () => {}); return ok; }); }
/* Enter in Feldern mit data-enter="<Selektor>" klickt den passenden Knopf – ersetzt sieben Einzel-Handler. */
document.addEventListener('keydown', e => { const sel = e.target && e.target.dataset && e.target.dataset.enter; if (sel && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); const bt = document.querySelector(sel); if (bt) bt.click(); } });
/* Zahl + richtig gebeugtes Wort: hubN(1, 'Tag', 'Tage') → „1 Tag“ (Stufe 28) */
function hubN(n, one, many) { return n + ' ' + (Math.abs(+n) === 1 ? one : many); }
const bxList = k => (typeof C !== 'undefined' ? C.find(c => c.k === k) : null);
const bxDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/* Erledigt-Datum: Neue Erledigungen bekommen ein Datum, damit der Wochenrückblick zählen kann (Altbestand = „alt“). */
function bxStampDone() {
  const t = H.today(), first = !S.settings.doneInit;
  C.forEach(c => { if (!c.dn) return; (S.lists[c.k] || []).forEach(it => { if (isDone(c, it)) { if (!it.done) it.done = first ? 'alt' : t; } else if (it.done) delete it.done; }); });
  (S.lists.b || []).forEach(it => { if (it.s >= 1 && !it.sent) it.sent = first ? (it.d || 'alt') : t; });
  S.settings.doneInit = 1;
}

/* ---------- 1 Aufräumen ---------- */
const BX_TARGET = 30;
function bxCleanCandidates() {
  const t = H.today(), c = bxList('n');
  return (S.lists.n || []).filter(it => !isDone(c, it)).map(it => ({ it, age: it.d ? bxDays(it.d, t) : null }))
    .filter(x => x.age == null || x.age > 0).sort((a, b) => (b.age == null ? -1 : b.age) - (a.age == null ? -1 : a.age));
}
let bxCleanOpen = false;
function cleanCard() {
  const c = bxList('n'), open = (S.lists.n || []).filter(it => !isDone(c, it)).length, cand = bxCleanCandidates();
  if (open <= BX_TARGET && !cand.some(x => x.age != null && x.age > 7)) return '';
  const over = cand.filter(x => x.age != null).length, nod = cand.length - over, old = cand.filter(x => x.age != null && x.age > 30).length;
  const rows = (bxCleanOpen ? cand.slice(0, 25) : cand.slice(0, 5)).map(x => `<div class="row"><button class="t" data-act="iedit" data-k="n" data-id="${x.it.id}">${esc(x.it.n)}<small>${x.age == null ? 'ohne Datum' : 'seit ' + x.age + ' Tag' + (x.age === 1 ? '' : 'en') + ' überfällig'}</small></button>
    <button class="chip" data-act="bxDone" data-id="${x.it.id}" title="Erledigt">✓</button><button class="chip" data-act="bxLater" data-id="${x.it.id}" title="Um 7 Tage verschieben">+7</button><button class="chip" data-act="bxArch" data-id="${x.it.id}" title="Ins Archiv">📦</button></div>`).join('');
  return `<section class="card bx-clean"><h2>Aufräumen<small>${open} offen · Ziel ≤ ${BX_TARGET}</small></h2>
    <div class="bx-bar"><span style="width:${Math.min(100, Math.round(BX_TARGET / Math.max(open, 1) * 100))}%"></span></div>
    <div class="hint">${over} überfällig${old ? ' (davon ' + old + ' seit über 30 Tagen)' : ''}, ${nod} ohne Datum. Archivieren löscht nichts – du findest alles in den Einstellungen unter „Archiv“.</div>
    ${rows}<div class="btns">${cand.length > 5 ? `<button class="btn ghost" data-act="bxMore">${bxCleanOpen ? 'Weniger zeigen' : 'Alle ' + cand.length + ' zeigen'}</button>` : ''}${old ? `<button class="btn ghost" data-act="bxArchOld">${old} sehr alte archivieren</button>` : ''}</div></section>`;
}
function bxArchive(k, id) {
  const L = S.lists[k] || [], i = L.findIndex(x => x.id === id); if (i < 0) return false;
  S.archive = (S.archive || []).concat([{ k, it: L[i], at: H.today() }]).slice(-500); L.splice(i, 1); return true;
}
function archiveCard() {
  const A = (S.archive || []).slice().reverse();
  if (!A.length) return '';
  return `<section class="card"><h2>Archiv<small>${A.length}</small></h2><div class="hint">Aufgeräumte Einträge. „Zurück“ holt sie in ihre Liste.</div>
    ${A.slice(0, 30).map(a => `<div class="row"><div class="t">${esc(a.it.n)}<small>${esc((bxList(a.k) || {}).title || a.k)} · archiviert ${H.fd(a.at)}</small></div><button class="chip" data-act="bxRestore" data-id="${a.it.id}">Zurück</button></div>`).join('')}</section>`;
}

/* ---------- 2 Wochenrückblick + 3 Prioritäten ---------- */
const bxWeekKey = t => { const d = H.P(t), wd = (d.getUTCDay() + 6) % 7; return H.add(t, -wd); };
function bxPrio() { const wk = bxWeekKey(H.today()); if (!S.prio || S.prio.wk !== wk) S.prio = { wk, ids: [] }; return S.prio; }
function weekCard() {
  const t = H.today(), from = H.add(t, -6), c = bxList('n');
  const done = [];
  C.forEach(cc => { if (cc.dn) (S.lists[cc.k] || []).forEach(it => { if (it.done && it.done !== 'alt' && it.done >= from) done.push(it); }); });
  const late = (S.lists.n || []).filter(it => !isDone(c, it) && it.d && it.d < t).length;
  let slots = 0, hit = 0;
  for (let i = 0; i < 7; i++) { const d = H.add(t, -i); S.routines.forEach(r => { const st = H.state(r, d); if (st.due || (r.hist || []).includes(d)) { slots++; if ((r.hist || []).includes(d)) hit++; } }); }
  const P = bxPrio(), pr = P.ids.map(id => (S.lists.n || []).find(x => x.id === id)).filter(Boolean);
  const sugg = (S.lists.n || []).filter(it => !isDone(c, it) && !P.ids.includes(it.id) && it.d && it.d <= H.add(t, 10)).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 4);
  const bw = (S.lists.b || []).filter(it => it.d && it.d >= from).length;
  return `<section class="card bx-week"><h2>Wochenrückblick<small>seit ${H.fd(from)}</small></h2>
    <div class="br-grid"><div class="br-cell good"><small>Erledigt</small><b>${done.length}</b><span>Schritte in 7 Tagen</span></div>
      <div class="br-cell ${late > 10 ? 'bad' : late ? 'warn' : 'good'}"><small>Überfällig</small><b>${late}</b><span>Nächste Schritte</span></div>
      <div class="br-cell ${!slots ? '' : hit / slots >= 0.7 ? 'good' : 'warn'}"><small>Routinen</small><b>${slots ? Math.round(hit / slots * 100) + ' %' : '–'}</b><span>${hit} von ${slots} erledigt</span></div>
      <div class="br-cell ${bw > 2 ? 'warn' : ''}"><small>Bewerbungen</small><b>${bw}</b><span>Budget ≤ 2 pro Woche</span></div></div>
    <h3 class="bx-h">Diese Woche zählt <small>höchstens 3 · Gründung 4 Std.</small></h3>
    ${pr.length ? pr.map(it => `<div class="row"><div class="t">★ ${esc(it.n)}</div><button class="chip d" data-act="bxPrio" data-id="${it.id}" title="Nicht mehr priorisieren">✕</button></div>`).join('') : '<div class="empty">Noch keine Prioritäten – wähle unten bis zu drei.</div>'}
    ${pr.length < 3 && sugg.length ? `<div class="hint">Vorschläge (fällig in 10 Tagen):</div>` + sugg.map(it => `<div class="row"><div class="t">${esc(it.n)}<small>${rel(it.d, t)}</small></div><button class="chip" data-act="bxPrio" data-id="${it.id}">☆ Priorität</button></div>`).join('') : ''}</section>`;
}

/* ---------- 3 Gesundheitsdaten-Hinweis ---------- */
function healthNudgeCard() {
  if (typeof brLastSync !== 'function') return '';
  const last = brLastSync(), t = H.today(), age = last ? bxDays(last, t) : null;
  if (age != null && age <= 2) return '';
  return `<section class="card bx-nudge"><h2>Gesundheitsdaten fehlen<small>${age == null ? 'noch nie' : 'seit ' + age + ' Tagen'}</small></h2>
    <div class="hint">Ohne Tageswerte kann der Coach weder Bereitschaft noch Belastung rechnen. Einmal einrichten: Kurzbefehl „Lebenshub Gesundheit“ + tägliche Automation um 08:00.</div>
    <div class="btns">${ART.mcp ? `<button class="btn" data-act="hdrive">${S.settings.driveHealth ? 'Jetzt abrufen' : 'Brücke einschalten'}</button>` : ''}<button class="btn ghost" data-act="brHelp">So geht's</button><button class="btn ghost" data-act="hcheck">Check-in von Hand</button></div></section>`;
}

/* ---------- 4 Automatische Sicherung nach Google Drive ---------- */
let bxBackupBusy = false;
function bxBackupData() { const o = JSON.parse(JSON.stringify(S)); if (o.settings) { delete o.settings.apiKey; delete o.settings.key; } return o; }
async function bxBackup(manual) {
  if (bxBackupBusy) return;
  if (!ART.mcp) { if (manual) download('lebenshub-backup-' + H.today() + '.json', 'application/json', JSON.stringify(bxBackupData(), null, 1)); return; }
  bxBackupBusy = true; if (manual) { toast('Sichere nach Google Drive …'); render(); }
  try {
    const txt = JSON.stringify(bxBackupData());
    await ART.mcp.callTool(DRIVE, 'create_file', { title: 'lebenshub-backup-' + H.today() + '.json', textContent: txt, contentMimeType: 'application/json', disableConversionToGoogleType: true }, { cache: false });
    S.settings.backupAt = new Date().toISOString(); S.settings.backupKB = Math.round(txt.length / 1024);
    save(manual ? 'Gesichert in Google Drive (' + S.settings.backupKB + ' KB)' : undefined);
  } catch (e) { if (manual) toast('Sicherung fehlgeschlagen: ' + ((e && (e.code || e.message)) || '?') + ' – lade sie stattdessen herunter.'); }
  bxBackupBusy = false; render();
}
function bxBackupAuto() { const a = S.settings.backupAt; if (ART.mcp && ART.ready && !isEmpty() && (!a || Date.now() - Date.parse(a) > 7 * 864e5)) bxBackup(false); }
async function bxRestoreList() {
  if (!ART.mcp) return toast('Wiederherstellen aus Drive geht nur im Lebenshub in Claude.');
  try {
    const r = await ART.mcp.callTool(DRIVE, 'search_files', { query: "title contains 'lebenshub-backup' and trashed = false", orderBy: 'modifiedTime desc', pageSize: 8, excludeContentSnippets: true }, { cache: false });
    const files = collect(r.payload != null ? r.payload : r, (o, out) => { const t = o.title || o.name; if (o.id && t && /lebenshub-backup/.test(t)) out.push({ id: String(o.id), title: String(t) }); }, []).filter((f, i, a) => a.findIndex(x => x.id === f.id) === i);
    if (!files.length) return toast('Noch keine Sicherung in Google Drive.');
    openDlg(`<h3>Sicherung wiederherstellen</h3><div class="hint">Du wählst danach „Zusammenführen“ oder „Ersetzen“.</div>${files.map(f => `<button class="btn ghost" style="display:block;width:100%;margin:4px 0" value="${esc(f.id)}">${esc(f.title)}</button>`).join('')}<div class="btns"><button class="btn ghost" value="cancel" formnovalidate>Abbrechen</button></div>`, async v => {
      if (!v || v === 'cancel') return;
      const c = await ART.mcp.callTool(DRIVE, 'read_file_content', { fileId: v }, { cache: false });
      const txt = collect(c, (o, out) => { Object.keys(o).forEach(k => { if (typeof o[k] === 'string' && o[k].trim().startsWith('{')) out.push(o[k]); }); }, [])[0];
      if (!txt) return toast('Die Sicherung konnte nicht gelesen werden.');
      importBackup(new Blob([txt], { type: 'application/json' }));
    });
  } catch (e) { toast('Drive nicht erreichbar: ' + ((e && (e.code || e.message)) || '?')); }
}
function backupCard() {
  const a = S.settings.backupAt, age = a ? Math.floor((Date.now() - Date.parse(a)) / 864e5) : null;
  return `<section class="card"><h2>Sicherung<small>${a ? (age ? 'vor ' + age + ' Tag' + (age === 1 ? '' : 'en') : 'heute') : 'noch keine'}</small></h2>
    <div class="hint">${ART.mcp ? 'Der Hub sichert sich einmal pro Woche automatisch als <i>lebenshub-backup-JJJJ-MM-TT.json</i> in dein Google Drive.' : 'Im Lebenshub in Claude sichert sich der Hub wöchentlich nach Google Drive. Hier: Sicherung herunterladen.'}${S.settings.backupKB ? ' Letzte Größe: ' + S.settings.backupKB + ' KB.' : ''}</div>
    <div class="btns"><button class="btn" data-act="bxBackup" ${bxBackupBusy ? 'disabled' : ''}>${bxBackupBusy ? 'Sichere …' : 'Jetzt sichern'}</button>${ART.mcp ? '<button class="btn ghost" data-act="bxRestore2">Wiederherstellen</button>' : ''}</div></section>`;
}

/* ---------- 5 Bewerbungs-Board ---------- */
const BX_DIRECT = /direkt|kontakt|empfehl|netzwerk|persönlich|initiativ|messe|konferenz|linkedin-nachricht|anruf/i;
function pipelineCard() {
  const L = S.lists.b || []; if (!L.length) return '';
  const st = bxList('b').st, col = st.map((s, i) => L.filter(it => it.s === i));
  const sent = L.filter(it => it.s > 0), ans = it => it.s === 2 || it.s === 4;
  const grp = re => { const g = sent.filter(it => re(BX_DIRECT.test(it.n + ' ' + (it.t || '')))); return { n: g.length, talk: g.filter(it => it.s === 2).length }; };
  const d = grp(x => x), p = grp(x => !x);
  return `<section class="card wide bx-pipe"><h2>Bewerbungs-Board<small>${L.length} gesamt</small></h2>
    <div class="bx-cols">${st.map((s, i) => `<div class="bx-col"><b>${esc(s)} <small>${col[i].length}</small></b>${col[i].slice(0, 6).map(it => `<button class="bx-tile" data-act="iedit" data-k="b" data-id="${it.id}">${esc(it.n.slice(0, 48))}</button>`).join('')}${col[i].length > 6 ? `<small>+${col[i].length - 6} weitere</small>` : ''}</div>`).join('')}</div>
    <div class="hint">Gesprächsquote: <b>direkter Kontakt ${d.n ? Math.round(d.talk / d.n * 100) : 0} %</b> (${d.talk}/${d.n}) · Portal ${p.n ? Math.round(p.talk / p.n * 100) : 0} % (${p.talk}/${p.n}). Antwort erhalten: ${sent.filter(ans).length} von ${sent.length}. ${d.n && p.n && d.talk / d.n > p.talk / Math.max(p.n, 1) ? 'Direkter Weg wirkt – mehr davon.' : ''}</div></section>`;
}

/* ---------- 6 Netzwerk ---------- */
function networkCard() {
  const L = S.lists.c || [], t = H.today(); if (!L.length) return '';
  const due = L.filter(it => it.d && it.d <= H.add(t, 7) && it.s !== 2).sort((a, b) => a.d.localeCompare(b.d));
  if (!due.length) return '';
  return `<section class="card"><h2>Kontakte pflegen<small>${due.length}</small></h2><div class="hint">Nächster Anlass erreicht – kurz melden, dann Datum weitersetzen.</div>
    ${due.slice(0, 6).map(it => `<div class="row"><button class="t" data-act="iedit" data-k="c" data-id="${it.id}">${esc(it.n)}<small>${esc((it.t || '').slice(0, 80))}</small></button><span class="chip ${it.d < t ? 'due' : ''}">${rel(it.d, t)}</span><button class="chip" data-act="bxMet" data-id="${it.id}" title="Gemeldet – in 6 Wochen wieder">✓</button></div>`).join('')}</section>`;
}

/* ---------- 7 Frag dein Gehirn ---------- */
let bxAskQ = '';
function bxNeighbors(ref) {
  const B = S.brain || {}, out = [];
  (B.links || []).forEach(l => { if (l.a === ref) out.push([l.b, l.why]); else if (l.b === ref) out.push([l.a, l.why]); });
  return out.slice(0, 3);
}
function bxRefTitle(ref) {
  const p = String(ref).split(':');
  if (p[0] === 'know') { const k = (S.know || []).find(x => x.id === p[1]); return k ? k.title : ''; }
  if (p[0] === 'item') { const it = (S.lists[p[1]] || []).find(x => x.id === p[2]); return it ? it.n : ''; }
  if (p[0] === 'ins') { const i = ((S.brain || {}).insights || []).find(x => x.id === p[1]); return i ? i.text.slice(0, 70) : ''; }
  return '';
}
function askBrainCard() {
  if (typeof hubSearch !== 'function') return '';
  const q = bxAskQ.trim(), res = q.length > 2 ? hubSearch(q, 6) : [];
  const B = S.brain || {}, linked = new Set(); (B.links || []).forEach(l => { linked.add(l.a); linked.add(l.b); });
  const K = S.know || [], loose = K.filter(k => !linked.has('know:' + k.id)).length;
  return `<section class="card wide bx-ask"><h2>Frag dein Gehirn<small>${K.length ? Math.round((K.length - loose) / K.length * 100) + ' % verbunden' : ''}</small></h2>
    <input type="search" id="bxAskQ" placeholder="z. B. Netzanschluss Speicher Heideck" value="${esc(bxAskQ)}" autocomplete="off">
    ${res.map(r => { const nb = bxNeighbors(r.ref).map(([ref, why]) => [bxRefTitle(ref), why]).filter(x => x[0]); const kid = r.ref.startsWith('know:') ? r.ref.slice(5) : ''; const it = r.ref.split(':');
      return `<div class="bx-hit"><button class="t" ${kid ? `data-act="kopen" data-id="${kid}"` : it[0] === 'item' ? `data-act="iedit" data-k="${it[1]}" data-id="${it[2]}"` : ''}>${esc(r.title)}<small>${esc(r.type)}</small></button>${nb.length ? `<ul>${nb.map(([tt, why]) => `<li>↔ ${esc(tt.slice(0, 70))}${why ? ' <small>' + esc(why.slice(0, 80)) + '</small>' : ''}</li>`).join('')}</ul>` : ''}</div>`; }).join('')}
    ${q.length > 2 && !res.length ? '<div class="empty">Nichts gefunden.</div>' : ''}${!q && loose ? `<div class="hint">${loose} Wissenseinträge sind noch unverbunden – der Synergie-Agent verknüpft sie samstags.</div>` : ''}</section>`;
}

/* ---------- 8 Agenten-Status ---------- */
const BX_JOBS = [['Briefing', /briefing/i, 1], ['Karriere-Radar', /karriere|netzwerk-stellen|netzwerk\)/i, 31], ['Wissen', /wissen/i, 8], ['Synergie/Gehirn', /synergie|gehirn|synthese/i, 8], ['Aktienradar', /aktien/i, 8], ['Startup-Radar', /startup/i, 31], ['Gesundheit', /gesundheit|apple health/i, 3], ['Konzept/Forschung', /konzept|forschung|paper/i, 15]];
function agentStatusCard() {
  const J = S.jobLog || []; if (!J.length) return '';
  const now = Date.now();
  const rows = BX_JOBS.map(([n, re, every]) => { const js = J.filter(j => re.test(j.source)); const last = js[0]; const age = last ? (now - Date.parse(last.at)) / 864e5 : null;
    return { n, last, age, cnt: js.length, late: age == null || age > every * 1.5 }; });
  const known = new Set(); J.forEach(j => { if (!BX_JOBS.some(b => b[1].test(j.source))) known.add(jobName(j)); });
  return `<section class="card bx-agents"><h2>Agenten-Status<small>${rows.filter(r => !r.late).length}/${rows.length} pünktlich</small></h2>
    ${rows.map(r => `<div class="row"><div class="t">${r.late ? '🟠' : '🟢'} ${esc(r.n)}<small>${r.last ? 'zuletzt ' + jobWhen(r.last.at) + ' · ' + r.cnt + '× im Protokoll' : 'noch kein Lauf im Protokoll'}</small></div></div>`).join('')}
    ${known.size ? `<div class="hint">Weitere Quellen: ${esc(Array.from(known).slice(0, 8).join(', '))}</div>` : ''}</section>`;
}

/* ---------- 9 Prüfungs-Countdown (nur Zeitplanung, keine Prüfungsinhalte) ---------- */
function bxExam() { S.exam = Object.assign({ name: 'IPMA Level D', date: '2026-12-19', log: [] }, S.exam || {}); return S.exam; }
function examCard() {
  const E = bxExam(), t = H.today(), left = bxDays(t, E.date);
  if (left < -3) return '';
  const done = E.log.filter(d => d >= H.add(t, -6)).length, today = E.log.includes(t);
  const plan = left > 0 ? Math.max(1, Math.ceil(left * 0.7)) : 0;
  return `<section class="card bx-exam"><h2>${esc(E.name)}<small>${left > 0 ? 'noch ' + left + ' Tag' + (left === 1 ? '' : 'e') : left === 0 ? 'heute!' : 'vorbei'}</small></h2>
    <div class="hint">${left > 0 ? 'Plan: ' + plan + ' Lerneinheiten à 45 Min. bis zur Prüfung, Generalprobe 2 Tage vorher. Der Hub plant nur die Zeit – Prüfungsfragen und Kursmaterial bleiben außerhalb der KI.' : left === 0 ? 'Viel Erfolg! Danach Ergebnis und Datum im Lebenslauf eintragen.' : 'Ergebnis eingetragen? Dann im Lebenslauf unter „Zertifikate“ ergänzen.'}</div>
    <div class="kv"><span>Diese Woche</span><span>${done} Einheit${done === 1 ? '' : 'en'}</span></div>
    <div class="btns">${left >= 0 ? `<button class="btn" data-act="bxLearn" ${today ? 'disabled' : ''}>${today ? 'Heute erledigt ✓' : 'Lerneinheit erledigt'}</button>` : ''}<button class="btn ghost" data-act="bxExamEdit">Prüfung ändern</button></div></section>`;
}

/* ---------- 10 Millionen-Cockpit ---------- */
function bxMio() { S.mio = Object.assign({ target: 1000000, by: '2033-12-31', rate: 0, ret: 6, raise: 25000 }, S.mio || {}); return S.mio; }
function mioCard() {
  if (typeof finTotals !== 'function' || typeof futureValue !== 'function') return '';
  const M = bxMio(), T = finTotals(), now = (T && (T.total != null ? T.total : (T.depot || 0) + (T.cash || 0))) || 0;
  const years = Math.max(0.5, bxDays(H.today(), M.by) / 365.25), fv = futureValue(now, M.rate, M.ret, years);
  const r = M.ret / 100 / 12, n = years * 12, need = r ? Math.max(0, (M.target - now * Math.pow(1 + r, n)) * r / (Math.pow(1 + r, n) - 1)) : Math.max(0, (M.target - now) / n);
  const extra = M.raise * 0.55 / 12 * 0.6, fv2 = futureValue(now, M.rate + extra, M.ret, years);
  const pctv = Math.min(100, Math.round(fv / M.target * 100));
  return `<section class="card wide bx-mio"><h2>Ziel ${eur(M.target, 0)} bis ${H.fdy(M.by)}<small>${pctv} % erreichbar</small></h2>
    <div class="bx-bar"><span style="width:${pctv}%"></span></div>
    <div class="br-grid"><div class="br-cell"><small>Heute</small><b>${eur(now, 0)}</b><span>Depot + Konten</span></div>
      <div class="br-cell ${fv >= M.target ? 'good' : 'warn'}"><small>Prognose</small><b>${eur(fv, 0)}</b><span>${eur(M.rate, 0)}/Monat · ${M.ret} % p. a.</span></div>
      <div class="br-cell"><small>Nötige Sparrate</small><b>${eur(need, 0)}</b><span>pro Monat ab jetzt</span></div>
      <div class="br-cell good"><small>Mit +${eur(M.raise, 0)} Brutto</small><b>${eur(fv2, 0)}</b><span>≈ ${eur(extra, 0)}/Monat mehr gespart</span></div></div>
    <div class="hint">Der Gehaltssprung wirkt stärker als jede Depotoptimierung. Annahmen: 55 % netto, davon 60 % gespart. Nur Summen, keine Konto- oder Depotnummern.</div>
    <div class="btns"><button class="btn ghost" data-act="bxMioEdit">Annahmen ändern</button></div></section>`;
}

/* ---------- Aktionen & Werkzeuge ---------- */
function bxAct(act, b) {
  const id = b && b.dataset.id, n = id ? (S.lists.n || []).find(x => x.id === id) : null, t = H.today();
  switch (act) {
    case 'bxDone': if (n) { n.s = bxList('n').st.length - 1; n.done = t; save('Erledigt'); } return true;
    case 'bxLater': if (n) { n.d = H.add(n.d && n.d > t ? n.d : t, 7); save('Auf ' + H.fd(n.d) + ' verschoben'); } return true;
    case 'bxArch': if (bxArchive('n', id)) save('Archiviert'); return true;
    case 'bxMore': bxCleanOpen = !bxCleanOpen; render(); return true;
    case 'bxArchOld': { const old = bxCleanCandidates().filter(x => x.age != null && x.age > 30); askConfirm(old.length + ' Schritte, die seit über 30 Tagen überfällig sind, ins Archiv legen? Du kannst sie jederzeit zurückholen.', 'Archivieren').then(ok => { if (ok) { old.forEach(x => bxArchive('n', x.it.id)); save(old.length + ' archiviert'); } }); return true; }
    case 'bxRestore': { const A = S.archive || [], i = A.findIndex(a => a.it.id === id); if (i >= 0) { (S.lists[A[i].k] = S.lists[A[i].k] || []).push(A[i].it); A.splice(i, 1); save('Zurückgeholt'); } return true; }
    case 'bxPrio': { const P = bxPrio(); if (P.ids.includes(id)) P.ids = P.ids.filter(x => x !== id); else if (P.ids.length < 3) P.ids.push(id); else { toast('Höchstens drei Prioritäten pro Woche.'); return true; } save(); return true; }
    case 'bxBackup': bxBackup(true); return true;
    case 'bxRestore2': bxRestoreList(); return true;
    case 'bxMet': { const it = (S.lists.c || []).find(x => x.id === id); if (it) { it.t = 'Kontakt ' + H.fd(t) + (it.t ? ' · ' + it.t.replace(/^Kontakt \d\d\.\d\d\.( · )?/, '') : ''); it.d = H.add(t, 42); save('Notiert – nächster Anlass ' + H.fd(it.d)); } return true; }
    case 'bxLearn': { const E = bxExam(); if (!E.log.includes(t)) E.log.push(t); E.log = E.log.slice(-60); save('Lerneinheit notiert'); return true; }
    case 'bxExamEdit': { const E = bxExam(); openDlg(`<h3>Prüfung</h3><label class="f">Name<input name="n" value="${esc(E.name)}"></label><label class="f">Datum<input type="date" name="d" value="${esc(E.date)}"></label><div class="btns"><button class="btn" value="ok">Speichern</button><button class="btn ghost" value="cancel" formnovalidate>Abbrechen</button></div>`, (v, f) => { if (v === 'ok') { E.name = f.n.value || E.name; E.date = f.d.value || E.date; save('Gespeichert'); } }); return true; }
    case 'bxMioEdit': { const M = bxMio(); openDlg(`<h3>Millionen-Cockpit</h3><label class="f">Ziel (€)<input type="number" name="g" value="${M.target}"></label><label class="f">Bis<input type="date" name="by" value="${M.by}"></label><label class="f">Sparrate pro Monat (€)<input type="number" name="r" value="${M.rate}"></label><label class="f">Rendite p. a. (%)<input type="number" step="0.5" name="p" value="${M.ret}"></label><label class="f">Gehaltssprung brutto/Jahr (€)<input type="number" name="x" value="${M.raise}"></label><div class="btns"><button class="btn" value="ok">Speichern</button><button class="btn ghost" value="cancel" formnovalidate>Abbrechen</button></div>`, (v, f) => { if (v === 'ok') { M.target = +f.g.value || M.target; M.by = f.by.value || M.by; M.rate = +f.r.value || 0; M.ret = +f.p.value || 0; M.raise = +f.x.value || 0; save('Gespeichert'); } }); return true; }
  }
  return false;
}
/* Inbox/Odi: archive_entry legt einen Eintrag ins Archiv (umkehrbar, daher für Jobs erlaubt) */
function bxTool(name, x) {
  if (name === 'archive_entry') { const ok = bxArchive(String(x.list || 'n'), String(x.id || '')); return { label: ok ? '📦 archiviert: ' + x.id : '⚠︎ nicht gefunden: ' + x.id, result: ok ? 'archiviert' : 'nicht gefunden' }; }
  if (name === 'set_priorities') { const P = bxPrio(); P.ids = (x.ids || []).map(String).filter(id => (S.lists.n || []).some(it => it.id === id)).slice(0, 3); return { label: '★ Prioritäten der Woche gesetzt (' + P.ids.length + ')', result: 'ok' }; }
  return null;
}
document.addEventListener('input', e => { if (e.target.id === 'bxAskQ') { bxAskQ = e.target.value; clearTimeout(bxAct.t); bxAct.t = setTimeout(() => { const p = e.target.selectionStart; render(); const el = $('bxAskQ'); if (el) { el.focus(); try { el.setSelectionRange(p, p); } catch (er) { /* egal */ } } }, 350); } });

HUB_CARDS.today = [weekCard, cleanCard, healthNudgeCard, networkCard];
HUB_CARDS.work = [pipelineCard, networkCard];
HUB_CARDS.files = [askBrainCard];
HUB_CARDS.routines = [agentStatusCard];
HUB_CARDS.learn = [examCard];
HUB_CARDS.money = [mioCard];
HUB_CARDS.settings = [backupCard, archiveCard];
HUB_ACTS.push(bxAct);
HUB_TOOLS.push(bxTool);
