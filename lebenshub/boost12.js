/* Lebenshub – Ausbaustufe 12: Kalender & Zeit.
   1 Feiertage Bayern im Kalender · 2 Nächster Termin mit Countdown und Losfahr-Zeit · 3 Freie Zeitfenster heute · 4 Wochen-Auslastung
   5 Terminkonflikte (14 Tage) · 6 Fokusblöcke für morgen als Kalenderdatei · 7 Geburtstage (nur Rollen) · 8 Urlaubskonto (Arbeitstage ohne Feiertage)
   9 Brückentage-Finder · 10 Termin vorbereiten mit Odi
   Daten: S.bdays = [{id, n, md:'MM-TT'}], S.vac = {year, total, used:[{id, from, to, days}]}, S.settings.travelMin */
'use strict';
/* ---------- 1 Feiertage ---------- */
function b12Easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return y + '-' + String(mo).padStart(2, '0') + '-' + String(da).padStart(2, '0'); }
const B12_HCACHE = {};
function b12Holidays(y) {
  if (B12_HCACHE[y]) return B12_HCACHE[y];
  const E = b12Easter(y), o = {};
  [['01-01', 'Neujahr'], ['01-06', 'Heilige Drei Könige'], ['05-01', 'Tag der Arbeit'], ['10-03', 'Tag der Deutschen Einheit'], ['11-01', 'Allerheiligen'], ['12-25', '1. Weihnachtstag'], ['12-26', '2. Weihnachtstag']].forEach(([md, n]) => { o[y + '-' + md] = n; });
  [[-2, 'Karfreitag'], [1, 'Ostermontag'], [39, 'Christi Himmelfahrt'], [50, 'Pfingstmontag'], [60, 'Fronleichnam']].forEach(([k, n]) => { o[H.add(E, k)] = n; });
  return (B12_HCACHE[y] = o);
}
function b12Holiday(d) { return b12Holidays(+d.slice(0, 4))[d] || ''; }
function b12Workday(d) { const wd = new Date(d + 'T12:00:00').getDay(); return wd !== 0 && wd !== 6 && !b12Holiday(d); }
if (typeof calDay === 'function') { const o = calDay; calDay = function (d) { const out = o(d), h = b12Holiday(d); if (h) out.unshift({ kind: 'item', title: '🎌 ' + h, tm: '', sub: 'Feiertag Bayern', id: 'hol-' + d }); return out; }; }
/* ---------- Hilfen ---------- */
const b12Min = s => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
const b12Hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function b12Timed(d) { return (typeof calDay === 'function' ? calDay(d) : []).filter(e => b12Min(e.tm) != null && e.kind !== 'rt').map(e => { const s = b12Min(e.tm), en = b12Min(e.te); return Object.assign({}, e, { s, e: en != null && en > s ? en : s + 60 }); }).sort((a, b) => a.s - b.s); }
/* ---------- 2 Nächster Termin ---------- */
function nextApptCard() {
  const t = H.today(), now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), L = b12Timed(t).filter(e => e.s >= nm - 10);
  if (!L.length) return '';
  const e = L[0], inMin = e.s - nm, travel = e.loc ? (S.settings.travelMin || 30) : 0, go = e.s - travel - 10;
  if (inMin > 240) return '';
  return `<section class="card wide b12-next"><h2>Nächster Termin<small>${inMin <= 0 ? 'jetzt' : 'in ' + (inMin >= 60 ? Math.floor(inMin / 60) + ' Std. ' : '') + (inMin % 60) + ' Min.'}</small></h2><div class="b9-q">${esc(e.title)} · ${e.tm}${e.te ? '–' + e.te : ''}</div>
    ${e.loc ? `<div class="hint">${esc(e.loc)} · losfahren um <b>${b12Hm(Math.max(0, go))}</b> (${travel} Min. Weg + 10 Puffer)</div>` : ''}
    <div class="btns"><button class="btn ghost" data-act="b12Prep" data-v="${esc(e.title)}">Mit Odi vorbereiten</button></div></section>`;
}
/* ---------- 3 Freie Zeitfenster ---------- */
function b12Free(d, from) {
  const busy = b12Timed(d), out = []; let cur = Math.max(8 * 60, from || 0); const end = 20 * 60;
  busy.forEach(b => { if (b.s - cur >= 60 && b.s <= end) out.push([cur, Math.min(b.s, end)]); cur = Math.max(cur, b.e); });
  if (end - cur >= 60) out.push([cur, end]);
  return out;
}
function freeCard() {
  const t = H.today(), now = new Date(), nm = now.getHours() * 60 + now.getMinutes(); if (nm > 19 * 60) return '';
  const F = b12Free(t, Math.ceil((nm + 5) / 15) * 15).slice(0, 3); if (!F.length) return '';
  const what = typeof b11Active === 'function' && b11Active() ? 'IPMA-Lernblock' : (S.settings.sideOk ? 'Gründung (Meilenstein)' : 'Tiefe Arbeit / Lernen');
  return `<section class="card b12-free"><h2>Freie Fenster heute<small>${F.length}</small></h2>${F.map(([a, b]) => `<div class="kv"><span>${b12Hm(a)}–${b12Hm(b)}</span><span>${Math.round((b - a) / 60 * 10) / 10} Std.</span></div>`).join('')}<div class="hint">Vorschlag fürs längste Fenster: ${what}.</div></section>`;
}
/* ---------- 4 Wochen-Auslastung + 5 Konflikte ---------- */
function loadCard() {
  const t = H.today(), D = []; for (let i = 0; i < 7; i++) { const d = H.add(t, i); D.push({ d, n: (typeof calDay === 'function' ? calDay(d) : []).filter(e => e.kind !== 'rt' && !String(e.id).startsWith('hol-')).length, h: b12Holiday(d) }); }
  const max = Math.max(3, ...D.map(x => x.n)); if (!D.some(x => x.n)) return '';
  const heavy = D.filter(x => x.n >= 5);
  return `<section class="card b12-load"><h2>Woche voraus<small>${D.reduce((s, x) => s + x.n, 0)} Termine & Fristen</small></h2><div class="b12-bars">${D.map(x => `<div class="b12-bar${x.n >= 5 ? ' hv' : ''}" title="${H.fd(x.d)}: ${x.n}"><span style="height:${x.n / max * 100}%"></span><i>${CAL_WD[(new Date(x.d + 'T12:00:00').getDay() + 6) % 7]}${x.h ? '🎌' : ''}</i></div>`).join('')}</div>
    ${heavy.length ? `<div class="hint warn">Voll: ${heavy.map(x => H.fd(x.d)).join(', ')} – dort nichts Neues annehmen.</div>` : ''}</section>`;
}
function b12Conflicts() {
  const t = H.today(), out = [];
  for (let i = 0; i < 14; i++) { const d = H.add(t, i), L = b12Timed(d); for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) if (L[b].s < L[a].e && calKey(L[a].title, d) !== calKey(L[b].title, d)) out.push({ d, a: L[a], b: L[b] }); }
  return out;
}
function conflictCard() {
  const K = b12Conflicts(); if (!K.length) return '';
  return `<section class="card b12-conf"><h2>Terminkonflikte<small>${K.length}</small></h2>${K.slice(0, 4).map(k => `<div class="hint warn">${H.fd(k.d)}: ${esc(k.a.title)} (${k.a.tm}) überschneidet ${esc(k.b.title)} (${k.b.tm})</div>`).join('')}</section>`;
}
/* ---------- 6 Fokusblöcke als Kalenderdatei ---------- */
function b12Blocks() {
  const tm = H.add(H.today(), 1), T = S.tomorrow && S.tomorrow.d === tm ? S.tomorrow.ids : bxPrio().ids;
  const items = T.map(id => (S.lists.n || []).find(x => x.id === id)).filter(Boolean); if (!items.length) return [];
  const F = b12Free(tm, 8 * 60), out = []; let fi = 0, cur = F.length ? F[0][0] : 9 * 60;
  items.forEach(it => { while (fi < F.length && F[fi][1] - Math.max(cur, F[fi][0]) < 60) { fi++; } if (fi >= F.length) return; const s = Math.max(cur, F[fi][0]); out.push({ title: '🎯 ' + it.n, date: tm, time: b12Hm(s), end: b12Hm(s + 60), note: 'Fokusblock aus dem Lebenshub' }); cur = s + 75; });
  return out;
}
function blocksCard() {
  const hr = new Date().getHours(); if (hr < 16 || typeof apptIcs !== 'function') return '';
  const B = b12Blocks(); if (!B.length) return '';
  return `<section class="card b12-blocks"><h2>Fokusblöcke für morgen<small>${B.length} × 60 Min.</small></h2>${B.map(b => `<div class="kv"><span>${b.time}</span><span>${esc(b.title.slice(2))}</span></div>`).join('')}<div class="btns"><button class="btn ghost" data-act="b12Ics">In den Kalender (.ics)</button></div></section>`;
}
/* ---------- 7 Geburtstage ---------- */
function b12Bdays() { if (!Array.isArray(S.bdays)) S.bdays = []; return S.bdays; }
function b12BdaySoon(days) { const t = H.today(), y = +t.slice(0, 4); return b12Bdays().map(b => { let d = y + '-' + b.md; if (d < t) d = (y + 1) + '-' + b.md; return Object.assign({ d, left: bxDays(t, d) }, b); }).filter(b => b.left <= (days || 10)).sort((a, b) => a.left - b.left); }
function bdayCard() {
  const L = b12BdaySoon(10); if (!L.length) return '';
  return `<section class="card b12-bday"><h2>🎂 Geburtstage<small>nächste 10 Tage</small></h2>${L.map(b => `<div class="kv"><span>${esc(b.n)}</span><span>${b.left === 0 ? 'heute!' : H.fd(b.d) + ' · in ' + b.left + ' T.'}</span></div>`).join('')}<div class="hint">Geschenk? In der Geschenkeliste unter Leben notieren.</div></section>`;
}
function bdayListCard() {
  const B = b12Bdays();
  return `<section class="card b12-bdl"><h2>Geburtstage<small>${B.length}</small></h2><div class="hint">Nur Rolle, kein Name – z. B. „Mutter“, „Patenkind“.</div>${B.slice().sort((a, b) => a.md.localeCompare(b.md)).map(b => `<div class="row"><div class="t">${esc(b.n)}<small>${b.md.split('-').reverse().join('.')}.</small></div><button class="chip" data-act="b12BdDel" data-id="${b.id}">✕</button></div>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b12BdAdd">+ Geburtstag</button></div></section>`;
}
/* ---------- 8 Urlaubskonto + 9 Brückentage ---------- */
function b12Vac() { const y = new Date().getFullYear(); if (!S.vac || S.vac.year !== y) S.vac = { year: y, total: (S.vac && S.vac.total) || 30, used: [] }; return S.vac; }
function b12WorkDays(from, to) { let n = 0; for (let d = from; d <= to; d = H.add(d, 1)) if (b12Workday(d)) n++; return n; }
function b12Bridges(y) {
  const H0 = b12Holidays(y), out = [];
  Object.keys(H0).sort().forEach(d => { const wd = new Date(d + 'T12:00:00').getDay(); if (wd === 2) out.push({ h: H0[d], take: [H.add(d, -1)], free: 4, d }); if (wd === 4) out.push({ h: H0[d], take: [H.add(d, 1)], free: 4, d }); });
  return out.filter(x => x.d >= H.today());
}
function vacCard() {
  const V = b12Vac(), used = V.used.reduce((s, u) => s + u.days, 0), left = V.total - used, Br = b12Bridges(V.year).concat(b12Bridges(V.year + 1)).slice(0, 4);
  return `<section class="card b12-vac"><h2>Urlaub ${V.year}<small>${left} von ${V.total} Tagen frei</small></h2><div class="bx-bar"><span style="width:${Math.min(100, used / V.total * 100)}%"></span></div>
    ${V.used.map(u => `<div class="row"><div class="t">${H.fd(u.from)} – ${H.fd(u.to)}<small>${u.days} Arbeitstage</small></div><button class="chip" data-act="b12VacDel" data-id="${u.id}">✕</button></div>`).join('')}
    ${Br.length ? `<div class="hint">Brückentage: ${Br.map(b => esc(b.h) + ' (' + H.fd(b.take[0]) + ' nehmen → 4 Tage frei)').join(' · ')}</div>` : ''}
    <div class="btns"><button class="btn ghost" data-act="b12VacAdd">+ Urlaub eintragen</button><button class="btn ghost" data-act="b12VacTot">Anspruch ändern</button></div></section>`;
}
/* ---------- Werkzeuge ---------- */
BOOST_TOOLS.push({ name: 'add_birthday', description: 'Geburtstag speichern – nur Rolle (z. B. „Mutter“), keine Namen. Datum als MM-TT.', input_schema: { type: 'object', additionalProperties: false, required: ['role', 'md'], properties: { role: { type: 'string' }, md: { type: 'string' } } } });
function b12Tool(name, x) {
  if (name !== 'add_birthday') return null;
  const md = String(x.md || '').match(/^(\d{2})-(\d{2})$/), n = String(x.role || '').trim().slice(0, 60);
  if (!md || !n) return { label: '⚠︎ Geburtstag: Rolle und MM-TT nötig', result: 'ungültig' };
  b12Bdays().push({ id: uid(), n, md: md[0] }); return { label: '🎂 Geburtstag gespeichert: ' + n, result: 'ok' };
}
function b12Act(act, b) {
  const v = b && b.dataset.v, id = b && b.dataset.id;
  switch (act) {
    case 'b12Prep': { const rel = (S.lists.n || []).filter(it => it.n && v && v.split(/\s+/).some(w => w.length > 4 && it.n.toLowerCase().includes(w.toLowerCase()))).slice(0, 5).map(it => it.n);
      const txt = 'Bereite mich auf diesen Termin vor: „' + v + '“. ' + (rel.length ? 'Passende Einträge im Hub: ' + rel.join(' · ') + '. ' : '') + 'Gib mir: Ziel des Termins, 3 Fragen, die ich stellen sollte, und was ich mitnehmen muss. Kurz.';
      TAB = 'chat'; render(); setTimeout(() => { const c = $('chatIn'); if (c) { c.value = txt; c.focus(); } }, 50); return true; }
    case 'b12Ics': { const s = apptIcs(b12Blocks()); if (ART.downloads) artDownload('fokusbloecke-' + H.add(H.today(), 1) + '.ics', 'text/calendar', s); else download('fokusbloecke.ics', 'text/calendar', s); return true; }
    case 'b12BdAdd': openDlg(`<h3>Geburtstag</h3><label class="f">Rolle (kein Name)<input name="n" placeholder="z. B. Mutter"></label><label class="f">Datum<input name="d" type="date"></label>` + dlgBtns(), (_, f) => { const d = f.d.value; if (f.n.value.trim() && /^\d{4}-\d{2}-\d{2}$/.test(d)) { b12Tool('add_birthday', { role: f.n.value, md: d.slice(5) }); save('Gespeichert'); } }); return true;
    case 'b12BdDel': S.bdays = b12Bdays().filter(x => x.id !== id); save(); return true;
    case 'b12VacAdd': openDlg(`<h3>Urlaub</h3><label class="f">Von<input name="a" type="date"></label><label class="f">Bis<input name="b" type="date"></label><div class="hint">Wochenenden und bayerische Feiertage zählen nicht.</div>` + dlgBtns(), (_, f) => { const a = f.a.value, c = f.b.value || a; if (/^\d{4}-/.test(a) && c >= a) { const days = b12WorkDays(a, c); b12Vac().used.push({ id: uid(), from: a, to: c, days }); save(days + ' Urlaubstage eingetragen'); } }); return true;
    case 'b12VacDel': { const V = b12Vac(); V.used = V.used.filter(x => x.id !== id); save(); return true; }
    case 'b12VacTot': askText('Urlaubsanspruch (Tage pro Jahr)', String(b12Vac().total)).then(x => { const n = parseInt(x, 10); if (n > 0 && n < 60) { b12Vac().total = n; save('Anspruch ' + n + ' Tage'); } }); return true;
  }
  return false;
}
HUB_CARDS.todayTop.push(nextApptCard);
HUB_CARDS.today.push(freeCard, conflictCard, bdayCard, blocksCard, loadCard);
HUB_CARDS.cal = (HUB_CARDS.cal || []).concat([conflictCard, loadCard, freeCard]);
HUB_CARDS.life = (HUB_CARDS.life || []).concat([vacCard, bdayListCard]);
HUB_ACTS.push(b12Act); HUB_TOOLS.push(b12Tool);
if (typeof B9_FOCUS_KEEP !== 'undefined') B9_FOCUS_KEEP.push('nextApptCard');
B3_CARDS.push(['nextApptCard', 'Nächster Termin'], ['freeCard', 'Freie Zeitfenster'], ['loadCard', 'Woche voraus'], ['conflictCard', 'Terminkonflikte'], ['blocksCard', 'Fokusblöcke morgen'], ['bdayCard', 'Geburtstage bald'], ['vacCard', 'Urlaubskonto'], ['bdayListCard', 'Geburtstagsliste']);
