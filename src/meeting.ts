import {
  type City,
  type Plan,
  type Person,
  type Ballot,
  avg,
  clamp,
  groups,
  majority,
  offices,
  parties,
  projects,
  rules,
  seats,
  slate,
} from "./model";
import { construction, forbidden, forecast, simulate } from "./game";
import { negotiate, platforms, promises, support } from "./politics";
import { favorite, leaning, motive } from "./preferences";
import { impactOf } from "./society";
import { mix } from "./identity";

export const phrases = [
  [
    "Finanzen",
    "Wir legen die Folgekosten offen und überprüfen den Haushalt jährlich.",
  ],
  [
    "Gemeinwohl",
    "Die ganze Gemeinde soll profitieren. Denken Sie an die nächste Generation.",
  ],
  [
    "Sicherheit",
    "Wir müssen verlässlich reagieren können, bevor die nächste Krise eintritt.",
  ],
  [
    "Soziales",
    "Achten wir auf Menschen, die sich keine privaten Alternativen leisten können.",
  ],
  [
    "Kompromiss",
    "Wir hören die Einwände und wollen die Umsetzung gemeinsam kontrollieren.",
  ],
];
export const title = (c: City, p: Plan) =>
  [
    ...slate(p).map((i) => projects[i].name),
    p.fee !== undefined ? "Gebühr " + p.fee / 100 + " €" : "",
    p.hire !== undefined
      ? "Einstellung · " + c.market[p.hire].name + " / " + offices[p.office!]
      : "",
    p.motion,
  ]
    .filter(Boolean)
    .join(" + ");
export function separate(p: Plan) {
  const { party, coalition, action, target, ...proposal } = p;
  return { admin: { party, coalition, action, target }, proposal };
}
export const available = (c: City) =>
  Math.min(
    c.population * 6500 + c.cash,
    Math.max(0, c.population * rules.supervision - c.debt) + c.cash,
  );
