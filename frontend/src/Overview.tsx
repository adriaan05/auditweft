import { useText } from "./i18n";
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Info,
  Layers,
  CheckCheck,
  ScanLine,
  ArrowRight,
} from "lucide-react";
import {
  filtered,
  findings,
  levels,
  type Audit,
  type Control,
  type Detail,
  type Summary,
} from "./model";
import { Empty, Modal, Results } from "./shared";

function Trend({
  history,
  select,
}: {
  history: Audit[];
  select: (id: number) => void;
}) {
  const { t, date } = useText();

  const series = history.slice(0, 12).reverse();
  const [hover, setHover] = useState<number>();
  const current = series.find((a) => a.id === hover) || series.at(-1)!;
  const x = (i: number) => 32 + (i * 314) / Math.max(1, series.length - 1);
  const y = (s: Summary) => 12 + 112 * (1 - (s.score ?? 0) / 100);
  const points = series.map((a, i) => [x(i), y(a.summary)].join(","));
  return (
    <section className="card trend">
      <div className="between">
        <h2>{t("Score history")}</h2>
        <small>
          {series.length} {t(series.length === 1 ? "audit" : "audits")}
        </small>
      </div>
      {series.length < 2 ? (
        <Empty>{t("Import a second snapshot to track changes.")}</Empty>
      ) : (
        <>
          <div className="line">
            <strong>{current.summary.score ?? "—"}</strong>
            <small>{date(current.captured_at, true)}</small>
          </div>
          <svg
            role="group"
            aria-label={t("Score history. Select an audit to inspect it.")}
            viewBox="0 0 364 150"
          >
            <defs>
              <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--a)" stopOpacity=".25" />
                <stop offset="100%" stopColor="var(--a)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 25, 50, 75, 100].map((n) => (
              <g key={n}>
                <text x="0" y={128 - n * 1.12}>
                  {n}
                </text>
                <path
                  d={"M32 " + (124 - n * 1.12) + "h314"}
                  stroke="var(--line)"
                  strokeDasharray="3 4"
                />
              </g>
            ))}
            {series.every((a) => a.summary.score !== null) && (
              <polygon
                points={"32,124 " + points.join(" ") + " 346,124"}
                fill="url(#wash)"
              />
            )}
            {series.map((a, i) => (
              <g key={a.id}>
                {i > 0 &&
                  series[i - 1].summary.score !== null &&
                  a.summary.score !== null && (
                    <line
                      x1={x(i - 1)}
                      x2={x(i)}
                      y1={y(series[i - 1].summary)}
                      y2={y(a.summary)}
                      stroke="var(--a)"
                      strokeWidth="2.5"
                    />
                  )}
                {(i === 0 ||
                  i === series.length - 1 ||
                  (i % Math.ceil(series.length / 4) === 0 &&
                    i < series.length - 1)) && (
                  <text x={x(i)} y="145" textAnchor="middle">
                    {date(a.captured_at)}
                  </text>
                )}
              </g>
            ))}
            {series.map((a, i) => (
              <g
                className="point"
                key={a.id}
                role="button"
                tabIndex={0}
                aria-label={
                  date(a.captured_at, true) +
                  " " +
                  t("score") +
                  " " +
                  (a.summary.score ?? t("unknown"))
                }
                onMouseEnter={() => setHover(a.id)}
                onMouseLeave={() => setHover(undefined)}
                onFocus={() => setHover(a.id)}
                onBlur={() => setHover(undefined)}
                onClick={() => select(a.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select(a.id);
                  }
                }}
              >
                {a.summary.score === null ? (
                  <text x={x(i)} y="77" textAnchor="middle">
                    N/A
                  </text>
                ) : (
                  <circle
                    cx={x(i)}
                    cy={y(a.summary)}
                    r={a.id === current.id ? 5 : 3.3}
                    stroke="var(--a)"
                    fill={a.id === current.id ? "var(--a)" : "var(--panel)"}
                    strokeWidth={2}
                  />
                )}
                <circle
                  cx={x(i)}
                  cy={a.summary.score === null ? 73 : y(a.summary)}
                  r="12"
                  fill="transparent"
                />
              </g>
            ))}
          </svg>
        </>
      )}
    </section>
  );
}

