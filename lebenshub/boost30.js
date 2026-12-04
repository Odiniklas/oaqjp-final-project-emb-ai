/* Lebenshub – Ausbaustufe 30 („Abschluss“): Neuigkeiten 21–30, Architektur-Doku (ARCHITEKTUR.md), Aufräumen, Abschluss-Audit.
   Die Neuigkeiten-Karte ersetzt die von Stufe 11–20 und bleibt auch bei Profilen sichtbar, bis „Verstanden“. */
'use strict';
const B30_NEWS = [
  'Schnell-Eingabe: „+ Zahnarzt Fr 10 Uhr“ im Frag-Feld legt den Termin direkt an (auch +einkauf, +erfolg, +notiz)',
  'Befehlspalette mit Strg/⌘+K, Alt+1…9, Wischen zwischen Bereichen, Zurück-Taste und teilbare Links (#t-money)',
  'Badges an Kalender, Arbeit, Finanzen und Gesundheit zeigen, wo heute etwas fällig ist',
  'Countdowns, Erledigt-Serie, Schnellnotiz → Schritte, Tagesplan kopieren, „5 Minuten frei?“',
  'Akzentfarbe wählbar, Druckansicht, Kontrast geprüft (WCAG AA), „Mehr Kontrast“ und „Bewegung reduzieren“ respektiert',
  'Barrierefreiheit: axe-core ohne Befund, Tastaturbedienung, benannte Dialoge, Sprungmarke',
  '„Heute“ rendert 18× schneller (Routinen-Zwischenspeicher), Leistungsmessung in den Einstellungen',
  'Daten-Doktor repariert kaputte Einträge, Tippfehler-Jahre und Routinen ohne Rhythmus; Schnappschuss vor riskanten Schritten',
  'Import wird vorab geprüft (Struktur, verbotene Schlüssel, IBAN-Muster); Schema-Migrationen mit Versionsnummer',
  'Unter der Haube: gemeinsame Helfer, 2 versteckte Fehler behoben (Namenskonflikt, überschriebenes history), 45 Testabschnitte + CI'
];
function news30Card() {
  if (S.settings.newsSeen === 'r30') return '';
  return `<section class="card wide b10-news"><h2>Neu: Stufen 21–30<small>100 Verbesserungen</small></h2><ul>${B30_NEWS.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="hint">Probier es aus: tippe oben <b>+ Test morgen 9 Uhr</b> und drücke Enter.</div>
    <div class="row"><button class="btn" data-act="b30News">Verstanden</button><button class="btn ghost" data-act="b27Pal">Palette öffnen</button></div></section>`;
}
/* alte Neuigkeiten-Karte (11–20) durch die neue ersetzen */
if (HUB_CARDS.todayTop) { const i = HUB_CARDS.todayTop.findIndex(f => f.name === 'news20Card'); if (i >= 0) HUB_CARDS.todayTop.splice(i, 1, news30Card); else HUB_CARDS.todayTop.unshift(news30Card); }
{ const j = B3_CARDS.findIndex(x => x[0] === 'news20Card'); if (j >= 0) B3_CARDS.splice(j, 1, ['news30Card', 'Was ist neu (21–30)']); else B3_CARDS.push(['news30Card', 'Was ist neu (21–30)']); }
HUB_ACTS.push(act => {
  if (act === 'b30News') { S.settings.newsSeen = 'r30'; save(); return true; }
  if (act === 'b20Prof') { setTimeout(() => { const h = S.settings.hideCards || []; if (h.includes('news30Card')) { S.settings.hideCards = h.filter(x => x !== 'news30Card'); save(); } }, 0); }
  return false;
});
