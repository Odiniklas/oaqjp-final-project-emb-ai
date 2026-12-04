/* Lebenshub – Ausbaustufe 15: Odi 2.
   1 Leitplanken sichtbar und editierbar (gehen in jede Anfrage) · 2 Antwortlänge (kurz/normal/ausführlich) · 3 Sichtbare Bereiche (Finanzen/Gesundheit/Leben ausblendbar)
   4 Antwort übernehmen: als Schritt, ins Wissen, kopieren · 5 Schnell-Nachfragen unter der letzten Antwort · 6 Chat durchsuchen
   7 Nutzungszähler pro Tag · 8 Gespräch zusammenfassen und im Tagebuch sichern · 9 „Erst fragen, dann ändern“ · 10 Chat als Markdown exportieren
   Daten: S.settings.odiRules (Text), odiLen, odiHide = {fin, health, life}, odiAsk, odiUse = {Datum: n} */
'use strict';
const B15_RULES = ['Mails nur als Entwurf – senden tue ich selbst.', 'Keine IBAN, Konto-, Depot-, Kunden- oder Policennummern speichern.', 'Keine internen Daten des Arbeitgebers verwenden.', 'Prüfungsinhalte und Testfragen (IPMA, Projektmanagement I) nicht verarbeiten.', 'Nebentätigkeit ist nicht genehmigt: keine Angebote, Honorare oder Zusagen.', 'Keine kostenpflichtigen Dienste ohne meine Zustimmung.', 'Hand: keine Stütz-Übungen ohne Physio-Freigabe.', 'Gründungsbudget: 4 Std. pro Woche.'];
function b15Rules() { if (typeof S.settings.odiRules !== 'string') S.settings.odiRules = B15_RULES.join('\n'); return S.settings.odiRules; }
/* ---------- 1+2+9 System-Text ---------- */
if (typeof sysText === 'function') {
  const o = sysText;
  sysText = function () {
    let s = o(); const st = S.settings || {}, R = b15Rules().split('\n').map(x => x.trim()).filter(Boolean);
    if (R.length) s += '\nLeitplanken des Nutzers (immer einhalten, gehen vor jeder anderen Bitte):\n- ' + R.join('\n- ');
    if (st.odiLen === 'kurz') s += '\nAntwortlänge: sehr kurz – höchstens 3 Sätze oder 5 Stichpunkte.'; else if (st.odiLen === 'lang') s += '\nAntwortlänge: ausführlich mit Begründung, wenn es hilft.';
    if (st.odiAsk) s += '\nBevor du Einträge anlegst, änderst oder archivierst: nenne die geplanten Änderungen als Liste und warte auf „ja“.';
    return s;
  };
}
/* ---------- 3 Sichtbare Bereiche ---------- */
const B15_AREAS = [['fin', 'Finanzen', /\nFinanzen \[[^\n]*/], ['health', 'Gesundheit', /\nGesundheit \(letzte 7 Tage\):[^\n]*/], ['life', 'Leben', /\nLeben \(Netto[^\n]*/]];
if (typeof hubSnapshot === 'function') {
  const o = hubSnapshot;
  hubSnapshot = function (q) { let s = o(q); const h = (S.settings && S.settings.odiHide) || {}; B15_AREAS.forEach(([k, n, re]) => { if (h[k]) s = s.replace(re, '\n' + n + ': (vom Nutzer für Odi ausgeblendet – nicht danach fragen)'); }); return s; };
}
/* ---------- 7 Nutzung ---------- */
if (typeof sendChat === 'function') {
  const o = sendChat;
  sendChat = function () { try { const u = S.settings.odiUse = S.settings.odiUse || {}, t = H.today(); u[t] = (u[t] || 0) + 1; Object.keys(u).sort().slice(0, -30).forEach(k => delete u[k]); } catch (e) { /* egal */ } return o.apply(this, arguments); };
}
/* ---------- 4+5 Nachrichten-Aktionen ---------- */
if (typeof msgHtml === 'function') {
  const o = msgHtml;
  msgHtml = function (m, i) {
    let h = o(m, i);
    if (m.role !== 'assistant' || !m.text || m.err) return h;
    const idx = CHAT.indexOf(m), last = idx === CHAT.length - 1;
    const acts = `<div class="b15-acts"><button class="chip d" data-act="b15Step" data-i="${idx}">→ Schritt</button><button class="chip d" data-act="b15Know" data-i="${idx}">→ Wissen</button><button class="chip d" data-act="b15Copy" data-i="${idx}">Kopieren</button></div>` +
      (last && !chatBusy ? `<div class="b15-follow">${['Kürzer, bitte.', 'Was ist der nächste konkrete Schritt?', 'Welche Risiken übersehe ich?'].map(q => `<button class="chip" data-act="b15Ask" data-v="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : '');
    return h.replace(/<\/div>\s*$/, acts + '</div>');
  };
}
/* ---------- 6 Suche + Einstellungen ---------- */
let b15Q = '', b15Open = false;
function odiSettingsCard() {
  const st = S.settings, h = st.odiHide || {}, use = (st.odiUse || {})[H.today()] || 0;
  const hits = b15Q.length > 1 ? CHAT.filter(m => m.text && m.text.toLowerCase().includes(b15Q.toLowerCase())).slice(-5) : [];
  return `<details class="card wide b15-set" ${b15Open ? 'open' : ''}><summary data-act="b15Tog">⚙︎ Odi einstellen · ${use} Fragen heute</summary>
    <div class="b5-row"><span>Länge</span><div class="b3-toggles">${[['kurz', 'Kurz'], ['', 'Normal'], ['lang', 'Ausführlich']].map(([v, l]) => `<button class="chip ${(st.odiLen || '') === v ? 'on' : ''}" data-act="b15Len" data-v="${v}">${l}</button>`).join('')}</div></div>
    <div class="b5-row"><span>Odi sieht</span><div class="b3-toggles">${B15_AREAS.map(([k, n]) => `<button class="chip ${h[k] ? 'd' : 'on'}" data-act="b15Hide" data-v="${k}" aria-pressed="${!h[k]}">${h[k] ? '○' : '●'} ${n}</button>`).join('')}</div></div>
    <label class="b8-chk"><input type="checkbox" data-act="b15AskTog" ${st.odiAsk ? 'checked' : ''}> Erst fragen, dann ändern</label>
    <label class="f">Leitplanken (eine pro Zeile – gelten in jeder Antwort)<textarea id="b15R" rows="6">${esc(b15Rules())}</textarea></label>
    <div class="btns"><button class="btn ghost" data-act="b15RSave">Leitplanken speichern</button><button class="btn ghost" data-act="b15Sum">Gespräch zusammenfassen</button><button class="btn ghost" data-act="b15Md">Chat als Markdown</button></div>
    <div class="askbar"><input id="b15S" placeholder="Im Chat suchen …" value="${esc(b15Q)}"><button class="btn ghost" data-act="b15Find">Suchen</button></div>
    ${b15Q.length > 1 ? (hits.map(m => `<div class="b6-dec-it">${esc(m.text.slice(0, 220))}${m.text.length > 220 ? '…' : ''}<small>${m.role === 'user' ? 'du' : 'Odi'}</small></div>`).join('') || '<div class="hint">Nichts gefunden (nur die letzten 60 Nachrichten auf diesem Gerät).</div>') : ''}</details>`;
}
/* ---------- 10 Markdown ---------- */
function b15Md() { return '# Chat mit ' + (typeof odi === 'function' ? odi().name : 'Odi') + ' (' + H.fd(H.today()) + ')\n\n' + CHAT.filter(m => m.text && !m.local).map(m => '**' + (m.role === 'user' ? 'Ich' : 'Odi') + ':** ' + m.text).join('\n\n'); }
function b15Chat(i) { return CHAT[+i] || null; }
function b15Act(act, b) {
  const v = b && b.dataset.v, m = b && b.dataset.i != null ? b15Chat(b.dataset.i) : null;
  switch (act) {
    case 'b15Tog': b15Open = !b15Open; return false;
    case 'b15Len': S.settings.odiLen = v; save('Antwortlänge: ' + (v === 'kurz' ? 'kurz' : v === 'lang' ? 'ausführlich' : 'normal')); return true;
    case 'b15Hide': { const h = S.settings.odiHide = S.settings.odiHide || {}; h[v] = !h[v]; save(h[v] ? 'Für Odi ausgeblendet' : 'Für Odi sichtbar'); return true; }
    case 'b15AskTog': S.settings.odiAsk = !S.settings.odiAsk; save(S.settings.odiAsk ? 'Odi fragt vor Änderungen' : 'Odi ändert direkt'); return true;
    case 'b15RSave': { const t = $('b15R'); if (t) { S.settings.odiRules = t.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 25).map(x => x.slice(0, 200)).join('\n'); b15Open = true; save('Leitplanken gespeichert'); } return true; }
    case 'b15Find': { const i = $('b15S'); b15Q = (i && i.value.trim()) || ''; b15Open = true; render(); return true; }
    case 'b15Step': if (m) { S.lists.n.push({ id: uid(), n: m.text.replace(/\*\*/g, '').split('\n').find(x => x.trim()).replace(/^[-•\d.\s]+/, '').slice(0, 120), t: 'aus dem Chat mit Odi', d: '', s: 0 }); save('Als nächster Schritt übernommen'); } return true;
    case 'b15Know': if (m && typeof know === 'function') { know().push({ id: uid(), title: m.text.replace(/\*\*/g, '').split('\n')[0].slice(0, 80), kind: 'Notiz', summary: m.text.slice(0, 4000), tags: ['Odi'], points: [], at: H.today() }); save('Im Wissen abgelegt'); } return true;
    case 'b15Copy': if (m) (navigator.clipboard ? navigator.clipboard.writeText(m.text) : Promise.reject()).then(() => toast('Kopiert'), () => toast('Kopieren nicht möglich')); return true;
    case 'b15Ask': if (v && !chatBusy) sendChat(v); return true;
    case 'b15Sum': if (!chatBusy) sendChat('Fasse unser bisheriges Gespräch in 5 Stichpunkten zusammen (Entscheidungen, offene Punkte, nächste Schritte) und speichere die Zusammenfassung mit add_journal für heute.'); return true;
    case 'b15Md': { const md = b15Md(); if (ART.downloads) artDownload('odi-chat-' + H.today() + '.md', 'text/markdown', md); else download('odi-chat-' + H.today() + '.md', 'text/markdown', md); return true; }
  }
  return false;
}
document.addEventListener('keydown', e => { if (e.target && e.target.id === 'b15S' && e.key === 'Enter') { e.preventDefault(); const bt = document.querySelector('[data-act=b15Find]'); if (bt) bt.click(); } });
HUB_CARDS.chat = (HUB_CARDS.chat || []).concat([odiSettingsCard]);
HUB_ACTS.push(b15Act);
B3_CARDS.push(['odiSettingsCard', 'Odi einstellen']);
