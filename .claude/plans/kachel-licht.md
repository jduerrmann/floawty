---
round: 1
title: Kachel-Licht folgt der Maus
---
# Kachel-Licht folgt der Maus
Problem: Beim Hover leuchtete das Licht im oberen Viertel der Kachel, nicht unter der Maus. Nur der helle Rand folgte.
Ziel: Das Licht sitzt sichtbar unter der Maus, überall auf der Kachel, auch auf dem Namen; der Hover fühlt sich runder an.
Fertig, wenn:
- [ ] Die stärkste Aufhellung liegt bei jeder Mausposition unter der Maus, auch am Namen
- [ ] In Ruhe, bei Tastaturfokus und mit „Animationen aus“ hält der Name AA (4,5:1)
- [ ] Kein Scrollbalken, keine Ecke verlässt die Kachel, auch beim Klick (Tests grün)
- [ ] Licht gleitet nach, Kachel kippt weich zurück, Klick drückt ein, Logo-Schatten fällt vom Licht weg

Vorher: ![Heute: Licht klebt oben](shots/kachel-licht/today-light.png)
Nachher: ![D: volles Licht unter der Maus, auch auf dem Namen](shots/kachel-licht/e-light.png)

## Entschieden
- Licht überall gleich hell, auch auf dem Namen (Variante D). Beim Hover fällt der Name bis 2,6:1 (hell) bzw. 3,3:1 (dunkel); gilt auch für eigene Seiten, deren einziges Erkennungszeichen der Name ist
- Extras: Licht gleitet nach, Kachel kippt weich zurück (380 ms), Klick drückt ein, Logo-Schatten fällt vom Licht weg
- Licht größer und heller: 36 % Weiß auf 50 × 42 % statt 28 % auf 45 × 32 %
- Farbiges Leuchten bleibt wie heute
- Tastaturfokus und „Animationen aus“: Licht fest oben mittig, Name hält AA
- Test misst, dass die stärkste Aufhellung unter der Maus liegt; der Fokus-Test hält AA
- RAM-Messung und Kontrasttest über alle Dienstfarben: nicht nötig (deine Antwort „egal“)

## Plan (freigegeben am 28.11.2026)
1. Tests zuerst: Licht unter der Maus, Klick drückt ein, ⋯ bleibt beim Klick und Zurückkippen auf der Fläche, Schatten in `tilt.ts`
2. `tiles.css`, `tokens.css`, `style.css`, `tilt.ts` umbauen
3. `npm run check`, Tech-Note, Entscheidung `tiles-tilt-with-light`, CHANGELOG
4. Unabhängiges Review, dann alle versteckten App-Tests
5. Commit-Vorschlag
