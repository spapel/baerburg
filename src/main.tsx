import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Landmark,
  ArrowRight,
  Users,
  Wallet,
  Vote,
  RotateCcw,
  CalendarDays,
} from "lucide-react";
import "./style.css";

const num = (n: number) => n.toLocaleString("de-DE");
const money = (n: number) =>
  (n / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
function Town() {
  return (
    <svg className="town" viewBox="0 0 640 240" aria-hidden="true">
      <circle cx="436" cy="94" r="67" fill="#ffce80" />
      <path fill="#94baab" d="M0 220Q140 50 320 123T640 62V240H0" />
      <path fill="#558b7d" d="M0 240Q140 127 280 165T640 95V240" />
      {[82, 125, 518, 545, 610, 567, 206, 485].map((x, i) => (
        <path
          key={x}
          transform={`translate(${x} 208) scale(1 ${1 + (i % 3) * 0.45})`}
          fill="#24584f"
          d="M-21 0L0 -66 21 0"
        />
      ))}
      {[160, 223, 450, 382, 305, 256, 510].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x} ${[160, 138, 130, 148, 90, 168, 173][i]})`}
        >
          <rect width="66" height="140" fill={i % 2 ? "#f0b879" : "#fff1c8"} />
          <path d="M-6 0L33 -35 72 0" fill="#b55635" />
          {i === 4 && (
            <>
              <path d="M16 -23V-68H50V-23" fill="#ffe5ab" />
              <path d="M11 -66L33 -89 55 -66" fill="#234941" />
              <circle cx="33" cy="-47" r="12" fill="white" />
              <path
                d="M33 -55v8l6 3M33 -87v-22"
                stroke="#234941"
                strokeWidth="2"
              />
              <path fill="#c95835" d="M34 -109l24 6-24 6" />
            </>
          )}
          {Array.from({ length: 12 }, (_, j) => (
            <rect
              key={j}
              x={10 + (j % 3) * 19}
              y={12 + Math.floor(j / 3) * 26}
              width="8"
              height="15"
              rx="3"
              fill="#355552"
            />
          ))}
        </g>
      ))}
      <path d="M0 240Q120 168 292 211T640 171V240" fill="#173f39" />
      <path
        d="M150 80q10 -4 17 6q6 -10 17 -8M196 56q8 -3 13 4q6 -8 14 -6"
        fill="none"
        stroke="#24584f"
        strokeWidth="3"
      />
    </svg>
  );
}
function load() {
  try {
    const raw = localStorage.getItem(key);
    return { city: raw ? decode(raw) : null, message: "" };
  } catch {
    return {
      city: null,
      message: "Lokaler Spielstand nicht verfügbar oder inkompatibel.",
    };
  }
}
import {
  type Plan,
  type City,
  type Person,
  sizes,
  start,
  key,
  decode,
  encode,
  simulate,
  forecast,
  clock,
  groups,
  projects,
  parties,
  seats,
  grants,
  offices,
  crisisNames,
  month,
  days,
  slate,
  forbidden,
  supervised,
  rules,
  budget,
  actionCosts,
} from "./game";
import { ratings, satisfaction, papers } from "./society";
import { support, votes, valid, platforms, negotiate } from "./politics";
import { capacities, severe } from "./crisis";
import { workload } from "./administration";
const tabs = ["Lage", "Rat", "Personal", "Politik", "Krisen", "Presse"];
const fmt = (n: number) => Math.round(n);
const date = (s: string) =>
  new Date(s).toLocaleDateString("de-DE", { timeZone: "UTC" });
const due = (n: number) => (n % 12) + 1 + "/" + Math.floor(n / 12);
function Picker({
  label,
  value,
  options,
  onChange,
  empty = "Keine Auswahl",
}: {
  label: string;
  value?: number;
  options: string[];
  onChange: (i: number | undefined) => void;
  empty?: string;
}) {
  return (
    <label>
      {label}
      <select
        value={value ?? ""}
        onChange={(e) =>
          onChange(e.target.value === "" ? undefined : Number(e.target.value))
        }
      >
        <option value="">{empty}</option>
        {options.map(
          (v, i) =>
            v && (
              <option key={i} value={i}>
                {v}
              </option>
            ),
        )}
      </select>
    </label>
  );
}
function Profile({ m }: { m: Person }) {
  return (
    <details>
      <summary>
        {m.chair ? "★ " : ""}
        {m.name} · {m.qualification} · {m.look}
        {m.suspicion > 25 ? " · Verdacht" : ""}
      </summary>
      Stimmung {fmt(m.mood)} · Loyalität {fmt(m.loyalty)} · Stress{" "}
      {fmt(m.stress)} · Gesundheit {fmt(m.health)} · Beliebtheit{" "}
      {fmt(m.popularity)}
    </details>
  );
}
const descriptions = {
  Wartung: "Infrastruktur +6",
  Notdienst: "Akute Lage mildern, verbraucht Vorräte",
  Recherche: "Jüngste ungeprüfte Schlagzeile prüfen",
  Umfrage: "Bedarf nach Projekten ermitteln",
  Ermittlung: "Verdacht prüfen, Risiko für Loyalität",
  Dialog: "Protest abbauen",
  Tilgung: "Kredit aus Liquidität tilgen",
  Vorsorge: "Vorräte +28",
  Tarifausgleich: "Alle Zusatzkräfte dauerhaft auf die höhere Stufe setzen",
};
const actions = Object.keys(actionCosts) as (keyof typeof actionCosts)[];
function Finances({
  c,
  t,
  income,
  expense,
}: {
  c: City;
  t: ReturnType<typeof clock>;
  income: number;
  expense: number;
}) {
  return (
    <>
      <div className="rail">
        <section>
          <h2>
            <Wallet />
            Finanzen
          </h2>
          <small>Bis {date(t.date)} · bei Zustimmung</small>
          <dl>
            {Object.entries({
              Einnahmen: income,
              Ausgaben: expense,
              Saldo: income - expense,
              Liquidität: c.cash,
              Schulden: c.debt,
            }).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className={v < 0 ? "negative" : ""}>{money(v)}</dd>
              </div>
            ))}
          </dl>
          <small>
            {c.open} offene Stellen · {fmt(c.service)} Service
          </small>
        </section>
        <section>
          <h2>Stadtgesellschaft</h2>
          <small>Zufriedenheit / 100 · Trend</small>
          {ratings(c).map((v, i) => (
            <div className="rating" key={i}>
              <span>{groups[i]}</span>
              <strong>{fmt(v)}</strong>
              <span className={c.trend[i] < 0 ? "negative" : ""}>
                {c.trend[i] > 0 ? "+" : ""}
                {c.trend[i].toFixed(1)}
              </span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
function Council({
  c,
  proposal,
  preview,
  p,
  yes,
}: {
  c: City;
  proposal: boolean;
  preview: City;
  p: Plan;
  yes: Person[];
}) {
  return (
    <>
      <section>
        <h2>
          Fraktionen · {proposal ? yes.length + " von 31 dafür" : "31 Sitze"}
        </h2>
        <p>
          16 Stimmen nötig. Die lokale Wahlabsicht ist vom Verhältnis zum
          Bürgermeister und der Zustimmung zur Vorlage getrennt.
        </p>
        {parties.map((name, i) => (
          <details key={i}>
            <summary>
              {name} {c.coalition.includes(i) ? "· Regierung" : ""}
              <div className="party">
                {["Wahlabsicht", "Sitze", "Verhältnis", "Vorlage"].map(
                  (k, j) => (
                    <span key={k}>
                      {k}
                      <b>
                        {
                          [
                            c.poll[i].toFixed(1) + " %",
                            seats(c, i).length,
                            fmt(c.trust[i]) + "/100",
                            proposal ? fmt(support(preview, p, i)) + " %" : "–",
                          ][j]
                        }
                      </b>
                    </span>
                  ),
                )}
              </div>
            </summary>
            <p>
              Symbolprojekt {projects[platforms[i][0]].name} · Rote Linie{" "}
              {projects[platforms[i][1]].name} · ★ Vorsitz
            </p>
            {seats(c, i).map((m) => (
              <Profile key={m.id} m={m} />
            ))}
          </details>
        ))}
      </section>
    </>
  );
}
function Emergencies({ c }: { c: City }) {
  return (
    <>
      <section>
        <h2>Krisenstab</h2>
        <p>
          Vorräte {fmt(c.supply)} % · Verletzte {c.injured} · Verstorbene{" "}
          {c.deaths} · Trauer {fmt(c.grief)} · Solidarität {fmt(c.solidarity)}
        </p>
        {c.threats.every((v) => !v) && (
          <p>Keine akute Krise. Vorsorge stärkt die Reserven.</p>
        )}
        {c.threats.map((v, i) =>
          v > 0 ? (
            <p className="negative" key={i}>
              {crisisNames[i]} · Schwere {fmt(v)}/100
            </p>
          ) : null,
        )}
        {capacities(c).map((x) => (
          <p key={x.name}>
            {x.name} · Personal {fmt(x.staff)} % · Bedarf {x.demand}/
            {x.capacity} · {fmt(x.load * 100)} % ausgelastet
          </p>
        ))}
      </section>
    </>
  );
}
function Newspapers({ c }: { c: City }) {
  return (
    <>
      <section>
        <h2>Pressespiegel</h2>
        <p>
          Recherche prüft die jüngste offene Meldung. Bürgerstimmen sind
          persönliche Aussagen.
        </p>
        {c.stories.map((s, i) => (
          <div key={i}>
            <small>
              {papers[s.level].name} · {papers[s.level].focus} · Reichweite{" "}
              {s.reach} %
            </small>
            <h3>{s.headline}</h3>
            <p>{s.quote}</p>
            <p>
              {s.checked
                ? (s.trueClaim ? "Bestätigt" : "Widerlegt") +
                  " · Zustimmung zur Kritik " +
                  fmt(s.support) +
                  " %"
                : "Ungeprüft"}
            </p>
          </div>
        ))}
      </section>
    </>
  );
}
function Personnel({
  c,
  p,
  edit,
  income,
  expense,
}: {
  c: City;
  p: Plan;
  edit: (patch: Plan) => void;
  income: number;
  expense: number;
}) {
  return (
    <>
      <section>
        <h2>Ämter · {c.open} offene Stellen</h2>
        <p>
          {c.staff.length} Zusatzkräfte im Dienst. Hohe Auslastung erhöht Stress
          und Abwanderung.
        </p>
        {offices.map((o, i) => (
          <p key={o}>
            <strong>
              {o} · {fmt(workload(c, i) * 100)} %
            </strong>{" "}
            {i === 3 && expense > income
              ? "Wir widersprechen dem Defizit."
              : slate(p).some((j) => projects[j].office === i)
                ? "Wir unterstützen die Vorlage."
                : workload(c, i) > 1.1
                  ? "Überlastet, wir brauchen Entlastung."
                  : "Kapazität im Rahmen."}
          </p>
        ))}
        {c.staff.map((m) => (
          <div key={m.id}>
            {offices[m.office]} · {money(m.wage)} ·{" "}
            {m.days < 90 ? "Einarbeitung" : "Im Dienst"}
            <Profile m={m} />
          </div>
        ))}
      </section>
      {c.open > 0 && (
        <section>
          <h2>Stellenmarkt</h2>
          <p>
            Neue Bewerbungen pro Runde. Einstellung {money(rules.hiring)}, Tarif
            ab {money(rules.wage)} jährlich. Wirkung nach 90 Tagen.
          </p>
          {c.market.map((m, i) => (
            <button
              className="project"
              key={i}
              aria-pressed={p.hire === i}
              onClick={() =>
                edit({
                  hire: p.hire === i ? undefined : i,
                  office: p.office ?? 0,
                })
              }
            >
              {m.name} · {m.qualification} · {m.look}
            </button>
          ))}
          <Picker
            label="Einsatz"
            value={p.office}
            options={offices}
            empty="Ordnung"
            onChange={(i) => edit({ office: i ?? 0 })}
          />
          <label>
            <input
              type="checkbox"
              checked={!!p.bonus}
              onChange={(e) => edit({ bonus: e.target.checked })}
            />{" "}
            Höhere Tarifstufe (+9.000 €/Jahr). Mehr Motivation, aber
            Ungleichheit belastet das Team.
          </label>
        </section>
      )}
    </>
  );
}
function Dashboard({
  city: c,
  commit,
}: {
  city: City;
  commit: (city: City) => void;
}) {
  const [p, set] = useState<Plan>({});
  const [tab, go] = useState(0);
  const edit = (patch: Plan) => set({ ...p, ...patch });
  const t = clock(c),
    n = c.population,
    b = budget(c),
    reason = forbidden(c, p);
  const preview = structuredClone(c);
  negotiate(preview, p);
  const proposal = slate(p).length > 0 || p.fee !== undefined;
  const yes = votes(preview, p);
  const { income, expense, upfront, grant } = forecast(c, p);
  const hire = p.hire !== undefined;
  const coalition = p.coalition ?? c.coalition;
  const people = [c.mayor, ...c.council, ...c.staff];
  const rhythm = { week: "Woche", month: "Monat", quarter: "Quartal" }[t.mode];
  const open = (i: number) =>
    !c.works.some((w) => Math.floor(i / 2) === Math.floor(w.id / 2));
  const toggle = (i: number) =>
    edit({
      coalition: coalition.includes(i)
        ? coalition.filter((x) => x !== i)
        : [...coalition, i],
    });
  const blocked = reason;
  return (
    <>
      <section className="hero">
        <Town />
        <div>
          <small>
            <CalendarDays />
            {date(c.date)} · {rhythm}
          </small>
          <h1>Rathaus Bärburg</h1>
          <b>
            <Users />
            {num(n)} Einwohner · {fmt(satisfaction(c))}/100 zufrieden
          </b>
        </div>
      </section>
      {c.interim && (
        <aside>
          Übergangsverwaltung bis zur Neuwahl · Nur laufende Geschäfte
        </aside>
      )}
      {supervised(c) && (
        <aside>
          Kommunalaufsicht · Baustopp, Einstellungsstopp und keine
          Gebührensenkung. Überschüsse zur Tilgung einsetzen.
        </aside>
      )}
      {severe(c) && (
        <aside>
          Schwere Krise ·{" "}
          {crisisNames
            .filter((_, i) => c.threats[i] >= rules.severe)
            .join(", ")}
          . Notdienst unter „Krisen“.
        </aside>
      )}
      <div className="columns">
        <Finances c={c} t={t} income={income} expense={expense} />
        <div className="workspace">
          <div className="tabs">
            {tabs.map((name, i) => (
              <button
                key={i}
                aria-pressed={tab === i}
                onClick={() => {
                  go(i);
                  document.querySelector(".workspace")?.scrollIntoView();
                }}
              >
                {name}
              </button>
            ))}
          </div>
          {tab === 0 && (
            <>
              <section>
                <h2>Rundenbericht</h2>
                {c.log.map((s, i) => (
                  <p key={i}>{s}</p>
                ))}
                <button
                  onClick={() => {
                    go(1);
                    document.querySelector(".workspace")?.scrollIntoView();
                  }}
                >
                  Zur Ratsvorlage <ArrowRight />
                </button>
              </section>
              <section>
                <h2>Leistungen & Haushalt</h2>
                <p>
                  Infrastruktur {fmt(c.infrastructure)} · Service{" "}
                  {fmt(c.service)} · Kriminalitätsindex {fmt(c.crime)} ·
                  Größenstufe {num(c.level)}
                </p>
                <small>Jahreswerte vor Beschlüssen</small>
                <dl>
                  {Object.entries({
                    "Steuern und Zuweisungen": b.tax,
                    Gebühren: b.fees,
                    "Pflichtaufgaben und Stammpersonal": b.base,
                    Zusatzpersonal: b.payroll,
                    Zinsen: b.interest,
                    Projektbetrieb: b.maintenance,
                  }).map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{money(v)}</dd>
                    </div>
                  ))}
                </dl>
                {c.works.map((w) => (
                  <p key={w.id}>
                    {projects[w.id].name} ·{" "}
                    {w.active
                      ? "In Betrieb"
                      : fmt((w.days / rules.delay) * 100) + " % gebaut"}{" "}
                    {w.grant && !w.active
                      ? " · Förderfrist " + fmt(w.deadline - days(c)) + " Tage"
                      : ""}
                  </p>
                ))}
              </section>
              <section>
                <h2>Bürgerbegehren</h2>
                {c.initiative < 0
                  ? "Aktuell kein Begehren"
                  : projects[c.initiative].name}{" "}
                · Protest {fmt(c.protest)}/100
                <p>
                  Dialog senkt den Protest. Die Eröffnung erfüllt das Begehren.
                </p>
              </section>
            </>
          )}
          {tab === 1 && (
            <>
              <section>
                <h2>
                  <Vote />
                  Ratsvorlage
                </h2>
                <Picker
                  label="Jahresgebühr pro Kopf"
                  options={["0 €", "15 €", "30 €", "45 €", "60 €"]}
                  value={p.fee === undefined ? undefined : p.fee / 1500}
                  empty={"Beibehalten · " + money(c.fee)}
                  onChange={(i) =>
                    edit({ fee: i === undefined ? undefined : i * 1500 })
                  }
                />
                <p>
                  Die Vorschau enthält bekannte Kosten bei Zustimmung.
                  Unvorhergesehene Ausgaben können den Saldo verändern.
                </p>
                <p>
                  Je Fläche ist nur eine Nutzung möglich. Bis zu zwei Vorhaben
                  bilden ein Paket. Bauzeit mindestens 180 Tage, bei schlechter
                  Versorgung länger.
                </p>
                {projects.map((x, i) => (
                  <div key={i}>
                    {i % 2 === 0 && <small>Fläche {i / 2 + 1}</small>}
                    <button
                      className="project"
                      disabled={!open(i)}
                      aria-pressed={slate(p).includes(i)}
                      onClick={() => {
                        const [project, second] = slate(p).includes(i)
                          ? slate(p).filter((j) => j !== i)
                          : [
                              ...slate(p)
                                .filter(
                                  (j) =>
                                    Math.floor(j / 2) !== Math.floor(i / 2),
                                )
                                .slice(0, 1),
                              i,
                            ];
                        edit({ project, second, sponsor: undefined });
                      }}
                    >
                      {x.name} · {money(x.cost * n)}
                    </button>
                    <p>
                      + {x.benefit} · − {x.loss} · {money(n * x.annual)}/Jahr ·{" "}
                      {offices[x.office]}
                    </p>
                  </div>
                ))}
                {p.project !== undefined && (
                  <>
                    <label>
                      <input
                        type="checkbox"
                        disabled={
                          c.grantRound === Math.floor(month(c.date) / 12)
                        }
                        checked={p.sponsor !== undefined}
                        onChange={(e) =>
                          edit({
                            sponsor: e.target.checked
                              ? Math.floor(p.project! / 2)
                              : undefined,
                          })
                        }
                      />
                      {grants[Math.floor(p.project / 2)].name} ·{" "}
                      {fmt(grants[Math.floor(p.project / 2)].share * 100)} % für{" "}
                      {projects[p.project].name}
                    </label>
                    <p>
                      Ein Antrag je Kalenderjahr. Eröffnung binnen 365 Tagen,
                      sonst Rückzahlung. Eigenanteil Paket{" "}
                      {money(upfront - grant)}.
                    </p>
                  </>
                )}
                <Picker
                  label="Verhandlung · Symbolprojekt binnen 12 Monaten zusagen"
                  options={parties.map(
                    (name, i) => name + " · " + projects[platforms[i][0]].name,
                  )}
                  value={p.ally}
                  onChange={(ally) =>
                    edit({
                      ally,
                      promise:
                        ally === undefined ? undefined : platforms[ally][0],
                    })
                  }
                />
                {c.promises.map((x) => (
                  <p key={x.party}>
                    {parties[x.party]} erwartet Beschluss zu{" "}
                    {projects[x.project].name} bis {due(x.due)}
                  </p>
                ))}
              </section>
            </>
          )}
          {(tab === 1 || tab === 3) && (
            <Council
              c={c}
              proposal={proposal}
              preview={preview}
              p={p}
              yes={yes}
            />
          )}
          {tab === 2 && (
            <>
              <Personnel
                c={c}
                p={p}
                edit={edit}
                income={income}
                expense={expense}
              />
            </>
          )}
          {tab === 3 && (
            <section>
              <h2>Bürgermeister · Amtszeit {c.term}</h2>
              <Profile m={c.mayor} />
              <p>
                {parties[c.mayor.party] ?? "Parteilos"} · Direktwahl{" "}
                {due(c.mayorDue)} · Ratswahl {due(c.councilDue)}
              </p>
              <Picker
                label="Mitgliedschaft · Regierung erst ab zweiter Amtszeit"
                options={[
                  "Parteilos",
                  ...parties.map((s, i) =>
                    c.term === 1 && coalition.includes(i) ? "" : s,
                  ),
                ]}
                value={p.party === undefined ? undefined : p.party + 1}
                onChange={(i) =>
                  edit({ party: i === undefined ? undefined : i - 1 })
                }
              />
              <Picker
                label="Vorzeitige Neuwahl beantragen"
                options={["Rücktritt", "Abwahl", "Ratsauflösung"]}
                value={["Rücktritt", "Abwahl", "Ratsauflösung"].indexOf(
                  p.motion ?? "",
                )}
                onChange={(i) =>
                  edit({
                    motion:
                      i === undefined
                        ? undefined
                        : (["Rücktritt", "Abwahl", "Ratsauflösung"] as const)[
                            i
                          ],
                  })
                }
              />
              <h2>
                Koalition ·{" "}
                {c.council.filter((m) => coalition.includes(m.party)).length}{" "}
                Sitze
              </h2>
              <p>
                Mindestens 16 Sitze. CDU mit Linken oder AfD erst ab 2032 bei
                mindestens 60 Vertrauen beider Partner.
              </p>
              {parties.map((s, i) => (
                <label key={s}>
                  <input
                    type="checkbox"
                    checked={coalition.includes(i)}
                    onChange={() => toggle(i)}
                  />
                  {s}
                </label>
              ))}
            </section>
          )}
          {tab === 4 && <Emergencies c={c} />}
          {tab === 5 && <Newspapers c={c} />}
          <section>
            <h2>Verwaltungsgeschäft</h2>
            <Picker
              label="Eine Maßnahme ohne Ratsbeschluss"
              options={actions.map(
                (a) => a + " · " + money(actionCosts[a] * n),
              )}
              value={p.action ? actions.indexOf(p.action) : undefined}
              onChange={(i) =>
                edit({ action: i === undefined ? undefined : actions[i] })
              }
            />
            {p.action && <p>{descriptions[p.action]}</p>}
            {p.action === "Ermittlung" && (
              <Picker
                label="Ermitteln gegen"
                options={people.map(
                  (m) => m.name + (m.suspicion > 25 ? " · Verdacht" : ""),
                )}
                value={people.findIndex((m) => m.id === p.target)}
                onChange={(i) =>
                  edit({ target: i === undefined ? undefined : people[i].id })
                }
              />
            )}
          </section>
        </div>
      </div>
      <footer className="turn">
        <div>
          <small className="mobileBalance">
            Saldo {money(income - expense)} · {fmt(satisfaction(c))}/100
            zufrieden
          </small>
          {blocked ||
            [
              proposal ? yes.length + "/31 Ja" : "Keine Abstimmung",
              ...slate(p).map((i) => projects[i].name),
              hire ? "Einstellung" : "",
              p.action,
              p.motion,
              p.coalition ? "Koalition" : "",
              p.party !== undefined ? "Mitgliedschaft" : "",
            ]
              .filter(Boolean)
              .join(" · ")}
        </div>
        <button onClick={() => set({})}>Zurücksetzen</button>
        <button
          disabled={!!blocked}
          className="primary"
          onClick={() => {
            commit(simulate(c, p).next);
            set({});
            go(0);
            window.scrollTo(0, 0);
          }}
        >
          {rhythm} abschließen <ArrowRight />
        </button>
      </footer>
    </>
  );
}
function App() {
  const [state, setState] = useState(load);
  const { city, message } = state;
  const [size, select] = useState(city?.size ?? 5000);
  const [setup, show] = useState(!city);
  const [alliance, setAlliance] = useState<number[]>([0, 1, 7]);
  const initial = start(size);
  initial.coalition = alliance;
  function save(next: City) {
    let message = "Lokal gespeichert";
    try {
      localStorage.setItem(key, encode(next));
    } catch {
      message = "Speichern fehlgeschlagen · Fortschritt nur in dieser Sitzung";
    }
    setState({ city: next, message });
    show(false);
  }
  return (
    <>
      <header>
        <nav>
          <Landmark />
          Bärburg <small>0.2</small>
          {city && !setup && (
            <button className="plain" onClick={() => show(true)}>
              <RotateCcw />
              Neustart
            </button>
          )}
        </nav>
      </header>
      <main>
        {setup || !city ? (
          <article>
            <section className="hero">
              <Town />
              <div>
                <small>Kommunalsimulation</small>
                <h1>Willkommen in Bärburg</h1>
                <p>
                  Als parteiloser Bürgermeister übernehmen Sie eine Gemeinde mit
                  knapper Kasse und offenen Stellen.
                </p>
              </div>
            </section>
            <section>
              <h2>Wie groß ist Ihre Gemeinde?</h2>
              <div className="sizes">
                {sizes.map((n) => (
                  <button
                    key={n}
                    aria-pressed={size === n}
                    onClick={() => select(n)}
                  >
                    {num(n)}
                  </button>
                ))}
              </div>
              <p>
                {size / 1000} offene Stellen · {money(initial.cash)} Liquidität
                · 31 Ratssitze
              </p>
              <details>
                <summary>
                  Startkoalition ·{" "}
                  {
                    initial.council.filter((m) => alliance.includes(m.party))
                      .length
                  }{" "}
                  von 31 Sitzen
                </summary>
                <p>
                  Mindestens 16 Sitze. Zum Start sind CDU mit Linken und CDU mit
                  AfD ausgeschlossen.
                </p>
                {parties.map((name, i) => (
                  <label key={name}>
                    <input
                      type="checkbox"
                      checked={alliance.includes(i)}
                      onChange={() =>
                        setAlliance(
                          alliance.includes(i)
                            ? alliance.filter((j) => j !== i)
                            : [...alliance, i],
                        )
                      }
                    />
                    {name} · {seats(initial, i).length} Sitze
                  </label>
                ))}
              </details>
              {!valid(initial, alliance) && (
                <aside>Bitte eine kompatible Mehrheit auswählen.</aside>
              )}
              {city && <p>Der Neustart ersetzt Ihren Spielstand.</p>}
              <footer>
                {city && <button onClick={() => show(false)}>Abbrechen</button>}
                <button
                  className="primary"
                  disabled={!valid(initial, alliance)}
                  onClick={() => save(initial)}
                >
                  {city ? "Neu starten" : "Amtszeit beginnen"} <ArrowRight />
                </button>
              </footer>
            </section>
          </article>
        ) : (
          <Dashboard city={city} commit={save} />
        )}
        <p role="status">{message}</p>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
