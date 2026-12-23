import {
  type City,
  type Plan,
  avg,
  clamp,
  list,
  log,
  offices,
  random,
  recruit,
  rules,
  active,
} from "./model";
import { severity } from "./crisis";

export const workload = (c: City, i: number) => {
  const units = c.size / 1000;
  const extra = c.staff
    .filter((m) => m.office === i && m.days >= rules.training)
    .reduce(
      (a, m) =>
        a +
        ((((0.35 + m.skill / 100 + m.analysis / 300) * m.mood) / 65) *
          m.health) /
          100,
      0,
    );
  return (
    ((c.population / 1000) * (1 + severity(c) / 300) +
      c.works.filter((w) => !w.active).length * 0.15) /
    (units * 0.86 + extra + (active(c, [4, 2, 0, 1, 3][i]) ? units * 0.25 : 0))
  );
};
export function administration(c: City, p: Plan, f: number, elapsed: number) {
  let cost = 0;
  const candidate = p.hire === undefined ? undefined : c.market[p.hire];
  if (candidate && c.open && p.office !== undefined && offices[p.office]) {
    c.staff.push({
      ...candidate,
      office: p.office,
      wage: rules.wage + (p.bonus ? 900000 : 0),
    });
    c.open--;
    cost += rules.hiring;
    log(
      c,
      candidate.name +
        " beginnt in der Abteilung " +
        offices[p.office] +
        ". Einarbeitung läuft.",
    );
  }
  const high = c.staff.some((m) => m.wage > rules.wage);
  const loads = offices.map((_, i) => workload(c, i));
  const peak = severity(c);
  c.service = clamp(
    avg(loads.map((v) => 115 - 46 * v)) + c.infrastructure / 8 - peak / 5,
  );
  const people = [...c.staff, ...c.council, c.mayor];
  for (const m of people) {
    const load = m.office < 0 ? 1 + peak / 140 : loads[m.office];
    if (p.action === "Tarifausgleich" && high && m.office >= 0)
      m.wage = rules.wage + 900000;
    const unfair = high && m.office >= 0 && m.wage === rules.wage;
    m.stress = clamp(
      m.stress + f * ((load - 1) * 50 + peak / 4 - m.resilience / 6),
    );
    if (m.health > 0)
      m.health = clamp(m.health + f * (6 - m.stress / 5 - peak / 6));
    if (m === c.mayor && peak >= 85 && random(c) < f * 0.4) m.health = 0;
    m.mood = clamp(
      m.mood +
        f * ((m.wage > rules.wage ? 16 : 8) - m.stress / 4 - (unfair ? 24 : 0)),
    );
    m.loyalty = clamp(m.loyalty + (f * (m.mood - 50)) / 3);
    m.popularity = clamp(
      m.popularity +
        f * ((m.charm - 50) / 8 + (m.mood - 50) / 6 - m.suspicion / 4),
    );
    if (random(c) < (f * Math.max(0, m.venality - m.honesty)) / 600)
      m.corrupt = true;
    m.suspicion = clamp(
      m.suspicion + f * ((m.corrupt ? 33 : 0) + random(c) * 15 - 6),
    );
    if (m.id === p.target && p.action === "Ermittlung") {
      if (m.corrupt) {
        m.corrupt = false;
        m.suspicion = 90;
        m.loyalty = 0;
        m.popularity = 0;
        c.scandal = 95;
        if (m.party >= 0) c.trust[m.party] = clamp(c.trust[m.party] - 20);
        cost += c.population * 1200;
        log(
          c,
          "Ermittlung bestätigt Bestechung · " +
            m.name +
            ". Schadensersatz fällig.",
        );
      } else {
        m.suspicion = 0;
        m.loyalty = clamp(m.loyalty - 12);
        log(c, "Kein Beleg gegen " + m.name + ". Loyalität leidet.");
      }
    }
    if (m.corrupt) cost += Math.round(c.population * 300 * f);
  }
  c.staff = c.staff.filter((m) => {
    m.days += elapsed;
    if (
      !m.health ||
      random(c) < (rules.turnover * f * clamp(50 - m.mood)) / 20
    ) {
      log(c, m.name + " verlässt die Verwaltung.");
      c.open++;
      return false;
    }
    return true;
  });
  const used = new Set(
    [c.mayor, ...c.council, ...c.staff, ...c.market].map((m) => m.name),
  );
  c.market = list(c.service < 45 ? 2 : 3, () => recruit(c, -1, used));
  c.scandal = clamp(c.scandal - 30 * f);
  return cost;
}
