# Architektur

Status: Vorschlag, nicht freigegeben

Browseranwendung, zunächst ohne Backend. Vorgeschlagen: TypeScript, React, Vite, eigenständige Simulationsengine, Recharts, IndexedDB und Vitest. GitHub Pages als mögliche Veröffentlichung.

## Prinzipien
Simulation von UI trennen. Expliziter Spielzustand, nachvollziehbare Zustandsübergänge, reproduzierbare Zufallsereignisse mit Seed, versionierte Spielstände. Geldbeträge in ganzzahligen Cent abbilden. Automatisierte Tests für Haushaltsidentitäten, Abstimmungen und Ereignisfolgen.

Issue #1 beauftragt den Browser-Prototyp. Der MVP nutzt React, TypeScript, Vite und Vitest. Der UI-unabhängige Kern liegt in src/game.ts. Für einen Spielstand genügt vorerst localStorage mit versioniertem JSON. GitHub Pages veröffentlicht über gh-pages. Version 0.2 trennt den Kern in Modell, Kalender, Politik, Verwaltung, Gesellschaft und Krisen. Die UI plant Aktionen, simulate verarbeitet sie auf einer Kopie des Stadtzustands. Details in MODELL.md.

## 0.3

`meeting.ts` steuert Entwurf, Agenda, Beratung, Beschluss und Rundenabschluss. Die Übergänge arbeiten auf Kopien. `City.desk` ist Teil des versionierten Spielstands. Beschlüsse reservieren Mittel, `finish` übergibt die genehmigten Geschäfte an `simulate` und verbucht die Sitzung genau einmal. `preferences.ts` trennt öffentliche Fraktionsgewichte und individuelle Motive. `chamber.tsx` rendert Gespräche, Tagesordnung, Sitzung und Protokolle. Darstellung und Namenspools verwenden gespeicherte Kennungen ohne Verbrauch des Zufallsstroms der Simulation.
