/* Lebenshub – Ausbaustufe 16: Gründung 2 – Disziplin statt Aktionismus.
   Rahmen bleibt: Nebentätigkeit nicht genehmigt (nur sondieren), 4 Std./Woche, keine Konkurrenz zum Arbeitgeber.
   1 Hypothesen-Board · 2 Gesprächsleitfaden (ohne Verkaufen) · 3 ICE-Bewertung der Ideen · 4 Konfliktfrei-Check je Idee · 5 Lean Canvas
   6 Pitch in 60 Sekunden · 7 Abbruch-Kriterien mit Stichtag · 8 Risiko-Register · 9 Monats-Retro · 10 Hypothesen im Wochenbericht
   Daten: S.hyp = [{id,n,kind,st,ev}], it.ice = {i,c,e}, it.cc = [i], S.canvas = {feld: text}, S.pitch = {text, n}, S.kill = [{id,n,by,done}], S.risk = [{id,n,p,i}], S.retro = {<JJJJ-MM>: {a,b,c}} */
'use strict';
function b16Chat(t) { TAB = 'chat'; render(); setTimeout(() => { const c = $('chatIn'); if (c) { c.value = t; c.focus(); } }, 50); }
/* ---------- 1 Hypothesen ---------- */
const B16_KIND = ['Problem', 'Kunde', 'Lösung', 'Zahlungsbereitschaft', 'Kanal'], B16_ST = ['ungetestet', 'bestätigt', 'widerlegt'];
function b16Hyp() { if (!Array.isArray(S.hyp)) S.hyp = [{ id: uid(), n: 'Mittelständische Betriebe zahlen unnötig hohe Leistungspreise, weil Lastspitzen niemand auswertet.', kind: 'Problem', st: 0, ev: '' }, { id: uid(), n: 'Energieverantwortliche nehmen sich 30 Min. für ein Gespräch über ihren Lastgang.', kind: 'Kunde', st: 0, ev: '' }]; return S.hyp; }
function hypCard() {
  const L = b16Hyp(), c = [0, 0, 0]; L.forEach(h => c[h.st]++);
  return `<section class="card wide b16-hyp"><h2>Annahmen<small>✓ ${c[1]} · ✗ ${c[2]} · ? ${c[0]}</small></h2><div class="hint">Jede Annahme braucht einen Beleg aus einem echten Gespräch – nicht aus dem Bauch.</div>
    ${L.map(h => `<div class="row b16-st${h.st}"><div class="t">${esc(h.n)}<small>${esc(h.kind)}${h.ev ? ' · Beleg: ' + esc(h.ev.slice(0, 90)) : ''}</small></div><button class="chip" data-act="b16HSt" data-id="${h.id}">${['?', '✓', '✗'][h.st]} ${B16_ST[h.st]}</button></div>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b16HAdd">+ Annahme</button></div></section>`;
}
/* ---------- 2 Leitfaden ---------- */
const B16_GUIDE = ['Erzählen Sie, wie Sie heute mit Ihren Energiekosten umgehen.', 'Wann haben Sie sich zuletzt über die Stromrechnung geärgert? Was war da?', 'Wer kümmert sich bei Ihnen darum – und wie viel Zeit kostet das?', 'Was haben Sie schon versucht? Was hat es gekostet?', 'Wenn das Problem morgen weg wäre – was würde sich ändern?', 'Wen sollte ich noch fragen?'];
function guideCard() {
  return `<section class="card b16-guide"><h2>Gesprächsleitfaden<small>zuhören, nicht verkaufen</small></h2><ol class="b16-ol">${B16_GUIDE.map(q => `<li>${esc(q)}</li>`).join('')}</ol>
    <div class="hint">Regeln: Über ihre Vergangenheit fragen, nicht über deine Idee. Keine Preise, kein Angebot (Nebentätigkeit nicht genehmigt). Nach dem Gespräch: Beleg an eine Annahme hängen.</div></section>`;
}
/* ---------- 3+4 Ideen: ICE + Konfliktfrei ---------- */
const B16_CC = ['Nicht im Geschäftsfeld meines Arbeitgebers', 'Ohne Arbeitszeit und Arbeitsmittel', 'Ohne interne Informationen', 'Nebentätigkeit angezeigt/genehmigt'];
function b16Ice(it) { const x = it.ice || {}; return x.i && x.c && x.e ? Math.round((x.i * x.c * x.e) ** (1 / 3) * 10) / 10 : null; }
function ideasCard() {
  const U = (S.lists.u || []).filter(it => it.s !== 2); if (!U.length) return '';
  const L = U.slice().sort((a, b) => (b16Ice(b) || 0) - (b16Ice(a) || 0));
  return `<section class="card wide b16-ideas"><h2>Ideen bewerten<small>Wirkung · Zuversicht · Aufwand (leicht = hoch)</small></h2>${L.map(it => { const x = it.ice || {}, cc = it.cc || [], ok = cc.length >= 3; return `<div class="b16-idea"><div class="t"><b>${esc(it.n)}</b> ${b16Ice(it) != null ? `<span class="chip on">ICE ${b16Ice(it)}</span>` : ''} <span class="chip ${ok ? 'on' : 'd'}" title="${cc.length}/4 Konflikt-Kriterien erfüllt">${ok ? '🟢 konfliktfrei' : '⚠︎ ' + cc.length + '/4'}</span></div>
      <div class="b3-toggles">${[['i', 'Wirkung'], ['c', 'Zuversicht'], ['e', 'Leichtigkeit']].map(([k, l]) => `<button class="chip" data-act="b16Ice" data-id="${it.id}" data-k="${k}">${l} ${x[k] || '·'}</button>`).join('')}<button class="chip d" data-act="b16CC" data-id="${it.id}">Konflikt-Check</button></div></div>`; }).join('')}</section>`;
}
/* ---------- 5 Lean Canvas ---------- */
const B16_CANVAS = [['problem', 'Problem (Top 3)'], ['kunde', 'Kundensegment'], ['wert', 'Wertversprechen (1 Satz)'], ['loesung', 'Lösung (Top 3 Funktionen)'], ['kanal', 'Kanäle'], ['einnahmen', 'Einnahmen'], ['kosten', 'Kosten'], ['kennzahl', 'Schlüsselkennzahl'], ['vorteil', 'Unfairer Vorteil']];
function b16Canvas() { S.canvas = S.canvas || {}; return S.canvas; }
function canvasCard() {
  const C0 = b16Canvas(), n = B16_CANVAS.filter(([k]) => (C0[k] || '').trim()).length;
  return `<section class="card wide b16-canvas"><h2>Lean Canvas<small>${n} von 9 Feldern</small></h2><div class="b16-grid">${B16_CANVAS.map(([k, l]) => `<button class="b16-cell ${C0[k] ? 'on' : ''}" data-act="b16Cv" data-v="${k}"><b>${l}</b><span>${esc((C0[k] || '–').slice(0, 90))}</span></button>`).join('')}</div>
    <div class="btns"><button class="btn ghost" data-act="b16CvMd">Als Markdown</button><button class="btn ghost" data-act="b16CvAsk">Odi: Schwachstellen?</button></div></section>`;
}
function b16CanvasMd() { const C0 = b16Canvas(); return '# Lean Canvas (' + H.fd(H.today()) + ')\n\n' + B16_CANVAS.map(([k, l]) => '## ' + l + '\n' + (C0[k] || '–')).join('\n\n'); }
/* ---------- 6 Pitch ---------- */
function pitchCard() {
  const P = S.pitch = S.pitch || { text: '', n: 0 }, w = P.text.trim() ? P.text.trim().split(/\s+/).length : 0;
  return `<section class="card b16-pitch"><h2>Pitch in 60 Sekunden<small>${w} Wörter · ${P.n}× geübt</small></h2><textarea id="b16P" rows="4" placeholder="Für [Kunde], die [Problem] haben, ist [Lösung] … anders als … weil …">${esc(P.text)}</textarea>
    <div class="hint">${w > 160 ? 'Zu lang – 60 Sekunden sind etwa 130–150 Wörter.' : w ? 'Laut sprechen, mit Uhr.' : ''}</div>
    <div class="btns"><button class="btn ghost" data-act="b16PSave">Speichern</button><button class="btn ghost" data-act="b16PRun">Geübt +1</button><button class="btn ghost" data-act="b16PAsk">Odi-Feedback</button></div></section>`;
}
/* ---------- 7 Abbruch-Kriterien + 8 Risiken ---------- */
function b16Kill() { if (!Array.isArray(S.kill)) S.kill = [{ id: uid(), n: 'Bis Gate 1 (Juni 2027): 1 Partner + 3 Betriebe mit echtem Interesse – sonst Idee zurückstellen', by: '2027-06-30', done: false }]; return S.kill; }
function killCard() {
  const K = b16Kill(), t = H.today();
  return `<section class="card b16-kill"><h2>Abbruch-Kriterien<small>vorher festlegen, später ehrlich sein</small></h2>${K.map(k => `<div class="row ${k.done ? 'done' : ''}"><div class="t">${esc(k.n)}<small>${H.fd(k.by)}${!k.done && k.by < t ? ' · Stichtag vorbei – entscheiden!' : ' · noch ' + bxDays(t, k.by) + ' Tage'}</small></div><button class="chip" data-act="b16KDone" data-id="${k.id}">${k.done ? '✓' : 'erfüllt?'}</button></div>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b16KAdd">+ Kriterium</button></div></section>`;
}
function b16Risk() { if (!Array.isArray(S.risk)) S.risk = [{ id: uid(), n: 'Nebentätigkeit wird nicht genehmigt', p: 2, i: 3 }, { id: uid(), n: 'Zu wenig Zeit neben Job und IPMA', p: 3, i: 2 }, { id: uid(), n: 'Kein technischer Partner', p: 2, i: 3 }]; return S.risk; }
function riskRegCard() {
  const R = b16Risk().slice().sort((a, b) => b.p * b.i - a.p * a.i);
  return `<section class="card b16-risk"><h2>Risiko-Register<small>Wahrscheinlichkeit × Wirkung</small></h2>${R.map(r => `<div class="row"><div class="t">${esc(r.n)}</div><button class="chip" data-act="b16RP" data-id="${r.id}">W ${r.p}</button><button class="chip" data-act="b16RI" data-id="${r.id}">A ${r.i}</button><span class="chip ${r.p * r.i >= 6 ? 'due' : 'd'}">${r.p * r.i}</span></div>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b16RAdd">+ Risiko</button></div></section>`;
}
/* ---------- 9 Monats-Retro ---------- */
function retroCard() {
  const day = +H.today().slice(8, 10); if (day > 7) return '';
  const d = new Date(H.today() + 'T12:00:00'); d.setDate(0); const pm = d.toISOString().slice(0, 7), R = (S.retro = S.retro || {})[pm];
  if (R) return '';
  return `<section class="card b16-retro"><h2>Gründungs-Retro ${pm}</h2><div class="hint">3 Fragen, 5 Minuten.</div><div class="btns"><button class="btn ghost" data-act="b16Retro" data-v="${pm}">Retro ausfüllen</button></div></section>`;
}
/* ---------- 10 Wochenbericht ---------- */
if (typeof b2WeekText === 'function') { const o = b2WeekText; b2WeekText = function () { const s = o(), H0 = (S.hyp || []), c = H0.filter(h => h.st > 0).length; return H0.length ? s.replace('\nÜberfällig:', '\nAnnahmen geprüft: ' + c + '/' + H0.length + '\nÜberfällig:') : s; }; }

