---
round: 1
title: Geometrie pro Dienst
status: approved answers, awaiting build go-ahead
---
# Geometrie pro Dienst
Problem: Wer zwischen Diensten wechselt, zieht das Overlay jedes Mal neu auf. Netflix will man groß, YouTube nebenbei klein in der Ecke, aber Größe, Ort und Deckkraft gelten heute für alle Dienste gleich.
Ziel: Wer es einschaltet, muss beim Wechsel zwischen Diensten nichts mehr neu aufziehen.
Fertig, wenn:
- [ ] Ausgeschaltet verhält sich floawty genau wie heute (Standard)
- [ ] Eingeschaltet öffnet Netflix nach YouTube ohne Ziehen in seiner Größe
- [ ] Shorts und TikTok drehen weiter hochkant wie heute
- [ ] Ein Neustart öffnet den letzten Dienst so, wie er zuletzt war
- [ ] Eine alte Einstellungsdatei läuft ohne Verlust weiter

Vorher: flow: YouTube klein in der Ecke -> Netflix öffnen -> Overlay groß ziehen -> zurück zu YouTube -> wieder klein ziehen!
Nachher: flow: „Pro Dienst merken“ an! -> Netflix öffnen -> passt sofort! -> zurück zu YouTube -> passt sofort!

mock: bar"Pro Dienst merken" line"Größe" chip"an"! line"Ort" chip"aus"! line"Deckkraft" chip"an"!

## Entschieden
- Jeder Dienst merkt sich seine Werte, nur in der Floaty-Ansicht, Standard aus
- Drei Schalter im Bereich „Allgemein“, unter „Dienste wach halten“: Größe, Ort, Deckkraft, einzeln
- Größe an, Ort aus: das Overlay wächst aus der eingeschnappten Ecke (wie beim Drehen); Ort an, Größe aus: nur verschieben
- Erster Besuch eines Dienstes: er übernimmt, wie das Overlay gerade ist, und merkt sich danach die eigenen Werte
- Zurück zu den Kacheln: das Overlay bleibt, wie es beim Dienst war
- Fenstermodus behält eine gemeinsame Größe
- Hochkant-Größe (bei „getrennt“) ebenfalls pro Dienst; ein Short in der YouTube-Kachel zählt zu YouTube
- Der Deckkraft-Hotkey ändert nur den offenen Dienst, wenn Deckkraft pro Dienst an ist
- Eigene Kacheln merken sich wie Dienste; Löschen der Kachel vergisst ihre Werte
- Ausschalten behält die gemerkten Werte; „Alle Daten zurücksetzen“ löscht sie
- Wach gehaltene Dienste springen beim Zurückwechseln ebenso
- Der Wechsel springt sofort, ohne Animation
- Deckkraft pro Dienst geht in den Export, Größe und Ort nicht
- Fehlt der Monitor eines Dienstes, öffnet er ohne gemerkten Ort (`geometry::restore`)
- Werte pro Dienst liegen in einem neuen Schlüssel oberster Ebene; ältere Versionen behalten ihn (`Settings.extra`)

## Plan-Schritte
1. Speicherformat vom `advisor` prüfen lassen (schwer umkehrbar)
2. Reine Logik in Rust: Werte pro Dienst merken, nachschlagen, prüfen (Unit-Tests zuerst)
3. Anwenden beim Öffnen, beim Wechsel zu einem wachen Dienst und beim Drehen
4. Drei Schalter im Einstellungsbereich, Texte EN und DE, Export
5. Versteckter App-Test: YouTube → Netflix → YouTube stellt beide Größen wieder her
6. tech-window, CHANGELOG, unabhängiges Review
