import { identity } from "./identity";
export const sizes = [1000, 2000, 3000, 5000, 10000, 20000, 30000];
export const rules = {
  term: 60,
  notice: 6,
  interest: 0.03,
  supervision: 110000,
  base: 197800,
  income: 200000,
  cash: 3200,
  debt: 80000,
  hiring: 700000,
  wage: 4800000,
  training: 90,
  decay: 1.6,
  idle: 1.2,
  risk: 0.54,
  severe: 55,
  delay: 180,
  grantDays: 365,
  thresholdCost: 1000,
  turnover: 0.12,
};
export const groups = [
  "Kinder",
  "Schüler",
  "Familien",
  "Ältere",
  "Geringes Einkommen",
  "Flucht- / Asylgeschichte",
  "Wohnungslose",
  "Behinderung",
  "Krankheit",
  "Pflegebedarf",
];
export const offices = [
  "Ordnung",
  "Bau",
  "Stadtplanung",
  "Kämmerei",
  "Soziales",
];
export const parties = [
  "CDU",
  "SPD",
  "Grüne",
  "FDP",
  "BSW",
  "AfD",
  "Linke",
  "Bürgergemeinschaft",
];
export const projects = [
  {
    name: "Schulcampus",
    cost: 4200,
    annual: 550,
    benefit: "Bildung",
    loss: "Gewerbeflächen",
    office: 2,
  },
  {
    name: "Gewerbehof",
    cost: 3400,
    annual: 350,
    benefit: "Arbeitsplätze",
    loss: "Ruhe",
    office: 3,
  },
  {
    name: "Flutpark",
    cost: 3800,
    annual: 420,
    benefit: "Hochwasserschutz",
    loss: "Parkplätze",
    office: 1,
  },
  {
    name: "Gesundheitshaus",
    cost: 4800,
    annual: 740,
    benefit: "Versorgung",
    loss: "Freiflächen",
    office: 4,
  },
  {
    name: "Feuerwache",
    cost: 3600,
    annual: 520,
    benefit: "Sicherheit",
    loss: "Ruhe",
    office: 0,
  },
  {
    name: "Wohnquartier",
    cost: 4400,
    annual: 630,
    benefit: "Wohnraum",
    loss: "Grünflächen",
    office: 2,
  },
  {
    name: "Quartiersparkhaus",
    cost: 2900,
    annual: 340,
    benefit: "Parkplätze",
    loss: "Grünflächen",
    office: 2,
  },
  {
    name: "Buslinie am Markt",
    cost: 2300,
    annual: 680,
    benefit: "ÖPNV",
    loss: "Parkplätze",
    office: 2,
  },
  {
    name: "Straßenausbau",
    cost: 3900,
    annual: 390,
    benefit: "Lieferverkehr",
    loss: "Ruhe",
    office: 1,
  },
  {
    name: "Geschützter Radweg",
    cost: 1900,
    annual: 170,
    benefit: "Radverkehr",
    loss: "Fahrspuren",
    office: 1,
  },
  {
    name: "Tempo-30-Zone",
    cost: 900,
    annual: 140,
    benefit: "Verkehrsberuhigung",
    loss: "Durchfahrt",
    office: 0,
  },
  {
    name: "Parkstreifen",
    cost: 1400,
    annual: 210,
    benefit: "Kurzzeitparken",
    loss: "Gehwegbreite",
    office: 0,
  },
];
export const grants = [
  { name: "EU", share: 0.55 },
  { name: "Bund", share: 0.4 },
  { name: "Land", share: 0.3 },
];
export const crisisNames = [
  "Hochwasser",
  "Brand",
  "Pandemie",
  "Medikamentenmangel",
  "Apothekenschließung",
  "Stromausfall",
  "Wasserausfall",
  "Lieferengpass",
  "Cyberangriff",
  "Rezession",
  "Unruhen",
  "Klinikausfälle",
  "Feuerwehrausfälle",
  "Polizeiausfälle",
];
export const facilities = [
  "Krankenhaus",
  "Feuerwehr",
  "Polizei",
  "Apotheken",
  "Stadtwerke",
];
export const day = 86400000;
export const clamp = (n: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, n));
export const avg = (a: number[]) =>
  a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
export const list = <T>(n: number, f: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => f(i));
export const month = (date: string) =>
  Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
