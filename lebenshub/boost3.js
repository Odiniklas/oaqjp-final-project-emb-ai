/* Lebenshub – Ausbaustufe 3: Odi und Jobs bedienen die neuen Funktionen, bessere Daten, mehr Kontrolle.
   1 Werkzeuge für Odi/Jobs (archivieren, Prioritäten, Stunden, Tagesnotiz, Einstellung) · 2 neue Daten in Odis Hub-Sicht und im Digest
   3 Tagesplan in der Prioritäten-Karte (Training, Lerneinheit) · 4 Montags-Vorschlag für die 3 Prioritäten · 5 Bedienhilfen (aria-label)
   6 Serie (Tage mit Tagesabschluss/Fokus) · 7 Suche findet auch Archiviertes · 8 Prüfung abschließen (Ergebnis → Lebenslauf-Schritt)
   9 Karten ein-/ausblenden · 10 Einstellung über Werkzeug (nur erlaubte Schlüssel) */
'use strict';
const B3_SETTINGS = { cvUrl: v => /^https:\/\//.test(v), hoursGoal: v => +v >= 1 && +v <= 20 };
const BOOST_TOOLS = [
  { name: 'archive_entry', description: 'Eintrag ins Archiv legen (umkehrbar, kein Löschen) – für Erledigtes, Doppeltes oder Verworfenes.',
    input_schema: { type: 'object', additionalProperties: false, required: ['list', 'id'], properties: { list: { type: 'string' }, id: { type: 'string' } } } },
  { name: 'set_priorities', description: 'Die höchstens 3 Prioritäten dieser Woche setzen (IDs aus „Nächste Schritte“).',
    input_schema: { type: 'object', additionalProperties: false, required: ['ids'], properties: { ids: { type: 'array', items: { type: 'string' }, maxItems: 3 } } } },
  { name: 'log_hours', description: 'Zeit für das Gründungsprojekt buchen (Minuten, Datum optional).',
    input_schema: { type: 'object', additionalProperties: false, required: ['minutes'], properties: { minutes: { type: 'number' }, date: { type: 'string', description: 'JJJJ-MM-TT' } } } },
  { name: 'add_journal', description: 'Tagesabschluss notieren (eine Zeile).',
    input_schema: { type: 'object', additionalProperties: false, required: ['text'], properties: { text: { type: 'string' }, date: { type: 'string' } } } },
  { name: 'set_setting', description: 'Erlaubte Einstellung setzen: cvUrl (https-Link zum Lebenslauf) oder hoursGoal (Stunden pro Woche für die Gründung).',
    input_schema: { type: 'object', additionalProperties: false, required: ['key', 'value'], properties: { key: { type: 'string', enum: Object.keys(B3_SETTINGS) }, value: { type: 'string' } } } }
];
function b3Tool(name, x) {
  const date = d => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : H.today());
  if (name === 'log_hours') { const d = date(x.date), m = Math.round(+x.minutes || 0); if (!m || Math.abs(m) > 720) throw new Error('Minuten zwischen 1 und 720'); b2Hours()[d] = Math.max(0, (b2Hours()[d] || 0) + m); return { label: '⏱ Gründung +' + m + ' Min. (' + H.fd(d) + ')', result: 'ok' }; }
  if (name === 'add_journal') { const d = date(x.date), t = String(x.text || '').trim().slice(0, 240); if (!t) throw new Error('Text fehlt'); b2Journal()[d] = t; return { label: '📝 Tagesabschluss ' + H.fd(d), result: 'ok' }; }
  if (name === 'set_setting') { const k = String(x.key), v = String(x.value || '').trim(); if (!B3_SETTINGS[k] || !B3_SETTINGS[k](v)) throw new Error('Einstellung nicht erlaubt oder ungültig'); S.settings[k] = k === 'hoursGoal' ? +v : v; return { label: '⚙︎ ' + k + ' gesetzt', result: 'ok' }; }
  return null;
}
/* Kurzfassung für Odi und Claude-Jobs */
function boostSnapshot() {
  const t = H.today(), P = typeof bxPrio === 'function' ? bxPrio() : { ids: [] }, J = typeof b2Journal === 'function' ? b2Journal() : {};
  const E = typeof bxExam === 'function' ? bxExam() : null;
  return { prioritaeten: P.ids.map(id => { const it = (S.lists.n || []).find(x => x.id === id); return it ? [id, it.n] : null; }).filter(Boolean),
    gruendungStdWoche: typeof b2WeekMin === 'function' ? Math.round(b2WeekMin() / 6) / 10 : null, budgetStd: S.settings.hoursGoal || 4,
    tagesnotizen: Object.keys(J).filter(d => d >= H.add(t, -7)).sort().map(d => [d, J[d]]), archiviert: (S.archive || []).length,
    pruefung: E ? [E.name, E.date, E.result || ''] : null, kontakteFaellig: (S.lists.c || []).filter(it => it.d && it.d <= H.add(t, 7)).map(it => [it.id, it.n, it.d]), lebenslauf: S.settings.cvUrl || '' };
}

