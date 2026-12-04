/* Lebenshub – Ausbaustufe 2: Fokus und Alltag.
   1 Prioritäten im Kopf von „Heute“ · 2 Stundenkonto Gründung (4 Std./Woche) · 3 Dublettenfinder · 4 Bewerbungen nachfassen
   5 Schnellerfassung mit Datumswörtern („morgen“, „Fr“, „12.12.“) · 6 Fokus-Timer · 7 Tagesabschluss (eine Zeile)
   8 Speicher-Ampel · 9 Lebenslauf-Karte · 10 Wochenbericht als Text (für Odi/Notizen)
   Daten: S.hours = {<JJJJ-MM-TT>: Minuten}, S.journal = {<JJJJ-MM-TT>: Text}, S.settings.cvUrl, S.settings.hoursGoal */
'use strict';

/* ---------- 1 Prioritäten oben ---------- */
function prioStrip() {
  if (typeof bxPrio !== 'function') return '';
  const P = bxPrio(), c = bxList('n'), its = P.ids.map(id => (S.lists.n || []).find(x => x.id === id)).filter(it => it && !isDone(c, it));
  if (!its.length) return '';
  return `<section class="card wide b2-prio"><h2>Diese Woche zählt<small>${its.length}/3</small></h2>${its.map(it => `<div class="row"><button class="t" data-act="iedit" data-k="n" data-id="${it.id}">★ ${esc(it.n)}${it.d ? `<small>${rel(it.d, H.today())}</small>` : ''}</button><button class="chip" data-act="b2Focus" data-id="${it.id}" title="Fokus-Timer starten">⏱</button><button class="chip" data-act="bxDone" data-id="${it.id}">✓</button></div>`).join('')}</section>`;
}

/* ---------- 2 Stundenkonto Gründung ---------- */
function b2Hours() { if (!S.hours || typeof S.hours !== 'object') S.hours = {}; return S.hours; }
function b2WeekMin(t) { const H0 = b2Hours(), from = bxWeekKey(t || H.today()); let m = 0; for (let i = 0; i < 7; i++) m += H0[H.add(from, i)] || 0; return m; }
function hoursCard() {
  const goal = (S.settings.hoursGoal || 4) * 60, m = b2WeekMin(), pct = Math.min(100, Math.round(m / goal * 100));
  const last4 = [1, 2, 3, 4].map(w => b2WeekMin(H.add(bxWeekKey(H.today()), -7 * w)));
  return `<section class="card b2-hours"><h2>Stundenkonto Gründung<small>${(m / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 })} von ${goal / 60} Std.</small></h2>
    <div class="bx-bar"><span style="width:${pct}%;${m > goal * 1.25 ? 'background:var(--wr)' : ''}"></span></div>
    <div class="hint">${m > goal * 1.25 ? 'Über Budget – Job, Lernen und Erholung gehen vor.' : m >= goal ? 'Budget erreicht. Rest der Woche frei.' : 'Ein Meilenstein pro Monat, höchstens zwei Projektschritte pro Woche.'} Vorwochen: ${last4.map(x => (x / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 })).join(' · ')} Std.</div>
    <div class="btns"><button class="btn ghost" data-act="b2Hr" data-v="30">+30 Min.</button><button class="btn ghost" data-act="b2Hr" data-v="60">+1 Std.</button><button class="btn ghost" data-act="b2Hr" data-v="-30">−30</button></div></section>`;
}

