export const sizes = [1000, 2000, 3000, 5000, 10000, 20000, 30000];
export const rules = {
  income: 200000,
  baseCost: 198800,
  vacancy: 2000000,
  hiring: 700000,
  cash: 2000,
  debt: 80000,
  growth: 0.008,
  decline: -0.008,
};
export type City = {
  size: number;
  date: string;
  population: number;
  remainder: number;
  cash: number;
  debt: number;
  open: number;
};
export function start(size: number): City {
  if (!sizes.includes(size)) throw Error("Ungültige Startgröße");
  return {
    size,
    date: "2027-01-01",
    population: size,
    remainder: 0,
    cash: size * rules.cash,
    debt: size * rules.debt,
    open: size / 1000,
  };
}
export function rhythm(crisis = false, monthsToElection = Infinity) {
  return crisis ? "week" : monthsToElection <= 6 ? "month" : "quarter";
}
type Mode = ReturnType<typeof rhythm>;
const day = 86400000;
// Calendar boundaries also handle returning from a week in mid-month.
export function period(date: string, mode: Mode) {
  const from = Date.parse(date);
  const d = new Date(from),
    year = d.getUTCFullYear(),
    month = d.getUTCMonth();
  const until =
    mode === "week"
      ? from + 7 * day
      : Date.UTC(
          year,
          mode === "month" ? month + 1 : month - (month % 3) + 3,
          1,
        );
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
export function simulate(city: City, hire = false, mode: Mode = rhythm()) {
  if (hire && !city.open) throw Error("Keine freie Stelle");
  const p = period(city.date, mode);
  const open = city.open - Number(hire);
  const income = p.amount(city.population * rules.income);
  const expense =
    p.amount(city.population * rules.baseCost + open * rules.vacancy) +
    (hire ? rules.hiring : 0);
  const balance = income - expense;
  const funds = city.cash + balance;
  const change =
    city.remainder +
    city.population *
      (open * 2 > city.size / 1000 ? rules.decline : rules.growth) *
      p.fraction;
  const population = Math.max(1, city.population + Math.trunc(change));
  const next: City = {
    ...city,
    date: p.date,
    open,
    population,
    remainder: change - Math.trunc(change),
    cash: Math.max(0, funds),
    debt: city.debt + Math.max(0, -funds),
  };
  return { income, expense, balance, next };
}
export const key = "baerburg";
export function encode(city: City) {
  return JSON.stringify({ version: 1, city });
}
export function decode(raw: string): City {
  const { version, city: c } = JSON.parse(raw);
  if (
    version !== 1 ||
    !c ||
    !sizes.includes(c.size) ||
    ![c.population, c.cash, c.debt, c.open].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    !c.population ||
    c.open > c.size / 1000 ||
    !Number.isFinite(c.remainder) ||
    Math.abs(c.remainder) >= 1 ||
    !/^\d{4}-\d\d-\d\d$/.test(c.date) ||
    new Date(c.date).toISOString().slice(0, 10) !== c.date
  )
    throw Error("Spielstand nicht lesbar");
  return c;
}
