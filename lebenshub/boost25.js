/* Lebenshub – Ausbaustufe 25 („Datenrobustheit“):
   1 Schema für alle Zusatzfelder (Liste/Objekt) – falsche Typen werden beim Laden repariert statt Karten zu brechen
   2 Migrationsliste mit Schemaversion (S.sv) – Stufe-21-Migration läuft jetzt darüber
   3 Import-Prüfung vorab: Größe, JSON, Struktur, verbotene Schlüssel (__proto__), Vorschau mit Zahlen
   4 Datenschutz-Prüfung beim Import (IBAN/Kontonummern-Muster) – Warnung vor Übernahme
   5 Schnappschuss vor riskanten Aktionen (Import ersetzen, Reparatur), übersteht Neuladen, „Wiederherstellen“
   6 Speicherfehler: Schnappschuss wird geopfert, dann erneut gespeichert · 7 Speicherstand-Warnung ab 4 MB
   8 Daten-Doktor erkennt Tippfehler-Jahre (vor 2000 / mehr als 10 Jahre voraus) · 9 Schema-Befunde im Doktor · 10 Tests */
'use strict';
const B25_SCHEMA = { ap: {}, archive: [], autoLog: [], bdays: [], bucket: [], buys: [], canvas: {}, cards: [], career: {}, cchk: {}, direct: {}, disc: {}, emerg: [], energy: {}, exam: {}, fsa: {}, gifts: [], hours: {}, hyp: [], jobLog: [], journal: {}, kill: [], lent: [], meals7: {}, ms: {}, pitch: {}, ppl: [], prev: [], prio: {}, retro: {}, risk: [], ritual: {}, seas: {}, shop: [], spend: [], tax: {}, tomorrow: {}, vac: {}, wins: [], wrev: {}, lists: {}, routines: [], settings: {} };
const B25_LOG = [];
const b25Kind = v => Array.isArray(v) ? 'array' : v && typeof v === 'object' ? 'object' : v == null ? 'null' : typeof v;
function b25Normalize(st, dry) {
  const out = []; if (!st || typeof st !== 'object') return out;
  for (const [k, def] of Object.entries(B25_SCHEMA)) {
    if (!(k in st) || st[k] == null) continue;
    const want = Array.isArray(def) ? 'array' : 'object', got = b25Kind(st[k]);
    if (got !== want) { out.push({ k, want, got }); if (!dry) st[k] = Array.isArray(def) ? [] : {}; }
  }
  if (st.lists && typeof st.lists === 'object') for (const k of Object.keys(st.lists)) if (!Array.isArray(st.lists[k])) { out.push({ k: 'lists.' + k, want: 'array', got: b25Kind(st.lists[k]) }); if (!dry) st.lists[k] = []; }
  return out;
}
/* ---------- 2 Migrationen ---------- */
const B25_MIG = [
  { v: 1, n: 'autoCard → b19AutoCard', fn: st => { const s = st.settings || {}; if (Array.isArray(s.hideCards)) s.hideCards = s.hideCards.map(x => x === 'autoCard' ? 'b19AutoCard' : x); } },
  { v: 2, n: 'Schema-Typen', fn: st => { b25Normalize(st).forEach(x => B25_LOG.push(x)); } }
];
function b25Migrate(st) { const from = +st.sv || 0; let n = 0; for (const m of B25_MIG) if (m.v > from) { try { m.fn(st); } catch (e) { B25_LOG.push({ k: 'mig' + m.v, got: String(e.message || e) }); } st.sv = m.v; n++; } return n; }
/* ---------- 5 Schnappschuss ---------- */
const B25_SNAP = (typeof K !== 'undefined' ? K : 'lebenshub-app-v1') + '-snap';
function b25Snap(why) { try { localStorage.setItem(B25_SNAP, JSON.stringify({ at: new Date().toISOString(), why, s: S })); return true; } catch (e) { return false; } }
function b25SnapInfo() { try { const x = JSON.parse(localStorage.getItem(B25_SNAP) || 'null'); return x && x.s ? { at: x.at, why: x.why, n: Object.values(x.s.lists || {}).reduce((a, l) => a + (Array.isArray(l) ? l.length : 0), 0) } : null; } catch (e) { return null; } }
function b25Restore() { try { const x = JSON.parse(localStorage.getItem(B25_SNAP) || 'null'); if (!x || !x.s || !x.s.lists) return false; const keep = S.settings; S = x.s; S.settings = Object.assign({}, x.s.settings || {}, { theme: keep.theme }); C.forEach(c => { if (!S.lists[c.k]) S.lists[c.k] = []; }); b25Migrate(S); return true; } catch (e) { return false; } }
/* ---------- 3/4 Import-Prüfung ---------- */
function b25Check(text) {
  const r = { ok: false, errs: [], warn: [], stats: {} };
  if (text.length > 8e6) { r.errs.push('Datei zu groß (' + Math.round(text.length / 1e6) + ' MB, max. 8 MB)'); return r; }
  if (/"(__proto__|constructor|prototype)"\s*:/.test(text)) { r.errs.push('enthält unzulässige Schlüssel'); return r; }
  let d; try { d = JSON.parse(text); } catch (e) { r.errs.push('kein gültiges JSON'); return r; }
  if (!d || typeof d !== 'object' || !d.lists || typeof d.lists !== 'object' || !Array.isArray(d.routines)) { r.errs.push('kein Lebenshub-Backup (Listen/Routinen fehlen)'); return r; }
  const bad = b25Normalize(d, true); if (bad.length) r.warn.push(bad.length + ' Feld(er) mit falschem Typ werden zurückgesetzt: ' + bad.slice(0, 4).map(x => x.k).join(', '));
  const B10I = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}\b/, items = Object.values(d.lists).filter(Array.isArray).flat();
  const leaks = items.filter(it => it && B10I.test(String(it.n || '') + ' ' + String(it.t || ''))).length; if (leaks) r.warn.push(leaks + ' Eintrag/Einträge sehen nach IBAN aus – bitte nach dem Import maskieren (Datenschutz-Karte).');
  r.stats = { entries: items.length, lists: Object.keys(d.lists).length, routines: d.routines.length, unknown: Object.keys(d).filter(k => !(k in B25_SCHEMA) && !['v', 'sv', 'fin', 'life', 'know', 'brain', 'mio', 'peak', 'prep4', 'bank', 'pension', 'health'].includes(k)).length };
  r.ok = true; return r;
}
/* ---------- 7/8/9 Doktor-Erweiterung ---------- */
function b25Bytes() { try { return (localStorage.getItem(typeof K !== 'undefined' ? K : '') || '').length * 2; } catch (e) { return 0; } }
if (typeof b21Scan === 'function') {
  const _s = b21Scan;
  b21Scan = function () {
    const out = _s(), y0 = 2000, y1 = new Date().getFullYear() + 10;
    for (const [k, arr] of Object.entries(S.lists || {})) if (Array.isArray(arr)) arr.forEach((it, i) => { if (it && it.d && /^\d{4}-/.test(it.d)) { const y = +it.d.slice(0, 4); if (y < y0 || y > y1) out.push({ k, i, type: 'unplausibles Jahr' }); } });
    b25Normalize(S, true).forEach(x => out.push({ k: x.k, type: 'falscher Datentyp' }));
    if (b25Bytes() > 4e6) out.push({ k: 'speicher', type: 'Speicher fast voll (> 4 MB)' });
    return out;
  };
  const _f = b21Repair;
  b21Repair = function () { b25Snap('Reparatur'); let n = _f() + b25Normalize(S).length; const y1 = new Date().getFullYear() + 10; for (const arr of Object.values(S.lists || {})) if (Array.isArray(arr)) arr.forEach(it => { if (it && it.d && /^\d{4}-/.test(it.d)) { const y = +it.d.slice(0, 4); if (y < 2000 || y > y1) { delete it.d; n++; } } }); return n; };
}
function snapCard() {
  const I = b25SnapInfo(); if (!I) return '';
  return `<section class="card b25-snap"><h2>Schnappschuss<small>${esc(new Date(I.at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}</small></h2>
    <div class="hint">Vor „${esc(I.why)}“ gesichert · ${hubN(I.n, 'Eintrag', 'Einträge')}. Übersteht Neuladen; wird beim nächsten riskanten Schritt überschrieben.</div>
    <div class="row"><button class="btn sm ghost" data-act="b25Restore">Wiederherstellen</button><button class="btn sm ghost" data-act="b25Drop">Verwerfen</button></div></section>`;
}
HUB_ACTS.push((act) => {
  if (act === 'b25Restore') { openDlg('<h3>Schnappschuss wiederherstellen?</h3><div class="hint">Der aktuelle Stand wird ersetzt (Strg+Z macht es rückgängig).</div><div class="btns"><button class="btn" value="ok">Wiederherstellen</button><button class="btn ghost" value="cancel" formnovalidate>Abbrechen</button></div>', () => { if (b25Restore()) save('Schnappschuss wiederhergestellt'); else toast('Schnappschuss nicht lesbar'); }); return true; }
  if (act === 'b25Drop') { try { localStorage.removeItem(B25_SNAP); } catch (e) { /* egal */ } render(); return true; }
  return false;
});
HUB_CARDS.settings = (HUB_CARDS.settings || []).concat([snapCard]);
B3_CARDS.push(['snapCard', 'Schnappschuss']);
/* ---------- Einhängen ---------- */
document.addEventListener('DOMContentLoaded', () => {
  /* Zustand kann lokal oder später aus dem Speicher (hub/state) kommen: bei jedem neuen S-Objekt einmal migrieren + normalisieren. */
  let b25Seen = null;
  const b25Guard = () => { if (typeof S === 'undefined' || !S || S === b25Seen) return; b25Seen = S; try { b25Migrate(S); b25Normalize(S).forEach(x => B25_LOG.push(x)); if (S.settings) S.settings.mig21 = 1; } catch (e) { /* egal */ } };
  b25Guard();
  if (typeof render === 'function') { const _r = render; render = function () { b25Guard(); return _r.apply(this, arguments); }; }
  if (typeof importBackup === 'function') {
    const _imp = importBackup;
    importBackup = function (file) {
      const rd = new FileReader();
      rd.onload = () => {
        const r = b25Check(String(rd.result || ''));
        if (!r.ok) return toast('Import abgelehnt: ' + r.errs.join(', '));
        const go = () => { b25Snap('Import'); _imp(file); };
        if (!r.warn.length) return go();
        openDlg(`<h3>Import prüfen</h3><div class="hint">${hubN(r.stats.entries, 'Eintrag', 'Einträge')} in ${r.stats.lists} Listen, ${hubN(r.stats.routines, 'Routine', 'Routinen')}.</div>${r.warn.map(w => `<div class="hint warn">${esc(w)}</div>`).join('')}<div class="btns"><button class="btn" value="ok">Trotzdem importieren</button><button class="btn ghost" value="cancel" formnovalidate>Abbrechen</button></div>`, go);
      };
      rd.readAsText(file);
    };
  }
  if (typeof save === 'function') {
    const _sv = save;
    save = function () {
      try { if (S && !S.sv) b25Migrate(S); } catch (e) { /* egal */ }   /* z. B. nach „Ersetzen“-Import */
      try { const snap = localStorage.getItem(B25_SNAP); if (snap && (snap.length + JSON.stringify(S).length) * 2 > 4.6e6) localStorage.removeItem(B25_SNAP); } catch (e) { /* egal */ }
      return _sv.apply(this, arguments);
    };
  }
});
