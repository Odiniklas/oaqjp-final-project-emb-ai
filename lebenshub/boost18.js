/* Lebenshub – Ausbaustufe 18: Leben & Alltag.
   1 Haushalt-Vorlagen (ein Tipp → Routinen) · 2 Menschen pflegen (privat, nur Rollen) · 3 Einkaufsliste · 4 Essensplan → Einkaufsliste
   5 Erlebnisliste · 6 Saison-Wartung (Reifen, Rauchmelder, Heizung …) · 7 Rücksendungen & Garantien · 8 Verliehen/Geliehen
   9 Wochenend-Vorschlag · 10 Odi-Werkzeuge add_shopping, contacted_person
   Daten: S.ppl = [{id,n,every,last}], S.shop = [{id,n,done}], S.meals7 = {0..6: text}, S.bucket = [{id,n,season,done}], S.seas = {key: Jahr},
          S.buys = [{id,n,d,ret,warr}], S.lent = [{id,n,who,dir,d}] */
'use strict';
/* ---------- 1 Haushalt-Vorlagen ---------- */
const B18_HOUSE = [['Bad putzen', 'weekly', 6], ['Staubsaugen', 'weekly', 6], ['Bettwäsche wechseln', 'weekly', 0, 2], ['Kühlschrank durchsehen', 'weekly', 4], ['Müll & Altpapier', 'weekly', 2], ['Pflanzen gießen', 'weekly', 3]];
function houseCard() {
  const have = new Set((S.routines || []).map(r => String(r.n || '').toLowerCase())), miss = B18_HOUSE.filter(h => !have.has(h[0].toLowerCase()));
  if (!miss.length || S.settings.houseDone) return '';
  return `<section class="card b18-house"><h2>Haushalt in Routinen<small>${miss.length} Vorlagen</small></h2><div class="hint">Ein Tipp legt sie als wöchentliche Routinen an – dann erinnert der Hub und du musst nicht dran denken.</div>
    <div class="b3-toggles">${miss.map(h => `<button class="chip" data-act="b18House" data-v="${esc(h[0])}">+ ${esc(h[0])}</button>`).join('')}</div><div class="btns"><button class="btn ghost" data-act="b18HouseAll">Alle anlegen</button><button class="btn ghost" data-act="b18HouseNo">Nicht nötig</button></div></section>`;
}
function b18AddRoutine(h) { S.routines.push({ id: uid(), n: h[0], note: 'Haushalt', freq: h[1], every: h[3] || 1, wd: h[2], md: 1, time: '', start: H.today(), last: '', hist: [] }); }
/* ---------- 2 Menschen ---------- */
function b18Ppl() { if (!Array.isArray(S.ppl)) S.ppl = []; return S.ppl; }
function b18Due() { const t = H.today(); return b18Ppl().map(p => ({ p, due: p.last ? H.add(p.last, p.every) : t })).filter(x => x.due <= t).sort((a, b) => a.due.localeCompare(b.due)); }
function pplCard() {
  const P = b18Ppl(), D = b18Due();
  return `<section class="card b18-ppl"><h2>Menschen pflegen<small>${D.length} melden sich gern mal wieder</small></h2><div class="hint">Privat, nur Rollen (z. B. „Bruder“, „Studienfreund Leipzig“).</div>
    ${P.map(p => { const due = p.last ? H.add(p.last, p.every) : ''; return `<div class="row"><div class="t">${esc(p.n)}<small>alle ${p.every} Tage${p.last ? ' · zuletzt ' + H.fd(p.last) : ''}${!due || due <= H.today() ? ' · jetzt dran' : ''}</small></div><button class="chip" data-act="b18Met" data-id="${p.id}">✓ Kontakt</button></div>`; }).join('')}
    <div class="btns"><button class="btn ghost" data-act="b18PplAdd">+ Person (Rolle)</button></div></section>`;
}
function pplTodayCard() { const D = b18Due(); if (!D.length) return ''; const x = D[0]; return `<section class="card b18-pt"><h2>Melde dich bei: ${esc(x.p.n)}</h2><div class="hint">Eine kurze Nachricht reicht.</div><div class="btns"><button class="btn ghost" data-act="b18Met" data-id="${x.p.id}">Erledigt</button></div></section>`; }
/* ---------- 3 Einkauf + 4 Essensplan ---------- */
function b18Shop() { if (!Array.isArray(S.shop)) S.shop = []; return S.shop; }
function shopCard() {
  const L = b18Shop(), open = L.filter(x => !x.done);
  return `<section class="card b18-shop"><h2>🛒 Einkaufsliste<small>${open.length} offen</small></h2>${L.map(x => `<label class="b8-chk ${x.done ? 'b18-done' : ''}"><input type="checkbox" data-act="b18ShopT" data-id="${x.id}" ${x.done ? 'checked' : ''}> ${esc(x.n)}</label>`).join('')}
    <div class="askbar"><input id="b18S" placeholder="z. B. Skyr, Haferflocken"><button class="btn ghost" data-act="b18ShopAdd">+</button></div>${L.some(x => x.done) ? '<div class="btns"><button class="btn ghost" data-act="b18ShopClr">Erledigte entfernen</button><button class="btn ghost" data-act="b18ShopCopy">Liste kopieren</button></div>' : ''}</section>`;
}
const B18_WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
function mealPlanCard() {
  const M = S.meals7 = S.meals7 || {}, n = Object.values(M).filter(Boolean).length;
  return `<section class="card b18-meals"><h2>Essensplan<small>${n}/7 Abende</small></h2>${B18_WD.map((d, i) => `<div class="kv"><span>${d}</span><button class="linkbtn" data-act="b18Meal" data-v="${i}">${esc(M[i] || '– festlegen')}</button></div>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b18MealAsk">Odi: eiweißreiche Woche + Einkaufsliste</button></div></section>`;
}
/* ---------- 5 Erlebnisse + 9 Wochenende ---------- */
function b18Bucket() { if (!Array.isArray(S.bucket)) S.bucket = []; return S.bucket; }
function b18Season() { const m = new Date().getMonth(); return m >= 2 && m <= 4 ? 'Frühling' : m >= 5 && m <= 7 ? 'Sommer' : m >= 8 && m <= 10 ? 'Herbst' : 'Winter'; }
function bucketCard() {
  const B = b18Bucket(), open = B.filter(x => !x.done), done = B.length - open.length;
  return `<section class="card b18-bucket"><h2>Erlebnisliste<small>${done} erlebt · ${open.length} offen</small></h2>${open.slice(0, 8).map(x => `<div class="row"><div class="t">${esc(x.n)}<small>${esc(x.season || 'jederzeit')}</small></div><button class="chip" data-act="b18BDone" data-id="${x.id}">✓</button></div>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b18BAdd">+ Erlebnis</button></div></section>`;
}
function weekendCard() {
  const d = new Date().getDay(), hr = new Date().getHours(); if (!((d === 5 && hr >= 14) || d === 6 || (d === 0 && hr < 14))) return '';
  const s = b18Season(), B = b18Bucket().filter(x => !x.done && (!x.season || x.season === 'jederzeit' || x.season === s)), seed = parseInt(bxWeekKey(H.today()).replace(/-/g, ''), 10);
  const exp = B.length ? B[seed % B.length] : null, per = b18Due()[0], hh = (S.routines || []).find(r => r.note === 'Haushalt' && H.state(r, H.today()).due);
  if (!exp && !per && !hh) return '';
  return `<section class="card wide b18-we"><h2>Wochenende<small>${s}</small></h2>${exp ? `<div class="kv"><span>Erleben</span><span>${esc(exp.n)}</span></div>` : ''}${per ? `<div class="kv"><span>Melden</span><span>${esc(per.p.n)}</span></div>` : ''}${hh ? `<div class="kv"><span>Erledigen</span><span>${esc(hh.n)}</span></div>` : ''}<div class="hint">Eins von jedem – der Rest ist Erholung.</div></section>`;
}
/* ---------- 6 Saison-Wartung ---------- */
const B18_SEAS = [['reifenW', 'Winterreifen aufziehen (O bis O)', [9, 10]], ['reifenS', 'Sommerreifen aufziehen', [2, 3]], ['rauch', 'Rauchmelder testen', [0]], ['heiz', 'Heizkörper entlüften', [8, 9]], ['rad', 'Fahrrad-Check (Licht, Bremsen, Kette)', [2, 3]], ['frost', 'Außenwasserhahn entleeren', [10]], ['erste', 'Verbandkasten/Apotheke prüfen', [5]]];
function b18SeasDue() { const m = new Date().getMonth(), y = new Date().getFullYear(), S0 = S.seas = S.seas || {}; return B18_SEAS.filter(([k, , ms]) => ms.includes(m) && S0[k] !== y); }
function seasonCard() {
  const L = b18SeasDue(); if (!L.length) return '';
  return `<section class="card b18-seas"><h2>Jetzt dran<small>Saison</small></h2>${L.map(([k, n]) => `<div class="row"><div class="t">${esc(n)}</div><button class="chip" data-act="b18Seas" data-v="${k}">✓ erledigt</button></div>`).join('')}</section>`;
}
/* ---------- 7 Rücksendungen & Garantien ---------- */
function b18Buys() { if (!Array.isArray(S.buys)) S.buys = []; return S.buys; }
function buysCard() {
  const t = H.today(), B = b18Buys(), soon = B.filter(b => (b.ret && b.ret >= t && bxDays(t, b.ret) <= 5));
  return `<section class="card b18-buys"><h2>Käufe & Fristen<small>${soon.length ? soon.length + ' Rückgabe bald' : B.length + ' erfasst'}</small></h2>${B.slice(-6).reverse().map(b => `<div class="row"><div class="t">${esc(b.n)}<small>${b.ret && b.ret >= t ? 'Rückgabe bis ' + H.fd(b.ret) + ' · ' : ''}Garantie bis ${H.fd(b.warr)}</small></div><button class="chip" data-act="b18BuyDel" data-id="${b.id}">✕</button></div>`).join('')}
    <div class="btns"><button class="btn ghost" data-act="b18BuyAdd">+ Kauf</button></div><div class="hint">Beleg als Foto im Wissen ablegen – dann findest du ihn im Garantiefall.</div></section>`;
}
function returnTodayCard() { const t = H.today(), L = b18Buys().filter(b => b.ret && b.ret >= t && bxDays(t, b.ret) <= 3); if (!L.length) return ''; return `<section class="card b18-rt"><h2>Rücksendung bald fällig</h2><div class="hint">${L.map(b => esc(b.n) + ' bis ' + H.fd(b.ret)).join(' · ')}</div></section>`; }
/* ---------- 8 Verliehen ---------- */
function b18Lent() { if (!Array.isArray(S.lent)) S.lent = []; return S.lent; }
function lentCard() {
  const L = b18Lent(); if (!L.length && !S.settings.lentShow) return `<section class="card b18-lent"><h2>Verliehen & geliehen</h2><div class="btns"><button class="btn ghost" data-act="b18LentAdd">+ Eintrag</button></div></section>`;
  return `<section class="card b18-lent"><h2>Verliehen & geliehen<small>${L.length}</small></h2>${L.map(x => `<div class="row"><div class="t">${esc(x.n)}<small>${x.dir === 'out' ? 'verliehen an' : 'geliehen von'} ${esc(x.who)} · seit ${H.fd(x.d)}</small></div><button class="chip" data-act="b18LentDel" data-id="${x.id}">zurück ✓</button></div>`).join('')}<div class="btns"><button class="btn ghost" data-act="b18LentAdd">+ Eintrag</button></div></section>`;
}
/* ---------- 10 Werkzeuge ---------- */
BOOST_TOOLS.push({ name: 'add_shopping', description: 'Artikel auf die Einkaufsliste setzen (mehrere mit Komma).', input_schema: { type: 'object', additionalProperties: false, required: ['items'], properties: { items: { type: 'string' } } } },
  { name: 'contacted_person', description: 'Privaten Kontakt als „gerade gemeldet“ markieren (Rolle, z. B. „Bruder“); legt die Rolle an, wenn sie fehlt.', input_schema: { type: 'object', additionalProperties: false, required: ['role'], properties: { role: { type: 'string' }, every_days: { type: 'number' } } } });