export const at = (m: number) => Date.UTC(Math.floor(m / 12), m % 12, 1);
export function tier(n: number) {
  const base = 10 ** Math.floor(Math.log10(Math.max(1000, n)));
  return base * ([5, 3, 2, 1].find((x) => x * base <= n) ?? 1);
}
export function random(s: { seed: number }) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
export function person(s: { seed: number }, id: number) {
  const draw = () => Math.floor(random(s) * 101);
  const skill = draw();
  return {
    id,
    ...identity(s.seed, id, -1, new Set()),
    qualification: skill > 65 ? "Fachstudium" : "Berufsausbildung",
    look: ["sportlich", "klassisch", "farbenfroh", "schlicht"][draw() % 4],
    skill,
    analysis: draw(),
    charm: draw(),
    lead: draw(),
    talk: draw(),
    honesty: draw(),
    resilience: draw(),
    drive: draw(),
    appeal: draw(),
    venality: draw(),
    mood: 55,
    loyalty: 50,
    stress: 20,
    health: 90,
    popularity: 50,
    corrupt: false,
    suspicion: 0,
    party: -1,
    chair: false,
    office: -1,
    wage: rules.wage,
    days: 0,
  };
}
export type Person = ReturnType<typeof person>;
export type Resident = {
  tags: number[];
  need: number;
  opposes: number;
  preference: number;
  sensitivity: number;
  taste: number;
  mood: number;
};
export type Works = {
  id: number;
  days: number;
  grant: number;
  deadline: number;
  active: boolean;
};
export type Story = {
  level: number;
  headline: string;
  quote: string;
  trueClaim: boolean;
  support: number;
  checked: boolean;
  reach: number;
};
export type Ballot = {
  name: string;
  party: number;
  choice: "Ja" | "Nein" | "Enthaltung";
  speech: string;
  face: number;
};
export type RecordEntry = {
  title: string;
  arguments: number[];
  ballots: Ballot[];
  passed: boolean;
  effect: string;
};
export type Desk = {
  agenda: Plan[];
  draft: Plan;
  contacts: number[];
  history: { date: string; items: RecordEntry[] }[];
  session?: {
    logStart: number;
    index: number;
    arguments: number[];
    items: RecordEntry[];
    reserved: number;
    approved: Plan;
  };
};
export const emptyDesk = (): Desk => ({
  agenda: [],
  draft: {},
  contacts: [],
  history: [],
});
export type City = {
  desk: Desk;
  identitySeed: number;
  founding: boolean;
  size: number;
  date: string;
  population: number;
  remainder: number;
  cash: number;
  debt: number;
  open: number;
  seed: number;
  serial: number;
  mayor: Person;
  council: Person[];
  staff: Person[];
  market: Person[];
  residents: Resident[];
  trend: number[];
  coalition: number[];
  trust: number[];
  poll: number[];
  mayorDue: number;
  councilDue: number;
  term: number;
  interim: false | "Rat" | "Amt";
  promises: { party: number; project: number; due: number }[];
  works: Works[];
  fee: number;
  infrastructure: number;
  service: number;
  crime: number;
  grief: number;
  solidarity: number;
  injured: number;
  deaths: number;
  threats: number[];
  supply: number;
  initiative: number;
  protest: number;
  stories: Story[];
  log: string[];
  scandal: number;
  grantRound: number;
  level: number;
};
export type Plan = {
  project?: number;
  second?: number;
  sponsor?: number;
  ally?: number;
  promise?: number;
  fee?: number;
  hire?: number;
  office?: number;
  bonus?: boolean;
  party?: number;
  coalition?: number[];
  motion?: "Rücktritt" | "Abwahl" | "Ratsauflösung";
  action?:
    | "Wartung"
    | "Notdienst"
    | "Recherche"
    | "Umfrage"
    | "Ermittlung"
    | "Dialog"
    | "Tilgung"
    | "Vorsorge"
    | "Tarifausgleich";
  target?: number;
};
export function recruit(
  c: City,
  party = -1,
  used = new Set(
    [c.mayor, ...c.council, ...c.staff, ...c.market].map((m) => m.name),
  ),
) {
  const id = c.serial++;
  return { ...person(c, id), ...identity(c.identitySeed, id, party, used) };
}
export function log(c: City, text: string) {
  c.log.push(text);
}
export const supervised = (c: City) =>
  c.debt / c.population >= rules.supervision;
export const seats = (c: City, i: number) =>
  c.council.filter((m) => m.party === i);
export const majority = (c: City, n: number) => n > c.council.length / 2;
export const slate = (p: Plan) =>
  [p.project, p.second].filter((x): x is number => x !== undefined);
export const active = (c: City, i: number) =>
  c.works.some((w) => w.active && w.id === i);
export const days = (c: City) => Date.parse(c.date) / day;
