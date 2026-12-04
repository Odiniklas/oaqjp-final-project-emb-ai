/* Lebenshub – Ausbaustufe 23 („Barrierefreiheit“), geprüft mit axe-core über alle Bereiche:
   1 Knopf-Kontrast (Token --acb, hell abgedunkelt) · 2 Erfolgsfarbe --ok dunkler (≥ 4,5:1) · 3 leere Tabellenköpfe beschriftet
   4 seitlich scrollbare Fläche per Tastatur erreichbar · 5 Gehirn-Knoten per Tab + Enter/Leertaste bedienbar
   6 Dialoge bekommen einen Namen (aus der Überschrift) · 7 Seitentitel nennt den Bereich (Verlauf, Screenreader)
   8 „Mehr Kontrast“ der Systemeinstellung wird respektiert · 9 Sprungmarke „Zum Inhalt“ · 10 Bewegungs-/Fokus-Test im Testlauf */
'use strict';
/* 5 Enter/Leertaste auf fokussierbaren Nicht-Knöpfen mit data-act */
document.addEventListener('keydown', e => {
  const t = e.target; if (!t || !t.dataset || !t.dataset.act || !t.hasAttribute('tabindex') || /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(t.tagName)) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
const B23_TAB = { today: 'Heute', cal: 'Kalender', work: 'Arbeit', learn: 'Lernen', money: 'Geld', life: 'Leben', health: 'Gesundheit', files: 'Dateien', settings: 'Einstellungen', chat: 'Odi', research: 'Forschung', startup: 'Gründung', routines: 'Routinen' };
function b23Title() { const n = (typeof TABS !== 'undefined' && (TABS.find(t => t[0] === TAB) || [])[1]) || B23_TAB[TAB] || TAB; document.title = 'Lebenshub – ' + String(n).replace(/<[^>]+>/g, '').trim(); }
function b23Skip() {
  if (document.getElementById('b23Skip')) return;
  const a = document.createElement('a'); a.id = 'b23Skip'; a.className = 'b23-skip'; a.href = '#body'; a.textContent = 'Zum Inhalt springen';
  a.addEventListener('click', e => { e.preventDefault(); const m = document.getElementById('body'); if (m) { m.setAttribute('tabindex', '-1'); m.focus(); } });
  document.body.insertBefore(a, document.body.firstChild);
}
document.addEventListener('DOMContentLoaded', () => {
  b23Skip();
  if (typeof openDlg === 'function') {
    const _o = openDlg;
    openDlg = function (html) { const r = _o.apply(this, arguments); try { const d = $('dlg'), h = d.querySelector('h3,h2'); if (h) { h.id = h.id || 'dlgTitle'; d.setAttribute('aria-labelledby', h.id); } else d.removeAttribute('aria-labelledby'); } catch (e) { /* egal */ } return r; };
  }
  if (typeof render === 'function') { const _r = render; render = function () { const x = _r.apply(this, arguments); try { b23Title(); } catch (e) { /* egal */ } return x; }; }
  try { b23Title(); } catch (e) { /* egal */ }
});
