import { rules } from "./model";
export function rhythm(crisis = false, monthsToElection = Infinity) {
  return crisis
    ? "week"
    : monthsToElection <= rules.notice
      ? "month"
      : "quarter";
}
type Mode = ReturnType<typeof rhythm>;
const day = 86400000;
// Calendar boundaries also handle returning from a week in mid-month.
export function period(date: string, mode: Mode, limit = Infinity) {
  const from = Date.parse(date);
  const d = new Date(from),
    year = d.getUTCFullYear(),
    month = d.getUTCMonth();
  const boundary =
    mode === "week"
      ? from + 7 * day
      : Date.UTC(
          year,
          mode === "month" ? month + 1 : month - (month % 3) + 3,
          1,
        );
  const until = Math.min(boundary, limit);
  const prorate = (annual: number, round: (value: number) => number) => {
    let sum = 0;
    for (let y = year; Date.UTC(y, 0, 1) < until; y++) {
      const a = Date.UTC(y, 0, 1),
        b = Date.UTC(y + 1, 0, 1);
      const accrued = (t: number) => round(annual * ((t - a) / (b - a)));
      sum += accrued(Math.min(b, until)) - accrued(Math.max(a, from));
    }
    return sum;
  };
  const fraction = prorate(1, (value) => value);
  const amount = (annual: number) => prorate(annual, Math.round);
  return { date: new Date(until).toISOString().slice(0, 10), fraction, amount };
}
