import { favorite, weight, leaning } from "./preferences";
import {
  type City,
  type Plan,
  clamp,
  list,
  log,
  majority,
  month,
  parties,
  random,
  recruit,
  rules,
  seats,
  slate,
  projects,
} from "./model";

// Fictional local caucuses. Each has a flagship, a red line and a fee preference.
export const platforms = [
  [4, 5, 1],
  [0, 1, -1],
  [2, 1, 1],
  [1, 2, -1],
  [3, 4, -1],
  [4, 2, -1],
  [5, 1, -1],
  [3, 5, 1],
];
export function elect(c: City, initial = false) {
  const counts = parties.map(() => 0);
  for (let n = 0; n < 31; n++) {
    const quotients = c.poll.map((v, i) => v / (2 * counts[i] + 1));
    counts[quotients.indexOf(Math.max(...quotients))]++;
  }
  const used = new Set([c.mayor, ...c.council, ...c.staff].map((m) => m.name));
  c.council = counts.flatMap((count, i) =>
    list(count, (j) => ({
      ...(seats(c, i)[j] ?? recruit(c, i, used)),
      party: i,
      chair: false,
    })),
  );
  chairs(c, true);
  c.coalition = [];
  // Start with a plausible local alliance, then include compatible partners as needed.
  for (const i of [0, 1, 7, 2, 3, 4, 5, 6]) {
    if (!counts[i] || !compatible(c, [...c.coalition, i])) continue;
    c.coalition.push(i);
    if (valid(c, c.coalition)) break;
  }
  if (!valid(c, c.coalition)) c.coalition = [];
  if (!initial)
    log(
      c,
      "Neuer Rat gewählt. " +
        (c.coalition.length
          ? "Mehrheit gefunden."
          : "Neue Koalition erforderlich."),
    );
}
export function compatible(c: City, ids: number[]) {
  const conflicts = [
    [0, 6],
    [0, 5],
    [1, 5],
    [2, 5],
    [3, 5],
    [6, 5],
  ];
  return conflicts.every(
    ([a, b]) =>
      !ids.includes(a) ||
      !ids.includes(b) ||
      (!c.founding && c.trust[a] >= 55 && c.trust[b] >= 55),
  );
}
export const valid = (c: City, ids: number[]) =>
  new Set(ids).size >= 2 &&
  compatible(c, ids) &&
  ids.every((i) => seats(c, i).length) &&
  majority(c, c.council.filter((m) => ids.includes(m.party)).length);