/* ---------- 3 Dublettenfinder ---------- */
const b2Words = s => new Set(String(s || '').toLowerCase().replace(/[^a-zäöüß0-9 ]/g, ' ').split(/\s+/).filter(w => w.length >= 4));
function b2Dupes() {
  const c = bxList('n'), L = (S.lists.n || []).filter(it => !isDone(c, it)).map(it => ({ it, w: b2Words(it.n) })), out = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i].w, b = L[j].w; if (a.size < 2 || b.size < 2) continue;
    let s = 0; a.forEach(w => { if (b.has(w)) s++; });
    const sim = s / Math.min(a.size, b.size);
    if (sim >= 0.6 && s >= 2) out.push({ a: L[i].it, b: L[j].it, sim });
  }
  const ok = new Set(S.settings.dupeOk || []); // als „beide ok“ markierte Paare nicht mehr zeigen
  return out.filter(x => !ok.has(x.a.id + '|' + x.b.id)).sort((x, y) => y.sim - x.sim).slice(0, 8);
}
function dupeCard() {
  const D = b2Dupes(); if (!D.length) return '';
  return `<section class="card"><h2>Mögliche Doppelungen<small>${D.length}</small></h2><div class="hint">Ähnliche Schritte – den älteren archivieren oder beide behalten.</div>
    ${D.map(x => `<div class="b2-dupe"><div>${esc(x.a.n)}<small>${x.a.d ? H.fd(x.a.d) : 'ohne Datum'}</small></div><div>${esc(x.b.n)}<small>${x.b.d ? H.fd(x.b.d) : 'ohne Datum'}</small></div>
      <div class="btns"><button class="chip" data-act="bxArch" data-id="${x.a.id}">📦 oberen</button><button class="chip" data-act="bxArch" data-id="${x.b.id}">📦 unteren</button><button class="chip d" data-act="b2Keep" data-v="${x.a.id}|${x.b.id}">beide ok</button></div></div>`).join('')}</section>`;
}

/* ---------- 4 Bewerbungen nachfassen ---------- */
function followCard() {
  const t = H.today(), L = (S.lists.b || []).filter(it => (it.s === 1 || it.s === 3) && (it.sent || it.d) && bxDays(it.sent || it.d, t) >= 14);
  if (!L.length) return '';
  return `<section class="card"><h2>Nachfassen<small>${L.length}</small></h2><div class="hint">Versandt vor über 14 Tagen ohne Antwort. Kurze, freundliche Nachfrage – als Entwurf mit Odi.</div>
    ${L.slice(0, 6).map(it => `<div class="row"><button class="t" data-act="iedit" data-k="b" data-id="${it.id}">${esc(it.n)}<small>seit ${bxDays(it.sent || it.d, t)} Tagen</small></button><button class="chip" data-act="b2Ask" data-v="${esc('Schreib mir einen kurzen Nachfass-Entwurf für meine Bewerbung: ' + it.n)}">✉︎ Entwurf</button></div>`).join('')}</section>`;
}

/* ---------- 5 Schnellerfassung ---------- */
const B2_WD = { so: 0, sonntag: 0, mo: 1, montag: 1, di: 2, dienstag: 2, mi: 3, mittwoch: 3, do: 4, donnerstag: 4, fr: 5, freitag: 5, sa: 6, samstag: 6 };
function b2ParseDate(text, t) {
  t = t || H.today(); let d = '', s = ' ' + text + ' ';
  const take = (re, f) => { const m = s.match(re); if (m && !d) { d = f(m); s = s.replace(m[0], ' '); } };
  take(/\s(übermorgen)\s/i, () => H.add(t, 2));
  take(/\s(morgen)\s/i, () => H.add(t, 1));
  take(/\s(heute)\s/i, () => t);
  take(/\s(nächste woche)\s/i, () => H.add(bxWeekKey(t), 7));
  take(/\s(?:am\s|bis\s)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?\s/, m => { const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : t.slice(0, 4); let x = y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); if (!m[3] && x < t) x = (+y + 1) + x.slice(4); return /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x)) ? x : ''; });
  take(/\s(?:am\s|bis\s)?(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag|so|mo|di|mi|do|fr|sa)\.?\s/i, m => { const w = B2_WD[m[1].toLowerCase()], cur = H.P(t).getUTCDay(); return H.add(t, ((w - cur + 7) % 7) || 7); });
  return { d, text: s.replace(/\s+/g, ' ').trim() };
}

