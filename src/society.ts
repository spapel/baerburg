import {
  type City,
  type Plan,
  active,
  avg,
  clamp,
  groups,
  list,
  log,
  parties,
  projects,
  random,
  rules,
} from "./model";
import { favorite } from "./preferences";
import { severity } from "./crisis";

export function sample(c: City) {
  return list(320, () => {
    const tags = groups
      .map((_, j) => j)
      .filter(
        (j) =>
          random(c) <
          [0.15, 0.18, 0.31, 0.22, 0.21, 0.08, 0.03, 0.13, 0.16, 0.09][j],
      );
    const draw = () => Math.floor(random(c) * projects.length);
    const need =
      tags.includes(1) && random(c) < 0.6
        ? 0
        : tags.includes(8) && random(c) < 0.6
          ? 3
          : draw();
    return {
      tags,
      need,
      opposes:
        (need + 1 + Math.floor(random(c) * (projects.length - 1))) %
        projects.length,
      preference: Math.floor(random(c) * parties.length),
      sensitivity: random(c),
      taste: random(c),
      mood: 44 + random(c) * 22,
    };
  });
}
export const satisfaction = (c: City) => avg(c.residents.map((r) => r.mood));
export const ratings = (c: City) =>
  groups.map((_, i) =>
    avg(c.residents.filter((r) => r.tags.includes(i)).map((r) => r.mood)),
  );
