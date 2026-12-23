import { expect, test } from "vitest";
import { start, sizes, simulate, period, rhythm, encode, decode } from "./game";

test.each(sizes)("reproducible, recoverable deficit at %i", (size) => {
  let city = start(size);
  expect(city).toEqual(start(size));
  expect(simulate(city).balance).toBeLessThan(0);
  for (let i = 0; i < size / 1000; i++) city = simulate(city, true).next;
  expect(city.open).toBe(0);
  expect(simulate(city).balance).toBeGreaterThan(0);
  expect(() => simulate(city, true)).toThrow();
});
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
test("one-time cost, recurring expenditure and shortfall financing", () => {
  const city = { ...start(1000), cash: 0 };
  const plan = simulate(city, true);
  expect(plan.income).toBe(Math.round((200000000 * 90) / 365));
  expect(plan.expense).toBe(Math.round((198800000 * 90) / 365) + 700000);
  expect(plan.next.cash).toBe(0);
  expect(plan.next.debt - city.debt).toBe(plan.expense - plan.income);
  const after = simulate(plan.next);
  expect(after.next.cash).toBe(after.income - after.expense);
  expect(after.next.debt).toBe(plan.next.debt);
});
test("population moves in whole people, carrying weekly fractions", () => {
  const city = start(1000);
  expect(simulate(city).next.population).toBe(999);
  expect(simulate(city, true).next.population).toBe(1001);
  let current = city;
  for (let i = 0; i < 7; i++) current = simulate(current, false, "week").next;
  expect(current.population).toBe(999);
});
test("save restores deterministic continuation and rejects invalid states", () => {
  const city = simulate(start(3000), true).next;
  expect(simulate(decode(encode(city)))).toEqual(simulate(city));
  expect(() => decode(encode({ ...city, open: -1 }))).toThrow();
  expect(() => decode(JSON.stringify({ version: 2, city }))).toThrow();
  expect(() => decode("{")).toThrow();
});
