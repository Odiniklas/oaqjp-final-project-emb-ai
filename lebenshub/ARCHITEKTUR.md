# Lebenshub – Architektur

Eine Web-App ohne Build-Schritt: Klassische `<script>`-Dateien teilen sich den globalen Namensraum. Läuft als PWA und als Claude-Artefakt (`tools/build_artifact.py` packt alles in eine HTML-Datei).

## Ladereihenfolge (index.html)

1. **Basis**: `sched.js` (Terminlogik, auch im Service Worker), `unpack.js`, `docs.js`
2. **Fachmodule**: `fin`, `bank`, `radar`, `finplan`, `life`, `pension`, `know`, `tiktok`, `prompts*`, `research`, `work`, `projects`, `agents`, `brain`, `health`, `bridge`, `mail`, `weather`, `live`, `lage`, `review`, `music`, `photos`, `cal`, `chat`, `mind`, `voice`
3. **Ausbaustufen**: `boost.js`, `boost2.js` … `boost30.js` (Stufe 26 brauchte keine Datei)
4. **Speicher und Start**: `store.js` (Claude-Datenbank, Inbox), `startup.js`, `app.js` (Zustand `S`, `render()`, `save()`, Aktionen)

**Regeln für Ausbaustufen**

- Kein Zugriff auf `S` oder `C` beim Laden der Datei: beide existieren erst ab `app.js`.
- Funktionen aus `app.js` (`render`, `save`, `openDlg`, `jobAct`, `importBackup`) werden erst in `DOMContentLoaded` umhüllt.
- Funktionen aus früheren Dateien (`calDay`, `sysText`, `hubCards`, `b21Scan` …) dürfen sofort umhüllt werden.
- Globale Namen bekommen ein Präfix (`b27…`). Der Test prüft auf Doppelungen und darauf, dass kein Name ein Browser-Objekt wie `history` oder `location` überschreibt.

## Erweiterungspunkte (boost.js)

| Hook | Zweck |
|---|---|
| `HUB_CARDS[tab] = [fn]` | Karten je Bereich (`today`, `todayTop`, `work`, `money`, `settings`, …). `fn()` liefert HTML oder `''`. |
| `HUB_ACTS.push(fn(act, btn))` | Klick-Aktionen über `data-act`. Gibt `true` zurück, wenn die Aktion behandelt wurde. |
| `HUB_TOOLS.push(fn(name, args))` | Werkzeuge für Odi. Liefert `{label, result}`; das Schema steht in `BOOST_TOOLS`. |
| `B3_CARDS.push([fnName, Label])` | Schalter zum Ein- und Ausblenden einer Karte, mit Suche in der Befehlspalette |
| `B25_SCHEMA.feld = [] \| {}` | Typ eines neuen Felds in `S`; falsche Typen werden beim Laden repariert |
| `B25_MIG.push({v, n, fn})` | Datenmigration mit Schemaversion `S.sv` |

**Gemeinsame Helfer**

- `hubChat(text)`: Chat mit vorbefülltem Text öffnen.
- `hubCopy(text, msg)`: kopieren, mit Dialog als Rückfall.
- `hubN(n, 'Tag', 'Tage')`: Zahl mit passender Einzahl oder Mehrzahl.
- `data-enter="<Selektor>"` an einem Eingabefeld: Enter klickt den angegebenen Knopf.
- Weitere: `bxDays`, `bxList`, `bxPrio`, `esc`, `uid`, `openDlg`, `dlgBtns`, `toast`.

## Darstellung

`render()` baut den aktiven Bereich neu auf. `hubCards()` ist mehrfach umhüllt:

- Stufe 10: Fehler fangen, `data-card` setzen, Kartenbudget mit „Mehr“.
- Stufe 9: Fokus-Modus.
- Stufe 19: Automatik.
- Stufe 20: oberes Budget.

`save()` speichert lokal und in Claude und rendert danach selbst. Ein weiteres `render()` direkt nach `save()` ist überflüssig.

Leistungswerte:

- Alle Bereiche rendern in unter 5 ms (Stufe 24: Zwischenspeicher für Routinen-Zustände in `sched.js`).
- In den Einstellungen gibt es dafür die Karte „Leistung“.

## Daten

- `S.lists[k]`: Listen laut `C` in `app.js`, Einträge der Form `{id, n, t, d, s, done}`.
- `S.routines`: wiederkehrende Aufgaben.
- `S.settings`: Einstellungen.
- Zusatzfelder je Stufe stehen in `B25_SCHEMA`.
- Schreibzugriffe von außen laufen nur über die Inbox (`inbox`-Sammlung). `hub/state` und die einzelnen Teile werden nie direkt überschrieben.
- Datenschutz:
  - Keine IBAN und keine Konto-, Depot-, Kunden- oder Policennummern.
  - Die Datenschutz-Karte maskiert solche Nummern, die Import-Prüfung warnt davor.
  - Die CI scannt den Code nach IBAN-Mustern.

## Design

Farben kommen nur aus Tokens:

- Grundfarben: `--bg`, `--card`, `--tx`, `--mut`, `--bd`.
- Akzent: `--ac`, `--ac2`, `--acb` (Knöpfe).
- Status: `--ok`, `--wr`, `--amb`, `--info`.

Hell, Dunkel und Glas definieren jeweils alle Tokens. Die Akzentfarbe setzt `--ac` am Wurzelelement.

Der Test prüft:

- Jedes verwendete Token ist definiert.
- Der Kontrast liegt bei mindestens 4,5:1, in hell und dunkel.
- axe-core findet in keinem Bereich einen Verstoß.

## Tests

- **Lokal**: `node lebenshub/tests/run.js` startet alle 46 Abschnitte. `node lebenshub/tests/run.js 40-45` startet nur einen Teil.
- **Prüfung auf Barrierefreiheit** (axe-core): läuft mit, wenn `axe-core` installiert ist oder `AXE_PATH` gesetzt ist.
- **CI** (`.github/workflows/lebenshub-tests.yml`): Syntaxprüfung, Datenschutz-Scan und alle Tests.

Was die Tests abdecken:

- Rechenlogik und Terminlogik, als Unit-Test ohne Browser.
- Werkzeug-Verträge.
- Ein Knopf-Fuzz über rund 430 Knöpfe.
- Alle Karten, einmal mit leerem und einmal mit vollem Zustand.
- Layout: nichts ragt aus Karten.
- Navigation, Import-Prüfung und Migrationen.

## Neue Stufe anlegen

1. Datei `boostNN.js` anlegen (Kopfkommentar mit den zehn Punkten). Dann in `index.html` und in die `ASSETS` von `sw.js` eintragen und die Version in `sw.js` hochzählen.
2. Karten, Aktionen und Werkzeuge über die Hooks registrieren. Neue Felder in `S` in `B25_SCHEMA` eintragen.
3. Einen Testabschnitt `if (sec(NN)) { … }` vor `finally` in `tests/run.js` ergänzen.
4. `node lebenshub/tests/run.js` ausführen, dann `python3 lebenshub/tools/build_artifact.py <ziel.html>`.