export function survey(c: City) {
  return projects.map(
    (_, i) =>
      (100 * c.residents.filter((r) => r.need === i && !active(c, i)).length) /
      c.residents.length,
  );
}
export function society(c: City, p: Plan, f: number, idle: boolean) {
  const before = ratings(c);
  const peak = severity(c);
  const media = c.stories
    .slice(0, 3)
    .reduce(
      (a, s) =>
        a +
        s.reach *
          (0.5 + s.support / 100) *
          (s.checked && !s.trueClaim ? -0.01 : 0.004),
      0,
    );
  const scores = parties.map(() => 0);
  const common =
    (c.service - 60) / 9 +
    (c.infrastructure - 58) / 10 +
    (c.solidarity - c.grief) / 18 -
    peak / 14 -
    c.crime / 28 -
    media -
    (idle ? rules.idle : 0);
  const flags = parties.map((_, i) => favorite(c, i));
  for (const r of c.residents) {
    const impact = projects.reduce(
      (sum, _, id) => sum + (active(c, id) ? impactOf(r, id) : 0),
      0,
    );
    const style =
      ((r.taste -
        0.5 +
        (r.tags.includes(3) ? 0.08 : 0) -
        (r.tags.includes(2) ? 0.08 : 0)) *
        (c.mayor.appeal - 50)) /
      16;
    const cost =
      (c.fee / 2300) * (0.4 + r.sensitivity + (r.tags.includes(4) ? 0.5 : 0));
    const change = common + impact + style - cost + (59 - r.mood) * 0.33;
    r.mood = clamp(r.mood + f * (idle ? Math.min(-0.25, change) : change));
    parties.forEach((_, i) => {
      scores[i] += Math.max(
        0.1,
        1 +
          (i === r.preference ? 5 : 0) +
          (flags[i] === r.need ? 1.5 : 0) +
          ((c.coalition.includes(i) ? 1 : -1) * (r.mood - 50)) / 23 +
          c.trust[i] / 100 -
          severeScandal(c, i),
      );
    });
  }
  const total = scores.reduce((a, b) => a + b);
  c.poll = scores.map((v) => (100 * v) / total);
  c.trend = ratings(c).map((v, i) => v - before[i]);
  const needs = survey(c).map((v, i) =>
    c.works.some(
      (w) => Math.floor(w.id / 2) === Math.floor(i / 2) && w.id !== i,
    )
      ? 0
      : v,
  );
  if (c.initiative < 0 && Math.max(...needs) > 15 && satisfaction(c) < 56) {
    c.initiative = needs.indexOf(Math.max(...needs));
    log(c, "Bürgerbegehren für " + projects[c.initiative].name);
  }
  if (c.initiative >= 0) {
    if (!needs[c.initiative] && !active(c, c.initiative)) {
      c.protest = clamp(c.protest + 25);
      log(
        c,
        "Alternative belegt die Fläche. Bürgerbegehren gescheitert, Protest nimmt zu.",
      );
      c.initiative = -1;
    } else if (active(c, c.initiative)) {
      c.initiative = -1;
      c.protest = 0;
      log(c, "Bürgerbegehren erfüllt.");
    } else
      c.protest = clamp(
        c.protest +
          f * (needs[c.initiative] + 58 - satisfaction(c)) -
          (p.action === "Dialog" ? 23 : 0),
      );
  }
  if (c.initiative < 0)
    c.protest = clamp(c.protest - 8 * f - (p.action === "Dialog" ? 23 : 0));
  if (c.protest > 65) c.threats[10] = Math.max(c.threats[10], 45);
  c.crime = clamp(
    c.crime +
      f *
        ((55 - c.service) / 4 +
          c.protest / 16 -
          c.crime / 3 -
          (active(c, 4) ? 6 : 0)),
  );
  c.mayor.popularity = clamp(
    satisfaction(c) +
      (0.5 * c.mayor.charm - 25) / 5 -
      c.scandal / 4 -
      c.protest / 10,
  );
}
function severeScandal(c: City, i: number) {
  return c.council.some((m) => m.party === i && m.suspicion > 50) ? 0.65 : 0;
}
export const papers = [
  { name: "Bärburger Bote", focus: "Alltag", reach: 38, quality: 0.55 },
  { name: "Landesblick", focus: "Haushalt", reach: 64, quality: 0.74 },
  { name: "Bundesreport", focus: "Kontrolle", reach: 92, quality: 0.85 },
];
export function press(c: City, p: Plan, f: number) {
  const unchecked = c.stories.find((s) => !s.checked);
  if (p.action === "Recherche" && unchecked) {
    unchecked.checked = true;
    const hint = c.council
      .filter((m) => m.suspicion > 18)
      .sort((a, b) => b.suspicion - a.suspicion)[0];
    if (hint)
      log(
        c,
        "Recherche · Unbestätigter Hinweis auf mögliche Interessenkonflikte bei " +
          hint.name +
          ". Eine Ermittlung kann den Verdacht prüfen.",
      );
    log(
      c,
      unchecked.headline +
        " · " +
        (unchecked.trueClaim ? "bestätigt" : "widerlegt"),
    );
  }
  const heat = Math.max(
    c.protest,
    severity(c),
    c.scandal,
    c.debt / c.population / 1600,
  );
  if (c.stories.length && random(c) > Math.min(1, f * (3 + heat / 20))) return;
  const level = heat >= 78 ? 2 : heat >= 55 ? 1 : 0;
  const paper = papers[level];
  const facts = [c.service < 60, c.debt > 90000 * c.population, c.scandal > 30];
  const accurate = random(c) < paper.quality;
  const claims = [
    ["Ämter arbeiten zügig", "Lange Wartezeiten im Rathaus"],
    ["Schulden im Rahmen", "Schulden über 900 € pro Kopf"],
    ["Kontrollen ohne größere Affäre", "Schwere Affäre im Rathaus"],
  ];
  const headline = claims[level][Number(accurate === facts[level])];
  const voices = [
    "Frau Kern: „Hier hört doch niemand zu!“",
    "Herr Falk: „Die Akten werden wohl vom Mond aus sortiert!“",
    "Frau Kern: „Wir drohen mit einer Blockade!“",
    "Frau Öz: „Die Lage ist viel schlimmer als berichtet!“",
    "Herr Mohr: „Das Rathaus spielt alles herunter.“",
  ];
  c.stories.unshift({
    level,
    headline,
    quote: voices[Math.floor(random(c) * voices.length)],
    trueClaim: accurate,
    support: clamp(100 - satisfaction(c) + random(c) * 30 - 15),
    checked: false,
    reach: paper.reach,
  });
  c.stories.length = Math.min(8, c.stories.length);
}

export function impactOf(r: City["residents"][number], id: number) {
  const transit = [7, 9, 10].includes(id);
  const travel =
    id < 6
      ? 0
      : (transit ? 1 : -1) *
        ((r.taste - 0.5) * 5 + (r.tags.includes(1) ? 0.8 : 0));
  return (r.need === id ? 7 : 0) - (r.opposes === id ? 5 : 0) + travel;
}
