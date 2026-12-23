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

## Spielen · Version 0.2

Wähle die Gemeindegröße und bei Bedarf unter „Startkoalition“ eine eigene Mehrheit. Du beginnst als direkt gewählter parteiloser Bürgermeister. Es gibt kein festes Spielende. Auch nach einer Wahlniederlage spielst du in derselben Gemeinde weiter.

1. **Lage** zeigt den letzten Abschluss, die laufenden Jahreskosten und Bürgerbegehren. In jedem Bereich siehst du die Finanzvorschau und die Zufriedenheit der zehn überlappenden Gruppen. Auf dem Handy stehen diese Werte oberhalb der Bereichsauswahl.
2. **Rat** bündelt Gebühren und bis zu zwei Projekte. Pro Fläche kannst du nur eine Alternative wählen. Ein Zuschuss gilt für das erste Projekt. Für eine Mehrheit brauchst du 16 Stimmen. Öffne eine Fraktion, um Interessen, Vorsitz und Mitglieder zu sehen. Eine Zusage kann Stimmen bringen, doch bei Wortbruch sinkt das Vertrauen.
3. **Personal** zeigt die Auslastung und Bewerbungen. Gehälter fallen sofort an, Entlastung erst nach der Einarbeitung. **Politik** erlaubt Koalitionswechsel, Parteibeitritt und Anträge auf Neuwahlen.
4. **Krisen** zeigt akute Gefahren und Engpässe. Im **Pressespiegel** findest du ungeprüfte Meldungen. In jedem Bereich kannst du unten ein Verwaltungsgeschäft auswählen, etwa Notdienst, Recherche oder Ermittlung. Die Maßnahme findet auch bei einer Niederlage im Rat statt.
5. „Zurücksetzen“ verwirft die Planung. Erst der Rundenabschluss setzt sie um. Die Finanzvorschau setzt die Zustimmung des Rats voraus. Ereignisse, Ermittlungen und Rückforderungen können das Ergebnis ändern.

Der Browser speichert lokal unter `baerburg` beim Start und nach jedem Abschluss. Version 0.2 übernimmt Bevölkerung, Zeit, Wanderungsrest, offene Stellen, Liquidität und Schulden aus 0.1. Besetzte Stellen werden den Ämtern reihum zugeteilt. Rat, Personen und Wahlfristen entstehen neu. Beim nächsten Abschluss wird Version 2 geschrieben. Ein Neustart ersetzt den alten Stand erst mit „Neu starten“. Kein Cloud-Sync. Verborgene Werte sind im Spiel ausgeblendet, im lokalen JSON technisch einsehbar.

## Prüfungen und Veröffentlichung

`npm test` umfasst die Einzeltests und 21 Achtjahresläufe. Für die Ergebniszeilen mit Einwohnerzahl, Liquidität und Schulden je Starteinwohner in Euro, Zufriedenheit, Gebühr in Cent und Projektzahl nutze `npx vitest run src/balance.test.ts --reporter=verbose`.

Nach `npm run build -- --base=/baerburg/` testet `npm run test:browser` den Produktionsbuild mit Chromium bei 360 und 1.280 Pixeln Breite. Standardpfad ist `/usr/bin/chromium`, alternativ `CHROMIUM_PATH` setzen. Der Test startet einen kurzlebigen lokalen Server und nutzt isolierte Browserprofile.

Jeder Push auf `main` startet [Tests, Build, Veröffentlichung und Dateivergleich](.github/workflows/pages.yml). GitHub Pages liefert die gebauten Dateien aus `gh-pages` aus.

[Modellannahmen](MODELL.md) · [Designentscheidungen](DESIGN_DECISIONS.md) · [Architektur](ARCHITECTURE.md)
