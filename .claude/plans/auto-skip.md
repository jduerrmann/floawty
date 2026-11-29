---
round: 3
title: Intro überspringen
status: freigegeben
---
# Intro, Abspann und Werbe-Knopf überspringen
Problem: Bei Serien unterbricht dich in jeder Folge das Intro, der Rückblick und der Abspann. Bei Werbung mit „Überspringen“-Knopf musst du ebenfalls ans kleine Fenster.
Ziel: Serien und Videos laufen im Overlay durch, ohne dass du für Intro, Abspann oder einen Überspringen-Knopf ans Fenster musst.
Fertig, wenn:
- [ ] Intro und Rückblick laufen bei Netflix, Prime Video, Disney+ und Crunchyroll ohne deinen Klick vorbei
- [ ] Mit Schalter an drückt floawty den Überspringen-Knopf einer Werbung auf YouTube und Prime Video
- [ ] Werbung ohne Knopf läuft immer ganz, nichts wird blockiert, versteckt, stumm, gekürzt oder vorgespult
- [ ] Findet floawty den Knopf nicht, läuft alles ganz normal weiter

| Was erscheint | heute | danach |
|---|---|---|
| „Intro überspringen“, „Nächste Folge“ | du klickst | floawty drückt, je Schalter |
| „Überspringen“ bei Werbung (YouTube, Prime Video) | du klickst oder schaust zu | floawty drückt, wenn der Werbe-Schalter an ist |
| Werbung ohne Knopf (Netflix, Shorts, TikTok) | läuft ganz | läuft ganz |
| Hotkey Strg+Alt+Umschalt+S | – | drückt jeden sichtbaren dieser Knöpfe |

## Entschieden
- Automatik plus Hotkey; vier Serien-Schalter (Intro, Rückblick, nächste Folge, „Schaust du noch?“) und ein eigener Schalter „Werbung überspringen, sobald der Dienst es anbietet“, alle aus
- Schalter nur in den Einstellungen, kein Knopf in der Leiste, kein Hinweis nach dem Sprung
- floawty drückt sofort, auch mit der Maus über floawty; nichts, solange floawty versteckt ist, die Einstellungen offen sind oder der Dienst ruht
- Hotkey Strg+Alt+Umschalt+S drückt jeden sichtbaren dieser Knöpfe, auch mit allen Schaltern aus; ohne Knopf passiert nichts
- Serien-Knöpfe nie während Werbung; ohne sicheres Zeichen „keine Werbung“ drückt floawty keinen
- Invariante 7 bekommt eine Ausnahme: der Überspringen-Knopf, den der Dienst selbst freigibt, per Schalter oder Hotkey; Wortlaut freigegeben am 2026-11-29
- Nie Vorspulen, Stummschalten, Verstecken oder Beschleunigen; ignoriert ein Dienst den Klick, versucht floawty nichts anderes
- Shorts und TikTok bleiben unverändert
- Erst Netflix, Prime Video, Disney+, Crunchyroll; Werbe-Knopf auf YouTube und Prime Video
- Knöpfe über Attribute, nicht über Text; alles in Export und Import

## Plan
1. sk-01: Live-Test aller Player und der YouTube-Werbung ohne Anmeldung; Einstellungen, Hotkey, Export, Regeln, Skip-Baustein und Netflix
2. sk-02: Crunchyroll und Disney+
3. sk-03: Prime Video, Serien-Knöpfe und Werbe-Knopf vor Filmen
4. sk-04: YouTube, Werbe-Knopf (entfällt, wenn YouTube den Klick ignoriert)
