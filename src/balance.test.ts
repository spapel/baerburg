import { test, expect } from "vitest";
import { simulate, start, type Plan, supervised, month, sizes } from "./game";
import { satisfaction } from "./society";
test.each(sizes)(
  "eight years at %i",
  (size) => {
    const results = [];
    for (const style of ["idle", "hire", "mix"]) {
      let c = start(size);
      let rounds = 0;
      while (month(c.date) < 2035 * 12) {
        let p: Plan = {};
        if (!c.interim && !supervised(c)) {
          if (style === "hire" && c.open) p = { hire: 0, office: rounds % 5 };
          if (style === "mix") {
            if (!c.fee) p = { fee: 4500, ally: 1, promise: 0 };
            else if (!c.works.length) p = { project: 0, sponsor: 0 };
            else if (c.infrastructure < 55) p = { action: "Wartung" };
            else if (c.protest > 30) p = { action: "Dialog" };
            else if (c.cash > size * 6000 && c.open)
              p = { hire: 0, office: rounds % 5 };
          }
        }
        c = simulate(c, p).next;
        expect(
          Number.isSafeInteger(c.debt) &&
            Number.isSafeInteger(c.cash) &&
            Number.isSafeInteger(c.population),
        ).toBe(true);
        expect(++rounds).toBeLessThan(430);
      }
      results.push(c);
      console.log(
        size,
        style,
        c.population,
        Math.round(c.cash / size / 100),
        Math.round(c.debt / size / 100),
        Math.round(satisfaction(c)),
        c.fee,
        c.works.length,
      );
    }
    const [idle, hired, mixed] = results;
    expect(hired.debt).toBeGreaterThan(idle.debt);
    expect(satisfaction(mixed)).toBeGreaterThan(satisfaction(idle));
    expect(mixed.debt).toBeLessThan(idle.debt);
    expect(mixed.works.some((w) => w.active)).toBe(true);
  },
  30000,
);
