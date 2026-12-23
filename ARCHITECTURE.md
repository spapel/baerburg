# Architektur

Status: Vorschlag, nicht freigegeben

Browseranwendung, zunächst ohne Backend. Vorgeschlagen: TypeScript, React, Vite, eigenständige Simulationsengine, Recharts, IndexedDB und Vitest. GitHub Pages als mögliche Veröffentlichung.

## Prinzipien
Simulation von UI trennen. Expliziter Spielzustand, nachvollziehbare Zustandsübergänge, reproduzierbare Zufallsereignisse mit Seed, versionierte Spielstände. Geldbeträge in ganzzahligen Cent abbilden. Automatisierte Tests für Haushaltsidentitäten, Abstimmungen und Ereignisfolgen.

Issue #1 beauftragt den Browser-Prototyp. Der MVP nutzt React, TypeScript, Vite und Vitest. Der UI-unabhängige Kern liegt in src/game.ts. Für einen Spielstand genügt vorerst localStorage mit versioniertem JSON. Hosting bleibt offen.
