/* Lebenshub – Ausbaustufe 13: Karriere 2.
   1 Anschreiben mit Odi (aus Entwurf, STAR und Lebenslauf) · 2 Gesprächs-Nachbereitung + Dankes-Mail-Erinnerung · 3 Bewerbungs-Statistik
   4 Karriere-Entscheidung bis 31.03. (gewichtete Matrix) · 5 Gehaltsverhandlung vorbereiten · 6 LinkedIn-Checkliste · 7 Unterlagen-Check
   8 Interview-Fragenbank (geübt abhaken) · 9 Probe-Interview mit Odi · 10 Erfolgs-Log („Was habe ich diese Woche geschafft?“)
   Daten: it.deb (Nachbereitung), S.career = {by, opts:[], crit:[{n,w}], sc:{opt:{crit:1–5}}}, S.cchk = {li:[i], doc:[i], q:[i]}, S.wins = [{id,d,text}] */
'use strict';
function b13Chat(txt) { TAB = 'chat'; render(); setTimeout(() => { const c = $('chatIn'); if (c) { c.value = txt; c.focus(); } }, 50); }
function b13Chk() { S.cchk = Object.assign({ li: [], doc: [], q: [] }, S.cchk || {}); return S.cchk; }
/* ---------- 1 Anschreiben ---------- */
function coverCard() {
  const L = (S.lists.b || []).filter(it => it.s === 0); if (!L.length) return '';
  return `<section class="card b13-cover"><h2>Anschreiben<small>${L.length} Entwürfe</small></h2><div class="hint">Odi schreibt einen ersten Entwurf aus Stelle, deinen STAR-Geschichten und dem Lebenslauf – du prüfst, Versand nur durch dich.</div>
    ${L.slice(0, 4).map(it => `<div class="row"><div class="t">${esc(it.n)}</div><button class="chip" data-act="b13Cover" data-id="${it.id}">✍️ Entwurf</button></div>`).join('')}</section>`;
}
/* ---------- 2 Nachbereitung ---------- */
function b13Debrief() { const t = H.today(); return (S.lists.b || []).filter(it => it.s === 2 && it.d && it.d <= t && !it.deb); }
function debriefCard() {
  const L = b13Debrief(); if (!L.length) return '';
  const t = H.today();
  return `<section class="card wide b13-deb"><h2>Gespräch nachbereiten<small>${L.length}</small></h2>${L.map(it => `<div class="row"><div class="t">${esc(it.n)}<small>${H.fd(it.d)}${bxDays(it.d, t) <= 1 ? ' · Dankes-Mail heute noch!' : ''}</small></div><button class="chip" data-act="b13Deb" data-id="${it.id}">Notieren</button><button class="chip" data-act="b13Thanks" data-id="${it.id}">Dankes-Mail</button></div>`).join('')}</section>`;
}
/* ---------- 3 Statistik ---------- */
function b13Stats() {
  const B = S.lists.b || [], sent = B.filter(it => it.sent || it.s >= 1), talk = B.filter(it => it.s === 2 || it.deb || (it.s >= 3 && it.wasTalk)), rej = B.filter(it => it.s === 4);
  const resp = B.filter(it => it.sent && /^\d{4}-/.test(it.sent) && it.s >= 2 && it.d && it.d >= it.sent).map(it => bxDays(it.sent, it.d));
  return { sent: sent.length, talk: talk.length, rej: rej.length, rate: sent.length ? talk.length / sent.length : 0, resp: resp.length ? Math.round(resp.reduce((s, x) => s + x, 0) / resp.length) : null };
}
function statsCard13() {
  const s = b13Stats(); if (s.sent < 2) return '';
  return `<section class="card b13-stats"><h2>Bewerbungs-Statistik</h2><div class="b13-funnel"><div><b>${s.sent}</b><small>versandt</small></div><div><b>${s.talk}</b><small>Gespräche</small></div><div><b>${s.rej}</b><small>Absagen</small></div></div>
    <div class="kv"><span>Gesprächsquote</span><span>${Math.round(s.rate * 100)} %</span></div>${s.resp != null ? `<div class="kv"><span>Ø bis zur Einladung</span><span>${s.resp} Tage</span></div>` : ''}
    <div class="hint">${s.sent >= 5 && s.rate < 0.15 ? 'Unter 15 %: Unterlagen schärfen oder mehr Direktkontakte statt Portale.' : 'Faustregel: 20–30 % Gesprächsquote sind gut.'}</div></section>`;
}
/* ---------- 4 Karriere-Entscheidung ---------- */
function b13Career() { S.career = Object.assign({ by: '2027-03-31', opts: ['Bleiben & entwickeln', 'Wechsel Energiewirtschaft', 'Promotion', 'Gründung (nach Gate)'], crit: [{ n: 'Sinn & Wirkung', w: 3 }, { n: 'Gehalt & Sicherheit', w: 2 }, { n: 'Lernen & Wachstum', w: 3 }, { n: 'Zeit & Gesundheit', w: 2 }, { n: 'Zukunftsoptionen', w: 2 }], sc: {} }, S.career || {}); return S.career; }
function b13Rank() { const K = b13Career(), tw = K.crit.reduce((s, c) => s + c.w, 0) || 1; return K.opts.map(o => ({ o, v: K.crit.reduce((s, c) => s + c.w * (((K.sc[o] || {})[c.n]) || 0), 0) / tw })).sort((a, b) => b.v - a.v); }
function careerCard() {
  const K = b13Career(), t = H.today(), left = bxDays(t, K.by); if (left < -14) return '';
  const R = b13Rank(), filled = K.opts.filter(o => K.crit.every(c => (K.sc[o] || {})[c.n])).length;
  return `<section class="card wide b13-car"><h2>Karriere-Entscheidung<small>bis ${H.fd(K.by)} · noch ${left} Tage</small></h2><div class="hint">Je Option 1–5 Punkte pro Kriterium (Gewicht in Klammern). Antippen erhöht, nach 5 zurück auf 1.</div>
    <div class="b13-mx"><table><thead><tr><th></th>${K.opts.map(o => `<th>${esc(o)}</th>`).join('')}</tr></thead><tbody>${K.crit.map(c => `<tr><td>${esc(c.n)} <small>(${c.w})</small></td>${K.opts.map(o => `<td><button class="chip" data-act="b13Sc" data-o="${esc(o)}" data-c="${esc(c.n)}">${(K.sc[o] || {})[c.n] || '·'}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${filled ? `<div class="kv"><span>Vorne</span><span><b>${esc(R[0].o)}</b> ${R[0].v.toFixed(1)}</span></div>` : ''}
    <div class="btns"><button class="btn ghost" data-act="b13CarAsk">Mit Odi gegenprüfen</button></div></section>`;
}
/* ---------- 5 Gehaltsverhandlung ---------- */
function salaryPrepCard() {
  const a = +(S.settings.salA || 0), b = +(S.settings.salB || 0), cur = Math.max(a, b); if (!cur) return '';
  const want = Math.round(cur * 1.12 / 1000) * 1000, anchor = Math.round(want * 1.08 / 1000) * 1000, floor = Math.round(cur * 1.05 / 1000) * 1000;
  return `<section class="card b13-sal"><h2>Gehaltsverhandlung<small>Brutto/Jahr</small></h2><div class="kv"><span>Anker (zuerst nennen)</span><span>${b8Eur(anchor)}</span></div><div class="kv"><span>Ziel</span><span>${b8Eur(want)}</span></div><div class="kv"><span>Untergrenze (Wechsel lohnt erst ab)</span><span>${b8Eur(floor)}</span></div>
    <div class="hint">Nicht nur Geld: Homeoffice, Weiterbildung (IPMA Level C, Promotion), Teilzeit-Option für die Gründung.</div><div class="btns"><button class="btn ghost" data-act="b13SalRole">Verhandlung mit Odi üben</button></div></section>`;
}
/* ---------- 6+7 Checklisten ---------- */
const B13_LI = ['Profilfoto aktuell', 'Überschrift: Rolle + Energiewende-Fokus', 'Info-Text: 3 Sätze Wirkung + Ziel', 'Erfahrung mit messbaren Ergebnissen', 'IPMA nach Bestehen eintragen', 'Top-5-Kenntnisse festgepinnt', 'Ein Beitrag pro Monat', 'Offen für Angebote: nur für Recruiter sichtbar'];
const B13_DOC = ['Lebenslauf aktuell (Doc-Link im Hub)', 'Arbeitszeugnisse vollständig als PDF', 'Hochschulzeugnisse', 'Zertifikate (IPMA folgt)', 'Zwei Referenzen (Rollen) angefragt', 'Projektliste mit Ergebnissen', 'Anschreiben-Baukasten'];
function b13List(title, L, key) { const C0 = b13Chk()[key], n = C0.length; if (n >= L.length) return ''; return `<section class="card b13-${key}"><h2>${title}<small>${n} von ${L.length}</small></h2><div class="bx-bar"><span style="width:${n / L.length * 100}%"></span></div>${L.map((x, i) => `<label class="b8-chk"><input type="checkbox" data-act="b13Chk" data-k="${key}" data-v="${i}" ${C0.includes(i) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</section>`; }
function linkedinCard() { return b13List('LinkedIn-Profil', B13_LI, 'li'); }
function docsCard13() { return b13List('Bewerbungsunterlagen', B13_DOC, 'doc'); }
/* ---------- 8+9 Fragenbank & Probe-Interview ---------- */
const B13_Q = ['Erzählen Sie etwas über sich.', 'Warum wollen Sie wechseln?', 'Warum gerade wir?', 'Was ist Ihr größter Erfolg?', 'Ein Projekt, das schiefging – was haben Sie gelernt?', 'Wie gehen Sie mit Konflikten im Team um?', 'Wie priorisieren Sie bei zu vielen Aufgaben?', 'Wo sehen Sie sich in fünf Jahren?', 'Ihre Stärken und eine Schwäche?', 'Wie überzeugen Sie Stakeholder ohne Weisungsbefugnis?', 'Gehaltsvorstellung?', 'Haben Sie Fragen an uns?'];
function qbankCard() {
  const Q = b13Chk().q, talk = (S.lists.b || []).some(it => it.s === 2); if (!talk && Q.length >= B13_Q.length) return '';
  return `<section class="card b13-q"><h2>Interview-Fragen<small>${Q.length} von ${B13_Q.length} geübt</small></h2>${B13_Q.map((x, i) => `<label class="b8-chk"><input type="checkbox" data-act="b13Chk" data-k="q" data-v="${i}" ${Q.includes(i) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b13Mock">Probe-Interview mit Odi</button></div></section>`;
}
/* ---------- 10 Erfolgs-Log ---------- */
function b13Wins() { if (!Array.isArray(S.wins)) S.wins = []; return S.wins; }
function winsCard() {
  const W = b13Wins(), t = H.today(), wk = bxWeekKey(t), thisWk = W.filter(w => w.d >= wk), fri = new Date().getDay() >= 5 || new Date().getDay() === 0;
  return `<section class="card b13-wins"><h2>Erfolgs-Log<small>${W.length} gesamt · ${thisWk.length} diese Woche</small></h2>
    ${fri && !thisWk.length ? '<div class="hint warn">Wochenende: Was hast du diese Woche geschafft? Ein Satz reicht – das wird später dein Material für Gespräche und Beurteilungen.</div>' : ''}
    ${W.slice(-3).reverse().map(w => `<div class="b6-dec-it">${esc(w.text)}<small>${H.fd(w.d)}</small></div>`).join('')}
    <div class="askbar"><input id="b13W" placeholder="Erfolg in einem Satz (mit Zahl, wenn möglich)"><button class="btn ghost" data-act="b13WinAdd">+</button></div>
    ${W.length >= 3 ? '<div class="btns"><button class="btn ghost" data-act="b13WinStar">Zu STAR-Geschichte ausbauen</button></div>' : ''}</section>`;
}
function winsNudgeCard() { const d = new Date().getDay(); if (!(d === 5 || d === 6) || new Date().getHours() < 14) return ''; const wk = bxWeekKey(H.today()); if (b13Wins().some(w => w.d >= wk)) return ''; return `<section class="card wide b13-nudge"><h2>Was hast du diese Woche geschafft?</h2><div class="askbar"><input id="b13W2" placeholder="Ein Satz"><button class="btn ghost" data-act="b13WinAdd" data-v="2">+</button></div></section>`; }

BOOST_TOOLS.push({ name: 'add_win', description: 'Einen beruflichen Erfolg ins Erfolgs-Log schreiben (ein Satz, ohne interne Zahlen des Arbeitgebers).', input_schema: { type: 'object', additionalProperties: false, required: ['text'], properties: { text: { type: 'string' }, date: { type: 'string' } } } });
function b13Tool(name, x) { if (name !== 'add_win') return null; const s = String(x.text || '').trim().slice(0, 300); if (!s) return { label: '⚠︎ Erfolg: Text fehlt', result: 'leer' }; b13Wins().push({ id: uid(), d: /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') ? x.date : H.today(), text: s }); return { label: '🏆 Erfolg notiert', result: 'ok' }; }
function b13Act(act, b) {
  const id = b && b.dataset.id, B = S.lists.b || [], it = id ? B.find(x => x.id === id) : null;
  switch (act) {
    case 'b13Cover': { if (!it) return true; const st = (S.lists.st || []).slice(0, 3).map(x => x.n + (x.t ? ': ' + x.t.slice(0, 160) : '')).join('\n- ');
      b13Chat('Schreibe einen Entwurf für mein Anschreiben (max. 1 Seite, kein Floskel-Deutsch). Stelle: „' + it.n + '“' + (it.t ? ' – ' + it.t : '') + '.\nMeine stärksten Geschichten:\n- ' + (st || 'noch keine') + '\nLebenslauf: ' + (S.settings.cvUrl || 'im Hub') + '\nLege ihn nur als Gmail-Entwurf an, wenn ich es sage.'); return true; }
    case 'b13Deb': if (it) openDlg(`<h3>Nachbereitung: ${esc(it.n)}</h3><label class="f">Was lief gut?<textarea name="a" rows="2"></textarea></label><label class="f">Was war schwierig / welche Frage?<textarea name="b" rows="2"></textarea></label><label class="f">Nächster Schritt laut Gespräch<input name="c"></label><label class="f">Bauchgefühl 1–5<input name="g" type="number" min="1" max="5"></label>` + dlgBtns(), (_, f) => { it.deb = { at: H.today(), good: f.a.value.slice(0, 500), hard: f.b.value.slice(0, 500), next: f.c.value.slice(0, 200), gut: +f.g.value || null }; it.wasTalk = 1; save('Nachbereitung gespeichert'); }); return true;
    case 'b13Thanks': if (it) b13Chat('Schreibe eine kurze Dankes-Mail (4–5 Sätze) nach meinem Gespräch zu „' + it.n + '“. Greife einen Punkt aus dem Gespräch auf, den ich dir gleich nenne. Lege sie als Gmail-Entwurf an – ich sende selbst.'); return true;
    case 'b13Sc': { const K = b13Career(), o = b.dataset.o, c = b.dataset.c; K.sc[o] = K.sc[o] || {}; K.sc[o][c] = ((K.sc[o][c] || 0) % 5) + 1; save(); return true; }
    case 'b13CarAsk': { const K = b13Career(), R = b13Rank(); b13Chat('Hilf mir bei meiner Karriere-Entscheidung bis ' + H.fd(K.by) + '. Meine Bewertung (gewichtet): ' + R.map(r => r.o + ' ' + r.v.toFixed(1)).join(' · ') + '. Kriterien: ' + K.crit.map(c => c.n + ' (' + c.w + ')').join(', ') + '. Stell mir 3 kritische Fragen, die mein Ergebnis kippen könnten, und nenne einen kleinen Test pro Option, den ich vor März machen kann. Beachte: Nebentätigkeit ist noch nicht genehmigt.'); return true; }
    case 'b13SalRole': b13Chat('Lass uns eine Gehaltsverhandlung üben. Du bist die Personalleitung eines Energieunternehmens, eher zurückhaltend. Ich nenne zuerst meinen Anker. Stell nach jeder meiner Antworten eine Rückfrage oder einen Einwand, und gib mir am Ende 3 konkrete Verbesserungen.'); return true;
    case 'b13Mock': { const L = B.filter(x => x.s === 2 || x.s === 1).map(x => x.n); b13Chat('Führe ein Probe-Interview mit mir' + (L.length ? ' für „' + L[0] + '“' : '') + '. Eine Frage nach der anderen, warte auf meine Antwort, gib kurzes Feedback (STAR-Struktur, Länge, Konkretheit). Nach 6 Fragen: Gesamtnote und die 2 wichtigsten Tipps.'); return true; }
    case 'b13Chk': { const C0 = b13Chk(), k = b.dataset.k, i = +b.dataset.v; C0[k] = C0[k].includes(i) ? C0[k].filter(x => x !== i) : C0[k].concat(i); save(); return true; }
    case 'b13WinAdd': { const inp = $(b.dataset.v === '2' ? 'b13W2' : 'b13W'), s = ((inp && inp.value) || '').trim(); if (s) { b13Tool('add_win', { text: s }); save('🏆 Notiert'); } return true; }
    case 'b13WinStar': b13Chat('Hier sind meine letzten Erfolge:\n' + b13Wins().slice(-8).map(w => '- ' + H.fd(w.d) + ': ' + w.text).join('\n') + '\nWähle den stärksten und baue ihn mit mir zu einer STAR-Geschichte aus (frag nach fehlenden Details). Speichere sie danach mit add_entry in Liste st als Entwurf.'); return true;
  }
  return false;
}
document.addEventListener('keydown', e => { if (e.target && (e.target.id === 'b13W' || e.target.id === 'b13W2') && e.key === 'Enter') { e.preventDefault(); const bt = document.querySelector('[data-act=b13WinAdd]' + (e.target.id === 'b13W2' ? '[data-v="2"]' : ':not([data-v])')); if (bt) bt.click(); } });
HUB_CARDS.work = (HUB_CARDS.work || []).concat([debriefCard, careerCard, coverCard, statsCard13, salaryPrepCard, qbankCard, winsCard, docsCard13, linkedinCard]);
HUB_CARDS.today.push(debriefCard, winsNudgeCard);
HUB_ACTS.push(b13Act); HUB_TOOLS.push(b13Tool);
B3_CARDS.push(['coverCard', 'Anschreiben'], ['debriefCard', 'Gespräch nachbereiten'], ['statsCard13', 'Bewerbungs-Statistik'], ['careerCard', 'Karriere-Entscheidung'], ['salaryPrepCard', 'Gehaltsverhandlung'], ['linkedinCard', 'LinkedIn-Checkliste'], ['docsCard13', 'Bewerbungsunterlagen'], ['qbankCard', 'Interview-Fragen'], ['winsCard', 'Erfolgs-Log'], ['winsNudgeCard', 'Erfolg der Woche']);