/* ---------- 6 Fokus-Timer ---------- */
let b2Timer = null;
function focusCard() {
  if (!b2Timer) return '';
  const left = Math.max(0, b2Timer.end - Date.now()), mm = Math.floor(left / 60000), ss = Math.floor(left % 60000 / 1000);
  const it = (S.lists.n || []).find(x => x.id === b2Timer.id);
  return `<section class="card wide b2-focus"><h2>Fokus<small>${b2Timer.min} Min.</small></h2><div class="b2-clock" id="b2Clock">${mm}:${String(ss).padStart(2, '0')}</div>
    <div class="hint">${it ? esc(it.n) : 'Freier Fokusblock'} – Handy weg, eine Sache.</div>
    <div class="btns"><button class="btn ghost" data-act="b2Stop">Beenden</button></div></section>`;
}
function b2Tick() {
  if (!b2Timer) return;
  const el = $('b2Clock'), left = b2Timer.end - Date.now();
  if (left <= 0) {
    const t = H.today(), min = b2Timer.min, it = (S.lists.n || []).find(x => x.id === b2Timer.id);
    if (it && /enhytech|heideck|kohlbuck|flexgrid|gründung|startup|speicher|ladepark|biogas/i.test(it.n)) b2Hours()[t] = (b2Hours()[t] || 0) + min;
    b2Timer = null; save('Fokusblock geschafft (' + min + ' Min.)'); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { /* egal */ }
    return;
  }
  if (el) el.textContent = Math.floor(left / 60000) + ':' + String(Math.floor(left % 60000 / 1000)).padStart(2, '0');
  setTimeout(b2Tick, 1000);
}

/* ---------- 7 Tagesabschluss ---------- */
function b2Journal() { if (!S.journal || typeof S.journal !== 'object') S.journal = {}; return S.journal; }
function journalCard() {
  const hr = new Date().getHours(), t = H.today(), J = b2Journal();
  if (hr < 18 && !J[t]) return '';
  return `<section class="card b2-journal"><h2>Tagesabschluss<small>${J[t] ? 'notiert' : 'eine Zeile'}${typeof b3Streak === 'function' && b3Streak() > 1 ? ' · ' + b3Streak() + ' Tage in Folge' : ''}</small></h2>
    ${J[t] ? `<div class="hint">„${esc(J[t])}“</div>` : `<div class="hint">Was hat heute geklappt – oder was nimmst du mit?</div><div class="askbar"><input id="b2Jin" type="text" maxlength="240" placeholder="z. B. Heideck-Rechnung fertig, zu spät ins Bett" autocomplete="off"><button class="btn" data-act="b2Jsave">Speichern</button></div>`}</section>`;
}

/* ---------- 8 Speicher-Ampel ---------- */
function storageCard() {
  const lim = 240000, parts = [['Hub', JSON.stringify(typeof artHubPart === 'function' ? artHubPart(S) : S).length], ['Wissen', JSON.stringify(S.know || []).length], ['Gehirn', JSON.stringify(S.brain || {}).length]];
  return `<section class="card"><h2>Speicher-Ampel<small>Grenze ${Math.round(lim / 1000)} KB je Bereich</small></h2>
    ${parts.map(([n, v]) => { const p = Math.round(v / lim * 100); return `<div class="kv"><span>${n}</span><span>${Math.round(v / 1000)} KB · ${p} %</span></div><div class="bx-bar"><span style="width:${Math.min(100, p)}%;${p > 85 ? 'background:var(--wr)' : p > 65 ? 'background:var(--amb)' : ''}"></span></div>`; }).join('')}
    <div class="hint">Ab 85 % alte Einträge archivieren oder Wissen zusammenfassen – sonst kann nicht mehr gespeichert werden.</div></section>`;
}

/* ---------- 9 Lebenslauf-Karte ---------- */
function cvCard() {
  const u = S.settings.cvUrl || '';
  return `<section class="card b2-cv"><h2>Lebenslauf<small>${u ? 'verknüpft' : 'kein Link'}</small></h2>
    <div class="hint">Drei Varianten aus einem Kern: Projektentwicklung/BD · Strategie/Beratung · KI/Digital. Vor jeder Bewerbung Überschrift, Profil und Reihenfolge der Projekte anpassen.</div>
    <div class="btns">${/^https:\/\//.test(u) ? `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">Öffnen</a>` : ''}<button class="btn ghost" data-act="b2Cv">${u ? 'Link ändern' : 'Link hinterlegen'}</button></div></section>`;
}

