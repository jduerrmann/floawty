---
round: 3
title: floawty Intro
---
# Animiertes Intro mit der Qualle
Problem: Beim ersten Start sieht man sofort den grauen WebView2-Hinweis über gedimmten Kacheln. Die Qualle kennt man nur vom Icon und aus der README.
Ziel: floawty begrüßt beim ersten Start und nach jedem Update mit einem kurzen Intro in seinen Markenfarben, ohne den Start zu bremsen.
Fertig, wenn:
- [x] erster Start: Intro, danach der Hinweis
- [x] erster Start nach einem Update: Intro mit Versionsnummer, danach Kacheln oder der letzte Dienst
- [x] das Fenster erscheint so schnell wie heute (≤ 400 ms)
- [x] bei „Animationen aus“ und reduzierter Bewegung bewegt sich nichts
- [x] Intro passt auch in 240 × 135, der Hinweis zum Überspringen inklusive
- [x] Ruhe-RAM nach dem Intro im Budget von 260 MB, mit und ohne Intro verglichen

```mermaid
flowchart LR
  S[floawty startet] --> V{Version schon gesehen?}
  V -- ja --> K[Kacheln oder letzter Dienst wie heute]
  V -- nein --> I[Intro 2 s, Verlauf, Qualle, Name]
  I --> N{Hinweis schon bestätigt?}
  N -- nein --> H[WebView2-Hinweis] --> K2[Kacheln]
  N -- ja --> D[Kacheln oder letzter Dienst]
```

## Entschieden
- Wann: erster Start und erster Start nach jedem Update (jede andere Versionsnummer, auch Release-Kandidaten)
- Reihenfolge: erst Intro, dann Hinweis
- Look: Verlauf füllt das Fenster, Qualle schwimmt hoch, Schriftzug darunter; nach einem Update „Version x.y.z“ unter dem Namen
- Dauer: etwa 2 s, ein Timer beendet es
- Überspringen: Klick oder Taste; „Klicken zum Überspringen“ klein unten in der Mitte, EN und DE
- Animationen aus oder reduzierte Bewegung: stilles Bild 1 s, dann Schnitt
- Kein Ton, passt sich der Fenstergröße an, verschwindet danach ganz aus der Seite
- Fenster ziehen und Leiste gehen auch während des Intros; ein Klick in der Leiste beendet es und wirkt sofort
- Nach einem Update: erst Intro, dann öffnet der letzte Dienst
- Als gesehen gilt die Version schon beim Start (`introSeenVersion` in settings.json, nicht im Export); „Alle Daten zurücksetzen“ zeigt es wieder; wer von 0.1.0-rc.1 kommt, sieht es einmal
- App-Tests bekommen zentral ein Profil mit gesehener Version, nur die Intro-Tests nicht
- Ruhe-RAM mit und ohne Intro wird verglichen
- Freigabe der Antworten: Runden 1 und 2, 28.11.2026

## Plan
1. Entscheidung „Intro“, ergänzt `jellyfish-brand`, Hook in `decisions.md`; Plan-Karte mit einem Paket
2. Rust zuerst mit Tests: gesehene Version, Intro fällig, Dienst wartet aufs Ende (`intro_finished`, async, einmal wirksam)
3. Seite: Intro in `index.html`, `intro.ts`, `intro.css`, Texte EN/DE in `i18n.ts`
4. App-Tests: erster Start, nach Update, Überspringen; `tests/app.ts` legt Profile mit gesehener Version an
5. `npm run check`, Tech-Notizen, CHANGELOG, unabhängiges Review, versteckte App-Tests
6. Messung nach deinem Ja: Start, Ruhe-RAM mit und ohne Intro, dann Commit-Vorschlag
