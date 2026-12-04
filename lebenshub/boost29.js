/* Lebenshub – Ausbaustufe 29 („Nützliches“):
   1 Schnell-Eingabe ohne KI: „+ Zahnarzt morgen 10 Uhr“ im Frag-Feld → Termin; ohne Uhrzeit → Nächster Schritt
   2 Datumsverständnis: heute, morgen, übermorgen, Wochentage, „nächsten Montag“, „in 3 Tagen/Wochen“, 24.12., 24.12.2026, 2026-12-24
   3 Präfixe: „+einkauf Milch, Eier“ → Einkaufsliste · „+erfolg …“ → Erfolgs-Log · „+notiz …“ → Schnellnotiz (nutzt vorhandene Werkzeuge)
   4 Vorschau beim Tippen (was passiert bei Enter) · 5 Countdowns (S.cd) auf „Heute“ · 6 Erledigt-Serie (Tage in Folge mit erledigtem Schritt)
   7 Schnellnotiz mit „Zeile → Schritt“ · 8 Tagesplan kopieren (Termine + Prioritäten) · 9 „5 Minuten frei?“ schlägt kleine Aufgabe vor · 10 Tests */
'use strict';
const B29_WD = { so: 0, sonntag: 0, mo: 1, montag: 1, di: 2, dienstag: 2, mi: 3, mittwoch: 3, do: 4, donnerstag: 4, fr: 5, freitag: 5, sa: 6, samstag: 6 };
function b29Parse(raw, today) {
  const t = today || H.today(); let s = ' ' + String(raw || '').replace(/^\s*\+\s*/, '') + ' ', d = '', tm = '';
  const cut = re => { const m = s.match(re); if (m) s = s.replace(m[0], ' '); return m; };
  let m;
  if ((m = cut(/\s(?:um\s)?(\d{1,2})(?::(\d{2}))?\s?uhr\b/i)) || (m = cut(/\s(?:um\s)?(\d{1,2}):(\d{2})\b/))) { const h = +m[1], mi = +(m[2] || 0); if (h < 24 && mi < 60) tm = String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0'); }
  if ((m = cut(/\s(\d{4})-(\d{2})-(\d{2})\b/))) d = m[1] + '-' + m[2] + '-' + m[3];
  else if ((m = cut(/\s(?:am\s)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s)/))) { let y = m[3] ? +m[3] : +t.slice(0, 4); if (y < 100) y += 2000; d = y + '-' + String(+m[2]).padStart(2, '0') + '-' + String(+m[1]).padStart(2, '0'); if (!m[3] && d < t) d = (y + 1) + d.slice(4); }
  else if (cut(/\sübermorgen\b/i)) d = H.add(t, 2);
  else if (cut(/\smorgen\b/i)) d = H.add(t, 1);
  else if (cut(/\sheute\b/i)) d = t;
  else if ((m = cut(/\sin\s(\d{1,3})\s(tag|tagen|woche|wochen)\b/i))) d = H.add(t, +m[1] * (/woche/i.test(m[2]) ? 7 : 1));
  else if ((m = cut(/\s(?:(nächsten|kommenden)\s)?(?:am\s)?(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)\b/i)) || (m = cut(/\s(?:(nächsten|kommenden)\s)?(?:am\s)?(So|Mo|Di|Mi|Do|Fr|Sa)\b\.?/))) { const w = B29_WD[m[2].toLowerCase()], cur = new Date(t + 'T12:00:00').getDay(); let k = (w - cur + 7) % 7; if (k === 0 || m[1]) k = k === 0 ? 7 : k; d = H.add(t, k); }
  const title = s.replace(/\s+/g, ' ').trim().replace(/^(am|um)\s/i, '');
  return { title, d, tm, kind: tm ? 't' : 'n' };
}
function b29Route(raw) {
  const v = String(raw || '').replace(/^\s*\+\s*/, ''), m = v.match(/^(einkauf|einkaufen|shop|erfolg|win|notiz|note)\b[:\s]*/i);
  if (m) { const k = m[1].toLowerCase(), rest = v.slice(m[0].length).trim(); return { kind: /^ein|shop/.test(k) ? 'shop' : /^erf|win/.test(k) ? 'win' : 'note', title: rest }; }
  return b29Parse(raw);
}
function b29Preview(raw) {
  const r = b29Route(raw); if (!r.title) return '';
  if (r.kind === 'shop') return '🛒 Einkaufsliste: ' + r.title;
  if (r.kind === 'win') return '🏆 Erfolgs-Log: ' + r.title;
  if (r.kind === 'note') return '📝 Schnellnotiz: ' + r.title;
  return (r.kind === 't' ? '📅 Termin' : '✅ Schritt') + ': ' + r.title + (r.d ? ' · ' + H.fd(r.d) + ' (' + CAL_WD_SHORT(r.d) + ')' : ' · ohne Datum') + (r.tm ? ' · ' + r.tm : '');
}
function CAL_WD_SHORT(d) { return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(d + 'T12:00:00').getDay()]; }
function b29Add(raw) {
  const r = b29Route(raw); if (!r.title) { toast('Bitte etwas hinter das + schreiben'); return null; }
  let label;
  if (r.kind === 'shop') label = runTool('add_shopping', { items: r.title }).label;
  else if (r.kind === 'win') label = runTool('add_win', { text: r.title }).label;
  else if (r.kind === 'note') { S.note = (S.note ? S.note + '\n' : '') + r.title; label = '📝 notiert'; }
  else { const it = { id: uid(), n: r.title.slice(0, 120), t: r.tm ? r.tm + ' Uhr' : '', d: r.d, s: 0 }; if (r.tm) it.tm = r.tm; (S.lists[r.kind] || (S.lists[r.kind] = [])).push(it); label = (r.kind === 't' ? '📅 ' : '✅ ') + it.n + (r.d ? ' · ' + H.fd(r.d) : '') + (r.tm ? ' ' + r.tm : ''); }
  save(label); return r;
}
/* ---------- 5 Countdowns ---------- */
function b29Cd() { if (!Array.isArray(S.cd)) S.cd = []; return S.cd; }
function countdownCard() {
  const t = H.today(), L = b29Cd().filter(x => x.d >= t).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 4);
  if (!L.length) return '';
  return `<section class="card b29-cd"><h2>Countdowns<small>${hubN(L.length, 'Ziel', 'Ziele')}</small></h2><div class="b29-cds">${L.map(x => { const n = bxDays(t, x.d); return `<div><b>${n}</b><small>${n === 1 ? 'Tag' : 'Tage'}</small><span>${esc(x.n)}</span><button class="chip d" data-act="b29CdDel" data-id="${x.id}" aria-label="Countdown ${esc(x.n)} entfernen">✕</button></div>`; }).join('')}</div></section>`;
}
/* ---------- 6 Serie ---------- */
function b29Streak() {
  const days = new Set(); C.forEach(c => { if (c.dn) (S.lists[c.k] || []).forEach(it => { if (it && it.done && it.done !== 'alt') days.add(String(it.done).slice(0, 10)); }); });
  let t = H.today(), n = 0; if (!days.has(t)) t = H.add(t, -1);
  while (days.has(t) && n < 999) { n++; t = H.add(t, -1); }
  return { n, today: days.has(H.today()) };
}
/* ---------- 7/8/9 Werkbank ---------- */
function benchToolsCard() {
  const s = b29Streak(), note = S.note || '';
  return `<section class="card b29-wb"><h2>Werkbank<small>${s.n ? '🔥 ' + hubN(s.n, 'Tag', 'Tage') + ' in Folge' : 'Serie startet mit dem ersten Haken'}</small></h2>
    <div class="hint">Schnell-Eingabe im Frag-Feld: <b>+ Zahnarzt Fr 10 Uhr</b>, <b>+einkauf Milch, Eier</b>, <b>+erfolg …</b>, <b>+notiz …</b></div>
    <label class="f">Schnellnotiz<textarea id="b29Note" rows="3" placeholder="Gedanken parken – später sortieren">${esc(note)}</textarea></label>
    <div class="row"><button class="btn sm ghost" data-act="b29NoteSave">Notiz sichern</button>${note.trim() ? '<button class="btn sm ghost" data-act="b29NoteSteps">Zeilen → Schritte</button>' : ''}<button class="btn sm ghost" data-act="b29Plan">Tagesplan kopieren</button><button class="btn sm ghost" data-act="b29Five">5 Minuten frei?</button><button class="btn sm ghost" data-act="b29CdAdd">+ Countdown</button></div>
    <div id="b29Out" class="hint" aria-live="polite"></div></section>`;
}
function b29PlanText() {
  const t = H.today(), ap = (S.lists.t || []).filter(x => x.d === t).sort((a, b) => String(a.tm || a.t || '').localeCompare(String(b.tm || b.t || ''))), P = bxPrio(), pr = P.ids.map(id => (S.lists.n || []).find(x => x.id === id)).filter(Boolean);
  const due = (S.lists.n || []).filter(x => x.d && x.d <= t && !isDone(bxList('n'), x) && !P.ids.includes(x.id)).slice(0, 5);
  return ['Tagesplan ' + H.fd(t), ap.length ? 'Termine:\n' + ap.map(x => '• ' + (x.tm ? x.tm + ' ' : '') + x.n).join('\n') : 'Termine: keine', pr.length ? 'Prioritäten:\n' + pr.map(x => '★ ' + x.n).join('\n') : '', due.length ? 'Fällig:\n' + due.map(x => '• ' + x.n).join('\n') : ''].filter(Boolean).join('\n\n');
}
function b29Five() { const c = bxList('n'), L = (S.lists.n || []).filter(x => !isDone(c, x) && String(x.n || '').length <= 48).sort((a, b) => (a.d || '9').localeCompare(b.d || '9')); return L.length ? L[Math.floor(Math.random() * Math.min(5, L.length))] : null; }
function b29Act(act, b) {
  switch (act) {
    case 'b29CdDel': S.cd = b29Cd().filter(x => x.id !== b.dataset.id); save(); return true;
    case 'b29CdAdd': openDlg(`<h3>Countdown</h3><label class="f">Wofür?<input name="n" required maxlength="40" placeholder="z. B. IPMA-Prüfung"></label><label class="f">Datum<input name="d" type="date" required min="${H.today()}"></label>` + dlgBtns(), (v, f) => { if (v !== 'save') return; b29Cd().push({ id: uid(), n: f.n.value.trim(), d: f.d.value }); save('Countdown angelegt'); }); return true;
    case 'b29NoteSave': { const el = $('b29Note'); S.note = el ? el.value : S.note; save('Notiz gesichert'); return true; }
    case 'b29NoteSteps': { const el = $('b29Note'); const L = String(el ? el.value : S.note || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 30); L.forEach(n => S.lists.n.push({ id: uid(), n: n.slice(0, 120), t: '', d: '', s: 0 })); S.note = ''; save(hubN(L.length, 'Schritt', 'Schritte') + ' angelegt'); return true; }
    case 'b29Plan': hubCopy(b29PlanText(), 'Tagesplan kopiert'); return true;
    case 'b29Five': { const it = b29Five(), o = $('b29Out'); if (o) o.textContent = it ? '👉 ' + it.n : 'Keine kleine Aufgabe offen – gönn dir 5 Minuten Pause.'; return true; }
  }
  return false;
}
HUB_ACTS.push(b29Act);
HUB_CARDS.todayTop = (HUB_CARDS.todayTop || []).concat([countdownCard]);
HUB_CARDS.today = (HUB_CARDS.today || []).concat([benchToolsCard]);
B3_CARDS.push(['countdownCard', 'Countdowns'], ['benchToolsCard', 'Werkbank']);
if (typeof B25_SCHEMA !== 'undefined') B25_SCHEMA.cd = [];
/* ---------- 1/4 Einhängen ins Frag-Feld ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if (typeof jobAct === 'function') {
    const _j = jobAct;
    jobAct = function (act, b) {
      if (act === 'askgo' && !(b && b.dataset && b.dataset.v)) { const i = $('askIn'), v = i ? i.value.trim() : ''; if (/^\+/.test(v)) { if (b29Add(v)) { const j = $('askIn'); if (j) j.value = ''; } return true; } }
      return _j.apply(this, arguments);
    };
  }
});
document.addEventListener('input', e => {
  if (!e.target || e.target.id !== 'askIn') return;
  let p = $('b29Prev'); const v = e.target.value;
  if (!/^\s*\+/.test(v)) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('div'); p.id = 'b29Prev'; p.className = 'hint b29-prev'; p.setAttribute('aria-live', 'polite'); e.target.closest('.askbar').after(p); }
  p.textContent = b29Preview(v) ? 'Enter → ' + b29Preview(v) : 'Schnell-Eingabe: + Text [Datum] [Uhrzeit]';
});