function b18Tool(name, x) {
  if (name === 'add_shopping') { const L = String(x.items || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, 30); L.forEach(n => b18Shop().push({ id: uid(), n: n.slice(0, 60), done: false })); return { label: '🛒 ' + L.length + ' auf die Einkaufsliste', result: L.length + ' hinzugefügt' }; }
  if (name === 'contacted_person') { const r = String(x.role || '').trim().slice(0, 60); if (!r) return { label: '⚠︎ Rolle fehlt', result: 'leer' }; let p = b18Ppl().find(q => q.n.toLowerCase() === r.toLowerCase()); if (!p) { p = { id: uid(), n: r, every: +x.every_days || 21, last: '' }; b18Ppl().push(p); } p.last = H.today(); return { label: '💬 Kontakt mit ' + r + ' notiert', result: 'ok' }; }
  return null;
}
function b18Act(act, b) {
  const id = b && b.dataset.id, v = b && b.dataset.v, t = H.today();
  switch (act) {
    case 'b18House': { const h = B18_HOUSE.find(x => x[0] === v); if (h) { b18AddRoutine(h); save(h[0] + ' als Routine angelegt'); } return true; }
    case 'b18HouseAll': { const have = new Set(S.routines.map(r => String(r.n || '').toLowerCase())); let n = 0; B18_HOUSE.forEach(h => { if (!have.has(h[0].toLowerCase())) { b18AddRoutine(h); n++; } }); save(n + ' Routinen angelegt'); return true; }
    case 'b18HouseNo': S.settings.houseDone = 1; save(); return true;
    case 'b18Met': { const p = b18Ppl().find(x => x.id === id); if (p) { p.last = t; save('Schön! Notiert.'); } return true; }
    case 'b18PplAdd': openDlg(`<h3>Person (nur Rolle)</h3><label class="f">Rolle<input name="n" placeholder="z. B. Bruder"></label><label class="f">Melden alle … Tage<input name="e" type="number" value="21" min="1" max="365"></label>` + dlgBtns(), (_, f) => { if (f.n.value.trim()) { b18Ppl().push({ id: uid(), n: f.n.value.trim().slice(0, 60), every: +f.e.value || 21, last: '' }); save(); } }); return true;
    case 'b18ShopT': { const x = b18Shop().find(y => y.id === id); if (x) { x.done = !x.done; save(); } return true; }
    case 'b18ShopAdd': { const i = $('b18S'), s = ((i && i.value) || '').trim(); if (s) { b18Tool('add_shopping', { items: s }); save(); setTimeout(() => { const j = $('b18S'); if (j) j.focus(); }, 30); } return true; }
    case 'b18ShopClr': S.shop = b18Shop().filter(x => !x.done); save(); return true;
    case 'b18ShopCopy': { const s = b18Shop().filter(x => !x.done).map(x => '• ' + x.n).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(() => toast('Kopiert'), () => toast('Kopieren nicht möglich')); return true; }
    case 'b18Meal': askText(B18_WD[+v] + ': Abendessen', (S.meals7 || {})[v] || '').then(x => { if (x != null) { S.meals7 = S.meals7 || {}; S.meals7[v] = x.trim().slice(0, 80); save(); } }); return true;
    case 'b18MealAsk': TAB = 'chat'; render(); setTimeout(() => { const c = $('chatIn'); if (c) { c.value = 'Plane mir 7 einfache, eiweißreiche Abendessen (je ≥ 35 g Eiweiß, ≤ 30 Min.) für meine Ziele (72 kg bis 26.01.). Schreib danach die Zutaten mit add_shopping auf meine Einkaufsliste.'; c.focus(); } }, 50); return true;
    case 'b18BDone': { const x = b18Bucket().find(y => y.id === id); if (x) { x.done = t; save('🎉 Erlebt!'); } return true; }
    case 'b18BAdd': openDlg(`<h3>Erlebnis</h3><label class="f">Was?<input name="n" placeholder="z. B. Sonnenaufgang am See"></label><label class="f">Jahreszeit<select name="s"><option>jederzeit</option><option>Frühling</option><option>Sommer</option><option>Herbst</option><option>Winter</option></select></label>` + dlgBtns(), (_, f) => { if (f.n.value.trim()) { b18Bucket().push({ id: uid(), n: f.n.value.trim().slice(0, 120), season: f.s.value, done: '' }); save(); } }); return true;
    case 'b18Seas': S.seas = S.seas || {}; S.seas[v] = new Date().getFullYear(); save('Erledigt'); return true;
    case 'b18BuyAdd': openDlg(`<h3>Kauf</h3><label class="f">Was?<input name="n"></label><label class="f">Kaufdatum<input name="d" type="date" value="${t}"></label><label class="f">Rückgabe möglich (Tage)<input name="r" type="number" value="14" min="0" max="100"></label><label class="f">Garantie (Monate)<input name="w" type="number" value="24" min="0" max="120"></label>` + dlgBtns(), (_, f) => { const d = f.d.value || t; if (f.n.value.trim()) { const w = new Date(d + 'T12:00:00'); w.setMonth(w.getMonth() + (+f.w.value || 24)); b18Buys().push({ id: uid(), n: f.n.value.trim().slice(0, 80), d, ret: +f.r.value ? H.add(d, +f.r.value) : '', warr: w.toISOString().slice(0, 10) }); save(); } }); return true;
    case 'b18BuyDel': S.buys = b18Buys().filter(x => x.id !== id); save(); return true;
    case 'b18LentAdd': openDlg(`<h3>Verliehen / geliehen</h3><label class="f">Was?<input name="n"></label><label class="f">Richtung<select name="r"><option value="out">verliehen an</option><option value="in">geliehen von</option></select></label><label class="f">Wer (Rolle)<input name="w"></label>` + dlgBtns(), (_, f) => { if (f.n.value.trim()) { b18Lent().push({ id: uid(), n: f.n.value.trim().slice(0, 80), dir: f.r.value, who: f.w.value.trim().slice(0, 40), d: t }); save(); } }); return true;
    case 'b18LentDel': S.lent = b18Lent().filter(x => x.id !== id); save('Zurück – erledigt'); return true;
  }
  return false;
}
document.addEventListener('keydown', e => { if (e.target && e.target.id === 'b18S' && e.key === 'Enter') { e.preventDefault(); const bt = document.querySelector('[data-act=b18ShopAdd]'); if (bt) bt.click(); } });
HUB_CARDS.life = (HUB_CARDS.life || []).concat([shopCard, pplCard, mealPlanCard, seasonCard, buysCard, bucketCard, lentCard, houseCard]);
HUB_CARDS.today.push(pplTodayCard, returnTodayCard, seasonCard, weekendCard);
HUB_ACTS.push(b18Act); HUB_TOOLS.push(b18Tool);
B3_CARDS.push(['houseCard', 'Haushalt-Vorlagen'], ['pplCard', 'Menschen pflegen'], ['pplTodayCard', 'Melde dich bei'], ['shopCard', 'Einkaufsliste'], ['mealPlanCard', 'Essensplan'], ['bucketCard', 'Erlebnisliste'], ['weekendCard', 'Wochenende'], ['seasonCard', 'Saison-Wartung'], ['buysCard', 'Käufe & Fristen'], ['returnTodayCard', 'Rücksendung bald'], ['lentCard', 'Verliehen & geliehen']);
