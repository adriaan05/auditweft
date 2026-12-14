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
  label,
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
        <button className="icon" aria-label="Close dialog" onClick={close}>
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
  return (
    <>
      <div className="line">
        <span className={"pill " + r.severity}>{label(r.severity)}</span>
        <code>
          {r.id} · v{r.version}
        </code>
      </div>
      <h3>{r.title}</h3>
      <p>{r.description}</p>
      <h4>Expected</h4>
      <code>
        {predicate(r.check)}
        {r.when ? " when " + predicate(r.when) : ""}
      </code>
      <h4>Technical context</h4>
      <p>{r.explanation}</p>
      <h4>Potential impact</h4>
      <p>{r.impact}</p>
      <div className="advice">
        <h4>Recommended action</h4>
        <p>{r.recommendation}</p>
      </div>
      <h4>References</h4>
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
  const rule = doc.book[c.rule],
    asset = doc.snapshot.assets.find((a) => a.id === c.asset)!;
  return (
    <>
      <div className="line">
        <strong>{asset.id}</strong> · {label(c.result)}
      </div>
      <p>Observed {new Date(when).toUTCString()}</p>
      <div className="evidence">
        {[rule.check, rule.when].map(
          (p) =>
            p && (
              <div className="between" key={p.fact}>
                <code>{p.fact}</code>
                <strong>{String(asset.facts?.[p.fact] ?? "Missing")}</strong>
              </div>
            ),
        )}
      </div>
      {c.status && (
        <>
          <h4>Remediation</h4>
          {update ? (
            <select
              aria-label="Remediation status"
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
              {label(h.status)} · {new Date(h.at).toUTCString()}
            </p>
          ))}
          <p>
            Verify a fix with a later audit. Triage leaves the score unchanged.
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
  if (!items.length) return <Empty>No controls match this selection.</Empty>;
  const assets = new Map(doc.snapshot.assets.map((a) => [a.id, a]));
  return (
    <div className="scroll">
      <table className="controls">
        <thead>
          <tr>
            {["Severity", "Control", "Asset", "Status", ""].map((h) => (
              <th key={h}>{h}</th>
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
                  <button className="plain">{r.title}</button>
                  <small>
                    {r.id} <i>·</i> {r.category}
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