/* ---------- 3 Tagesplan (in der Prioritäten-Karte) + 4 Montags-Vorschlag ---------- */
function b3DayPlan() {
  const t = H.today(), out = [];
  if (typeof brToday === 'function') out.push(['🏃', brToday(t, typeof brReadiness === 'function' ? brReadiness(t) : null).split(' · ')[0]]);
  if (typeof bxExam === 'function') { const E = bxExam(), left = bxDays(t, E.date); if (left > 0 && !E.log.includes(t)) out.push(['📘', E.name + ': eine Lerneinheit (45 Min.)']); }
  const tm = (S.lists.t || []).filter(it => it.d === t).map(it => ['📅', it.n]);
  return tm.concat(out).slice(0, 4);
}
function b3Suggest() {
  const t = H.today(), c = bxList('n'), w = it => /nebentätigkeit|heideck|kohlbuck|ipma|bewerb|promotion|exposé/i.test(it.n) ? 0 : 1;
  return (S.lists.n || []).filter(it => !isDone(c, it) && it.d && it.d >= H.add(t, -3) && it.d <= H.add(t, 10)).sort((a, b) => w(a) - w(b) || a.d.localeCompare(b.d)).slice(0, 3);
}
function planCard() {
  const plan = b3DayPlan(), P = typeof bxPrio === 'function' ? bxPrio() : null, sug = P && !P.ids.length ? b3Suggest() : [];
  if (!plan.length && !sug.length) return '';
  return `<section class="card wide b3-plan"><h2>Heute<small>${H.WD[H.P(H.today()).getUTCDay()]}</small></h2>
    ${plan.map(([i, x]) => `<div class="b3-line"><span aria-hidden="true">${i}</span>${esc(x)}</div>`).join('')}
    ${sug.length ? `<div class="hint">Noch keine Prioritäten für diese Woche. Vorschlag: ${sug.map(it => '„' + esc(it.n.slice(0, 50)) + '“').join(', ')}</div><div class="btns"><button class="btn" data-act="b3Take" data-v="${sug.map(it => it.id).join(',')}">Vorschlag übernehmen</button></div>` : ''}</section>`;
}

/* ---------- 6 Serie ---------- */
function b3Streak() {
  const J = typeof b2Journal === 'function' ? b2Journal() : {}; let n = 0, d = H.today();
  if (!J[d]) d = H.add(d, -1);
  while (J[d]) { n++; d = H.add(d, -1); }
  return n;
}

/* ---------- 8 Prüfung abschließen ---------- */
function examDoneCard() {
  if (typeof bxExam !== 'function') return '';
  const E = bxExam(), t = H.today(); if (E.date > t || E.result) return '';
  return `<section class="card"><h2>${esc(E.name)}: Ergebnis?</h2><div class="hint">Trag das Ergebnis ein – der Hub legt dir den Schritt „Lebenslauf aktualisieren“ an.</div>
    <div class="btns"><button class="btn" data-act="b3Exam" data-v="Bestanden">Bestanden</button><button class="btn ghost" data-act="b3Exam" data-v="Wiederholung nötig">Wiederholen</button></div></section>`;
}

