import { useText } from "./i18n";
import { useEffect, useRef, type ReactNode } from "react";
import {
  X,
  ArrowUpRight,
  ChevronRight,
  Monitor,
  Network,
  Server,
} from "lucide-react";
import {
  type Asset,
  type Control,
  type Detail,
  type Rule,
  predicate,
  states,
} from "./model";

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const { t } = useText();

  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="modal-heading" onCancel={close}>
      <header>
        <h2 id="modal-heading">{title}</h2>
        <button className="icon" aria-label={t("Close dialog")} onClick={close}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function AssetIcon({ kind }: { kind: Asset["kind"] }) {
  return kind === "directory" ? (
    <Network />
  ) : kind === "server" ? (
    <Server />
  ) : (
    <Monitor />
  );
}
export function RuleInfo({ rule: r }: { rule: Rule }) {
  const { t, label, es } = useText();

  return (
    <>
      <div className="line">
        <span className={"pill " + r.severity}>{label(r.severity)}</span>
        <code>
          {r.id} · v{r.version}
        </code>
      </div>
      <h3>{t(r.title)}</h3>
      {es && (
        <small>
          {t("Original policy text")} · {r.title}
        </small>
      )}
      <p lang="en">{r.description}</p>
      <h4>{t("Expected")}</h4>
      <code>
        {predicate(r.check)}
        {r.when ? " " + t("when") + " " + predicate(r.when) : ""}
      </code>
      <h4>{t("Technical context")}</h4>
      <p lang="en">{r.explanation}</p>
      <h4>{t("Potential impact")}</h4>
      <p lang="en">{r.impact}</p>
      <div className="advice">
        <h4>{t("Recommended action")}</h4>
        <p lang="en">{r.recommendation}</p>
      </div>
      <h4>{t("References")}</h4>
      <p>{r.mappings.join(" · ")}</p>
      {r.references.map((x) => (
        <a href={x} key={x} target="_blank" rel="noreferrer">
          {new URL(x).hostname}
          <ArrowUpRight size={14} />
        </a>
      ))}
    </>
  );
}
export function Finding({
  doc,
  c,
  update,
  when,
}: {
  doc: Detail;
  c: Control;
  update?: (s: string) => void;
  when: string;
}) {
  const { t, label, date } = useText();

  const rule = doc.book[c.rule],
    asset = doc.snapshot.assets.find((a) => a.id === c.asset)!;
  return (
    <>
      <div className="line">
        <strong>{asset.id}</strong> · {label(c.result)}
      </div>
      <p>
        {t("Observed")} {date(when, true) + " · " + when.slice(11, 19) + " UTC"}
      </p>
      <div className="evidence">
        {[rule.check, rule.when].map(
          (p) =>
            p && (
              <div className="between" key={p.fact}>
                <code>{p.fact}</code>
                <strong>{String(asset.facts?.[p.fact] ?? t("Missing"))}</strong>
              </div>
            ),
        )}
      </div>
      {c.result === "unknown" && (
        <p>
          {t(
            "No observation was recorded. This result is excluded from the score.",
          )}
        </p>
      )}
      {c.status && (
        <>
          <h4>{t("Remediation")}</h4>
          {update ? (
            <select
              aria-label={t("Remediation status")}
              value={c.status}
              onChange={(e) => update(e.target.value)}
            >
              {states.map((s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ))}
            </select>
          ) : (
            label(c.status)
          )}
          {c.history?.map((h) => (
            <p key={h.at}>
              {label(h.status)} ·{" "}
              {date(h.at, true) + " · " + h.at.slice(11, 19) + " UTC"}
            </p>
          ))}
          <p>
            {t(
              "Verify a fix with a later audit. Triage leaves the score unchanged.",
            )}
          </p>
        </>
      )}
      <RuleInfo rule={rule} />
    </>
  );
}
export function Results({
  doc,
  items,
  open,
}: {
  doc: Detail;
  items: Control[];
  open: (c: Control) => void;
}) {
  const { t, label } = useText();

  if (!items.length)
    return <Empty>{t("No controls match this selection.")}</Empty>;
  const assets = new Map(doc.snapshot.assets.map((a) => [a.id, a]));
  return (
    <div className="scroll">
      <table className="controls">
        <thead>
          <tr>
            {["Severity", "Control", "Asset", "Status", ""].map((h) => (
              <th key={h}>{t(h)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((c) => {
            const r = doc.book[c.rule],
              a = assets.get(c.asset)!;
            return (
              <tr
                key={c.asset + c.rule}
                onClick={() => open(c)}
                className="click"
              >
                <td>
                  <span className={"pill " + r.severity}>
                    {label(r.severity)}
                  </span>
                </td>
                <td>
                  <button className="plain">{t(r.title)}</button>
                  <small>
                    {r.id} <i>·</i> {t(r.category)}
                  </small>
                </td>
                <td>
                  <span className="line asset">
                    <AssetIcon kind={a.kind} />
                    {a.id}
                  </span>
                </td>
                <td>
                  <span className={"state " + (c.status || c.result)}>
                    {label(c.status || c.result)}
                  </span>
                </td>
                <td>
                  <ChevronRight size={16} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
