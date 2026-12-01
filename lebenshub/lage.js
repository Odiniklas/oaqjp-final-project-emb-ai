/* Lebenshub – Live-Lage („eigenes Grok“): zu einem Thema, einer Aktie, einer Firma oder Person die aktuelle Lage und Stimmung.
   Quellen: eigene Hub-Daten (Wissen, Watchlist, Radar), Gmail-Newsletter der letzten 7 Tage (Lesen über den Connector)
   und – nur wenn eingeschaltet – eine Websuche über den Firecrawl-Connector des Nutzers (verbraucht dort Credits).
   Claude fasst über das Abo zusammen (Capability „sample“). Kein Zugriff auf X/Twitter. Im Code stehen keine Themen oder Daten. */
'use strict';
const FC_SRV = 'Firecrawl';
let lageBusy = '';
function lage() {
  if (!S.lage || typeof S.lage !== 'object') S.lage = {};
  if (!Array.isArray(S.lage.runs)) S.lage.runs = [];
  return S.lage;
}
const lageWords = q => String(q).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2);
function lageHub(q) {
  const W = lageWords(q), hit = s => { const t = String(s || '').toLowerCase(); return W.filter(w => t.includes(w)).length; };
  const out = [];
  const K = typeof know === 'function' ? know() : [];
  K.map(k => ({ k, n: hit(k.title) * 2 + hit((k.tags || []).join(' ')) + hit(k.summary) }))
    .filter(x => x.n > 0).sort((a, b) => b.n - a.n || String(b.k.added || '').localeCompare(String(a.k.added || ''))).slice(0, 6)
    .forEach(({ k }) => out.push({ src: 'Hub-Wissen', t: k.title, d: k.added || '', x: String(k.summary || '').slice(0, 600), u: /^https:\/\//.test(k.url || '') ? k.url : '' }));
  ((S.lists && S.lists.p) || []).filter(e => hit(e.n) || hit(e.t)).slice(0, 3)
    .forEach(e => out.push({ src: 'Hub-Watchlist', t: e.n, d: e.d || '', x: String(e.t || '').slice(0, 400), u: '' }));
  const R = S.fin && S.fin.radar && Array.isArray(S.fin.radar.items) ? S.fin.radar.items : [];
  R.filter(r => hit(r.name) || hit(r.ticker)).slice(0, 2)
    .forEach(r => out.push({ src: 'Hub-Aktienradar', t: r.name + (r.ticker ? ' (' + r.ticker + ')' : ''), d: r.date || '', x: [r.cat, r.val, r.why, r.risk, r.next].filter(Boolean).join(' · ').slice(0, 400), u: '' }));
  return out;
}
async function lageMail(q) {
  if (!ART.mcp || typeof mailParse !== 'function') return [];
  try {
    const r = await ART.mcp.callTool(GMAIL, 'search_threads', { query: 'newer_than:7d -in:sent ' + lageWords(q).slice(0, 4).join(' '), pageSize: 8, view: 'THREAD_VIEW_MINIMAL' }, { cache: false });
    return mailParse(r).slice(0, 8).map(m => ({ src: 'Mail', t: m.subject, d: String(m.date).slice(0, 10), x: (senderName(m.sender) + ': ' + m.snippet).slice(0, 400), u: '' }));
  } catch (e) { return []; }
}
async function lageWeb(q) {
  if (!ART.mcp || !(S.settings && S.settings.lageWeb)) return { items: [], note: '' };
  try {
    const r = await ART.mcp.callTool(FC_SRV, 'firecrawl_search', { query: q, objective: 'Aktuelle Lage und Stimmung zu diesem Thema für eine kurze Zusammenfassung', limit: 8, sources: ['news', 'web'] }, { cache: false });
    const seen = new Set(), items = collect(r && r.payload != null ? r.payload : r, (o, acc) => {
      const u = String(o.url || o.link || '');
      if (/^https:\/\//.test(u) && (o.title || o.description || o.snippet) && !seen.has(u)) { seen.add(u); acc.push({ src: 'Web', t: String(o.title || u).slice(0, 160), d: String(o.date || o.publishedDate || '').slice(0, 10), x: String(o.description || o.snippet || '').slice(0, 500), u }); }
    }, []);
    return { items: items.slice(0, 8), note: '' };
  } catch (e) {
    const c = e && e.code;
    return { items: [], note: c === 'server_not_connected' ? 'Firecrawl ist in Claude nicht verbunden.' : c === 'not_in_manifest' || c === 'not_granted' ? 'Websuche für den Hub nicht erlaubt.' : 'Websuche gerade nicht möglich (' + (c || '?') + ').' };
  }
}
async function lageRun(q) {
  q = String(q || '').trim().slice(0, 120);
  if (!q) return;
  if (!ART.sample) { toast('Live-Lage geht im Lebenshub in Claude (Abo).'); return; }
  if (lageBusy) return;
  lageBusy = q; render();
  try {
    const [hub, mail, web] = [lageHub(q), await lageMail(q), await lageWeb(q)];
    const mat = hub.concat(mail, web.items);
    const list = mat.map((m, i) => `[${i + 1}] (${m.src}${m.d ? ', ' + m.d : ''}) ${m.t}${m.u ? ' – ' + m.u : ''}\n${m.x}`).join('\n\n');
    const out = await ART.sample.json(`Du bist meine „Live-Lage“: Fasse für das Thema „${q}“ die aktuelle Lage und Stimmung zusammen. Heute ist ${H.today()}. Nutze NUR das Material unten (eigene Hub-Notizen, Mail-Newsletter${web.items.length ? ', Websuche' : ''}); nichts erfinden, keine Zahlen ohne Beleg im Material. Ist das Material dünn, alt oder einseitig, sag das klar in „hinweis“. Meinungen als Meinungen kennzeichnen, keine Anlageberatung. Deutsch, knapp, verständlich.
Antworte nur mit JSON: {"lage":"2–4 Sätze, was gerade los ist","stimmung":"positiv|gemischt|negativ|unklar","stimmungGrund":"1 Satz","punkte":["bis 5 wichtigste Punkte, je 1 Satz, mit [Nr] der Quelle"],"pro":["bis 3"],"contra":["bis 3"],"fuerMich":"1–2 Sätze: was es für mich (Energiewirtschaft, eigene Projekte, Depot, Karriere) heißt, nur wenn ableitbar, sonst leer","beobachten":"was als Nächstes wichtig wird, mit Datum falls im Material","hinweis":"Grenzen des Materials","quellen":[Nr, …]}

MATERIAL (${mat.length} Stück):
${list || '(kein Material gefunden)'}`, { modelTier: 'default', effort: 'medium', cache: false });
    const o = out && typeof out === 'object' ? out : {};
    const nrs = Array.isArray(o.quellen) ? o.quellen.map(Number).filter(n => n >= 1 && n <= mat.length) : [];
    const run = { id: uid(), q, at: new Date().toISOString(), n: { hub: hub.length, mail: mail.length, web: web.items.length }, webNote: web.note,
      lage: String(o.lage || '').slice(0, 900), stimmung: /^(positiv|gemischt|negativ|unklar)$/.test(o.stimmung) ? o.stimmung : 'unklar', grund: String(o.stimmungGrund || '').slice(0, 300),
      punkte: (Array.isArray(o.punkte) ? o.punkte : []).slice(0, 5).map(x => String(x).slice(0, 300)), pro: (Array.isArray(o.pro) ? o.pro : []).slice(0, 3).map(x => String(x).slice(0, 200)),
      contra: (Array.isArray(o.contra) ? o.contra : []).slice(0, 3).map(x => String(x).slice(0, 200)), mich: String(o.fuerMich || '').slice(0, 400), next: String(o.beobachten || '').slice(0, 300),
      hinweis: String(o.hinweis || '').slice(0, 300), quellen: (nrs.length ? nrs : mat.map((m, i) => i + 1)).slice(0, 10).map(i => mat[i - 1]).map(m => ({ s: m.src, t: m.t.slice(0, 140), u: m.u, d: m.d })) };
    const L = lage();
    L.runs = [run].concat(L.runs.filter(r => r.q.toLowerCase() !== q.toLowerCase())).slice(0, 8);
    save('Live-Lage: ' + q);
  } catch (e) { toast(typeof sampleErr === 'function' ? sampleErr(e) : (e.message || 'Live-Lage nicht möglich')); }
  finally { lageBusy = ''; render(); }
}
const LAGE_MOOD = { positiv: ['🟢', 'positiv'], gemischt: ['🟡', 'gemischt'], negativ: ['🔴', 'negativ'], unklar: ['⚪', 'unklar'] };
function lageCard() {
  if (!ART.sample) return '';
  const L = lage(), web = !!(S.settings && S.settings.lageWeb);
  const li = a => a.length ? '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '';
  const runs = L.runs.map((r, i) => {
    const m = LAGE_MOOD[r.stimmung] || LAGE_MOOD.unklar;
    return `<details class="lage-run"${i === 0 ? ' open' : ''}><summary><b>${esc(r.q)}</b> <span class="chip">${m[0]} ${m[1]}</span><small>${esc(new Date(r.at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))} · Hub ${r.n.hub} · Mail ${r.n.mail} · Web ${r.n.web}</small></summary>
      <p>${esc(r.lage)}</p>${r.grund ? `<p class="hint">Stimmung: ${esc(r.grund)}</p>` : ''}${li(r.punkte)}
      ${r.pro.length || r.contra.length ? `<div class="lage-pc"><div><b>Dafür</b>${li(r.pro)}</div><div><b>Dagegen</b>${li(r.contra)}</div></div>` : ''}
      ${r.mich ? `<p><b>Für dich:</b> ${esc(r.mich)}</p>` : ''}${r.next ? `<p><b>Beobachten:</b> ${esc(r.next)}</p>` : ''}${r.hinweis ? `<p class="hint">⚠ ${esc(r.hinweis)}</p>` : ''}${r.webNote ? `<p class="hint">${esc(r.webNote)}</p>` : ''}
      ${r.quellen.length ? `<div class="hint">Quellen: ${r.quellen.map(s => s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.s + ': ' + s.t)).join(' · ')}</div>` : ''}
      <div class="btns"><button class="btn ghost" data-act="lageRun" data-v="${esc(r.q)}" ${lageBusy ? 'disabled' : ''}>↻ Aktualisieren</button><button class="btn ghost" data-act="lageKeep" data-v="${esc(r.id)}">Ins Wissen</button><button class="btn ghost" data-act="lageDel" data-v="${esc(r.id)}">Entfernen</button></div></details>`;
  }).join('');
  return `<section class="card wide lage"><h2>⚡ Live-Lage<small>dein eigenes Grok</small></h2>
    <div class="hint">Frag nach einem Thema, einer Aktie, Firma oder Person. Claude fasst Lage und Stimmung aus deinem Hub, deinen Newslettern der letzten 7 Tage${web ? ' und einer Websuche' : ''} zusammen – mit Quellen. Kein Zugriff auf X/Twitter.</div>
    <div class="btns"><button class="btn" data-act="lageNew" ${lageBusy ? 'disabled' : ''}>${lageBusy ? 'Suche „' + esc(lageBusy) + '“ …' : 'Lage abfragen'}</button>${ART.mcp ? `<button class="chip${web ? ' on' : ''}" data-act="lageWeb" title="Websuche über deinen Firecrawl-Connector – verbraucht dort Credits">🌐 Websuche ${web ? 'an' : 'aus'}</button>` : ''}</div>
    ${runs || '<div class="empty">Noch keine Abfrage. Beispiele: „Batteriespeicher Bayern“, „Netzentgelte 2027“, „Nvidia“, „einklang energy“.</div>'}</section>`;
}
function lageAct(act, b) {
  if (act === 'lageNew') { askText('Wozu willst du die Lage wissen?', 'z. B. Batteriespeicher Bayern, Nvidia, Netzentgelte 2027').then(t => { if (t) lageRun(t); }); return true; }
  if (act === 'lageRun') { lageRun(b.dataset.v); return true; }
  if (act === 'lageWeb') { S.settings.lageWeb = !S.settings.lageWeb; save(S.settings.lageWeb ? 'Websuche an (Firecrawl-Credits)' : 'Websuche aus'); return true; }
  if (act === 'lageDel') { const L = lage(); L.runs = L.runs.filter(r => r.id !== b.dataset.v); save(); return true; }
  if (act === 'lageKeep') {
    const r = lage().runs.find(x => x.id === b.dataset.v);
    if (!r) return true;
    const pts = r.punkte.concat(r.mich ? ['Für mich: ' + r.mich] : [], r.next ? ['Beobachten: ' + r.next] : [], r.quellen.filter(s => s.u).slice(0, 4).map(s => 'Quelle: ' + s.t + ' – ' + s.u));
    knowTool('add_knowledge', { title: 'Live-Lage · ' + r.q + ' · ' + r.at.slice(0, 10), kind: 'Notiz', source: 'Live-Lage (Hub, Mail' + (r.n.web ? ', Web' : '') + ')', summary: r.lage + (r.grund ? ' Stimmung: ' + r.stimmung + ' – ' + r.grund : ''), points: pts, tags: ['Live-Lage', r.stimmung], status: 'Gelesen' });
    save('Im Wissen gespeichert');
    return true;
  }
  return false;
}
