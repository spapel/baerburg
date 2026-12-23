# Bärburg – Regieren heißt entscheiden.

[Bärburg direkt im Browser spielen](https://spapel.github.io/baerburg/)

Eine kommunale Managementsimulation im Browser. Als direkt gewählter parteiloser Bürgermeister entscheiden Sie über den Haushalt einer fiktiven Gemeinde. Es gibt kein festes Spielende.

## Start

Mit Node.js 24 und npm im Projektordner ausführen.

```sh
npm install
npm run dev
```

Die von Vite ausgegebene Adresse öffnen. `npm test` startet die Vitest-Suite, `npm run build` prüft die Typen und erstellt die Browseranwendung in `dist/`. Kein Backend erforderlich.

## Spielen · Version 0.3

Wähle die Gemeindegröße, gib einen fiktiven Namen ein und prüfe die Startkoalition. Du beginnst als direkt gewählter parteiloser Bürgermeister. Beim Amtswechsel übernimmst du den Nachfolger in derselben Gemeinde.

1. **Gespräche.** Klicke im Kreisdiagramm auf eine Fraktion. Der Vorsitz erklärt sein Lieblingsprojekt und die Haltung zum Bürgerbegehren. Frage nach Verdachtsmomenten. Ein abgeschlossenes Gespräch oder eine Nachfrage bringt einmal je Fraktion und Runde einen Beziehungspunkt.
2. **Lage.** Prüfe Finanzen, Zufriedenheit, Bürgerbegehren und Pressespiegel. Die Finanzvorschau setzt die Zustimmung zu allen Anträgen voraus. Unbekannte Schäden und Rückforderungen können den Saldo verändern.
3. **Planung.** Vergleiche unter „Rat“ die Prognosen für Gebühren und Projekte. Wähle je Fläche eine Nutzung. Ein Antrag kann bis zu zwei Projekte mit einer Gebühr verbinden. Du kannst einer Fraktion einen späteren Beschluss zusagen. Einstellungen unter „Personal“ und Neuwahlanträge unter „Politik“ werden einzeln beraten.
4. **Tagesordnung.** Klicke nach jedem Entwurf auf „Auf die Tagesordnung“. Mit den Pfeilen setzt du Prioritäten. „Ändern“ holt einen Punkt als Entwurf zurück. Nach dem Bearbeiten kannst du ihn wieder einreichen. Die Mülltonne zieht ihn zurück.
5. **Verwaltung.** Eine Handlungskarte je Runde ist ohne Abstimmung möglich. Auch ein abgelehnter Ratsantrag verhindert die Ausführung der Karte nicht. Unter „Krisen“ findest du Auslastung und Engpässe. Im Bereich „Politik“ kannst du die Koalition und Mitgliedschaft ändern.
6. **Ratssitzung.** Starte die Sitzung, lies die Wortmeldungen und wähle bis zu zwei Argumente je Punkt. „Jetzt abstimmen“ zeigt das Ergebnis. Öffne eine Fraktion für die Einzelstimmen. Mit „Weiter“ geht es zum nächsten Punkt. Bei ausgeschöpftem Budget wird eine gesperrte Vorlage protokolliert. Erst „Runde abschließen“ lässt die Zeit weiterlaufen. Auch bei leerer Tagesordnung ist ein Abschluss möglich.

Der Browser speichert lokal unter `baerburg` im Format 3. Entwurf, Tagesordnung, Gespräche, Redebeiträge und Abstimmungen bleiben beim Neuladen erhalten. Unter „Lage“ findest du die letzten zwölf Sitzungsprotokolle. Spielstände aus 0.2 erhalten eine leere Tagesordnung und stabile Porträts. Für 0.1 werden Bevölkerung, Datum, Wanderungsrest, offene Stellen, Liquidität und Schulden übernommen, die neueren Systeme initialisiert. Ein Neustart ersetzt den alten Stand erst mit „Neu starten“. Kein Cloud-Sync. Verborgene Eigenschaften sind im lokalen JSON technisch einsehbar.

## Prüfungen und Veröffentlichung

`npm test` umfasst die Einzeltests und 21 Achtjahresläufe. Für die Ergebniszeilen mit Einwohnerzahl, Liquidität und Schulden je Starteinwohner in Euro, Zufriedenheit, Gebühr in Cent und Projektzahl nutze `npx vitest run src/balance.test.ts --reporter=verbose`.

Nach `npm run build -- --base=/baerburg/` testet `npm run test:browser` den Produktionsbuild mit Chromium bei 360 und 1.280 Pixeln Breite. Standardpfad ist `/usr/bin/chromium`, alternativ `CHROMIUM_PATH` setzen. Der Test startet einen kurzlebigen lokalen Server und nutzt isolierte Browserprofile.

Jeder Push auf `main` startet [Tests, Build, Veröffentlichung und Dateivergleich](.github/workflows/pages.yml). GitHub Pages liefert die gebauten Dateien aus `gh-pages` aus.

[Modellannahmen](MODELL.md) · [Designentscheidungen](DESIGN_DECISIONS.md) · [Architektur](ARCHITECTURE.md)