export function preview(c: City, p: Plan) {
  const cost = previewCost(c, p);
  const annual =
    slate(p).reduce((sum, i) => sum + projects[i].annual * c.population, 0) +
    (p.hire !== undefined ? rules.wage + (p.bonus ? 900000 : 0) : 0);
  const scores = parties.map((_, i) => support(c, p, i));
  // The public whip count uses faction positions, never the individual ballots.
  const expected = Math.round(
    scores.reduce(
      (sum, v, i) =>
        sum + (seats(c, i).length * clamp(50 + 2 * (v - 50))) / 100,
      0,
    ),
  );
  const effects = groups.map((_, i) =>
    avg(
      c.residents
        .filter((r) => r.tags.includes(i))
        .map(
          (r) =>
            slate(p).reduce((s, id) => s + impactOf(r, id), 0) -
            (((p.fee ?? c.fee) - c.fee) / 2300) *
              (0.4 + r.sensitivity + (r.tags.includes(4) ? 0.5 : 0)) +
            (p.hire !== undefined ? 0.5 : 0),
        ),
    ),
  );
  return {
    cost,
    annual,
    expected,
    effects,
    scores,
    revenue: ((p.fee ?? c.fee) - c.fee) * c.population,
  };
}
export function conflict(c: City, p: Plan, queued = c.desk.agenda) {
  const reason = forbidden(c, p);
  if (reason) return reason;
  if (!title(c, p)) return "Keine Vorlage gewählt";
  if (
    Number(slate(p).length > 0 || p.fee !== undefined) +
      Number(p.hire !== undefined) +
      Number(!!p.motion) >
    1
  )
    return "Personal, Neuwahlen und Sachanträge einzeln einreichen";
  if (
    queued.some((q) =>
      slate(q).some((i) =>
        slate(p).some((j) => Math.floor(i / 2) === Math.floor(j / 2)),
      ),
    )
  )
    return "Fläche bereits auf der Tagesordnung";
  if (
    queued.some(
      (q) =>
        (q.hire !== undefined && p.hire !== undefined) ||
        (q.motion && p.motion) ||
        (q.fee !== undefined && p.fee !== undefined) ||
        (q.ally !== undefined && q.ally === p.ally) ||
        (q.sponsor !== undefined && p.sponsor !== undefined),
    )
  )
    return "Dieser Antrag, diese Zusage oder Förderung ist bereits eingeplant";
  if (preview(c, p).cost > available(c))
    return "Einzelantrag über dem Ausgabenrahmen";
  return "";
}
export function enqueue(city: City, p: Plan) {
  const c = structuredClone(city);
  const { proposal, admin } = separate(p);
  const reason = conflict(c, proposal);
  if (c.desk.session || reason) throw Error(reason || "Sitzung läuft");
  c.desk.agenda.push(structuredClone(proposal));
  c.desk.draft = admin;
  return c;
}
export function move(city: City, i: number, to?: number) {
  const c = structuredClone(city),
    a = c.desk.agenda;
  if (c.desk.session || !a[i] || (to !== undefined && !a[to]))
    throw Error("Ungültiger Tagesordnungspunkt");
  const [item] = a.splice(i, 1);
  if (to !== undefined) a.splice(to, 0, item);
  return c;
}
export function chat(city: City, i: number) {
  const c = structuredClone(city);
  if (c.desk.session || !seats(c, i).length || c.desk.contacts.includes(i))
    return c;
  c.desk.contacts.push(i);
  c.trust[i] = clamp(c.trust[i] + 1);
  return c;
}
export function begin(city: City) {
  const c = structuredClone(city);
  const { admin, proposal } = separate(c.desk.draft);
  if (c.desk.session || title(c, proposal) || forbidden(c, admin))
    throw Error("Planung nicht abgeschlossen");
  negotiate(c, admin);
  c.desk.session = {
    index: 0,
    arguments: [],
    items: [],
    reserved: 0,
    approved: {},
    logStart: c.log.length,
  };
  return c;
}
export const current = (c: City) => c.desk.agenda[c.desk.session!.index];
export function objection(c: City) {
  const p = current(c),
    s = c.desk.session!;
  if (!p) return "";
  return (
    forbidden(c, p) ||
    (preview(c, p).cost + s.reserved > available(c)
      ? "Ausgabenrahmen nach bisherigen Beschlüssen erschöpft"
      : "")
  );
}
function debating(c: City) {
  const s = c.desk.session;
  if (!s || !current(c) || s.items.length !== s.index)
    throw Error("Keine laufende Beratung");
  return s;
}
export function argue(city: City, id: number) {
  const c = structuredClone(city),
    s = debating(c);
  if (
    !phrases[id] ||
    s.arguments.includes(id) ||
    s.arguments.length >= 2 ||
    objection(c)
  )
    throw Error("Rederecht ausgeschöpft");
  s.arguments.push(id);
  return c;
}
export function persuasion(c: City, m: Person, p: Plan, topic: number) {
  const alignment = [m.analysis, m.honesty, m.drive, m.charm, m.loyalty][topic];
  const relevance = [
    previewCost(c, p) <= c.cash,
    c.initiative >= 0 && slate(p).includes(c.initiative),
    slate(p).some((i) => [4, 9, 10].includes(i)) || p.office === 0,
    slate(p).some((i) => [0, 3, 5, 7].includes(i)) || p.office === 4,
    p.ally === m.party || m.party === 3,
  ][topic];
  const credibility =
    (c.mayor.talk + c.mayor.popularity + c.trust[m.party] - c.scandal) / 150;
  const repeated = c.desk.session!.items.filter((x) =>
    x.arguments.includes(topic),
  ).length;
  return (
    ((alignment / 14 +
      (relevance ? 5 : 0) +
      (motive(m) === "public" ? 2 : 0) -
      2) *
      credibility) /
    (1 + repeated)
  );
}
function previewCost(c: City, p: Plan) {
  const b = forecast(c, p);
  return b.upfront - b.grant + (p.hire !== undefined ? rules.hiring : 0);
}
function stance(c: City, m: Person) {
  const p = current(c),
    s = c.desk.session!;
  const base = leaning(c, p, m, support(c, p, m.party));
  return base + s.arguments.reduce((a, t) => a + persuasion(c, m, p, t), 0);
}
export function speech(c: City, m: Person) {
  const p = current(c),
    score = stance(c, m),
    s = c.desk.session!;
  const style = mix(m.face + s.index);
  if (style % 4 === 0 || Math.abs(score - 50) < 3) return "Keine Wortmeldung";
  const subject = title(c, p);
  const project = p.project === undefined ? undefined : projects[p.project];
  const flag = projects[favorite(c, m.party)].name;
  const favor = score > 50;
  const opening = parties[m.party];
  const amount = (previewCost(c, p) / 100).toLocaleString("de-DE") + " €";
  const last = s.arguments.at(-1);
  if (last !== undefined && style % 3 === 0) {
    const point = phrases[last][0];
    return favor
      ? "Das Argument „" + point + "“ überzeugt mich. Ich stimme zu."
      : "Auch nach Ihrem Beitrag zu „" + point + "“ bleiben meine Bedenken.";
  }
  if (project && style % 5 === 1)
    return favor
      ? "Gerade beim Thema " +
          project.benefit +
          " kommen wir ohne diese Investition nicht weiter."
      : "Was bedeutet das für " +
          project.loss +
          "? Das ist mir zu wenig geklärt.";
  if (p.hire !== undefined && style % 3 === 2)
    return favor
      ? "Das Team im Bereich " + offices[p.office!] + " braucht Entlastung."
      : "Wer bezahlt die Gehälter, wenn die Einnahmen sinken?";
  if (p.fee !== undefined && style % 3 === 1)
    return favor
      ? "Mit diesem Gebührensatz können wir verlässlich planen."
      : "Die Belastung für Haushalte mit wenig Geld ist mir zu wenig berücksichtigt.";
  if (p.motion)
    return favor
      ? "Die Bürger sollten jetzt entscheiden."
      : "Wir brauchen gerade jetzt Kontinuität.";
  const yes = [
    "Ich trage die Vorlage mit. Bitte berichten Sie uns über die Folgen.",
    "Für mich überwiegt der Nutzen von „" + subject + "“.",
    "Das passt zu den Prioritäten unserer Fraktion " + opening + ".",
    "Ich stimme zu. Aber auch „" +
      flag +
      "“ darf nicht in Vergessenheit geraten.",
    "Das können wir der Bürgerschaft erklären. Ich bin dafür.",
    "Ich halte den Eigenanteil von " + amount + " für vertretbar.",
    "Wir haben lange genug verhandelt. Geben wir dem Vorschlag eine Chance.",
  ];
  const no = [
    "Wir sollten zuerst über „" + flag + "“ sprechen.",
    "Mich überzeugen die Folgekosten nicht. Ich lehne ab.",
    "Der Vorschlag passt nicht zu unseren Zielen bei " + opening + ".",
    "Für „" + subject + "“ fehlt mir ein überzeugendes Konzept.",
    "Meine Stimme bekommen Sie dafür nicht. Die Folgen sind zu ungewiss.",
    "Mit einem Eigenanteil von " +
      amount +
      " können wir uns andere Aufgaben verbauen.",
    "Ich vermisse einen Vergleich mit den Alternativen.",
  ];
  return (favor ? yes : no)[style % yes.length];
}
export function vote(city: City) {
  const c = structuredClone(city),
    s = debating(c),
    p = current(c);
  const block = objection(c);
  const ballots: Ballot[] = block
    ? []
    : c.council.map((m) => {
        const score = stance(c, m);
        return {
          name: m.name,
          party: m.party,
          face: m.face,
          speech: speech(c, m),
          choice: score >= 53 ? "Ja" : score <= 47 ? "Nein" : "Enthaltung",
        };
      });
  const passed = majority(c, ballots.filter((b) => b.choice === "Ja").length);
  let effect = block || "Abgelehnt · keine Umsetzung";
  if (passed) {
    const cost = previewCost(c, p),
      { grant } = forecast(c, p);
    construction(c, p, true, 0);
    s.reserved += cost;
    if (p.hire !== undefined)
      Object.assign(s.approved, {
        hire: p.hire,
        office: p.office,
        bonus: p.bonus,
      });
    if (p.motion) s.approved.motion = p.motion;
    promises(c, p, true, c.date);
    effect = [
      "Angenommen",
      slate(p).length ? "Bau beauftragt" : "",
      p.hire !== undefined ? "Einstellung freigegeben" : "",
      p.motion ? "Neuwahl beschlossen" : "",
      p.fee !== undefined ? "Jahresgebühr " + c.fee / 100 + " €" : "",
      "Eigenanteil " + (cost / 100).toLocaleString("de-DE") + " €",
      grant ? "Zuschuss " + grant / 100 + " €" : "",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  if (!block) {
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
    for (const [i, m] of c.council.entries()) {
      if (
        motive(m) === "private" &&
        ballots[i].choice === "Ja" &&
        mix(m.face + s.index + Date.parse(c.date) / 86400000) % 5 === 0
      ) {
        m.suspicion = clamp(m.suspicion + 29);
        m.corrupt = m.corrupt || (m.venality > 85 && m.honesty < 35);
        c.protest = clamp(c.protest + 2);
      }
    }
  }
  s.items.push({
    title: title(c, p),
    arguments: s.arguments.slice(),
    ballots,
    passed,
    effect,
  });
  return c;
}
export function onward(city: City) {
  const c = structuredClone(city),
    s = c.desk.session;
  if (!s || s.items.length !== s.index + 1) throw Error("Abstimmung fehlt");
  s.index++;
  s.arguments = [];
  return c;
}
export function finish(city: City) {
  const s = city.desk.session;
  if (!s || s.index !== city.desk.agenda.length)
    throw Error("Sitzung noch nicht beendet");
  const { action, target } = city.desk.draft;
  const { next } = simulate(city, { action, target, ...s.approved });
  const notes = city.log
    .slice(s.logStart)
    .filter((note) => !note.includes("Bauphase beginnt"));
  next.log.unshift(...notes);
  next.log.unshift(...s.items.map((item) => item.title + " · " + item.effect));
  next.desk = {
    draft: {},
    agenda: [],
    contacts: [],
    history: [{ date: city.date, items: s.items }, ...city.desk.history].slice(
      0,
      12,
    ),
  };
  return next;
}