export function chairs(c: City, quiet = false) {
  parties.forEach((name, i) => {
    const members = seats(c, i);
    if (!members.length) return;
    const old = members.find((m) => m.chair);
    const score = (m: typeof c.mayor) =>
      m.lead * 0.35 +
      m.loyalty * 0.2 +
      m.popularity * 0.3 +
      m.drive * 0.15 -
      m.suspicion +
      (m.chair ? 3 : 0);
    const winner = members.sort((a, b) => score(b) - score(a))[0];
    if (old !== winner && !quiet)
      log(c, name + " wählt " + winner.name + " zum Vorsitz.");
    members.forEach((m) => (m.chair = m === winner));
  });
}
export function support(c: City, p: Plan, i: number) {
  const [, veto, fee] = platforms[i];
  const flag = favorite(c, i);
  const chair = seats(c, i).find((m) => m.chair);
  if (p.motion === "Abwahl")
    return clamp(
      115 -
        c.trust[i] -
        c.mayor.popularity * 0.55 +
        (c.coalition.includes(i) ? -12 : 8),
    );
  if (p.motion === "Ratsauflösung")
    return clamp(
      43 +
        (c.poll[i] - (seats(c, i).length * 100) / c.council.length) * 7 +
        (50 - c.trust[i]) * 0.6,
    );
  if (p.motion === "Rücktritt") return 92;
  if (slate(p).includes(veto)) return 4;
  const deal = p.ally === i && p.promise === flag;
  const price = slate(p).reduce((s, id) => s + projects[id].cost, 0);
  return clamp(
    37 +
      (c.trust[i] - 50) * 0.65 +
      (c.coalition.includes(i) ? 25 : 0) +
      (c.mayor.party === i ? 6 : 0) +
      slate(p).reduce((a, id) => a + weight(c, i, id), 0) +
      (slate(p).includes(flag) ? 9 : 0) +
      (p.hire !== undefined
        ? (p.office === 0
            ? weight(c, i, 4)
            : p.office === 4
              ? weight(c, i, 3)
              : 0) - 4
        : 0) +
      (deal ? (i === 3 ? 28 : 20) + c.mayor.talk / 8 : 0) +
      Math.sign((p.fee ?? c.fee) - c.fee) * fee * 10 -
      price / 850 +
      ((chair?.lead ?? 50) - 50) / 12 -
      c.scandal / 10 +
      (c.mayor.charm - 50) / 14,
  );
}
export function votes(c: City, p: Plan) {
  const scores = parties.map((_, i) => support(c, p, i));
  return c.council.filter((m) => leaning(c, p, m, scores[m.party]) >= 50);
}
export function negotiate(c: City, p: Plan) {
  if (p.coalition && valid(c, p.coalition)) {
    c.trust = c.trust.map((t, i) =>
      clamp(
        t + (p.coalition!.includes(i) ? 0 : c.coalition.includes(i) ? -12 : 0),
      ),
    );
    c.coalition = [...p.coalition];
  }
  if (
    p.party !== undefined &&
    (p.party === -1 ||
      (parties[p.party] && (c.term > 1 || !c.coalition.includes(p.party))))
  )
    c.mayor.party = p.party;
}
export function promises(c: City, p: Plan, passed: boolean, end: string) {
  const now = month(c.date);
  if (
    passed &&
    p.ally !== undefined &&
    p.promise !== undefined &&
    !c.promises.some((x) => x.party === p.ally)
  ) {
    c.promises.push({ party: p.ally, project: p.promise, due: now + 12 });
    log(c, "Zusage an " + parties[p.ally] + ": " + projects[p.promise].name);
  }
  c.promises = c.promises.filter((x) => {
    const kept = c.works.some((w) => w.id === x.project);
    if (!kept && month(end) < x.due) return true;
    c.trust[x.party] = clamp(c.trust[x.party] + (kept ? 9 : -26));
    log(
      c,
      parties[x.party] +
        (kept ? " · Zusage erfüllt" : " · Wortbruch, Vertrauen sinkt"),
    );
    return false;
  });
}
export function succession(c: City, p: Plan, until: string) {
  const now = month(until);
  const backing = c.council.filter(
    (m) => c.trust[m.party] + m.loyalty * 0.3 + c.mayor.popularity * 0.3 < 70,
  ).length;
  const emergency =
    c.mayor.health <= 0
      ? "Tod"
      : c.mayor.health < 20
        ? "Amtsunfähigkeit"
        : p.motion;
  if (!c.interim && emergency) {
    const dissolve = emergency === "Ratsauflösung";
    const yes = dissolve
      ? c.council.filter(
          (m) =>
            c.poll[m.party] > (seats(c, m.party).length * 100) / 31 ||
            c.trust[m.party] < 40,
        ).length
      : emergency === "Abwahl"
        ? backing
        : c.council.length;
    const voted = c.desk.session?.approved.motion === emergency;
    const approved = voted || majority(c, yes);
    log(
      c,
      emergency +
        " · " +
        (voted ? "laut Protokoll. " : yes + " Ja-Stimmen. ") +
        (approved
          ? "Übergangsverwaltung bis zur Neuwahl."
          : "Antrag abgelehnt."),
    );
    if (approved) {
      c.interim = dissolve ? "Rat" : "Amt";
      if (dissolve) c.councilDue = now + 2;
      else c.mayorDue = now + 2;
    }
  }
  if (now >= c.councilDue) {
    elect(c);
    if (c.interim === "Rat") c.interim = false;
    c.councilDue = now + rules.term;
  }
  if (now >= c.mayorDue) {
    const reelected =
      c.interim !== "Amt" && c.mayor.popularity + random(c) * 12 >= 56;
    if (reelected) c.term++;
    else {
      c.mayor = recruit(c);
      c.term = 1;
      c.trust = parties.map(() => 50);
    }
    if (c.interim === "Amt") c.interim = false;
    c.mayorDue = now + rules.term;
    log(c, (reelected ? "Wiederwahl · " : "Amtswechsel · ") + c.mayor.name);
  }
}