export function Overview({
  doc,
  history,
  select,
  open,
  show,
}: {
  doc: Detail;
  history: Audit[];
  select: (id: number) => void;
  open: (c: Control) => void;
  show: (severity: string, unknown?: boolean) => void;
}) {
  const { t, label } = useText();

  const [explain, setExplain] = useState(false);
  const s = doc.summary,
    prev = history[1]?.summary.score,
    total = findings(s);
  const delta = prev != null && s.score != null ? s.score - prev : null;
  const items = filtered(doc, "", "fail", "", "", "risk");
  const progress = items.filter((c) => c.status !== "open").length;
  return (
    <>
      <div className="stats">
        <section className="card score">
          <div className="between">
            <h2>{t("Security score")}</h2>
            <button
              className="bare"
              onClick={() => setExplain(true)}
              aria-label={t("Explain score")}
            >
              <Info />
            </button>
          </div>
          <div className="ring">
            <svg viewBox="0 0 150 150" aria-hidden="true">
              <circle
                cx="75"
                cy="75"
                r="65"
                pathLength="100"
                stroke="var(--line)"
              />
              <circle
                cx="75"
                cy="75"
                r="65"
                pathLength="100"
                stroke="var(--a)"
                strokeDasharray={(s.score ?? 0) + " 100"}
                strokeLinecap="round"
                transform="rotate(-90 75 75)"
              />
            </svg>
            <div>
              <b>{s.score ?? "—"}</b>
              <small>{t("out of 100")}</small>
            </div>
          </div>
          {delta !== null ? (
            <div className="delta">
              <span className={delta < 0 ? "negative" : "positive"}>
                {delta < 0 ? (
                  <ArrowDownRight />
                ) : delta > 0 ? (
                  <ArrowUpRight />
                ) : null}
                {delta > 0 ? "+" : ""}
                {delta} pts
              </span>{" "}
              {t("vs previous")}
            </div>
          ) : (
            <small>{t("Baseline audit")}</small>
          )}
        </section>
        <Trend history={history} select={select} />
        <section className="card distribution">
          <div className="between">
            <h2>{t("Risk distribution")}</h2>
            <small>
              {total} {t("findings")}
            </small>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 100 4"
            preserveAspectRatio="none"
          >
            {levels.map((l, i) => (
              <rect
                key={l}
                className={l}
                x={
                  (levels.slice(0, i).reduce((a, b) => a + s.counts[b], 0) *
                    100) /
                  (total || 1)
                }
                y="0"
                height="4"
                width={(100 * s.counts[l]) / (total || 1)}
              />
            ))}
          </svg>
          {levels.map((l) => (
            <button className={"legend " + l} key={l} onClick={() => show(l)}>
              <span>{label(l)}</span>
              <b>{s.counts[l]}</b>
              <small>
                {total ? Math.round((s.counts[l] * 100) / total) : 0}%
              </small>
            </button>
          ))}
        </section>
      </div>
      <div className="strip card">
        <div>
          <Layers />
          <strong>{s.assets}</strong>
          {t("Assets audited")}
        </div>
        <div>
          <ScanLine />
          <strong>
            {s.evaluated}/{s.applicable}
          </strong>
          {t("Controls evaluated")}
          {s.applicable > s.evaluated && (
            <button className="link" onClick={() => show("", true)}>
              {s.applicable - s.evaluated} {t("unknown")}
            </button>
          )}
        </div>
        <div>
          <CheckCheck />
          <strong>
            {progress}/{total}
          </strong>
          {t("Findings triaged")}
        </div>
      </div>
      <section className="card table">
        <header>
          <h2>{t("Priority findings")}</h2>
          <button className="link" onClick={() => show("")}>
            {t("View all")} <ArrowRight />
          </button>
        </header>
        {items.length ? (
          <Results doc={doc} items={items.slice(0, 6)} open={open} />
        ) : (
          <Empty>
            {t(
              "No observed failures. Review coverage before drawing conclusions.",
            )}
          </Empty>
        )}
      </section>
      {explain && (
        <Modal title={t("How the score works")} close={() => setExplain(false)}>
          <h3>
            {s.passed_weight} / {s.possible_weight} {t("weighted points")}
          </h3>
          <p>
            {t(
              "Divide passed weight by evaluated weight and round to the nearest percent. Critical weighs 10, high 6, medium 3 and low 1. Informational findings have no weight.",
            )}
          </p>
          <p>
            {s.applicable - s.evaluated} {t("unknown and")}{" "}
            {doc.results.length - s.applicable}{" "}
            {t(
              "inapplicable controls were excluded. No weighted observations means no score. Compare coverage and rule versions before interpreting a change.",
            )}
          </p>
          <p>
            {t(
              "This measures agreement with the installed baseline. It cannot certify security or confirm a compromise.",
            )}
          </p>
        </Modal>
      )}
    </>
  );
}
