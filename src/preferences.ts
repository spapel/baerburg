import { type City, type Person, slate, type Plan, clamp } from "./model";
import { mix } from "./identity";
// Local preferences by project, plus a small independent variation per mandate.
export const weights = [
  [3, 6, 0, 3, 20, -6, 9, -3, 8, 2, 6, 5],
  [12, -8, 3, 20, 3, 13, 0, 12, 0, 6, 8, -2],
  [4, -8, 18, 4, 0, 5, -12, 16, -14, 20, 15, -14],
  [0, 20, -4, 2, 3, 2, 10, 3, 13, 0, -5, 9],
  [4, 5, 4, 7, 5, 6, 4, 5, 5, 4, 3, 4],
  [0, 16, -6, 3, 20, 1, 7, 0, 13, -4, 3, 8],
  [10, -8, 3, 16, 1, 20, -3, 12, 0, 5, 6, 0],
  [6, 4, 5, 6, 4, 4, 5, 5, 4, 5, 4, 3],
];
export function weight(c: City, i: number, id: number) {
  const spread = i === 4 || i === 7 ? 29 : 7;
  return (
    weights[i][id] +
    (mix(c.identitySeed + i * 100 + id) % spread) -
    Math.floor(spread / 2)
  );
}
export function favorite(c: City, i: number) {
  const scores = weights[i].map((_, id) => weight(c, i, id));
  return scores.indexOf(Math.max(...scores));
}
export function motive(m: Person) {
  const scores = [
    m.honesty + m.analysis,
    m.loyalty + m.lead,
    m.venality + 100 - m.honesty,
  ];
  return (["public", "party", "private"] as const)[
    scores.indexOf(Math.max(...scores))
  ];
}
export function leaning(c: City, p: Plan, m: Person, score: number) {
  const ids = slate(p);
  const interest = motive(m);
  const personal = ids.reduce((a, id) => a + ((mix(m.face + id) % 19) - 9), 0);
  const tilt =
    interest === "party"
      ? (score - 50) * 0.18
      : interest === "public"
        ? (ids.includes(c.initiative) ? 10 : 0) -
          (c.debt / c.population > 95000 ? 6 : 0)
        : m.venality / 10 - 4;
  return clamp(
    score +
      personal +
      tilt +
      (m.loyalty - 50) / 5 +
      (m.drive - 50) / 6 +
      (m.honesty - 50) / 9,
  );
}
