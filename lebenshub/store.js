/* Lebenshub – Betrieb als Claude-Artefakt.
   Daten in der Artefakt-Datenbank (db: hub/state, docs/*, inbox/*), Dokumente als Assets,
   Claude über das Abo des Nutzers (sample), Ergebnisse geplanter Claude-Jobs aus der Sammelbox „inbox“.
   Ohne Claude-Umgebung (eigene Web-App) bleibt alles lokal wie bisher. */
'use strict';
const ART = { on: false, db: null, assets: null, sample: null, downloads: null, dictation: null, tts: null, ready: false, inbox: [], imgMax: 0,
  holder: Math.random().toString(36).slice(2) };
const BLOBS = {}; // frisch hochgeladene Dateien (spart erneutes Laden)
let artFails = 0, artRetryT = null, artLastJson = '', artSaveT = null, artWriting = false, artAgain = false, artInboxBusy = false;

/* Gemeinsame Bestätigung (im Artefakt gibt es kein confirm()/prompt()) */
function askConfirm(msg, yes) {
  return new Promise(res => setTimeout(() => openDlg(`<h3>Bitte bestätigen</h3><div class="hint">${esc(msg)}</div>
    <div class="btns"><button class="btn warn" value="yes">${esc(yes || 'Ja')}</button><button class="btn ghost" value="cancel" formnovalidate>Abbrechen</button></div>`,
    v => res(v === 'yes'), () => res(false)), 0));
}
function askText(title, ph) {
  return new Promise(res => setTimeout(() => openDlg(`<h3>${esc(title)}</h3><textarea name="t" rows="8" placeholder="${esc(ph || '')}"></textarea>
    <div class="btns"><button class="btn" value="ok">Übernehmen</button><button class="btn ghost" value="cancel" formnovalidate>Abbrechen</button></div>`,
    (v, f) => res(v === 'ok' ? f.t.value : ''), () => res('')), 0));
}

/* Große Bereiche liegen in eigenen Datenbank-Dokumenten (parts/<name>), damit hub/state klein bleibt.
   Alter Stand mit diesen Feldern direkt in hub/state wird beim ersten Speichern automatisch umgezogen. */
const SPLIT = ['know', 'brain', 'jobLog', 'fin', 'drafts'];
const artPart = { json: {}, data: {}, loaded: {} };
function artHubPart(s) { const o = Object.assign({}, s); SPLIT.forEach(k => { delete o[k]; }); return o; }
/* Zu große Bereiche werden als JSON-Text in Stücke geteilt: parts/<k> = {js, n} und parts/<k>-2 … parts/<k>-n = {js}.
   Kleine Bereiche bleiben lesbar als {data}. Älteres Format {data:[…], n} (Listen-Stücke) wird weiter gelesen. */
