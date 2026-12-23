import { useState, useRef } from "react";
import {
  Gavel,
  MessagesSquare,
  ArrowUp,
  ArrowDown,
  Trash2,
  Mic,
  ScrollText,
  Pencil,
} from "lucide-react";
import {
  type City,
  type RecordEntry,
  type Plan,
  parties,
  seats,
  groups,
  projects,
} from "./model";
import { favorite, weight } from "./preferences";
import { clock } from "./game";
import {
  available,
  preview,
  chat,
  move,
  current,
  objection,
  speech,
  phrases,
  argue,
  vote,
  onward,
  finish,
  title,
} from "./meeting";

type Props = { c: City; commit: (city: City) => void };
const colors = [
  "#27343e",
  "#d23943",
  "#23844a",
  "#e9b91e",
  "#85295d",
  "#2088c8",
  "#cf438d",
  "#e57a32",
];
const euro = (n: number) =>
  (n / 100).toLocaleString("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  });
export function Face({ seed }: { seed: number }) {
  const skin = ["#e1a275", "#f4be90", "#965a3b", "#ffdab2", "#b47752"][
    seed % 5
  ];
  const hair = ["#342822", "#a95739", "#e1b552", "#615455", "#303035"][
    (seed >>> 4) % 5
  ];
  return (
    <svg className="portrait" viewBox="0 0 80 80" aria-hidden="true">
      <circle
        cx="40"
        cy="40"
        r="40"
        fill={["#bfdce0", "#fdd89c", "#d6d4fe", "#d5eabc"][(seed >>> 7) % 4]}
      />
      {seed & 512 ? (
        <rect x="14" y="12" width="52" height="52" rx="20" fill={hair} />
      ) : null}
      <path d="M9 80Q13 57 40 57T71 80" fill={colors[(seed >>> 12) % 8]} />
      <rect x="32" y="48" width="16" height="18" rx="7" fill={skin} />
      <rect
        x="19"
        y="13"
        width="42"
        height="46"
        rx={14 + (seed % 8)}
        fill={skin}
      />
      <path
        fill={hair}
        d={
          [
            "M17 37Q10 1 43 9 Q66 8 62 35L52 22Q31 32 24 24Z",
            "M18 35Q7 6 39 8Q69 1 62 35L35 18Z",
            "M18 30Q17 5 41 9T62 32L54 21H25Z",
          ][(seed >>> 10) % 3]
        }
      />
      {[31, 49].map((x) => (
        <g key={x}>
          <circle cx={x} cy="36" r="2.4" fill="#362926" />
          {seed & 65536 ? (
            <circle
              cx={x}
              cy="36"
              r="8"
              fill="none"
              stroke="#382f31"
              strokeWidth="2"
            />
          ) : null}
        </g>
      ))}
      <path
        d={seed & 16384 ? "M33 47Q40 54 47 47" : "M35 48Q40 50 45 48"}
        fill="none"
        stroke="#753d36"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function Chamber({ c, commit }: Props) {
  const [party, select] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const open = (i: number) => {
    select(i);
    dialog.current?.showModal();
  };
  const chair = seats(c, party).find((m) => m.chair);
  const flag = projects[favorite(c, party)];
  const [clue, setClue] = useState(false);
  const suspected = seats(c, party).filter((m) => m.suspicion > 25);
  let offset = 0;
  return (
    <section className="chamber">
      <div>
        <small>Stadtrat · Sitzverteilung</small>
        <h2>Mit Fraktionen sprechen</h2>
        <div className="legend">
          {parties.map((name, i) => (
            <button
              key={i}
              disabled={!seats(c, i).length}
              onClick={() => open(i)}
            >
              <i style={{ background: colors[i] }} />
              {name} <strong>{seats(c, i).length}</strong>
            </button>
          ))}
        </div>
      </div>
      <svg
        className="ring"
        viewBox="-110 -110 220 220"
        aria-label="Ratssitze nach Fraktion"
      >
        {parties.map((name, i) => {
          const start = offset,
            count = seats(c, i).length;
          offset += count;
          if (!count) return null;
          const point = (k: number, r = 100) =>
            [
              Math.sin((k * 2 * Math.PI) / 31) * r,
              -Math.cos((k * 2 * Math.PI) / 31) * r,
            ].join(" ");
          return (
            <path
              key={i}
              role="button"
              aria-label={name + " · " + count + " Sitze"}
              tabIndex={0}
              onClick={() => open(i)}
              onKeyDown={(e) => {
                if (["Enter", " "].includes(e.key)) {
                  e.preventDefault();
                  open(i);
                }
              }}
              fill={colors[i]}
              stroke="white"
              strokeWidth="2"
              d={`M${point(start)} A100 100 0 ${count > 15 ? 1 : 0} 1 ${point(offset)} L${point(offset, 60)} A60 60 0 ${count > 15 ? 1 : 0} 0 ${point(start, 60)} Z`}
            >
              <title>
                {name} · {count}
              </title>
            </path>
          );
        })}
        <text
          textAnchor="middle"
          y="3"
          fontSize="38"
          fontWeight="bold"
          fill="#173f39"
        >
          31
        </text>
        <text textAnchor="middle" y="24" fontSize="14">
          Sitze
        </text>
      </svg>
      <dialog ref={dialog} onClose={() => setClue(false)}>
        {chair && (
          <>
            <small>{parties[party]} · Fraktionsvorsitz</small>
            <h2>
              <Face seed={chair.face} />
              {chair.name}
            </h2>
            <p>Guten Tag, {c.mayor.name}. Schön, dass Sie sich Zeit nehmen.</p>
            <strong>Mein Anliegen · {flag.name}</strong>
            <p>
              Wir brauchen mehr {flag.benefit}. Die Nachteile für {flag.loss}{" "}
              nehmen wir dafür in Kauf.
            </p>
            {c.initiative >= 0 && (
              <p>
                Zum Bürgerbegehren „{projects[c.initiative].name}“ ·{" "}
                {weight(c, party, c.initiative) > 5
                  ? "Ich unterstütze es."
                  : weight(c, party, c.initiative) < 0
                    ? "Ich sehe das kritisch."
                    : "Ich möchte zuerst die Finanzierung klären."}
              </p>
            )}
            <button
              onClick={() => {
                commit(chat(c, party));
                setClue(true);
              }}
            >
              <MessagesSquare />
              Gibt es Verdachtsmomente?
            </button>
            {clue && (
              <p>
                {suspected.length
                  ? "Über " +
                    suspected.map((m) => m.name).join(", ") +
                    " kursieren Gerüchte. Eine Ermittlung könnte Klarheit schaffen."
                  : "Mir sind keine belastbaren Hinweise bekannt."}
              </p>
            )}
            <p>
              Verhältnis {Math.round(c.trust[party])}/100 ·{" "}
              {c.desk.contacts.includes(party)
                ? "Heute bereits gesprochen"
                : "+1 beim ersten Gespräch dieser Runde"}
            </p>
            <footer>
              <button onClick={() => dialog.current?.close()}>Schließen</button>
              <button
                className="primary"
                onClick={() => {
                  commit(chat(c, party));
                  dialog.current?.close();
                }}
              >
                Gespräch abschließen
              </button>
            </footer>
          </>
        )}
      </dialog>
    </section>
  );
}
export function Outlook({ c, p }: { c: City; p: Plan }) {
  const x = preview(c, p);
  return (
    <div className="outlook">
      <strong>{title(c, p)}</strong>
      <p>
        Einmalig netto {euro(x.cost)} · jährlich {euro(x.annual)} Kosten ·
        Gebührenänderung {euro(x.revenue)}/Jahr
      </p>
      <b>
        Etwa {x.expected} Ja ·{" "}
        {x.expected >= 16 ? "Mehrheit erwartet" : "Mehrheit unsicher"}
      </b>
      <p>
        Schätzung vor Beratung. Einzelstimmen, Verhandlungen und Enthaltungen
        können das Ergebnis ändern.
      </p>
      <details>
        <summary>Fraktionen · geschätzte Zustimmung</summary>
        {parties.map((s, i) => (
          <div className="line" key={s}>
            {s}
            <meter max={100} value={x.scores[i]} />
            {Math.round(x.scores[i])} %
          </div>
        ))}
      </details>
      <details>
        <summary>Gruppen · direkte Tendenz pro Jahr</summary>
        {groups.map((s, i) => (
          <div key={s} className="line">
            {s}
            <strong>
              {x.effects[i] > 0 ? "+" : ""}
              {x.effects[i].toFixed(1)}
            </strong>
          </div>
        ))}
        <p>
          Nach Inbetriebnahme, ohne Krisen und indirekte Folgen. Personalwirkung
          nach Einarbeitung geschätzt.
        </p>
      </details>
    </div>
  );
}
export function Agenda({ c, commit }: Props) {
  const a = c.desk.agenda;
  const total = a.reduce((sum, p) => sum + preview(c, p).cost, 0);
  return (
    <section>
      <h2>
        <ScrollText />
        Tagesordnung · {a.length}
      </h2>
      <p>
        Einmalige Ausgaben {euro(total)} von {euro(available(c))}
      </p>
      {total > available(c) && (
        <aside>
          Die Mittel reichen nicht für alle Anträge. Die Reihenfolge
          entscheidet.
        </aside>
      )}
      {!a.length && (
        <p>
          Noch keine Anträge. Im Rat, unter Personal oder Politik kannst du
          Vorlagen einreichen.
        </p>
      )}
      {a.map((p, i) => (
        <div className="item" key={i}>
          <strong>
            {i + 1}. {title(c, p)}
          </strong>
          <div className="controls">
            <button
              aria-label="Nach oben"
              disabled={!i}
              onClick={() => commit(move(c, i, i - 1))}
            >
              <ArrowUp />
            </button>
            <button
              aria-label="Nach unten"
              disabled={i === a.length - 1}
              onClick={() => commit(move(c, i, i + 1))}
            >
              <ArrowDown />
            </button>
            <button
              disabled={!!title(c, c.desk.draft)}
              onClick={() => {
                const next = move(c, i);
                next.desk.draft = { ...next.desk.draft, ...p };
                commit(next);
              }}
            >
              <Pencil />
              Ändern
            </button>
            <button
              aria-label="Zurückziehen"
              onClick={() => commit(move(c, i))}
            >
              <Trash2 />
            </button>
          </div>
          <details>
            <summary>Vorschau</summary>
            <Outlook c={c} p={p} />
          </details>
        </div>
      ))}
    </section>
  );
}
function Result({ item }: { item: RecordEntry }) {
  const tally = (rows: RecordEntry["ballots"]) =>
    ["Ja", "Nein", "Enthaltung"]
      .map(
        (choice) =>
          rows.filter((b) => b.choice === choice).length + " " + choice,
      )
      .join(" · ");
  return (
    <div className="result">
      <h3>{item.title}</h3>
      {item.ballots.length > 0 && <strong>{tally(item.ballots)}</strong>}
      <p>{item.effect}</p>
      {item.arguments.map((i) => (
        <p key={i}>Bürgermeister · {phrases[i][1]}</p>
      ))}
      {item.ballots.length > 0 &&
        parties.map((s, i) => {
          const rows = item.ballots.filter((b) => b.party === i);
          return (
            <details key={s}>
              <summary>
                {s} · {tally(rows)}
              </summary>
              {rows.map((b, j) => (
                <div className="talk" key={j}>
                  <Face seed={b.face} />
                  <div>
                    <strong>
                      {b.name} · {b.choice}
                    </strong>
                    <br />
                    {b.speech}
                  </div>
                </div>
              ))}
            </details>
          );
        })}
    </div>
  );
}
export function Minutes({ c }: { c: City }) {
  return (
    <section>
      <h2>Sitzungsprotokolle</h2>
      {c.desk.history.map((h) => (
        <details key={h.date}>
          <summary>
            {h.date} · {h.items.length} Vorlagen
          </summary>
          {h.items.map((item, i) => (
            <Result key={i} item={item} />
          ))}
        </details>
      ))}
    </section>
  );
}
export function Session({ c, commit }: Props) {
  const s = c.desk.session!,
    p = current(c),
    item = s.items[s.index];
  const block = objection(c);
  const change = (next: City) => {
    commit(next);
    window.scrollTo(0, 0);
  };
  const speakers =
    !p || item ? [] : c.council.map((m) => ({ m, text: speech(c, m) }));
  const silent = speakers.filter((x) => x.text === "Keine Wortmeldung");
  const speaking = speakers.filter((x) => x.text !== "Keine Wortmeldung");
  return (
    <section className="meeting">
      <small>
        Ratssitzung ·{" "}
        {{ quarter: "Quartal", month: "Monat", week: "Woche" }[clock(c).mode]}{" "}
        bis {clock(c).date}
      </small>
      <h1>
        {!p
          ? "Sitzung schließen"
          : item
            ? "Abstimmungsergebnis"
            : "Beratung · TOP " +
              (s.index + 1) +
              " von " +
              c.desk.agenda.length}
      </h1>
      <p>
        Verfügbarer Rahmen {euro(available(c) - s.reserved)} · 16 Ja-Stimmen
        nötig
      </p>
      {!p ? (
        <>
          {!s.items.length && (
            <p>
              Keine Ratsvorlagen. Verwaltungsgeschäfte werden beim Abschluss
              ausgeführt.
            </p>
          )}
          {s.items.map((x, i) => (
            <p key={i}>
              {x.title} · {x.effect}
            </p>
          ))}
          <button className="primary" onClick={() => change(finish(c))}>
            Runde abschließen
          </button>
        </>
      ) : item ? (
        <>
          <Result item={item} />
          <button className="primary" onClick={() => change(onward(c))}>
            Weiter
          </button>
        </>
      ) : block ? (
        <>
          <h3>{title(c, p)}</h3>
          <aside>{block}</aside>
          <button onClick={() => change(vote(c))}>
            Als gesperrt protokollieren
          </button>
        </>
      ) : (
        <>
          <Outlook c={c} p={p} />
          <div className="debate">
            <div>
              <h2>
                <Mic />
                Wortmeldungen
              </h2>
              {speaking.map(({ m, text }) => (
                <div key={m.id} className="talk">
                  <Face seed={m.face} />
                  <div>
                    <strong
                      style={{ borderBottom: "3px solid " + colors[m.party] }}
                    >
                      {m.name} · {parties[m.party]}
                    </strong>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
              <details>
                <summary>Ohne Wortmeldung · {silent.length}</summary>
                {silent.map(({ m }) => (
                  <p key={m.id}>
                    <Face seed={m.face} />
                    {m.name} · {parties[m.party]}
                  </p>
                ))}
              </details>
            </div>
            <div className="podium">
              <h2>Dein Rederecht</h2>
              <p>
                Bis zu zwei verschiedene Argumente. Wiederholungen bei späteren
                Anträgen wirken schwächer.
              </p>
              {phrases.map(([label, txt], i) => (
                <button
                  key={i}
                  aria-label={label}
                  title={txt}
                  aria-pressed={s.arguments.includes(i)}
                  disabled={s.arguments.includes(i) || s.arguments.length === 2}
                  onClick={() => commit(argue(c, i))}
                >
                  <strong>{label}</strong> {txt}
                </button>
              ))}
              <p>{s.arguments.length} von 2 Beiträgen genutzt</p>
              <button className="primary" onClick={() => change(vote(c))}>
                <Gavel />
                Jetzt abstimmen
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