/* ---------- 10 Wochenbericht als Text ---------- */
function b2WeekText() {
  const t = H.today(), from = H.add(t, -6), c = bxList('n'), done = [];
  C.forEach(cc => { if (cc.dn) (S.lists[cc.k] || []).forEach(it => { if (it.done && it.done !== 'alt' && it.done >= from) done.push(it.n); }); });
  const P = bxPrio(), pr = P.ids.map(id => (S.lists.n || []).find(x => x.id === id)).filter(Boolean).map(x => x.n);
  const J = b2Journal(), notes = Object.keys(J).filter(d => d >= from).sort().map(d => H.fd(d) + ': ' + J[d]);
  const late = (S.lists.n || []).filter(it => !isDone(c, it) && it.d && it.d < t).length;
  return ['Wochenbericht ' + H.fd(from) + '–' + H.fd(t), '', 'Erledigt (' + done.length + '):', ...done.map(x => '- ' + x), '', 'Prioritäten: ' + (pr.join(' · ') || '–'),
    'Gründung: ' + (b2WeekMin() / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' von ' + (S.settings.hoursGoal || 4) + ' Std.', 'Überfällig: ' + late, '', 'Tagesnotizen:', ...(notes.length ? notes : ['–'])].join('\n');
}

function b2Act(act, b) {
  const v = b && b.dataset.v, id = b && b.dataset.id, t = H.today();
  switch (act) {
    case 'b2Hr': { const H0 = b2Hours(); H0[t] = Math.max(0, (H0[t] || 0) + (+v || 0)); save(); return true; }
    case 'b2Keep': { S.settings.dupeOk = (S.settings.dupeOk || []).concat([v]).slice(-200); save(); return true; }
    case 'b2Ask': { TAB = 'chat'; render(); setTimeout(() => { const i = $('chatIn'); if (i) { i.value = v; i.focus(); } }, 50); return true; }
    case 'b2Focus': { openDlg(`<h3>Fokus-Timer</h3><div class="hint">Wie lange?</div><div class="btns"><button class="btn" value="25">25 Min.</button><button class="btn" value="45">45 Min.</button><button class="btn ghost" value="cancel" formnovalidate>Abbrechen</button></div>`, m => { if (+m) { b2Timer = { id, min: +m, end: Date.now() + m * 60000 }; render(); scrollTo(0, 0); setTimeout(b2Tick, 1000); } }); return true; }
    case 'b2Stop': b2Timer = null; render(); return true;
    case 'b2Jsave': { const i = $('b2Jin'), x = i && i.value.trim(); if (x) { b2Journal()[t] = x.slice(0, 240); save('Notiert'); } return true; }
    case 'b2Cv': askText('Link zum Lebenslauf (https://…)', 'https://claude.ai/artifact/…').then(x => { x = (x || '').trim(); if (/^https:\/\//.test(x)) { S.settings.cvUrl = x; save('Gespeichert'); } else if (x) toast('Bitte einen https-Link.'); }); return true;
    case 'b2WeekTxt': { const txt = b2WeekText(); try { navigator.clipboard.writeText(txt).then(() => toast('Wochenbericht kopiert'), () => openDlg(`<h3>Wochenbericht</h3><textarea rows="12">${esc(txt)}</textarea><div class="btns"><button class="btn" value="ok">Schließen</button></div>`, () => {})); } catch (e) { toast('Kopieren nicht möglich'); } return true; }
  }
  return false;
}
document.addEventListener('keydown', e => { if (e.target && e.target.id === 'b2Jin' && e.key === 'Enter') { e.preventDefault(); const bt = document.querySelector('[data-act=b2Jsave]'); if (bt) bt.click(); } });

HUB_CARDS.todayTop = [focusCard, prioStrip];
HUB_CARDS.today.push(journalCard, dupeCard);
HUB_CARDS.work.push(followCard, cvCard);
HUB_CARDS.startup = (HUB_CARDS.startup || []).concat([hoursCard]);
HUB_CARDS.settings.push(storageCard);
HUB_ACTS.push(b2Act);
