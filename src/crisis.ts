import {
  type City,
  type Plan,
  active,
  clamp,
  crisisNames,
  facilities,
  log,
  random,
  rules,
} from "./model";
export const severity = (c: City) => Math.max(...c.threats);
export const severe = (c: City) => severity(c) >= rules.severe;
// Damage can propagate along multiple supply and personnel dependencies.
const chains = [
  [5, 6, 11],
  [12, 11],
  [3, 11, 12, 13],
  [4, 11],
  [3],
  [6, 7, 8],
  [2, 11],
  [3, 9],
  [5, 9],
  [10],
  [13],
  [3],
  [1],
  [10],
];
const capacityMap = [
  [2, 3, 11],
  [0, 1, 12],
  [8, 10, 13],
  [3, 4, 7],
  [0, 5, 6, 8],
];
export function capacities(c: City) {
  return facilities.map((name, i) => {
    const threats = capacityMap[i].map((j) => c.threats[j]);
    const staff = clamp(
      98 - (i < 3 ? c.threats[i + 11] : threats[1]) * 0.7 + c.service * 0.06,
      15,
    );
    const capacity = Math.max(
      1,
      Math.round(
        (((c.population / 1000) *
          (8 +
            c.service / 15 +
            c.infrastructure / 18 +
            (active(c, [3, 4, 4, 3, 2][i]) ? 4 : 0)) *
          staff) /
          100) *
          (0.65 + c.supply * 0.0035),
      ),
    );
    const demand = Math.ceil(
      (c.population / 1000) *
        (11 +
          threats.reduce((a, b) => a + b) / 7 +
          (i === 0 ? (c.injured * 1000) / c.population : 0)),
    );
    return { name, staff, capacity, demand, load: demand / capacity };
  });
}
export function respond(c: City, p: Plan, f: number) {
  const busy = capacities(c);
  const aid = p.action === "Notdienst" && c.supply >= 10;
  const peak = severity(c);
  const drain = Math.max(...busy.map((b) => b.load));
  const days = f * 365;
  c.supply = clamp(
    c.supply +
      (100 - c.supply) * f -
      (c.threats[7] + c.threats[3]) * f * 2 +
      (p.action === "Vorsorge" ? 28 : 0) -
      (aid ? 10 : 0),
  );
  const links = c.threats.map(() => 0);
  c.threats.forEach((v, i) => {
    if (v < rules.severe) return;
    for (const j of chains[i]) {
      const chance = clamp(
        (drain - 1) * 0.09 + (100 - c.supply) / 250,
        0.08,
        0.72,
      );
      if (!c.threats[j] && random(c) < chance && !aid) links[j] = 35 + v * 0.32;
    }
  });
  c.threats = c.threats.map((v, i) => {
    if (links[i]) log(c, "Kettenreaktion · " + crisisNames[i]);
    const relief =
      (aid ? 24 : 0) +
      days * (0.8 + c.service / 140 + c.solidarity / 180 + c.supply / 180);
    return clamp(Math.max(links[i], v - relief));
  });
  if (
    random(c) <
    1 - Math.exp(-rules.risk * f * (1 + (100 - c.infrastructure) / 100))
  ) {
    const i = Math.floor(random(c) * crisisNames.length);
    c.threats[i] = clamp(
      48 + random(c) * 48 - (active(c, [2, 4, 3][i]) ? 20 : 0) - c.supply / 10,
    );
    log(c, "Neue Lage · " + crisisNames[i]);
  }
  if (c.supply < 15) c.threats[3] = Math.max(46, c.threats[3]);
  const harm =
    peak > 40
      ? Math.round(
          (((peak - 40) *
            Math.min(days, 14) *
            Math.max(1, drain) *
            c.population) /
            2000000) *
            (aid ? 0.25 : 1),
        )
      : 0;
  const dead = Math.min(
    c.population - 1,
    Math.floor(harm * Math.max(0, drain - 1) * 0.09),
  );
  c.injured = Math.ceil(c.injured * Math.exp(-days / 14) + harm);
  if (c.injured === 1 && !harm) c.injured = 0;
  c.deaths += dead;
  c.population -= dead;
  c.grief = clamp(c.grief * (1 - f) + dead * 5 + harm * 0.15);
  c.solidarity = clamp(c.solidarity * (1 - f) + harm * 0.3 + (aid ? 5 : 0));
  if (harm)
    log(
      c,
      harm +
        " Verletzte, " +
        dead +
        " Todesfälle. Auslastung und Notdienst beeinflussen die Folgen.",
    );
  c.infrastructure = clamp(c.infrastructure - peak * f * 0.35);
}
