import { expect, test } from "vitest";
import {
  start,
  encode,
  decode,
  projects,
  parties,
  seats,
  type City,
  type Plan,
  sizes,
} from "./game";
import { valid, compatible } from "./politics";
import { landscape } from "./banner";
import { pools } from "./identity";
import { motive, favorite, weight } from "./preferences";
import {
  begin,
  preview,
  chat,
  conflict,
  enqueue,
  move,
  current,
  argue,
  vote,
  onward,
  finish,
  objection,
  persuasion,
} from "./meeting";

test.each(sizes)("start coalition, press and portraits in %i", (size) => {
  const c = start(size, undefined, "Jana Test");
  expect(valid(c, c.coalition)).toBe(true);
  expect(Math.max(...parties.map((_, i) => seats(c, i).length))).toBeLessThan(
    16,
  );
  expect(valid(c, [0, 0])).toBe(false);
  for (const i of [0, 1, 2, 3, 6]) expect(compatible(c, [i, 5])).toBe(false);
  expect(compatible(c, [0, 6])).toBe(false);
  expect(compatible(c, [4, 5, 7])).toBe(true);
  c.founding = false;
  c.trust.fill(60);
  expect(compatible(c, [0, 6])).toBe(true);
  expect(new Set(c.council.map((m) => m.name)).size).toBe(31);
  for (const m of [...seats(c, 0), ...seats(c, 5)]) {
    expect(pools.first).toContain(m.name.split(" ")[0]);
    expect(pools.last).toContain(m.name.split(" ")[1]);
  }
  expect(c.stories.length).toBeGreaterThan(1);
  expect(c.stories[0].headline).toContain("Jana Test");
  expect(c.stories.every((s) => s.quote && !s.checked)).toBe(true);
  expect(c.initiative).toBeGreaterThanOrEqual(0);
  expect(decode(encode(c)).council).toEqual(c.council);
});
test("names vary independently from competence and faction goals", () => {
  const a = start(5000, undefined, "X", 1),
    b = start(5000, undefined, "X", 2);
  expect(a.council.map((m) => m.name)).not.toEqual(
    b.council.map((m) => m.name),
  );
  expect(a.council.map((m) => m.skill)).toEqual(b.council.map((m) => m.skill));
  expect(weight(a, 2, 9)).toBeGreaterThan(weight(a, 2, 8));
  expect(favorite(a, 0)).toBe(4);
  expect(favorite(a, 1)).toBe(3);
  expect(new Set(sizes.map((n) => favorite(start(n), 4))).size).toBeGreaterThan(
    1,
  );
});
test("one bonus per faction and round survives reload", () => {
  const c = start(3000);
  const first = chat(c, 0);
  expect(chat(decode(encode(first)), 0).trust[0]).toBe(51);
  expect(chat(finish(begin(first)), 0).trust[0]).toBe(52);
  expect(c.trust[0]).toBe(50);
});
test("previews are pure and use public signals, not motives", () => {
  const c = start(3000),
    saved = encode(c);
  const x = preview(c, { project: 7 });
  expect(x.effects.length).toBe(10);
  expect(x.scores.length).toBe(8);
  expect(x.cost).toBe(projects[7].cost * c.population);
  expect(encode(c)).toBe(saved);
  const m = c.council[0];
  m.honesty = 0;
  m.venality = 100;
  expect(motive(m)).toBe("private");
  expect(preview(c, { project: 7 })).toEqual(x);
});
test("XOR, reordering and withdrawal are durable", () => {
  const c = enqueue(enqueue(start(1000), { project: 6 }), { project: 9 });
  expect(conflict(c, { project: 7 })).toContain("Fläche");
  const next = move(decode(encode(c)), 1, 0);
  expect(next.desk.agenda[0].project).toBe(9);
  expect(conflict(move(next, 1), { project: 7 })).toBe("");
  expect(c.works).toHaveLength(0);
});
function prepare(p: Plan) {
  const c = start(5000);
  c.trust.fill(100);
  c.coalition = [0, 1, 2, 3, 4, 7];
  return enqueue(c, p);
}
test("arguments affect outcomes and cannot be farmed mid-session", () => {
  const c = begin(enqueue(start(5000), { project: 0 }));
  const a = argue(c, 1),
    b = decode(encode(a));
  expect(() => argue(b, 1)).toThrow();
  expect(() => finish(b)).toThrow();
  expect(() => argue(argue(b, 2), 3)).toThrow();
  expect(persuasion(b, b.council[0], current(b), 1)).not.toBe(0);
  const before = vote(c).desk.session!.items[0];
  const after = vote(argue(b, 4)).desk.session!.items[0];
  expect(after.ballots.map((x) => x.choice)).not.toEqual(
    before.ballots.map((x) => x.choice),
  );
  expect(before.ballots.some((x) => x.choice === "Enthaltung")).toBe(true);
  expect(before.ballots.some((x) => x.speech === "Keine Wortmeldung")).toBe(
    true,
  );
  expect(before.ballots).toHaveLength(31);
  expect(after.passed).toBe(
    after.ballots.filter((x) => x.choice === "Ja").length >= 16,
  );
});
test("sequential authorizations exhaust funds without ticking twice", () => {
  const c = enqueue(prepare({ project: 0 }), { project: 3 });
  c.cash = 0;
  const v = vote(begin(c));
  expect(v.works[0].id).toBe(0);
  expect(v.date).toBe(c.date);
  expect(() => vote(v)).toThrow();
  const next = onward(decode(encode(v)));
  expect(objection(next)).toContain("Ausgabenrahmen");
  const done = finish(onward(vote(next)));
  expect(done.date).toBe("2027-04-01");
  expect(done.works).toHaveLength(1);
  expect(done.desk.history[0].items).toHaveLength(2);
  expect(done.debt).toBeGreaterThan(c.debt + projects[0].cost * c.population);
});
test("rejection leaves fees and works unchanged, admin still runs", () => {
  const c = prepare({ project: 0, fee: 1500 });
  c.trust.fill(0);
  c.desk.draft = { action: "Wartung" };
  const done = finish(onward(vote(begin(c))));
  expect(done.works).toHaveLength(0);
  expect(done.fee).toBe(0);
  expect(done.infrastructure).toBeGreaterThan(c.infrastructure);
});
test("version two gains a desk and stable faces, migration keeps people", () => {
  const source = JSON.stringify({ version: 2, city: start(2000) }, (k, v) =>
    ["identitySeed", "desk", "face", "founding"].includes(k) ? undefined : v,
  );
  const c = decode(source);
  expect(c.desk.agenda).toEqual([]);
  expect(c.mayor.face).toBeTypeOf("number");
  expect(decode(encode(c))).toEqual(c);
});
test("season, skyline, fire and flood match the city", () => {
  const c: City = start(1000);
  expect(landscape(c)).toMatchObject({
    season: "Winter",
    fire: false,
    flood: false,
    towers: 0,
  });
  c.threats[1] = 80;
  c.population = 30000;
  c.date = "2028-07-01";
  expect(landscape(c)).toMatchObject({
    season: "Sommer",
    fire: true,
    towers: 6,
  });
});
test("a range of starts offers both standard and alternative majorities", () => {
  const cities = Array.from({ length: 30 }, (_, seed) =>
    start(1000, undefined, "", seed),
  );
  expect(cities.every((c) => valid(c, c.coalition))).toBe(true);
  expect(cities.some((c) => valid(c, [4, 5, 7]))).toBe(true);
  expect(new Set(cities.map((c) => seats(c, 0).length)).size).toBeGreaterThan(
    1,
  );
});
test("private gains create clues without identifying a motive publicly", () => {
  const c = prepare({ project: 4 });
  c.council.forEach((m, i) => {
    m.honesty = 0;
    m.venality = 100;
    m.loyalty = 70;
    m.drive = 90;
    m.face = i;
  });
  const result = vote(begin(c));
  expect(result.protest).toBeGreaterThan(c.protest);
  expect(result.council.some((m) => m.suspicion > 25)).toBe(true);
  expect(JSON.stringify(result.desk.session!.items)).not.toMatch(
    /venality|corrupt|private/,
  );
  const end = finish(onward(result));
  const research = finish(
    begin({ ...end, desk: { ...end.desk, draft: { action: "Recherche" } } }),
  );
  expect(research.log.join()).toContain("Interessenkonflikte");
});
test("authorized hire costs are posted once, reloading after a vote is safe", () => {
  const c = prepare({ hire: 0, office: 0 });
  c.council.forEach((m) => {
    m.honesty = 100;
    m.venality = 0;
  });
  const voted = vote(begin(c));
  expect(voted.desk.session!.items[0].passed).toBe(true);
  const done = finish(onward(decode(encode(voted))));
  expect(done.staff).toHaveLength(1);
  expect(done).toEqual(finish(onward(voted)));
  const other = start(5000);
  other.coalition = c.coalition;
  other.trust = c.trust;
  other.council = c.council;
  const baseline = finish(begin(other));
  const outlay = baseline.cash - baseline.debt - (done.cash - done.debt);
  expect(outlay).toBeGreaterThan(700000 + 1100000);
  expect(outlay).toBeLessThan(700000 + 1300000);
});
test("transport alternatives change preferences and exclude competing work", () => {
  const c = prepare({ project: 9 });
  expect(conflict(c, { project: 8 })).toBeTruthy();
  expect(preview(c, { project: 9 }).effects).not.toEqual(
    preview(c, { project: 8 }).effects,
  );
  expect(finish(onward(vote(begin(c)))).works[0].id).toBe(9);
});
