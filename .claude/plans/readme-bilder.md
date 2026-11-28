# README mit animierten Bildern

Ziel: Wer das Repo öffnet, versteht in wenigen Sekunden, was floawty tut, und findet den Download.

Fertig, wenn:
- [ ] ein animiertes Titelbild zeigt das Overlay über anderer Arbeit
- [ ] jedes Bild passt zu hellem und dunklem GitHub und steht still bei „weniger Bewegung“
- [ ] das README nennt den echten Stand (v0.1.0-rc.1) und verlinkt den Download
- [ ] keine externen Ressourcen in den Bildern, zusammen unter 300 KB

![Entwurf Titelbild](shots/readme/hero-desktop.svg)

## Entschieden (Runde 1 und Chat, 2026-11-28)
- Titelbild: Desktop-Szene (Overlay über einem Editor); App-Nahaufnahme mit Kacheln weiter unten
- Bilder von Hand gezeichnet; Farben und Qualle aus `tokens.css` und dem Brand-Logo übernommen
- Eigene Bilder für: Durchsichtigkeit und Durchklicken, Einrasten und mehrere Monitore, Auto-Modus, Kacheln
- Im Overlay schwimmt die floawty-Qualle statt eines echten Videos
- Kachelbild zeigt die nachgezeichneten Logos wie in der App; Hinweis unter „License“ bleibt
- Auto-Modus-Bild: Anspielung auf das „Ablenkungs-Video“-Klischee, die Qualle als Endless-Runner auf drei Spuren, eigene Grafik, kein Nachbau eines bestimmten Spiels
- Bilder in `assets/readme/`, hell/dunkel per `prefers-color-scheme`, Stillstand bei `prefers-reduced-motion`
- Schleifen 8 bis 12 s, ruhig, kein Blinken; Text im Bild englisch und wenige Wörter
- Badges: Lizenz, neuestes Release, Windows 10/11 (shields.io)
- Aufbau bleibt: Features, Promises, Install, Contributing, License
- Szenen zeigen nur echtes Verhalten: Deckkraft-Regler in der Leiste (10–100 %), Durchklick-Punkt in der Ecke mit Hinweis „Click-through is on – Ctrl+Alt+Shift+D turns it off“, Einrasten an Kanten und Ecken
- Veralten: In `knowledge-base` steht, welche Bilder welche Oberfläche zeigen und dass sie bei Änderungen nachgezeichnet werden

## Nicht Teil dieses Plans
- Animiertes Intro beim ersten Start der App (Idee aus Runde 1): eigene Aufgabe, berührt Start, Ressourcen und Messung

## Plan
1. `assets/readme/hero.svg`: Desktop-Szene fertig, hell und dunkel
2. `see-through.svg`, `snap.svg`, `auto-mode.svg`, `tiles.svg`
3. README umbauen: Badges, Status und Download, Bilder an den Abschnitten
4. Im Browser hell, dunkel und mit reduzierter Bewegung prüfen, Größe messen
5. Knowledge-Base-Notiz zu den README-Bildern, Commit-Vorschlag `docs(readme): …`
