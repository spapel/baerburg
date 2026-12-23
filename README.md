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

## Spielen

Startgröße wählen und Amtszeit beginnen. Im Stadtrat eine Stellenbesetzung beschließen oder vertagen. Die Prognose reagiert sofort. Erst „Quartal abschließen“ setzt den Beschluss um und lässt die Zeit weiterlaufen. Bei knapper Kasse kann die Einstellung zunächst einen Kredit erfordern, spart aber später Vertretungskosten.

Der Browser speichert den Zustand bei Amtsantritt und nach jedem Abschluss automatisch im localStorage der jeweiligen Webadresse (Schlüssel `baerburg`, JSON-Version 1). Eine noch offene Auswahl wird verworfen. „Neustart“ öffnet die Größenwahl, erst „Neu starten“ ersetzt den Spielstand.

## Vorläufiges Modell 0.1

Alle Werte sind Spielannahmen, keine kommunalen Vergleichsdaten. Parameter und reine Zustandsübergänge stehen in [src/game.ts](src/game.ts).

- Beginn am 1. Januar 2027 mit 1.000, 2.000, 3.000, 5.000, 10.000, 20.000 oder 30.000 Einwohnern. Kein Zufall. Je 1.000 Einwohner bleibt anfangs eine von zehn Stellen offen. Der Stellenplan bleibt konstant.
- Start pro Kopf mit 20 € Liquidität und 800 € Schulden. Pro Jahr und Einwohner zu Rundenbeginn 2.000 € Einnahmen und 1.988 € Grundausgaben inklusive regulärer Personalkosten. Jede Vakanz kostet zusätzlich netto 20.000 € jährlich. Damit fehlen anfangs jährlich 8 € pro Kopf.
- Pro Runde kann der Rat eine sofortige Besetzung für einmalig 7.000 € beschließen. Fehlbeträge nach Verbrauch der Liquidität erhöhen die Schulden. Überschüsse bleiben liquide. Zinsen und Tilgung sind ausgeklammert.
- Jahresbeträge werden je Kalenderjahr nach tatsächlichen Tagen anteilig berechnet. Die Differenz der auf Cent gerundeten Beträge bis zum Beginn und Ende des Zeitraums vermeidet Rundungsverluste. Einmalkosten fallen vollständig an.
- Sind nach dem Beschluss mehr als die Hälfte der ursprünglichen Vakanzen offen, sinkt die Bevölkerung um jährlich 0,8 %, sonst wächst sie um 0,8 %. Ganze Personen werden je Runde verbucht, Bruchteile vorgetragen. Mindestens eine Person bleibt.
- Die Oberfläche spielt Quartale. Der Kern unterstützt zusätzlich Monate ab sechs Monaten vor der Wahl und bei schwerer Krise vorrangig sieben Tage. Nach Wochen geht es bis zur nächsten passenden Kalendergrenze. Wahlen, Krisen, Presse, politische Verhandlungen und Wachstumsschwellen sind spätere Ausbaustufen.

[Designentscheidungen](DESIGN_DECISIONS.md) haben Vorrang vor den Entwürfen zu [Vision](VISION.md), [Spielsystemen](GAME_DESIGN.md), [Architektur](ARCHITECTURE.md) und [Roadmap](ROADMAP.md).
