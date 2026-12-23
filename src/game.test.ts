import { expect, test } from "vitest";
import { start, sizes, simulate, period, rhythm, encode, decode } from "./game";
test("crisis overrides election and returns to calendar", () => {
  expect(rhythm(false, 7)).toBe("quarter");
  expect(rhythm(false, 6)).toBe("month");
  expect(rhythm(true, 2)).toBe("week");
  const week = period("2027-12-29", "week");
  expect(week.date).toBe("2028-01-05");
  expect(week.amount(36500)).toBe(300 + Math.round((36500 * 4) / 366));
  expect(period(week.date, "month").date).toBe("2028-02-01");
  expect(period("2028-02-01", "quarter").date).toBe("2028-04-01");
});
test.each(["quarter", "month"] as const)(
  "no cent drift across leap year in %s mode",
  (mode) => {
    let date = "2028-01-01",
      sum = 0;
    for (let i = 0; i < (mode === "quarter" ? 4 : 12); i++) {
      const p = period(date, mode);
      sum += p.amount(1234567);
      date = p.date;
    }
    expect(sum).toBe(1234567);
    expect(date).toBe("2029-01-01");
  },
);
import {
  clock,
  budget,
  rules,
  forbidden,
  month,
  tier,
  active,
  seats,
} from "./game";
import { votes, valid, chairs } from "./politics";
import { satisfaction, ratings, press } from "./society";
import { respond, severe } from "./crisis";
test.each(sizes)("reproducible, playable deficit at %i", (size) => {
  const c = start(size);
  expect(c).toEqual(start(size));
  expect(valid(c, c.coalition)).toBe(true);
  expect(simulate(c).balance).toBeLessThan(0);
  expect(simulate(c).next.cash).toBeGreaterThan(0);
  expect(simulate(c, { fee: 4500, ally: 1, promise: 3 }).passed).toBe(true);
});
test("inaction costs satisfaction, overlapping groups differ", () => {
  const c = start(5000),
    next = simulate(c).next;
  expect(satisfaction(next)).toBeLessThan(satisfaction(c));
  expect(c.residents.some((r) => r.tags.length >= 3)).toBe(true);
  expect(new Set(ratings(next)).size).toBe(10);
  expect(next.trend[0]).toBeCloseTo(ratings(next)[0] - ratings(c)[0]);
  expect(satisfaction(simulate(c, { action: "Dialog" }).next)).toBeGreaterThan(
    satisfaction(next),
  );
});
test("staff are a recurring expense and must train before helping", () => {
  const c = start(5000),
    h = simulate(c, { hire: 0, office: 1 });
  expect(h.next.service).toBe(simulate(c).next.service);
  expect(budget(h.next).payroll).toBe(rules.wage);
  expect(h.expense - simulate(c).expense).toBeGreaterThan(rules.hiring);
  expect(simulate(h.next).next.service).toBeGreaterThan(
    simulate(simulate(c).next).next.service,
  );
  let full = c;
  for (let i = 0; i < 5; i++)
    full = simulate(full, { hire: 0, office: i }).next;
  expect(simulate(full).balance).toBeLessThan(0);
  expect(() => simulate(full, { hire: 0, office: 0 })).toThrow();
});
test("XOR is enforced both within packages and across turns", () => {
  const c = start(5000);
  expect(() => simulate(c, { project: 0, second: 1 })).toThrow();
  const result = simulate(c, { project: 0 });
  expect(result.passed).toBe(true);
  expect(() => simulate(result.next, { project: 1 })).toThrow();
  expect(active(result.next, 0)).toBe(false);
});
test("grant reduces capital requirement and operating costs follow completion", () => {
  const c = start(5000);
  const a = simulate(c, { project: 0, sponsor: 0 });
  expect(a.balance).toBeGreaterThan(simulate(c, { project: 0 }).balance);
  let city = a.next;
  for (let i = 0; i < 6 && !active(city, 0); i++) city = simulate(city).next;
  expect(budget(city).maintenance).toBeGreaterThan(0);
  const late = a.next;
  late.works[0].deadline = 0;
  expect(simulate(late).next.log.join()).toContain("zurückgefordert");
});
test("council votes, vetoes, membership, chair replacement and loss of trust", () => {
  const c = start(5000);
  expect(valid(c, [0, 1, 6])).toBe(false);
  expect(forbidden(c, { party: 0 })).toBeTruthy();
  expect(forbidden(c, { party: 6 })).toBeFalsy();
  expect(votes(c, { project: 5 }).some((m) => m.party === 0)).toBe(false);
  const chair = seats(c, 0).find((m) => m.chair)!;
  chair.suspicion = 100;
  chairs(c);
  expect(chair.chair).toBe(false);
  c.promises = [{ party: 1, project: 0, due: month(c.date) + 1 }];
  expect(simulate(c).next.trust[1]).toBeLessThan(c.trust[1]);
  c.trust.fill(0);
  expect(simulate(c, { fee: 4500 }).passed).toBe(false);
});
test("resignation preserves town, separates elections and switches rhythms", () => {
  const c = start(5000);
  let x = simulate(c, { motion: "Rücktritt" }).next;
  expect(x.interim).toBeTruthy();
  expect(x.councilDue).toBe(c.councilDue);
  expect(clock(x).mode).toBe("month");
  x.threats[2] = 80;
  expect(clock(x).mode).toBe("week");
  x.threats.fill(0);
  expect(clock(x).mode).toBe("month");
  for (let i = 0; i < 20 && x.interim; i++) x = simulate(x).next;
  expect(x.mayor.id).not.toBe(c.mayor.id);
  expect(x.debt).toBeGreaterThanOrEqual(c.debt);
  expect(clock(x).mode).toBe("quarter");
  expect(x.mayorDue).not.toBe(x.councilDue);
});
test("regular elections, thresholds and emergency priority", () => {
  const c = start(5000);
  c.mayorDue = month(c.date) + 6;
  expect(clock(c).mode).toBe("month");
  c.mayorDue = c.councilDue = month(c.date) + 1;
  const next = simulate(c).next;
  expect(next.council.length).toBe(31);
  expect(next.mayorDue).toBe(c.mayorDue + 60);
  expect([1200, 2400, 3900, 9999, 10000, 23456, 50000].map(tier)).toEqual([
    1000, 2000, 3000, 5000, 10000, 20000, 50000,
  ]);
});
test("pandemic causes staffing or supply shocks, aid breaks chain", () => {
  const c = start(30000);
  c.seed = 1;
  c.threats[2] = 100;
  c.supply = 20;
  const relief = structuredClone(c);
  respond(c, {}, 7 / 365);
  respond(relief, { action: "Notdienst" }, 7 / 365);
  expect(severe(c)).toBe(true);
  expect(c.log.join()).toContain("Kettenreaktion");
  expect(relief.threats[2]).toBeLessThan(c.threats[2]);
  expect(c.injured).toBeGreaterThan(relief.injured);
});
test("investigations and press coverage", () => {
  const c = start(5000);
  c.council[0].corrupt = true;
  const next = simulate(c, {
    action: "Ermittlung",
    target: c.council[0].id,
  }).next;
  expect(next.scandal).toBeGreaterThan(70);
  expect(next.stories[0].level).toBe(2);
  expect(next.stories[0].checked).toBe(false);
  press(next, { action: "Recherche" }, 0);
  expect(next.stories[0].checked).toBe(true);
  expect(next.stories[0].quote).toBeTruthy();
});
test("cash identity and reproducible save migration", () => {
  const v1 = {
    size: 5000,
    population: 5001,
    open: 2,
    date: "2031-04-01",
    cash: 0,
    debt: 410000000,
    remainder: 0.5,
  };
  const c = decode(JSON.stringify({ version: 1, city: v1 }));
  expect(c).toMatchObject(v1);
  expect(c.staff.length).toBe(3);
  const r = simulate(c);
  expect(r.next.cash - r.next.debt).toBe(
    c.cash - c.debt + r.income - r.expense,
  );
  expect(simulate(decode(encode(c)))).toEqual(r);
  expect(() => decode(encode({ ...c, open: -1 }))).toThrow();
  expect(() => decode('{"version":3}')).toThrow();
  expect(() => decode("{")).toThrow();
});
test.each([0, 10])(
  "health emergency at %i triggers interim administration",
  (health) => {
    const c = start(3000);
    c.mayor.health = health;
    const next = simulate(c).next;
    expect(next.interim).toBe("Amt");
    expect(next.log.join()).toContain(health ? "Amtsunfähigkeit" : "Tod");
    expect(forbidden(next, { project: 1 })).toBeTruthy();
  },
);
test("unpopular mayor can be removed and a council can dissolve separately", () => {
  const c = start(3000);
  c.trust.fill(0);
  expect(simulate(c, { motion: "Abwahl" }).next.interim).toBe("Amt");
  const next = simulate(c, { motion: "Ratsauflösung" }).next;
  expect(next.interim).toBe("Rat");
  expect(next.mayorDue).toBe(c.mayorDue);
});
test("supervision limits spending, but not recurring revenue", () => {
  const c = start(5000);
  c.debt = rules.supervision * c.population;
  expect(forbidden(c, { project: 0 })).toBeTruthy();
  expect(forbidden(c, { hire: 0, office: 0 })).toBeTruthy();
  expect(forbidden(c, { fee: 3000 })).toBeFalsy();
});
test("project support varies among residents independently of their tags", () => {
  const c = start(3000);
  const r = c.residents[0];
  c.residents[1] = { ...r, need: r.opposes, opposes: r.need };
  c.works.push({ id: r.need, days: 300, active: true, deadline: 0, grant: 0 });
  const next = simulate(c, { action: "Wartung" }).next;
  expect(next.residents[0].mood).toBeGreaterThan(next.residents[1].mood);
});
