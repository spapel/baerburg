import { favorite } from "./preferences";
import { emptyDesk } from "./model";
import { mix } from "./identity";
import {
  type City,
  type Plan,
  active,
  at,
  clamp,
  day,
  days,
  grants,
  list,
  log,
  month,
  parties,
  projects,
  person,
  recruit,
  rules,
  sizes,
  slate,
  supervised,
  tier,
  majority,
} from "./model";
import { period, rhythm } from "./calendar";
import {
  elect,
  chairs,
  negotiate,
  promises,
  succession,
  votes,
  platforms,
  valid,
} from "./politics";
import { respond, severity, severe } from "./crisis";
import { sample, society, press, satisfaction, survey } from "./society";
import { administration } from "./administration";
export * from "./model";
export { period, rhythm };
export function start(
  size: number,
  date = "2027-01-01",
  name = "",
  identitySeed = size + 42,
): City {
  if (!sizes.includes(size)) throw Error("Ungültige Startgröße");
  const due = month(date) + rules.term;
  const generator = { seed: size + 42 };
  const mayor = person(generator, 0);
  if (name.trim()) mayor.name = name.trim().slice(0, 60);
  mayor.face = mix(identitySeed);
  const c: City = {
    desk: emptyDesk(),
    identitySeed,
    founding: true,
    size,
    date,
    population: size,
    remainder: 0,
    cash: size * rules.cash,
    debt: size * rules.debt,
    open: size / 1000,
    seed: generator.seed,
    serial: 1,
    mayor,
    council: [],
    staff: [],
    market: [],
    residents: [],
    trend: list(10, () => 0),
    coalition: [],
    trust: parties.map(() => 50),
    poll: [24, 21, 14, 9, 7, 9, 6, 10],
    mayorDue: due,
    councilDue: due,
    term: 1,
    interim: false,
    promises: [],
    works: [],
    fee: 0,
    infrastructure: 54,
    service: 58,
    crime: 14,
    grief: 0,
    solidarity: 12,
    injured: 0,
    deaths: 0,
    threats: list(14, () => 0),
    supply: 68,
    initiative: -1,
    protest: 0,
    stories: [],
    log: [
      "Amtsantritt · Defizit und Sanierungsstau. Beraten Sie zuerst über Gebühren oder Investitionen.",
    ],
    scandal: 0,
    grantRound: -1,
    level: size,
  };
  const shift = (mix(identitySeed) % 7) - 3;
  c.poll[0] += shift;
  c.poll[2] -= shift;
  if (mix(identitySeed) % 6 === 1) c.poll = [21, 14, 5, 4, 15, 20, 4, 17];
  elect(c, true);
  const names = new Set([c.mayor, ...c.council].map((m) => m.name));
  c.market = list(3, () => recruit(c, -1, names));
  c.residents = sample(c);
  c.initiative = [0, 3, 7, 9, 10][mix(identitySeed) % 5];
  c.stories = [
    [
      mayor.name + " gewinnt die Bürgermeisterwahl",
      "Frau Kern: „Jetzt müssen endlich Taten folgen!“",
    ],
    [
      "Bürgerbegehren für " + projects[c.initiative].name,
      "Herr Lang: „Wer soll das bezahlen?“",
    ],
    [
      "Ämter warnen vor Personalmangel",
      "Frau Öz: „Mehr Stellen allein helfen uns nicht.“",
    ],
  ].map(([headline, quote], i) => ({
    headline,
    quote,
    reach: 38,
    level: 0,
    trueClaim: true,
    checked: false,
    support: 28 + (mix(identitySeed + i) % 48),
  }));
  return c;
}
export function clock(c: City) {
  const due = Math.min(c.mayorDue, c.councilDue);
  const mode = rhythm(severe(c), due - month(c.date));
  const next = at(
    due - month(c.date) > rules.notice ? due - rules.notice : due,
  );
  return { mode, ...period(c.date, mode, mode === "week" ? Infinity : next) };
}
export const actionCosts = {
  Wartung: 650,
  Notdienst: 850,
  Recherche: 125,
  Umfrage: 100,
  Ermittlung: 230,
  Dialog: 200,
  Tilgung: 1000,
  Vorsorge: 400,
  Tarifausgleich: 0,
};
export function forbidden(c: City, p: Plan) {
  const ids = slate(p);
  if (p.coalition && !valid(c, p.coalition))
    return "Koalition braucht kompatible Mehrheit";
  if (
    p.party !== undefined &&
    c.term === 1 &&
    (p.coalition ?? c.coalition).includes(p.party)
  )
    return "Regierungsbeitritt erst in zweiter Amtsperiode";
  if (
    p.hire !== undefined &&
    (!c.open ||
      !c.market[p.hire] ||
      p.office === undefined ||
      !Number.isInteger(p.office) ||
      p.office < 0 ||
      p.office >= 5)
  )
    return "Keine passende Stelle";
  if (
    p.promise !== undefined &&
    c.works.some((w) => Math.floor(w.id / 2) === Math.floor(p.promise! / 2))
  )
    return "Fläche für diese Zusage bereits vergeben";
  if (
    p.action === "Tarifausgleich" &&
    (!c.staff.some((m) => m.wage > rules.wage) ||
      !c.staff.some((m) => m.wage === rules.wage))
  )
    return "Kein Tarifgefälle vorhanden";
  if (
    p.action === "Ermittlung" &&
    ![...c.council, ...c.staff, c.mayor].some((m) => m.id === p.target)
  )
    return "Person auswählen";
  if (p.action === "Recherche" && !c.stories.some((s) => !s.checked))
    return "Keine ungeprüfte Meldung";
  if (p.action === "Tilgung" && (!c.cash || !c.debt))
    return "Keine Tilgung möglich";
  if (p.action === "Notdienst" && c.supply < 10)
    return "Erst Vorräte aufstocken";
  if (
    c.interim &&
    (ids.length ||
      p.fee !== undefined ||
      p.hire !== undefined ||
      p.motion ||
      p.coalition ||
      p.party !== undefined)
  )
    return "Übergangsverwaltung · Nur laufende Geschäfte";
  if (p.second !== undefined && p.project === undefined)
    return "Hauptvorlage fehlt";
  if (
    ids.some(
      (i) =>
        !projects[i] ||
        c.works.some((w) => Math.floor(i / 2) === Math.floor(w.id / 2)),
    ) ||
    new Set(ids.map((i) => Math.floor(i / 2))).size !== ids.length
  )
    return "Pro Fläche ist nur eine Alternative möglich";
  if (
    supervised(c) &&
    (ids.length || p.hire !== undefined || (p.fee ?? c.fee) < c.fee)
  )
    return "Kommunalaufsicht sperrt Investitionen, Einstellungen und Gebührensenkungen";
  if (
    p.sponsor !== undefined &&
    (!grants[p.sponsor] ||
      c.grantRound === Math.floor(month(c.date) / 12) ||
      Math.floor((p.project ?? -1) / 2) !== p.sponsor)
  )
    return "Förderzweck oder Antragsfrist verfehlt";
  if (p.fee !== undefined && ![0, 1500, 3000, 4500, 6000].includes(p.fee))
    return "Ungültige Gebühren";
  if (
    p.ally !== undefined &&
    (favorite(c, p.ally) !== p.promise ||
      c.promises.some((x) => x.party === p.ally) ||
      (!ids.length && p.fee === undefined))
  )
    return "Zusage erfordert eine neue Vorlage und freie Verhandlungen";
  return "";
}
export function construction(
  c: City,
  p: Plan,
  passed: boolean,
  elapsed: number,
) {
  let cost = 0,
    funding = 0;
  if (passed) {
    c.fee = p.fee ?? c.fee;
    for (const id of slate(p)) {
      const total = projects[id].cost * c.population;
      const grant =
        id === p.project && p.sponsor !== undefined
          ? Math.round(total * grants[p.sponsor].share)
          : 0;
      if (grant) c.grantRound = Math.floor(month(c.date) / 12);
      c.works.push({
        id,
        days: 0,
        grant,
        deadline: days(c) + rules.grantDays,
        active: false,
      });
      cost += total;
      funding += grant;
      log(c, projects[id].name + " beschlossen. Bauphase beginnt.");
    }
  }
  for (const w of c.works) {
    if (w.active) continue;
    const speed = clamp(c.service / 75 - severity(c) / 180, 0.1, 1);
    const late = days(c) + (rules.delay - w.days) / speed > w.deadline;
    w.days += elapsed * speed;
    if (w.grant && days(c) + elapsed >= w.deadline && late) {
      cost += w.grant;
      w.grant = 0;
      log(c, "Frist verpasst · Zuschuss zurückgefordert.");
    }
    if (w.days >= rules.delay) {
      w.active = true;
      c.infrastructure = clamp(c.infrastructure + 5);
      log(
        c,
        projects[w.id].name + " eröffnet. Betriebskosten ab nächster Runde.",
      );
    }
  }
  return { cost, funding };
}
export function budget(c: City) {
  const n = c.population;
  const tax = Math.round(
    n *
      (rules.income +
        (active(c, 1) ? 3200 : 0) +
        (active(c, 8) ? 950 : 0) +
        (active(c, 6) ? 480 : 0) -
        c.threats[9] * 90 +
        (c.infrastructure - 55) * 40),
  );
  const fees = n * c.fee;
  const payroll = c.staff.reduce((a, m) => a + m.wage, 0);
  const maintenance = c.works
    .filter((w) => w.active)
    .reduce((a, w) => a + projects[w.id].annual * n, 0);
  const interest = Math.round(c.debt * rules.interest);
  const base = Math.round(
    n *
      (rules.base +
        Math.max(0, 60 - c.service) * 95 +
        c.crime * 22 +
        severity(c) * 80) +
      Math.max(0, c.level - c.size) * rules.thresholdCost,
  );
  return { tax, fees, payroll, maintenance, interest, base };
}
function payroll(c: City, p: Plan) {
  const boost = p.action === "Tarifausgleich";
  return (
    c.staff.reduce(
      (sum, m) => sum + (boost ? rules.wage + 900000 : m.wage),
      0,
    ) +
    (p.hire !== undefined ? rules.wage + (p.bonus || boost ? 900000 : 0) : 0)
  );
}
// Show commitments before voting, excluding unrevealed losses and random events.
export function forecast(c: City, p: Plan) {
  const n = c.population,
    t = clock(c),
    b = budget(c);
  const upfront = slate(p).reduce((a, i) => a + n * projects[i].cost, 0);
  const grant =
    p.sponsor !== undefined && p.project !== undefined
      ? Math.round(grants[p.sponsor].share * n * projects[p.project].cost)
      : 0;
  const direct =
    p.action === "Tilgung"
      ? Math.min(n * 1000, c.cash, c.debt)
      : p.action
        ? actionCosts[p.action] * n
        : 0;
  const income = t.amount(b.tax + n * (p.fee ?? c.fee)) + grant;
  const expense =
    t.amount(b.base + b.interest + payroll(c, p) + b.maintenance) +
    direct +
    upfront +
    (p.hire !== undefined ? rules.hiring : 0);
  return { upfront, grant, income, expense };
}
export function simulate(city: City, p: Plan = {}) {
  const reason = forbidden(city, p);
  if (reason) throw Error(reason);
  const c = structuredClone(city);
  c.founding = false;
  c.log = [];
  const t = clock(c),
    f = t.fraction,
    n = c.population;
  negotiate(c, p);
  const proposal = slate(p).length > 0 || p.fee !== undefined;
  const yes = votes(c, p);
  const passed = proposal && majority(c, yes.length);
  if (proposal) {
    log(
      c,
      "Rat · " +
        yes.length +
        " von " +
        c.council.length +
        " dafür. " +
        (passed ? "Angenommen." : "Abgelehnt."),
    );
    c.trust = c.trust.map((v, i) =>
      clamp(
        v +
          (slate(p).includes(platforms[i][1])
            ? -6
            : passed && slate(p).includes(favorite(c, i))
              ? 4
              : 0),
      ),
    );
  }
  if (p.action) log(c, "Verwaltung · " + p.action);
  if (p.coalition)
    log(c, "Neue Mehrheit · " + c.coalition.map((i) => parties[i]).join(", "));
  if (p.party !== undefined)
    log(c, "Mitgliedschaft · " + (parties[c.mayor.party] ?? "parteilos"));
  if (passed && p.fee !== undefined)
    log(c, "Jahresgebühr jetzt " + p.fee / 100 + " € pro Kopf.");
  const b = budget(city);
  const repaid =
    p.action === "Tilgung"
      ? Math.min(n * actionCosts.Tilgung, c.cash, c.debt)
      : 0;
  c.debt -= repaid;
  const direct =
    p.action === "Tilgung" ? repaid : p.action ? actionCosts[p.action] * n : 0;
  if (p.action === "Wartung") c.infrastructure = clamp(c.infrastructure + 6);
  if (p.action === "Umfrage")
    log(
      c,
      "Umfrage · " +
        survey(c)
          .map((v, i) => projects[i].name + " " + Math.round(v) + " %")
          .join(", "),
    );
  const wages = payroll(city, p);
  const admin = administration(c, p, f, Date.parse(t.date) / day - days(c));
  const works = construction(c, p, passed, Date.parse(t.date) / day - days(c));
  promises(c, p, passed, t.date);
  const income = t.amount(b.tax + n * c.fee) + works.funding;

  const expense =
    t.amount(b.base + wages + b.maintenance + b.interest) +
    (city.desk.session?.reserved ?? 0) -
    (city.desk.session?.approved.hire !== undefined ? rules.hiring : 0) +
    works.cost +
    direct +
    admin;
  const balance = income - expense;
  c.cash += balance;
  if (c.cash < 0) {
    c.debt -= c.cash;
    c.cash = 0;
    log(c, "Liquiditätskredit deckt die Lücke.");
  }
  c.infrastructure = clamp(
    c.infrastructure - f * (rules.decay + Math.max(0, 65 - c.service) / 12),
  );
  respond(c, p, f);
  society(
    c,
    p,
    f,
    !c.desk.session?.items.some((item) => item.passed) &&
      (!passed || (!slate(p).length && p.fee === city.fee)) &&
      !p.action &&
      p.hire === undefined,
  );
  press(c, p, f);
  const rate = clamp(
    (satisfaction(c) - 55) * 0.00065 +
      (c.service - 60) * 0.00025 +
      (c.infrastructure - 60) * 0.0002 +
      (active(c, 5) ? 0.009 : 0) -
      severity(c) * 0.00025,
    -0.04,
    0.03,
  );
  const change = c.remainder + n * rate * f;
  c.population = Math.max(1, c.population + Math.trunc(change));
  c.remainder = change - Math.trunc(change);
  const level = tier(c.population);
  if (level !== c.level) {
    if (level > c.level) {
      const extra = Math.max(0, level / 1000 - c.staff.length - c.open);
      c.open += extra;
      c.infrastructure = clamp(c.infrastructure - Math.min(15, extra));
      log(
        c,
        "Wachstumsschwelle · " +
          extra +
          " zusätzliche Stellen und neue Pflichtaufgaben.",
      );
    }
    c.level = level;
  }
  chairs(c);
  succession(c, p, t.date);
  c.date = t.date;
  log(
    c,
    "Service " +
      Math.round(c.service) +
      "/100 · Infrastruktur " +
      Math.round(c.infrastructure) +
      "/100 · Zufriedenheit " +
      satisfaction(c).toFixed(1) +
      "/100",
  );
  log(
    c,
    "Saldo " +
      (balance / 100).toLocaleString("de-DE") +
      " € · Bevölkerung " +
      (c.population - n),
  );
  return { next: c, income, expense, balance, passed, yes: yes.length };
}
export const key = "baerburg";
export function encode(city: City) {
  return JSON.stringify({ version: 3, city });
}
export function decode(raw: string): City {
  const { version, city: c } = JSON.parse(raw);
  if (
    ![1, 2, 3].includes(version) ||
    !c ||
    !sizes.includes(c.size) ||
    ![c.population, c.cash, c.debt, c.open].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    !c.population ||
    !Number.isFinite(c.remainder) ||
    Math.abs(c.remainder) >= 1 ||
    !/^\d{4}-\d\d-\d\d$/.test(c.date) ||
    new Date(c.date).toISOString().slice(0, 10) !== c.date
  )
    throw Error("Spielstand nicht lesbar");
  if (version === 1) {
    const city = start(c.size, c.date);
    if (c.open > city.open) throw Error("Stellenplan ungültig");
    const used = new Set(
      [city.mayor, ...city.council, ...city.market].map((m) => m.name),
    );
    city.staff = list(city.open - c.open, (i) => ({
      ...recruit(city, -1, used),
      office: i % 5,
      days: 365,
    }));
    return {
      ...city,
      founding: false,
      stories: [],
      initiative: -1,
      population: c.population,
      cash: c.cash,
      debt: c.debt,
      remainder: c.remainder,
      open: c.open,
      level: tier(c.population),
      log: [
        "Spielstand aus 0.1 übernommen. Rat und Wahlfristen neu initialisiert.",
      ],
    };
  }
  if (
    c.council?.length !== 31 ||
    !c.residents?.length ||
    c.threats?.length !== 14 ||
    !c.mayor ||
    !Array.isArray(c.staff)
  )
    throw Error("Unvollständig");
  if (version === 2) {
    c.desk = emptyDesk();
    c.identitySeed = c.size + 42;
    c.founding = false;
    for (const m of [c.mayor, ...c.council, ...c.market, ...c.staff])
      m.face = mix(c.identitySeed + m.id * 173);
  }
  if (!c.desk || !Array.isArray(c.desk.agenda))
    throw Error("Ungültige Tagesordnung");
  return c;
}