const PART_MAX = 180000, HUB_MAX = 240000;
function artChunks(j) {
  if (j.length <= PART_MAX) return null;
  const out = []; for (let i = 0; i < j.length; i += PART_MAX) out.push(j.slice(i, i + PART_MAX));
  return out;
}
async function artReadPart(k, raw, seq) {
  const n = Math.max(1, +raw.n || 1);
  if (n === 1) return typeof raw.js === 'string' ? JSON.parse(raw.js) : raw.data;
  const more = await Promise.all(Array.from({ length: n - 1 }, (_, i) => ART.db.doc('parts/' + k + '-' + (i + 2)).get()));
  if (seq !== artPartSeq[k]) throw Object.assign(new Error('veraltet'), { stale: true });
  if (more.some(m => !m.exists)) throw new Error('Teil fehlt');
  if (typeof raw.js === 'string') return JSON.parse(raw.js + more.map(m => String((m.data() || {}).js || '')).join(''));
  return (raw.data || []).concat(...more.map(m => (m.data() || {}).data || []));
}
const artPartSeq = {};
function artPartsInit() {
  SPLIT.forEach(k => ART.db.doc('parts/' + k).onSnapshot(async sn => {
    if (sn.metadata && sn.metadata.hasPendingWrites) return;
    const seq = artPartSeq[k] = (artPartSeq[k] || 0) + 1;
    if (sn.exists) {
      let d;
      try { d = await artReadPart(k, sn.data() || {}, seq); }
      catch (e) { if (!e.stale) setTimeout(() => { if (seq === artPartSeq[k]) artPartRetry(k); }, 3000); return; } // nicht als geladen markieren → nichts wird überschrieben
      const j = JSON.stringify(d === undefined ? null : d);
      artPart.data[k] = JSON.parse(j);
      if (j !== artPart.json[k]) { artPart.json[k] = j; S[k] = JSON.parse(j); render(); }
    }
    artPart.loaded[k] = true;
    if (ART.ready && SPLIT.every(x => artPart.loaded[x])) { artSave(); artProcessInbox(); }
  }, () => { artPart.loaded[k] = true; }));
}
/* Ein Teil war beim Laden unvollständig (z. B. gerade in Arbeit): einmal nachladen */
async function artPartRetry(k) {
  try {
    const sn = await ART.db.doc('parts/' + k).get(), seq = artPartSeq[k] = (artPartSeq[k] || 0) + 1;
    if (!sn.exists) { artPart.loaded[k] = true; return; }
    const d = await artReadPart(k, sn.data() || {}, seq), j = JSON.stringify(d === undefined ? null : d);
    artPart.data[k] = JSON.parse(j); if (j !== artPart.json[k]) { artPart.json[k] = j; S[k] = JSON.parse(j); render(); }
    artPart.loaded[k] = true;
    if (ART.ready && SPLIT.every(x => artPart.loaded[x])) { artSave(); artProcessInbox(); }
  } catch (e) { if (!e.stale) toast('Ein Datenbereich konnte nicht vollständig geladen werden – Speichern pausiert, bitte später neu öffnen.'); }
}
async function artInit() {
  if (!(window.claude && typeof window.claude.use === 'function')) return;
  const names = ['db', 'sample', 'assets', 'downloads', 'dictation', 'tts', 'mcp'];
  const got = await Promise.all(names.map(n => window.claude.use(n).catch(() => null)));
  names.forEach((n, i) => { ART[n] = got[i]; });
  if (!ART.db && !ART.sample) return;
  ART.on = true;
  document.documentElement.classList.add('art');
  if (ART.sample) { try { const l = await ART.sample.limits(); ART.imgMax = l && l.images ? l.images.maxCount : 0; ART.toolMax = l && l.tools ? l.tools.maxCount : 0; } catch (e) { ART.imgMax = 0; ART.toolMax = 0; } }
  if (!ART.db) { render(); return; }
  if (typeof ttInit === 'function') ttInit();
  artPartsInit();
  const loadTimer = setTimeout(() => { if (!ART.ready) toast('Deine Daten bei Claude sind gerade nicht erreichbar – du siehst den zuletzt gespeicherten Stand.'); }, 10000);
  ART.db.doc('hub/state').onSnapshot(snap => {
    if (snap.metadata.hasPendingWrites) return;
    if (snap.exists) {
      const st = (snap.data() || {}).state;
      const j = st ? JSON.stringify(st) : '';
      if (j && j !== artLastJson) {
        artLastJson = j;
        const keep = S.settings;
        S = JSON.parse(j);
        SPLIT.forEach(k => { if (artPart.data[k] !== undefined) S[k] = JSON.parse(JSON.stringify(artPart.data[k])); });
        S.settings = Object.assign({ notify: false, defTime: '08:00', theme: 'auto' }, keep, S.settings || {});
        if (!S.lists) S.lists = {}; if (!Array.isArray(S.routines)) S.routines = [];
        C.forEach(c => { if (!S.lists[c.k]) S.lists[c.k] = []; });
        try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { /* egal */ }
      }
    } else if (!snap.metadata.fromCache && !isEmpty()) {
      artSaveNow(); // erster Start im Artefakt: lokalen Stand hochladen
    }
    if (!snap.metadata.fromCache) { const first = !ART.ready; ART.ready = true; clearTimeout(loadTimer); artProcessInbox(); if (first && SPLIT.every(k => artPart.loaded[k])) artSave(); if (first && typeof bxBackupAuto === 'function') setTimeout(bxBackupAuto, 20000); if (first && typeof driveHealthAuto === 'function') setTimeout(driveHealthAuto, 1500); if (first && typeof mailAuto === 'function') setTimeout(mailAuto, 2500); if (first && typeof brainAuto === 'function') setTimeout(brainAuto, 3000); if (first && typeof calAuto === 'function') setTimeout(calAuto, 2000); if (first && typeof wxAuto === 'function') setTimeout(wxAuto, 3500); if (first && typeof finLiveAuto === 'function') setTimeout(finLiveAuto, 6000); }
    render();
  }, e => { clearTimeout(loadTimer); ART.ready = true; toast('Daten konnten nicht geladen werden (' + e.code + ').'); render(); });
  ART.db.collection('docs').onSnapshot(q => { DOCS = q.docs.map(d => Object.assign({}, d.data(), { id: d.id })); render(); }, () => {});
  ART.db.collection('inbox').onSnapshot(q => { ART.inbox = q.docs.map(d => d.id); artProcessInbox(); }, () => {});
}

