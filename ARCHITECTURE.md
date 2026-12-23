# Architektur

Status: Vorschlag, nicht freigegeben

Browseranwendung, zunächst ohne Backend. Vorgeschlagen: TypeScript, React, Vite, eigenständige Simulationsengine, Recharts, IndexedDB und Vitest. GitHub Pages als mögliche Veröffentlichung.

## Prinzipien
Simulation von UI trennen. Expliziter Spielzustand, nachvollziehbare Zustandsübergänge, reproduzierbare Zufallsereignisse mit Seed, versionierte Spielstände. Geldbeträge in ganzzahligen Cent abbilden. Automatisierte Tests für Haushaltsidentitäten, Abstimmungen und Ereignisfolgen.

Keine Frameworkinstallation oder Implementierung vor Freigabe. Hosting, Speicherformat und Modulgrenzen noch zu entscheiden.
