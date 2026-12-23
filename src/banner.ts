import type { City } from "./model";
export function landscape(c: City) {
  const season = Math.floor((Number(c.date.slice(5, 7)) % 12) / 3);
  return {
    season: ["Winter", "Frühling", "Sommer", "Herbst"][season],
    sky: ["#dbe9f5", "#d6eee0", "#ffedc5", "#f6d5bd"][season],
    hill: ["#eaf6ff", "#82bd95", "#77af82", "#d29251"][season],
    buildings:
      c.population < 2000
        ? 3
        : c.population < 5000
          ? 5
          : c.population < 10000
            ? 7
            : 9,
    towers:
      c.population >= 20000 ? Math.min(8, Math.floor(c.population / 5000)) : 0,
    fire: c.threats[1] > 0,
    flood: c.threats[0] > 0,
  };
}