function artSave() { if (!ART.db) return; clearTimeout(artSaveT); artSaveT = setTimeout(artSaveNow, 500); }
/* Beim Verlassen oder Verstecken der Seite sofort speichern, statt auf den Zeitgeber zu warten */
function artFlush() { if (ART.db && artSaveT) { clearTimeout(artSaveT); artSaveT = null; artSaveNow(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) artFlush(); });
window.addEventListener('pagehide', artFlush);
/* Kompakte Zusammenfassung für Claude-Jobs (parts/digest): spart Tokens, weil Jobs nicht den ganzen Hub lesen müssen */
let artDigestAt = 0;
function hubDigest() {
  const t = H.today(), cut = (x, n) => { x = String(x || ''); return x.length > n ? x.slice(0, n) + '…' : x; };
  const lists = {};
  C.forEach(c => { if (/-alt$/.test(c.tab) || c.tab === 'files') return; const L = S.lists[c.k].filter(it => !isDone(c, it) && !(c.k === 't' && it.d && it.d < t)); if (L.length) lists[c.k] = L.map(it => [it.id, it.n, cut(it.t, 120), it.d || '', c.st ? c.st[it.s] : '', it.prep ? 'prep' : ''].filter((v, i) => v !== '' || i < 2)); });
  const K = typeof know === 'function' ? know() : [], B = typeof brain === 'function' ? brain() : {}, F = S.fin || {}, R = F.radar || {};
  return { stand: t, hinweis: 'Kompakte Sicht. Volle Daten: hub/state sowie parts/know, parts/brain, parts/jobLog, parts/fin, parts/drafts (Feld data; bei großen Teilen Feld js als JSON-Text, verteilt auf parts/<name>, parts/<name>-2 … -n).', listen: lists,
    routinen: S.routines.map(r => [r.n, r.last || '']), projekte: (S.projects || []).map(p => [p.id, p.tab, p.title, p.stage, p.next, p.nextDate]),
    arbeit: S.work || {}, finanzen: { konten: (F.accounts || []).map(a => [a.name, a.type || '']), positionen: (F.positions || []).map(p => [p.name, p.isin || '', p.qty || '', p.price || p.value || '', p.date || '', p.sym || '']), ziele: (F.goals || []).map(g => [g.name, g.target, g.date || '']), verlauf: (F.history || []).slice(-6).map(h => [h.d, Math.round(h.total || 0)]), radar: { stand: R.asOf || '', items: (R.items || []).map(i => [i.name, i.cat, i.val]) } },
    fokus: (() => { try { return typeof boostSnapshot === 'function' ? boostSnapshot() : null; } catch (e) { return null; } })(),
    gesundheit: (() => { try { return typeof bridgeSnapshotText === 'function' ? JSON.parse(bridgeSnapshotText()) : null; } catch (e) { return null; } })(),
    gemerkt: (B.facts || []).map(f => [f.kind, f.text]), wissen: K.map(k => [k.id, cut(k.title, 90), (k.tags || []).slice(0, 5).join(','), k.status === 'Zu lesen' ? 'neu' : '']),
    jobs: (S.jobLog || []).slice(0, 15).map(j => [j.source, String(j.at).slice(0, 16), cut(j.summary, 200), j.fb || '']), entwuerfe: (S.drafts || []).filter(d => d.st === 'offen').map(d => [d.agent, d.kind, d.title]), wetter: S.weather ? (S.weather.days || []).slice(0, 2) : [] };
}
async function artWriteDigest(at) {
  if (!ART.db || Date.now() - artDigestAt < 5 * 60e3) return;
  artDigestAt = Date.now();
  try { await ART.db.doc('parts/digest').set({ data: hubDigest(), at }); } catch (e) { artDigestAt = 0; }
}
async function artSaveNow() {
  if (!ART.db) return;
  if (artWriting) { artAgain = true; return; }
  if (!SPLIT.every(k => artPart.loaded[k])) { artSave(); return; } // erst speichern, wenn alle Teile geladen sind
  const j = JSON.stringify(artHubPart(S)), at = new Date().toISOString();
  const parts = SPLIT.map(k => [k, JSON.stringify(S[k] === undefined ? null : S[k])]).filter(x => x[1] !== artPart.json[x[0]]);
  if (j === artLastJson && !parts.length) return;
  const hubOk = j.length <= HUB_MAX;
  if (!hubOk) toast('Der Hub-Stand ist zu groß zum Speichern bei Claude – bitte alte Einträge aufräumen.');
  artWriting = true;
  try {
    for (const [k, pj] of parts) {
      const ch = artChunks(pj);
      if (ch) { for (let i = 1; i < ch.length; i++) await ART.db.doc('parts/' + k + '-' + (i + 1)).set({ js: ch[i], at }); }
      await ART.db.doc('parts/' + k).set(ch ? { js: ch[0], n: ch.length, at } : { data: JSON.parse(pj), at });
      artPart.json[k] = pj; artPart.data[k] = JSON.parse(pj);
    }
    if (hubOk && j !== artLastJson) { artLastJson = j; await ART.db.doc('hub/state').set({ state: JSON.parse(j), at }); }
    artWriteDigest(at);
    artFails = 0;
  } catch (e) { artLastJson = ''; SPLIT.forEach(k => { artPart.json[k] = ''; }); artFails++; if (artFails === 1 || artFails % 5 === 0) toast('Speichern bei Claude fehlgeschlagen (' + (e.code || '?') + ') – neuer Versuch läuft automatisch.'); clearTimeout(artRetryT); artRetryT = setTimeout(artSaveNow, Math.min(120000, 4000 * Math.pow(2, Math.min(artFails, 5)))); }
  artWriting = false;
  if (artAgain) { artAgain = false; artSaveNow(); }
}

