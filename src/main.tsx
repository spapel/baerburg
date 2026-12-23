import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Landmark,
  ArrowRight,
  Users,
  Wallet,
  Vote,
  RotateCcw,
  Check,
  CalendarDays,
} from "lucide-react";
import {
  sizes,
  start,
  key,
  simulate,
  decode,
  encode,
  rules,
  type City,
} from "./game";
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
function App() {
  const [state, setState] = useState(load);
  const { city, message } = state;
  const [size, select] = useState(city?.size ?? 5000);
  const [setup, show] = useState(!city);
  const [hire, choose] = useState(false);
  function save(next: City, summary: string) {
    let status = "Lokal gespeichert";
    try {
      localStorage.setItem(key, encode(next));
    } catch {
      status = "Speichern fehlgeschlagen – Fortschritt nur in dieser Sitzung";
    }
    setState({ city: next, message: summary + " · " + status });
    show(false);
    choose(false);
  }
  const plan = simulate(city ?? start(size), hire);
  const delta = plan.next.population - (city?.population ?? size);
  return (
    <>
      <header>
        <nav>
          <Landmark size={28} />
          Bärburg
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
              <p>Einwohner zum Amtsantritt</p>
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
                {size / 1000} offene Stellen · {money(start(size).cash)}{" "}
                Liquidität
              </p>
              {city && (
                <p>Beim Neustart wird Ihr bisheriger Spielstand ersetzt.</p>
              )}
              <footer>
                {city && <button onClick={() => show(false)}>Abbrechen</button>}
                <button
                  className="primary"
                  onClick={() => save(start(size), "Amtsantritt")}
                >
                  {city ? "Neu starten" : "Amtszeit beginnen"} <ArrowRight />
                </button>
              </footer>
            </section>
          </article>
        ) : (
          <>
            <section className="hero">
              <Town />
              <div>
                <small>
                  <CalendarDays />
                  {new Date(city.date).toLocaleDateString("de-DE", {
                    dateStyle: "long",
                    timeZone: "UTC",
                  })}
                </small>
                <h1>Rathaus Bärburg</h1>
                <b>
                  <Users />
                  {num(city.population)} Einwohner
                </b>
              </div>
            </section>
            <div className="grid">
              <section>
                <h2>
                  <Wallet />
                  Haushalt
                </h2>
                <small>
                  Prognose · {Math.ceil(Number(city.date.slice(5, 7)) / 3)}.
                  Quartal
                </small>
                <dl>
                  {Object.entries({
                    Einnahmen: plan.income,
                    Ausgaben: plan.expense,
                    Saldo: plan.balance,
                    "Liquidität heute": city.cash,
                    "Schulden heute": city.debt,
                  }).map(([label, n]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd className={n < 0 ? "negative" : ""}>{money(n)}</dd>
                    </div>
                  ))}
                </dl>
                {plan.next.debt > city.debt && (
                  <p className="negative">
                    Kreditbedarf {money(plan.next.debt - city.debt)}
                  </p>
                )}
              </section>
              <div>
                <section>
                  <h2>
                    <Users />
                    Verwaltung <em>{city.open} offen</em>
                  </h2>
                  <progress
                    max={city.size / 100}
                    value={city.size / 100 - city.open}
                  />
                  {city.size / 100 - city.open} von {city.size / 100} Stellen
                  besetzt
                </section>
                <section>
                  <h2>
                    <Vote />
                    Stadtrat
                  </h2>
                  {city.open ? (
                    <>
                      <strong>Eine Stelle besetzen?</strong>
                      <p>
                        Einmalig {money(rules.hiring)} für die Einstellung.
                        Dadurch sparen Sie jährlich {money(rules.vacancy)} für
                        Vertretungen.
                      </p>
                      <div className="sizes">
                        {["Vertagen", "Beschließen"].map((label, i) => (
                          <button
                            key={label}
                            aria-pressed={hire === !!i}
                            onClick={() => choose(!!i)}
                          >
                            {hire === !!i && <Check />}
                            {label}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p>
                      Alle Stellen sind besetzt. Keine Vorlage zur Abstimmung.
                    </p>
                  )}
                </section>
              </div>
            </div>
            <footer>
              <span aria-live="polite">
                Prognose · {delta > 0 ? "+" : ""}
                {num(delta)} Einwohner
              </span>
              <button
                className="primary"
                onClick={() =>
                  save(
                    plan.next,
                    `Saldo ${money(plan.balance)} · ${hire ? "Stelle besetzt" : city.open ? "Vertagt" : "Vollbesetzung"}`,
                  )
                }
              >
                Quartal abschließen <ArrowRight />
              </button>
            </footer>
          </>
        )}
        <p role="status">{message}</p>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