/* ---------- 9 Karten ein-/ausblenden ---------- */
const B3_CARDS = [['weekCard', 'Wochenrückblick'], ['cleanCard', 'Aufräumen'], ['healthNudgeCard', 'Gesundheitsdaten-Hinweis'], ['networkCard', 'Kontakte pflegen'], ['planCard', 'Tagesplan'], ['prioStrip', 'Prioritäten oben'], ['journalCard', 'Tagesabschluss'], ['dupeCard', 'Doppelungen'], ['pipelineCard', 'Bewerbungs-Board'], ['followCard', 'Nachfassen'], ['cvCard', 'Lebenslauf'], ['askBrainCard', 'Frag dein Gehirn'], ['agentStatusCard', 'Agenten-Status'], ['examCard', 'Prüfung'], ['mioCard', 'Millionen-Cockpit'], ['hoursCard', 'Stundenkonto']];
function cardsCard() {
  const hid = new Set(S.settings.hideCards || []);
  return `<section class="card"><h2>Karten<small>${hid.size ? hid.size + ' ausgeblendet' : 'alle sichtbar'}</small></h2><div class="hint">Was du nicht brauchst, blendest du hier aus.</div>
    <div class="b3-toggles">${B3_CARDS.map(([f, l]) => `<button class="chip ${hid.has(f) ? 'd' : 'on'}" data-act="b3Card" data-v="${f}" aria-pressed="${!hid.has(f)}">${hid.has(f) ? '○' : '●'} ${esc(l)}</button>`).join('')}</div></section>`;
}

/* ---------- 5 Bedienhilfen: Symbol-Knöpfe bekommen einen sprechenden Namen ---------- */
function b3Aria(root) {
  (root || document).querySelectorAll('button[title]:not([aria-label])').forEach(b => b.setAttribute('aria-label', b.getAttribute('title')));
  (root || document).querySelectorAll('button.chip:not([aria-label])').forEach(b => { const x = b.textContent.trim(); if (x === '✓') b.setAttribute('aria-label', 'Erledigt'); else if (x === '✕') b.setAttribute('aria-label', 'Entfernen'); });
}
new MutationObserver(() => b3Aria()).observe(document.documentElement, { childList: true, subtree: true });

function b3Act(act, b) {
  const v = b && b.dataset.v;
  switch (act) {
    case 'b3Take': runTool('set_priorities', { ids: String(v).split(',') }); save('Prioritäten gesetzt'); return true;
    case 'b3Exam': { const E = bxExam(); E.result = v; if (v === 'Bestanden') S.lists.n.push({ id: uid(), n: 'Lebenslauf: ' + E.name + ' mit Datum ' + H.fd(E.date) + ' eintragen', s: 0, d: H.add(H.today(), 3), t: '' }); save(v === 'Bestanden' ? 'Glückwunsch! Schritt „Lebenslauf“ angelegt' : 'Notiert'); return true; }
    case 'b3Card': { const s = new Set(S.settings.hideCards || []); if (s.has(v)) s.delete(v); else s.add(v); S.settings.hideCards = Array.from(s); save(); return true; }
  }
  return false;
}
/* Suche: Archiv mitdurchsuchen (Treffer unter den normalen) */
document.addEventListener('input', e => {
  if (e.target.id !== 'hubq') return;
  setTimeout(() => {
    const q = (e.target.value || '').trim().toLowerCase(), box = document.querySelector('.hero.search'); if (!box || q.length < 2) return;
    const hits = (S.archive || []).filter(a => (a.it.n + ' ' + (a.it.t || '')).toLowerCase().includes(q)).slice(0, 5);
    if (!hits.length || box.querySelector('.b3-arch')) return;
    box.insertAdjacentHTML('beforeend', `<div class="b3-arch">${hits.map(a => `<div class="row"><div class="t">${esc(a.it.n)}<small>Archiv · ${H.fd(a.at)}</small></div><button class="chip" data-act="bxRestore" data-id="${a.it.id}">Zurück</button></div>`).join('')}</div>`);
  }, 450);
});

HUB_CARDS.todayTop.splice(1, 0, planCard);
HUB_CARDS.learn.push(examDoneCard);
HUB_CARDS.settings.unshift(cardsCard);
HUB_ACTS.push(b3Act);
HUB_TOOLS.push(b3Tool);
/* Odi wählt diese Werkzeuge, wenn die Frage danach klingt */
if (typeof TOOL_GROUPS !== 'undefined') TOOL_GROUPS.push([/priorit|archiv|aufräum|stunde|gründung|tagesabschluss|notier|lebenslauf|einstellung/i, ['archive_entry', 'set_priorities', 'log_hours', 'add_journal', 'set_setting']]);