function b16Act(act, b) {
  const id = b && b.dataset.id, v = b && b.dataset.v;
  const it = id ? (S.lists.u || []).find(x => x.id === id) : null;
  switch (act) {
    case 'b16HSt': { const h = b16Hyp().find(x => x.id === id); if (!h) return true; const nx = (h.st + 1) % 3; if (nx > 0) askText('Beleg (Gespräch, Datum, Zitat)', h.ev || '').then(x => { h.st = nx; h.ev = (x || h.ev || '').slice(0, 300); save(); }); else { h.st = 0; save(); } return true; }
    case 'b16HAdd': openDlg(`<h3>Neue Annahme</h3><label class="f">Annahme (testbar formuliert)<textarea name="n" rows="2"></textarea></label><label class="f">Art<select name="k">${B16_KIND.map(k => `<option>${k}</option>`).join('')}</select></label>` + dlgBtns(), (_, f) => { if (f.n.value.trim()) { b16Hyp().push({ id: uid(), n: f.n.value.trim().slice(0, 300), kind: f.k.value, st: 0, ev: '' }); save('Annahme angelegt'); } }); return true;
    case 'b16Ice': if (it) { it.ice = it.ice || {}; const k = b.dataset.k; it.ice[k] = ((it.ice[k] || 0) % 10) + 1; save(); } return true;
    case 'b16CC': if (it) openDlg(`<h3>Konflikt-Check: ${esc(it.n)}</h3>${B16_CC.map((x, i) => `<label class="b8-chk"><input type="checkbox" name="c${i}" ${(it.cc || []).includes(i) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}<div class="hint">Erst wenn alle Punkte stimmen, darf aus Sondieren mehr werden.</div>` + dlgBtns(), (_, f) => { it.cc = B16_CC.map((_, i) => f['c' + i].checked ? i : -1).filter(i => i >= 0); save(it.cc.length === 4 ? 'Konfliktfrei' : it.cc.length + '/4 erfüllt'); }); return true;
    case 'b16Cv': { const lab = (B16_CANVAS.find(x => x[0] === v) || [])[1]; openDlg(`<h3>${esc(lab)}</h3><textarea name="t" rows="5">${esc(b16Canvas()[v] || '')}</textarea>` + dlgBtns(), (_, f) => { b16Canvas()[v] = f.t.value.slice(0, 600); save(); }); return true; }
    case 'b16CvMd': { const md = b16CanvasMd(); if (ART.downloads) artDownload('lean-canvas-' + H.today() + '.md', 'text/markdown', md); else download('lean-canvas.md', 'text/markdown', md); return true; }
    case 'b16CvAsk': b16Chat('Prüfe mein Lean Canvas kritisch wie ein erfahrener Business Angel. Nenne die 3 schwächsten Felder und je eine Frage, die ich in meinen nächsten Discovery-Gesprächen klären sollte. Keine Preise oder Angebote vorschlagen – ich darf noch nicht verkaufen.\n\n' + b16CanvasMd()); return true;
    case 'b16PSave': { const tx = $('b16P'); S.pitch = S.pitch || { text: '', n: 0 }; S.pitch.text = ((tx && tx.value) || '').slice(0, 1500); save('Pitch gespeichert'); return true; }
    case 'b16PRun': S.pitch = S.pitch || { text: '', n: 0 }; S.pitch.n++; save('Geübt: ' + S.pitch.n + '×'); return true;
    case 'b16PAsk': b16Chat('Gib mir Feedback zu meinem 60-Sekunden-Pitch: Klarheit, Problem zuerst?, konkrete Zielgruppe?, ein Beleg? Schlage eine gestraffte Fassung (max. 130 Wörter) vor.\n\n' + ((S.pitch && S.pitch.text) || '')); return true;
    case 'b16KDone': { const k = b16Kill().find(x => x.id === id); if (k) { k.done = !k.done; save(); } return true; }
    case 'b16KAdd': openDlg(`<h3>Abbruch-Kriterium</h3><label class="f">Was muss bis wann erreicht sein – sonst stoppe ich?<textarea name="n" rows="2"></textarea></label><label class="f">Stichtag<input type="date" name="d"></label>` + dlgBtns(), (_, f) => { if (f.n.value.trim() && /^\d{4}-/.test(f.d.value)) { b16Kill().push({ id: uid(), n: f.n.value.trim().slice(0, 300), by: f.d.value, done: false }); save(); } }); return true;
    case 'b16RP': case 'b16RI': { const r = b16Risk().find(x => x.id === id); if (r) { const k = act === 'b16RP' ? 'p' : 'i'; r[k] = (r[k] % 3) + 1; save(); } return true; }
    case 'b16RAdd': askText('Risiko', '').then(x => { x = (x || '').trim(); if (x) { b16Risk().push({ id: uid(), n: x.slice(0, 200), p: 2, i: 2 }); save(); } }); return true;
    case 'b16Retro': openDlg(`<h3>Retro ${esc(v)}</h3><label class="f">Was hat mich weitergebracht?<textarea name="a" rows="2"></textarea></label><label class="f">Was war Zeitverschwendung?<textarea name="b" rows="2"></textarea></label><label class="f">Eine Sache für den nächsten Monat<input name="c"></label>` + dlgBtns(), (_, f) => { S.retro = S.retro || {}; S.retro[v] = { a: f.a.value.slice(0, 500), b: f.b.value.slice(0, 500), c: f.c.value.slice(0, 200) }; if (f.c.value.trim()) S.lists.n.push({ id: uid(), n: f.c.value.trim().slice(0, 120), t: 'aus der Gründungs-Retro', d: '', s: 0 }); save('Retro gespeichert'); }); return true;
  }
  return false;
}
HUB_CARDS.startup = (HUB_CARDS.startup || []).concat([retroCard, hypCard, killCard, ideasCard, guideCard, canvasCard, pitchCard, riskRegCard]);
HUB_ACTS.push(b16Act);
B3_CARDS.push(['hypCard', 'Annahmen'], ['guideCard', 'Gesprächsleitfaden'], ['ideasCard', 'Ideen bewerten (ICE)'], ['canvasCard', 'Lean Canvas'], ['pitchCard', 'Pitch'], ['killCard', 'Abbruch-Kriterien'], ['riskRegCard', 'Risiko-Register'], ['retroCard', 'Gründungs-Retro']);
