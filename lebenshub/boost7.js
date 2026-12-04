/* Lebenshub – Ausbaustufe 7: Odi, Wissen, Datenqualität.
   1 „Was jetzt?“ · 2 „Woche planen“ (Odi-Kurzbefehle mit vollem Kontext) · 3 Wissens-Qualitätscheck · 4 Erkenntnis der Woche
   5 Gedächtnis-Übersicht · 6 Geschichte des Tages (in Gesprächswochen) · 7 Datenintegrität (doppelte/fehlende IDs reparieren)
   8 Wissen als Markdown exportieren · 9 Neu seit letztem Besuch · 10 Schlagworte vereinheitlichen */
'use strict';
/* ---------- 1+2 Odi-Kurzbefehle ---------- */
function b7NowPrompt() {
  const t = H.today(), P = bxPrio().ids.map(id => (S.lists.n || []).find(x => x.id === id)).filter(Boolean).map(x => x.n);
  const rd = typeof brReadiness === 'function' ? brReadiness(t) : null, plan = typeof b3DayPlan === 'function' ? b3DayPlan().map(x => x[1]) : [];
  return 'Was ist jetzt der beste nächste Schritt für mich? Uhrzeit ' + new Date().toTimeString().slice(0, 5) + '. Prioritäten der Woche: ' + (P.join(' · ') || 'keine') + '. Heute: ' + (plan.join(' · ') || '–') +
    '. Bereitschaft: ' + (rd ? rd.v + '/100' : 'unbekannt') + '. Gründung diese Woche: ' + (b2WeekMin() / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' von ' + (S.settings.hoursGoal || 4) + ' Std. Antworte mit genau einem konkreten Schritt (≤ 45 Min.) und warum.';
}
function odiChipsCard() {
  if (!ART.sample && !(typeof getKey === 'function' && getKey())) return '';
  const sun = [0, 1].includes(new Date().getDay());
  return `<section class="card wide b7-odi"><div class="b3-toggles"><button class="chip on" data-act="b7Ask" data-v="now">🎯 Was jetzt?</button><button class="chip ${sun ? 'on' : ''}" data-act="b7Ask" data-v="week">🗓 Woche planen</button><button class="chip" data-act="b7Ask" data-v="day">🌙 Tag auswerten</button></div></section>`;
}
/* ---------- 3 Wissens-Qualität + 10 Schlagworte ---------- */
function b7TagDupes() {
  const K = typeof know === 'function' ? know() : [], cnt = {};
  K.forEach(k => (k.tags || []).forEach(t => { cnt[t] = (cnt[t] || 0) + 1; }));
  const norm = t => t.toLowerCase().replace(/[-_ ]/g, '').replace(/(en|e|n|s)$/, ''), groups = {};
  Object.keys(cnt).forEach(t => { const n = norm(t); (groups[n] = groups[n] || []).push(t); });
  return Object.values(groups).filter(g => g.length > 1).map(g => g.sort((a, b) => cnt[b] - cnt[a] || a.length - b.length)).slice(0, 12);
}
function knowQualityCard() {
  const K = typeof know === 'function' ? know() : []; if (!K.length) return '';
  const noTag = K.filter(k => !(k.tags || []).length), thin = K.filter(k => (k.summary || '').length < 60 && !(k.points || []).length), dup = b7TagDupes();
  if (!noTag.length && !thin.length && !dup.length) return '';
  return `<section class="card b7-kq"><h2>Wissens-Qualität<small>${K.length} Einträge</small></h2>
    <div class="kv"><span>ohne Schlagworte</span><span>${noTag.length}</span></div><div class="kv"><span>sehr knapp (ohne Kernaussagen)</span><span>${thin.length}</span></div>
    ${dup.length ? `<div class="hint">Gleiche Schlagworte in mehreren Schreibweisen: ${dup.map(g => esc(g.join(' / '))).join(' · ')}</div><div class="btns"><button class="btn ghost" data-act="b7Tags">${dup.length} vereinheitlichen</button></div>` : ''}
    ${thin.slice(0, 3).map(k => `<div class="row"><button class="t" data-act="kopen" data-id="${k.id}">${esc(k.title)}<small>knapp – mit Odi ergänzen</small></button></div>`).join('')}</section>`;
}
/* ---------- 4 Erkenntnis der Woche ---------- */
function insightCard() {
  const I = ((S.brain && S.brain.insights) || []).slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  if (!I.length) return '';
  const wk = bxWeekKey(H.today()), seed = parseInt(wk.replace(/-/g, ''), 10), top = I.slice(0, 20), it = top[seed % top.length];
  return `<section class="card b7-ins"><h2>Erkenntnis der Woche<small>aus deinem Gehirn</small></h2><div class="b7-q">„${esc(it.text)}“</div></section>`;
}
/* ---------- 5 Gedächtnis-Übersicht ---------- */
function memoryCard() {
  const F = (S.brain && S.brain.facts) || []; if (!F.length) return '';
  const by = {}; F.forEach(f => { by[f.kind || 'Fakt'] = (by[f.kind || 'Fakt'] || 0) + 1; });
  const old = F.filter(f => f.at && bxDays(String(f.at).slice(0, 10), H.today()) > 120);
  return `<section class="card"><h2>Odis Gedächtnis<small>${F.length} Fakten</small></h2><div class="hint">${Object.entries(by).map(([k, v]) => esc(k) + ': ' + v).join(' · ')}</div>
    ${old.length ? `<div class="hint">${old.length} Einträge älter als 4 Monate – kurz prüfen, ob sie noch stimmen:</div>${old.slice(0, 4).map(f => `<div class="b6-dec-it">${esc(f.text)}<small>${H.fd(String(f.at).slice(0, 10))}</small></div>`).join('')}` : ''}</section>`;
}
/* ---------- 6 Geschichte des Tages ---------- */
function storyDayCard() {
  const L = (S.lists.st || []); if (!L.length) return '';
  const talk = (S.lists.b || []).some(it => it.s === 2 && (!it.d || it.d >= H.today()));
  if (!talk) return '';
  const i = parseInt(H.today().replace(/-/g, ''), 10) % L.length, it = L[i];
  return `<section class="card b7-story"><h2>Geschichte des Tages<small>laut üben, 2 Min.</small></h2><b>${esc(it.n)}</b><div class="hint">${esc(it.t || '')}</div></section>`;
}
/* ---------- 7 Datenintegrität ---------- */
function b7Integrity() {
  let fixed = 0;
  C.forEach(c => { const seen = new Set(); (S.lists[c.k] || []).forEach(it => { if (!it || typeof it !== 'object') return; if (!it.id || seen.has(it.id)) { it.id = uid(); fixed++; } seen.add(it.id); if (typeof it.n !== 'string') { it.n = String(it.n || 'Eintrag'); fixed++; } if (typeof it.s !== 'number' || it.s < 0 || (c.st && it.s >= c.st.length)) { it.s = 0; fixed++; } }); S.lists[c.k] = (S.lists[c.k] || []).filter(it => it && typeof it === 'object'); });
  return fixed;
}
/* ---------- 8 Wissen als Markdown ---------- */
function b7KnowMd() {
  const K = typeof know === 'function' ? know() : [];
  return '# Wissen aus dem Lebenshub (' + H.fd(H.today()) + ')\n\n' + K.map(k => '## ' + k.title + '\n' + [k.kind ? '*' + k.kind + '*' : '', (k.tags || []).length ? 'Schlagworte: ' + k.tags.join(', ') : '', k.url ? 'Quelle: ' + k.url : '', '', k.summary || '', ...(k.points || []).map(p => '- ' + p)].filter((x, i) => x || i === 3).join('\n')).join('\n\n');
}
function exportKnowCard() {
  const K = typeof know === 'function' ? know() : []; if (!K.length) return '';
  return `<section class="card"><h2>Wissen exportieren<small>${K.length} Einträge</small></h2><div class="hint">Alles Wissen als eine Markdown-Datei – lesbar in jeder Notiz-App, unabhängig vom Hub.</div><div class="btns"><button class="btn ghost" data-act="b7Md">Als Markdown speichern</button></div></section>`;
}
/* ---------- 9 Neu seit letztem Besuch ---------- */
let b7Seen = null;
function newSinceCard() {
  if (b7Seen === null) { b7Seen = S.settings.seenAt || ''; S.settings.seenAt = new Date().toISOString(); }
  const J = (S.jobLog || []).filter(j => b7Seen && String(j.at) > b7Seen);
  if (!J.length) return '';
  return `<section class="card wide b7-new"><h2>Neu seit deinem letzten Besuch<small>${J.length}</small></h2>${J.slice(0, 5).map(j => `<div class="row"><div class="t">${esc(jobName(j))}<small>${esc(String(j.summary || '').slice(0, 120))}</small></div></div>`).join('')}<div class="btns"><button class="btn ghost" data-act="tab" data-v="routines">Alle Job-Ergebnisse</button></div></section>`;
}

function b7Act(act, b) {
  const v = b && b.dataset.v;
  switch (act) {
    case 'b7Ask': { const txt = v === 'now' ? b7NowPrompt() : v === 'week' ? 'Plane mit mir die kommende Woche. Hier mein Wochenbericht:\n' + b2WeekText() + '\nSchlage 3 Prioritäten vor (setze sie mit set_priorities, wenn ich zustimme), plane höchstens 4 Std. Gründung und berücksichtige Training und Lernen.' : 'Werte mit mir meinen heutigen Tag aus: Was lief gut, was nehme ich mit? Stell mir 2 kurze Fragen und speichere am Ende eine Zeile mit add_journal.';
      TAB = 'chat'; render(); setTimeout(() => { const i = $('chatIn'); if (i) { i.value = txt; i.focus(); } }, 50); return true; }
    case 'b7Tags': { const G = b7TagDupes(), map = {}; G.forEach(g => g.slice(1).forEach(t => { map[t] = g[0]; })); let n = 0; know().forEach(k => { const nt = Array.from(new Set((k.tags || []).map(t => map[t] || t))); if (nt.join() !== (k.tags || []).join()) { k.tags = nt; n++; } }); save(n + ' Einträge vereinheitlicht'); return true; }
    case 'b7Md': { const md = b7KnowMd(); if (ART.downloads) artDownload('lebenshub-wissen-' + H.today() + '.md', 'text/markdown', md); else download('lebenshub-wissen-' + H.today() + '.md', 'text/markdown', md); return true; }
  }
  return false;
}
/* Integrität einmal beim Start prüfen */
setTimeout(() => { try { const n = b7Integrity(); if (n) { S.settings.integrityFix = (S.settings.integrityFix || 0) + n; save(); } } catch (e) { /* egal */ } }, 3000);

HUB_CARDS.todayTop.push(newSinceCard, odiChipsCard);
HUB_CARDS.today.push(insightCard);
HUB_CARDS.files.push(knowQualityCard, memoryCard, exportKnowCard);
HUB_CARDS.learn.push(storyDayCard);
HUB_ACTS.push(b7Act);
B3_CARDS.push(['odiChipsCard', 'Odi-Kurzbefehle'], ['newSinceCard', 'Neu seit letztem Besuch'], ['insightCard', 'Erkenntnis der Woche'], ['knowQualityCard', 'Wissens-Qualität'], ['memoryCard', 'Odis Gedächtnis'], ['storyDayCard', 'Geschichte des Tages'], ['exportKnowCard', 'Wissen exportieren']);