/* Ergebnisse der geplanten Claude-Jobs übernehmen: inbox/<id> = {source, at, summary, actions:[{tool,…}]} */
/* Sicherheit: Claude-Jobs (die Webseiten und Mails lesen) dürfen über die Inbox nichts löschen */
const INBOX_BLOCKED = /^(delete_|remove_|reset|clear)/;
async function artProcessInbox() {
  if (!ART.db || !ART.ready || artInboxBusy || !ART.inbox.length || !SPLIT.every(k => artPart.loaded[k])) return;
  artInboxBusy = true;
  try {
    for (const id of ART.inbox.slice()) {
      const ref = ART.db.doc('inbox/' + id);
      let lease;
      try { lease = await ref.acquire({ holder: ART.holder, ttlMs: 20000 }); } catch (e) { continue; }
      if (!lease.acquired) continue;
      const snap = await ref.get();
      if (!snap.exists) continue;
      const x = snap.data() || {}, labels = [], turn = { files: [] };
      (Array.isArray(x.actions) ? x.actions : []).slice(0, 60).forEach(a => {
        const tn = String(a.tool || '');
        if (INBOX_BLOCKED.test(tn)) { labels.push('⛔ ' + tn + ' blockiert – Löschen nur direkt mit Odi'); return; }
        try { labels.push(runTool(tn, a, turn).label); } catch (e) { labels.push('⚠︎ ' + (a.tool || '?') + ': ' + e.message); }
      });
      const docA = (Array.isArray(x.actions) ? x.actions : []).find(a => a && /^https:\/\//.test(String(a.doc || a.url || '')));
      const doc = /^https:\/\//.test(String(x.doc || x.url || '')) ? String(x.doc || x.url) : docA ? String(docA.doc || docA.url) : '';
      S.jobLog = [{ source: String(x.source || 'Claude-Job').slice(0, 80), at: String(x.at || new Date().toISOString()), summary: String(x.summary || '').slice(0, 4000), labels, doc: doc.slice(0, 300) }]
        .concat(S.jobLog || []).slice(0, 60).map((j, i) => i < 20 || String(j.summary || '').length <= 600 ? j : Object.assign({}, j, { summary: String(j.summary).slice(0, 600) + ' …' }));
      save(labels.length ? (x.source || 'Claude-Job') + ': ' + labels.length + ' Änderungen übernommen' : undefined);
      await artSaveNow();
      try { await ref.delete(); } catch (e) { /* nächster Durchlauf */ }
    }
  } finally { artInboxBusy = false; }
}
function jobLogCard() {
  const L = (S.jobLog || []).slice(0, 5);
  if (!L.length) return ART.db ? `<section class="card"><h2>Von deinen Claude-Jobs</h2><div class="empty">Noch nichts eingegangen. Briefing, Radare und Recherchen landen hier automatisch, sobald sie gelaufen sind.</div></section>` : '';
  return `<section class="card"><h2>Von deinen Claude-Jobs<small>${L.length}</small></h2>${L.map((j, i) => `<div class="row"><div class="t">${esc(j.source)}${typeof jobFbButtons === 'function' ? jobFbButtons(j, i) : ''} <small>${esc(new Date(j.at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}${j.summary ? ' · ' + esc(j.summary.length > 300 ? j.summary.slice(0, 300) + ' …' : j.summary) : ''}</small>${j.labels.length ? `<ul class="acts">${j.labels.slice(0, 6).map(l => `<li>${esc(l)}</li>`).join('')}${j.labels.length > 6 ? `<li>… und ${j.labels.length - 6} weitere</li>` : ''}</ul>` : ''}</div></div>`).join('')}</section>`;
}

/* ---------- Dokumente im Artefakt (Assets + db) ---------- */
const ART_TYPES = /^(image\/(jpeg|png|gif|webp)|application\/pdf|text\/(plain|csv|markdown)|application\/json)$/;
async function artPutDoc(d) {
  const m = meta(d);
  if (d.blob && !m.assetId) {
    if (!ART.assets) throw new Error('Die Dateiablage ist hier nicht verfügbar.');
    const type = d.type || (/\.pdf$/i.test(d.name) ? 'application/pdf' : /\.(txt|md)$/i.test(d.name) ? 'text/plain' : /\.csv$/i.test(d.name) ? 'text/csv' : '');
    if (!ART_TYPES.test(type)) throw new Error('„' + d.name + '“: Dieses Format kann nicht gespeichert werden. Bitte als PDF, Foto oder Text sichern.');
    const r = await ART.assets.upload(d.blob, { type });
    m.assetId = r.id; m.type = type; d.assetId = r.id; d.type = type; BLOBS[d.id] = d.blob;
  }
  delete m.id;
  await ART.db.doc('docs/' + d.id).set(JSON.parse(JSON.stringify(m)));
}
async function artGetDoc(id) {
  const m = DOCS.find(x => x.id === id);
  if (!m) return null;
  let blob = BLOBS[id];
  if (!blob && m.assetId) { try { const r = await fetch('/_blob/' + m.assetId); if (r.ok) blob = await r.blob(); } catch (e) { /* unten */ } }
  if (!blob) throw new Error('Die Datei ist gerade nicht erreichbar.');
  return Object.assign({}, m, { blob });
}
async function artDelDoc(id) {
  const m = DOCS.find(x => x.id === id);
  await ART.db.doc('docs/' + id).delete();
  if (m && m.assetId && ART.assets) { try { await ART.assets.delete(m.assetId); } catch (e) { /* egal */ } }
}

/* PDF lesen (pdf.js, nur bei Bedarf geladen): Text, sonst die ersten Seiten als Bilder */
let pdfP = null;
function loadPdfJs() {
  const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('PDF-Leser konnte nicht geladen werden.')); document.head.appendChild(s); });
  const base = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  return pdfP || (pdfP = add(base + 'pdf.min.js').then(() => add(base + 'pdf.worker.min.js')).then(() => window.pdfjsLib).catch(e => { pdfP = null; throw e; }));
}
async function pdfContent(blob, maxImages) {
  const lib = await loadPdfJs();
  const pdf = await lib.getDocument({ data: await blob.arrayBuffer() }).promise;
  let text = '';
  for (let p = 1; p <= Math.min(pdf.numPages, 40) && text.length < 80000; p++) {
    const tc = await (await pdf.getPage(p)).getTextContent();
    text += '\n[Seite ' + p + ']\n' + tc.items.map(i => i.str).join(' ');
  }
  if (text.replace(/\s|\[Seite \d+\]/g, '').length > 200 || !maxImages) return { text: text.slice(0, 80000) };
  const images = []; // gescanntes PDF: Seiten als Bilder
  for (let p = 1; p <= Math.min(pdf.numPages, maxImages); p++) {
    const page = await pdf.getPage(p), vp = page.getViewport({ scale: 1.6 }), c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height;
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    images.push(await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)));
  }
  return { images };
}
/* Inhalt einer Datei für Claude (Abo): {text} oder {images} */
async function artContent(d) {
  const t = d.type || '';
  if (/^image\//.test(t)) { if (!ART.imgMax) throw new Error('Bilder können hier nicht an Claude gesendet werden.'); return { images: [d.blob] }; }
  if (t === 'application/pdf' || /\.pdf$/i.test(d.name)) return pdfContent(d.blob, ART.imgMax ? Math.min(3, ART.imgMax) : 0);
  if (/^text\/|json|csv/.test(t) || /\.(txt|csv|md|json)$/i.test(d.name)) return { text: (await d.blob.text()).slice(0, 80000) };
  throw new Error('Dieses Format kann nicht gelesen werden. Bitte als PDF oder Foto hinzufügen.');
}
function sampleErr(e) {
  const c = e && e.code;
  return c === 'not_granted' ? 'Du hast Claude für diesen Hub nicht erlaubt. Öffne die Berechtigungen des Artefakts, um es zu ändern.'
    : c === 'rate_limited' ? 'Gerade zu viele Anfragen oder dein Nutzungslimit ist erreicht – bitte später erneut versuchen.'
    : c === 'session_expired' ? 'Bitte bei Claude neu anmelden.'
    : c === 'refused' ? 'Claude hat diese Anfrage abgelehnt.'
    : c === 'prompt_too_large' ? 'Das ist zu viel auf einmal – bitte kürzer oder in Teilen.'
    : c === 'image_rejected' ? 'Das Bild konnte nicht gelesen werden.'
    : c === 'cancelled' ? 'Abgebrochen.'
    : (e && e.message) || 'Claude ist gerade nicht erreichbar.';
}
async function artDownload(name, type, text) {
  try { await ART.downloads.save({ filename: name, data: new Blob([text], { type }) }); toast('Gespeichert'); }
  catch (e) { if (e && e.code !== 'cancelled' && e.code !== 'declined') toast('Speichern nicht möglich (' + (e.code || '?') + ').'); }
}
function artSettingsCard() {
  const tier = pref('tier', 'default');
  return `<section class="card"><h2>Verbindung mit Claude</h2>
    <div class="kv"><span>Daten</span><span>${ART.db ? 'bei Claude gespeichert, auf allen Geräten gleich' : 'nur auf diesem Gerät'}</span></div>
    <div class="kv"><span>Assistent &amp; Analyse</span><span>${ART.sample ? 'über dein Claude-Abo' : 'nicht verfügbar'}</span></div>
    <div class="kv"><span>Claude-Jobs</span><span>${ART.db ? 'Ergebnisse kommen automatisch' : '—'}</span></div>
    ${ART.sample ? `<label class="f" style="margin-top:8px">Assistent<select id="tierSel"><option value="default" ${tier === 'default' || tier === 'auto' ? 'selected' : ''}>Automatisch (empfohlen: schnell bei Kleinem, gründlich bei Analysen)</option><option value="complex" ${tier === 'complex' ? 'selected' : ''}>Immer sehr gründlich</option><option value="quick" ${tier === 'quick' ? 'selected' : ''}>Immer schnell (schont dein Nutzungslimit)</option></select></label>` : ''}
    <div class="hint" style="margin-top:8px">Erinnerungen: Exportiere die Kalenderdatei unten – dein iPhone-Kalender erinnert dich dann. Ergebnisse der Claude-Jobs kommen zusätzlich als Mitteilung der Claude-App.</div></section>`;
}
document.addEventListener('change', e => { if (e.target.id === 'tierSel') { setPref('tier', e.target.value); toast(e.target.value === 'quick' ? 'Assistent: schnell' : e.target.value === 'complex' ? 'Assistent: sehr gründlich' : 'Assistent: automatisch'); } });
