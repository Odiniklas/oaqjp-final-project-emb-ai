# Health-Brücke: Apple Health → Lebenshub (kostenlos, ohne Abo – Ersatz für athletedata)

So kommen Schlaf, Ruhepuls, HRV, Schritte, Aktivenergie und Gewicht jeden Morgen automatisch ins Gesundheits-Cockpit:
**Uhr → Apple Health → iPhone-Kurzbefehl → Google Drive → Lebenshub** (liest beim Öffnen einmal täglich).

Dauer: einmalig ca. 10–15 Minuten. Bezeichnungen können je nach iOS-Version leicht abweichen.

## 1. Uhr mit Apple Health verbinden
- **Xiaomi (Mi Fitness):** Mi-Fitness-App → Profil → *Drittanbieter-Dienste* bzw. *Daten teilen* → **Apple Health** einschalten und alle Kategorien erlauben.
- **Garmin (später):** Garmin-Connect-App → Mehr → Einstellungen → *Verbundene Apps* → **Apple Health** → alle Datentypen erlauben.
- Prüfen: In der **Health**-App unter *Durchsuchen* sollten Schritte, Schlaf und Herz erscheinen. Welche Werte ankommen, hängt von der Uhr ab (HRV liefern nicht alle Uhren).

## 2. Google Drive vorbereiten
1. **Google-Drive-App** installieren und anmelden.
2. In der **Dateien**-App → *Durchsuchen* → *…* → *Bearbeiten* → **Google Drive einschalten**.
3. In Google Drive einen Ordner **Lebenshub** anlegen.
4. In Claude: *Einstellungen → Connectors* → **Google Drive** (neu) verbinden.

## 3. Kurzbefehl bauen (App „Kurzbefehle“ → „+“ → Name: *Lebenshub Gesundheit*)
Für jeden Wert die Aktion **„Health-Samples suchen“** hinzufügen (Suchfeld unten: „Health“):

| Wert | Typ | Filter / Einstellungen | danach |
|---|---|---|---|
| Schritte | Schritte | Startdatum *liegt in den letzten* **1 Tagen** | „Statistik berechnen“ → **Summe** |
| Schlaf | Schlafanalyse | Startdatum *in den letzten 1 Tagen*; Filter **Wert ist nicht „Im Bett“** und **Wert ist nicht „Wach“** | „Details von Health-Samples abrufen“ → **Dauer**, dann „Statistik berechnen“ → **Summe** |
| Ruhepuls | Ruheherzfrequenz | letzte 1 Tage, Sortieren nach *Startdatum, neueste zuerst*, **Limit 1** | – |
| HRV | Herzfrequenzvariabilität | letzte 1 Tage | „Statistik berechnen“ → **Durchschnitt** |
| Aktivenergie | Aktive Energie | letzte 1 Tage | „Statistik berechnen“ → **Summe** |
| Gewicht | Gewicht | letzte **7** Tage, neueste zuerst, **Limit 1** | – |
| Training | Trainings (Workouts) | letzte 1 Tage | „Details abrufen“ → **Dauer**, „Statistik berechnen“ → **Summe** (Minuten oder Sekunden – der Hub rechnet um) |
| VO2max | VO₂max | letzte **30** Tage, neueste zuerst, **Limit 1** | – (optional) |
| Körperfett | Körperfettanteil | letzte **30** Tage, neueste zuerst, **Limit 1** | – (optional) |
| Distanz | Gehen + Laufen Distanz | letzte 1 Tage | „Statistik berechnen“ → **Summe** (km oder m) |

Tipp: Nach jeder Aktion das Ergebnis über das Variablen-Menü umbenennen (z. B. „Schritte“, „Schlaf“ …).

Dann:
1. **„Datum formatieren“**: *Aktuelles Datum*, Format **Eigenes** → `yyyy-MM-dd` (Variable „Tag“).
2. **„Text“** mit genau diesem Inhalt (die Werte als Variablen einsetzen):
   ```
   Lebenshub Gesundheit
   Datum: [Tag]
   Schlaf: [Schlaf]
   Ruhepuls: [Ruhepuls]
   HRV: [HRV]
   Schritte: [Schritte]
   Aktivenergie: [Aktivenergie]
   Gewicht: [Gewicht]
   Training: [Training]
   VO2max: [VO2max]
   Körperfett: [Körperfett]
   Distanz: [Distanz]
   ```
3. **„Name festlegen“**: `lebenshub-gesundheit-[Tag].txt`
4. **„Datei sichern“**: *Fragen, wo gesichert werden soll* **aus**, Ziel **Google Drive → Lebenshub**, *Überschreiben* **an**.
5. Kurzbefehl **einmal von Hand starten** und alle Health-Zugriffe **erlauben**. In Google Drive sollte die Datei erscheinen.

Fehlt ein Wert (z. B. HRV), bleibt die Zeile leer – das ist in Ordnung. Schlaf darf in Sekunden, Minuten oder Stunden ankommen; der Hub rechnet um.

## 4. Jeden Morgen automatisch
Kurzbefehle → **Automation** → **+** → **Tageszeit** → z. B. **08:00**, täglich → **Sofort ausführen** → Kurzbefehl *Lebenshub Gesundheit* auswählen.

## 5. Im Lebenshub einschalten
Lebenshub → **Gesundheit** → **„Apple Health verbinden“** antippen und den Zugriff auf Google Drive **erlauben**. Ab dann holt der Hub die Werte beim Öffnen einmal täglich selbst; „Apple Health abrufen“ holt sie sofort.

## 6. Verlauf nachholen (einmalig, empfohlen)
Damit Bereitschaft, Belastung und Gewichtstrend sofort rechnen können, die letzten 30 Tage einmal nachliefern:
1. Kurzbefehl **duplizieren** und *Lebenshub Verlauf* nennen.
2. Ganz oben **„Wiederholen“** mit **30** Durchläufen einfügen; alle Health-Aktionen in die Schleife ziehen.
3. In der Schleife das Datum über **„Datum anpassen“** (Aktuelles Datum − *Wiederholungsindex* Tage) setzen und bei jeder Suche *Startdatum ist* dieser Tag statt „letzte 1 Tage“ wählen.
4. Der Text-Block bleibt gleich (mit `Datum: [Tag]`); nach der Schleife **„Text kombinieren“** mit Leerzeile als Trenner.
5. Speichern als `lebenshub-gesundheit-verlauf.txt` in Google Drive → Lebenshub. Der Hub übernimmt alle Tage auf einmal.

Alternativ geht auch JSON: `{"tage":[{"datum":"2026-12-01","schlaf":7.4,"schritte":9876,"gewicht":74.8}, …]}`.

## 7. Was der Hub daraus macht (Gesundheit → „Health-Brücke · Coach“)
- **Bereitschaft (0–100):** HRV und Ruhepuls gegen deine eigene 30-Tage-Basis, dazu Schlaf und Muskelkater → *Hart möglich / Normal / Locker / Erholung zuerst*.
- **Belastung 7 ↔ 28 Tage:** Trainingsminuten (sonst Aktivenergie); 0,8–1,3 = grüner Bereich, über 1,5 = zu schnell gesteigert.
- **Gewicht Ø 7 Tage** gegen den Pfad 75 → 72 kg bis 26.01.2027.
- **Woche:** Trainingstage, Ø Schlaf, Ø Schritte.
- **Heute:** Trainingsvorschlag aus deinem Wochenplan, angepasst an die Bereitschaft (Hand schonen bis zur Physio-Freigabe).
Die Kurzfassung steht auch den Claude-Jobs zur Verfügung (Gesundheits-Check am Sonntag).
