import { useText } from "./i18n";
import { useState, type ReactNode } from "react";
import {
  ClipboardCheck,
  UserPlus,
  Upload,
  Download,
  Plus,
  Search,
} from "lucide-react";
import {
  type Activity,
  type Asset,
  type Control,
  type Detail,
  type Comparison,
  type Audit,
  type Rule,
  filtered,
  levels,
  states,
  platform,
  predicate,
} from "./model";
import { AssetIcon, Empty, Results } from "./shared";

export function Select({
  title,
  value,
  options,
  change,
}: {
  title: string;
  value: string;
  options: readonly string[];
  change: (s: string) => void;
}) {
  const { label } = useText();

  return (
    <select
      value={value}
      aria-label={title}
      onChange={(e) => change(e.target.value)}
    >
      <option value="">{title}</option>
      {options.map((x) => (
        <option key={x} value={x}>
          {label(x)}
        </option>
      ))}
    </select>
  );
}
function SearchBox({
  value,
  change,
  hint,
}: {
  value: string;
  change: (s: string) => void;
  hint: string;
}) {
  return (
    <label className="search">
      <Search />
      <input
        type="search"
        value={value}
        placeholder={hint}
        aria-label={hint}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
function Paged<T>({
  rows,
  children,
}: {
  rows: T[];
  children: (items: T[]) => ReactNode;
}) {
  const { t } = useText();

  const [index, set] = useState(0);
  const page = Math.min(index, Math.max(0, Math.ceil(rows.length / 20) - 1));
  return (
    <>
      {children(rows.slice(page * 20, page * 20 + 20))}
      <footer>
        <small>
          {rows.length} {t("records")}
        </small>
        {rows.length > 20 && (
          <div className="line">
            <button disabled={!page} onClick={() => set(page - 1)}>
              {t("Previous")}
            </button>
            {page + 1} / {Math.ceil(rows.length / 20)}
            <button
              disabled={(page + 1) * 20 >= rows.length}
              onClick={() => set(page + 1)}
            >
              {t("Next")}
            </button>
          </div>
        )}
      </footer>
    </>
  );
}
export function Findings({
  doc,
  level,
  missing,
  open,
}: {
  doc: Detail;
  level: string;
  missing: boolean;
  open: (c: Control) => void;
}) {
  const { t } = useText();

  const [severity, setSeverity] = useState(level),
    [result, setResult] = useState(missing ? "unknown" : "fail"),
    [state, setState] = useState(""),
    [query, setQuery] = useState(""),
    [sort, setSort] = useState("");
  const items = filtered(doc, query, result, severity, state, sort, t);
  return (
    <section className="card table">
      <header className="filters">
        <SearchBox
          value={query}
          change={setQuery}
          hint={t("Control, asset, IP or team")}
        />
        <Select
          title={t("All results")}
          value={result}
          options={["fail", "pass", "unknown", "na"]}
          change={(s) => {
            setResult(s);
            setState("");
          }}
        />
        <Select
          title={t("All severities")}
          value={severity}
          options={levels}
          change={setSeverity}
        />
        <Select
          title={t("All statuses")}
          value={state}
          options={states}
          change={(s) => {
            setState(s);
            if (s) setResult("fail");
          }}
        />
        <Select
          title={t("Sort by risk")}
          value={sort}
          options={["asset", "rule"]}
          change={setSort}
        />
      </header>
      <Paged
        key={[severity, result, state, query, sort].join("/")}
        rows={items}
      >
        {(rows) => <Results doc={doc} items={rows} open={open} />}
      </Paged>
    </section>
  );
}
export function Inventory({
  doc,
  open,
  readAudit,
  registered,
  scope,
  lab,
  registry,
  showRegistry,
  add,
  history,
  inspect,
}: {
  doc?: Detail;
  open: (c: Control) => void;
  readAudit: (id: number) => Promise<Detail>;
  registered: (Asset & { scope: string })[];
  scope?: string;
  lab?: boolean;
  registry: boolean;
  showRegistry: (value: boolean) => void;
  add?: () => void;
  history: Audit[];
  inspect: (id: number) => void;
}) {
  const { t, label, date } = useText();

  const [query, set] = useState("");
  const [selected, select] = useState("");
  const assets = doc?.snapshot.assets ?? [];
  const asset = assets.find((a) => a.id === selected);
  const profiles = registry ? registered : assets.map((a) => ({ ...a, scope }));
  if (!registry && asset && doc) {
    const controls = filtered(doc, "", "", "", "", "").filter(
      (c) => c.asset === asset.id,
    );
    return (
      <section className="card table">
        <header>
          <div>
            <h2>{asset.id}</h2>
            <small>
              {asset.os} · {asset.department} · {asset.ip || asset.kind}
            </small>
          </div>
          <button onClick={() => select("")}>{t("Back to inventory")}</button>
        </header>
        <div className="counts">
          {["fail", "pass", "unknown", "na"].map((k) => (
            <span key={k}>
              {label(k)} <b>{controls.filter((c) => c.result === k).length}</b>
            </span>
          ))}
        </div>
        <AssetHistory
          asset={asset}
          history={history.slice(1)}
          inspect={inspect}
          readAudit={readAudit}
        />
        <Paged rows={controls}>
          {(items) => <Results doc={doc} items={items} open={open} />}
        </Paged>
      </section>
    );
  }
  const rows = profiles.filter((a) =>
    [a.id, a.scope, a.department, a.os, a.ip, a.kind, ...a.services]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <section className="card table">
        <header>
          <SearchBox
            value={query}
            change={set}
            hint={
              registry
                ? t("Search all registered assets")
                : t("Asset, department or service")
            }
          />
          {scope && (
            <button
              onClick={() => {
                select("");
                showRegistry(!registry);
              }}
            >
              {registry ? t("Show selected audit") : t("View local registry")}
            </button>
          )}
          {add && (
            <button onClick={add}>
              <Plus /> {t("Register asset")}
            </button>
          )}
        </header>
        <Paged key={query + registry} rows={rows}>
          {(slice) => (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t("Asset")}</th>
                    <th>{t("Platform")}</th>
                    <th>{t("Department")}</th>
                    <th>{t("Criticality")}</th>
                    <th>{t("Services")}</th>
                    <th>{t("Evidence")}</th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map((a) => (
                    <tr
                      key={
                        (a.facts ? "audit" : "registry") + a.scope + "/" + a.id
                      }
                    >
                      <td>
                        <span className="line">
                          <AssetIcon kind={a.kind} />
                          {registry ? (
                            a.id
                          ) : (
                            <button
                              className="link"
                              onClick={() => select(a.id)}
                            >
                              {a.id}
                            </button>
                          )}
                        </span>
                        <small>
                          {a.scope} · {a.ip || a.kind}
                        </small>
                      </td>
                      <td>
                        {a.os}
                        <small>{label(a.kind)}</small>
                      </td>
                      <td>{a.department}</td>
                      <td>{label(a.criticality)}</td>
                      <td>{a.services.join(", ") || "—"}</td>
                      <td>
                        {a.facts
                          ? lab
                            ? t("Lab audit")
                            : t("In audit")
                          : t("Registered profile")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Paged>
      </section>
      <section className="card table">
        <header>
          <h2>{t("Audit history")}</h2>
        </header>
        {history.map((a) => (
          <button className="row" key={a.id} onClick={() => inspect(a.id)}>
            #{a.id} · {date(a.captured_at, true)}
            <span>
              {a.summary.assets} {t("assets")} · {a.summary.score ?? "—"}/100
            </span>
          </button>
        ))}
      </section>
    </>
  );
}
export function Compare({
  doc,
  open,
  earlier,
  base,
  choose,
  diff,
}: {
  doc: Detail;
  open: (c: Control) => void;
  earlier: Audit[];
  base?: number;
  choose: (id: number) => void;
  diff?: Comparison;
}) {
  const { t, label, date } = useText();

  const [kind, set] = useState(""),
    [query, search] = useState("");
  if (!earlier.length)
    return (
      <Empty>
        {t(
          "Choose a later audit or import an earlier snapshot of the same workspace.",
        )}
      </Empty>
    );
  const lookup = new Map(doc.results.map((c) => [c.asset + "/" + c.rule, c]));
  const changes =
    diff?.changes.filter(
      (c) =>
        (!kind || kind === c.type) &&
        [
          c.asset,
          c.rule,
          doc.book[c.rule]?.title,
          t(doc.book[c.rule]?.title ?? ""),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    ) ?? [];
  return (
    <>
      <section className="card table">
        <header className="filters">
          <label>
            {t("Compare with")}{" "}
            <select
              value={base}
              onChange={(e) => choose(Number(e.target.value))}
            >
              {earlier.map((a) => (
                <option key={a.id} value={a.id}>
                  #{a.id} · {date(a.captured_at, true)}
                </option>
              ))}
            </select>
          </label>
          <SearchBox hint={t("Asset or rule")} value={query} change={search} />
          {diff && (
            <strong>
              {t("Score")} {diff.before.score ?? "—"} →{" "}
              {diff.after.score ?? "—"} · {t("Evaluated")}{" "}
              {diff.before.evaluated} → {diff.after.evaluated}
            </strong>
          )}
        </header>
        <div
          className="transitions"
          role="group"
          aria-label={t("Filter transitions")}
        >
          {[
            "new",
            "persistent",
            "resolved",
            "regression",
            "coverage_changed",
            "rule_changed",
          ].map((type) => (
            <button
              key={type}
              className={type}
              aria-pressed={kind === type}
              onClick={() => set(kind === type ? "" : type)}
            >
              <b>{diff?.changes.filter((c) => c.type === type).length ?? 0}</b>
              {label(type)}
            </button>
          ))}
        </div>
        {!changes.length && <Empty>{t("No matching transitions")}</Empty>}
        <Paged key={JSON.stringify([base, kind, query])} rows={changes}>
          {(items) => (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t("Asset")}</th>
                    <th>{t("Rule")}</th>
                    <th>{t("Before")}</th>
                    <th>{t("After")}</th>
                    <th>{t("Change")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.asset + c.rule}>
                      <td>{c.asset}</td>
                      <td>
                        {lookup.has(c.asset + "/" + c.rule) ? (
                          <button
                            className="link rulelink"
                            onClick={() =>
                              open(lookup.get(c.asset + "/" + c.rule)!)
                            }
                          >
                            {t(doc.book[c.rule].title)}
                          </button>
                        ) : null}
                        <small>{c.rule}</small>
                      </td>
                      <td>{label(c.before ?? "absent")}</td>
                      <td>{label(c.after ?? "absent")}</td>
                      <td>
                        <span className={"transition " + c.type}>
                          {label(c.type)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Paged>
      </section>
      <section className="card table">
        <header>
          <h2>{t("Configuration changes")}</h2>
        </header>
        <Paged key={base} rows={diff?.facts ?? []}>
          {(items) => (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t("Asset")}</th>
                    <th>{t("Field")}</th>
                    <th>{t("Before")}</th>
                    <th>{t("After")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.asset + "/" + c.field}>
                      <td>{c.asset}</td>
                      <td>{c.field}</td>
                      <td>{JSON.stringify(c.before) ?? "—"}</td>
                      <td>{JSON.stringify(c.after) ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Paged>
      </section>
    </>
  );
}
export function Rules({ doc, open }: { doc: Detail; open: (r: Rule) => void }) {
  const { t, label } = useText();

  const [query, set] = useState("");
  const rows = Object.values(doc.book).filter((r) =>
    [r.id, r.title, t(r.title), r.check.fact, platform[r.platform]]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <section className="card table">
      <header>
        <h2>{t("Rules at import")}</h2>
        <SearchBox value={query} change={set} hint={t("Search the rulebook")} />
      </header>
      <Paged key={query} rows={rows}>
        {(items) => (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>{t("Rule")}</th>
                  <th>{t("Platform")}</th>
                  <th>{t("Expected")}</th>
                  <th>{t("Severity")}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className="click" onClick={() => open(r)}>
                    <td>
                      <button className="plain">{t(r.title)}</button>
                      <small>
                        {r.id} · v{r.version}
                      </small>
                    </td>
                    <td>{platform[r.platform]}</td>
                    <td>
                      <code>{predicate(r.check)}</code>
                    </td>
                    <td>{label(r.severity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Paged>
    </section>
  );
}
export function Reports({
  doc,
  save,
}: {
  doc: Detail;
  save: (audience: string, format: string) => void;
}) {
  const { t } = useText();
  const failures = filtered(doc, "", "fail", "", "", "");
  return (
    <>
      {["technical", "executive"].map((a) => (
        <section className="card" key={a}>
          <h2>
            {t(a === "technical" ? "Technical report" : "Executive report")}
          </h2>
          <p>
            {a === "technical"
              ? t(
                  "All evaluated and unevaluated controls with asset IDs, observations and expected values. Handle as sensitive data.",
                )
              : t(
                  "Failures grouped by control, affected counts and next steps. Omits asset IDs and raw observations. The scope name remains visible.",
                )}
          </p>
          <ReportSample
            failures={failures}
            doc={doc}
            technical={a === "technical"}
          />
          <div className="filters">
            {["pdf", "html", "csv", "json"].map((f) => (
              <button
                key={f}
                disabled={
                  a === "technical" &&
                  doc.results.length > 1500 &&
                  ["pdf", "html"].includes(f)
                }
                onClick={() => save(a, f)}
              >
                <Download />
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </section>
      ))}
      <p>
        {t("Snapshot SHA-256")} <code>{doc.digest}</code>
      </p>
    </>
  );
}

function ReportSample({
  doc,
  technical,
  failures,
}: {
  failures: Control[];
  doc: Detail;
  technical: boolean;
}) {
  const { t, label } = useText();

  const counts = new Map<string, number>();
  if (!technical)
    for (const c of failures) counts.set(c.rule, (counts.get(c.rule) ?? 0) + 1);
  const sample = technical
    ? [
        ...failures.slice(0, 3),
        ...doc.results.filter((c) => c.result !== "fail").slice(0, 3),
      ].slice(0, 3)
    : [];
  return (
    <>
      {technical && doc.results.length > 1500 && (
        <p>{t("For more than 1500 controls use CSV or JSON")}</p>
      )}
      <details className="preview">
        <summary>
          {t("Preview")} · {technical ? doc.results.length : counts.size}{" "}
          {t(technical ? "results" : "affected rules")}
        </summary>
        {technical
          ? sample.map((c) => (
              <p key={c.asset + "/" + c.rule}>
                <b>
                  {c.asset} · {c.rule}
                </b>{" "}
                · {label(c.result)} · {t(doc.book[c.rule].title)}
              </p>
            ))
          : Array.from(counts)
              .slice(0, 3)
              .map(([id, n]) => (
                <p key={id}>
                  <b>
                    {id} · {t(doc.book[id].title)}
                  </b>{" "}
                  · {t("Affected assets")} {n}
                </p>
              ))}
        <small>
          {t("Up to three entries. Exports keep the original rule text.")}
        </small>
      </details>
    </>
  );
}

const icons = {
  import: Upload,
  register: UserPlus,
  export: Download,
  triage: ClipboardCheck,
};
export function ActivityLog({
  events,
  audits,
  inspect,
}: {
  events: Activity[];
  audits: Audit[];
  inspect: (id: number) => void;
}) {
  const { t, label, date } = useText();

  const [query, search] = useState(""),
    [kind, setKind] = useState("");
  const byId = new Map(audits.map((a) => [a.id, a]));
  const rows = events
    .map((event) => {
      const [action, status] = event.action.split(".");
      const [id, subject, extra] = event.target.split("/");
      const audit = action === "register" ? undefined : byId.get(Number(id));
      const title =
        action === "import"
          ? t("Snapshot imported")
          : action === "register"
            ? t("Asset registered")
            : action === "export"
              ? t("Report exported")
              : action === "triage"
                ? t("Remediation updated")
                : event.action;
      const detail =
        action === "register"
          ? id + " · " + subject
          : action === "export"
            ? label(subject) + " · " + extra.toUpperCase()
            : action === "triage"
              ? subject + " · " + extra + " · " + label(status)
              : "";
      const context = audit
        ? [
            audit.scope,
            audit.lab ? t("Synthetic lab") : "",
            date(audit.captured_at, true),
          ]
            .filter(Boolean)
            .join(" · ")
        : "";
      return { event, audit, action, title, detail, context };
    })
    .filter(
      (r) =>
        (!kind || r.action === kind) &&
        [
          r.title,
          r.context,
          r.detail,
          r.event.target,
          label(r.event.role),
          r.audit && "#" + r.audit.id,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  return (
    <section className="card table">
      <header className="filters">
        <SearchBox hint={t("Search activity")} value={query} change={search} />
        <Select
          title={t("All actions")}
          value={kind}
          options={Object.keys(icons)}
          change={setKind}
        />
      </header>
      {!rows.length && <Empty>{t("No matching events")}</Empty>}
      <Paged rows={rows} key={JSON.stringify([kind, query])}>
        {(items) =>
          items.map(({ event, audit, action, title, detail, context }) => {
            const Icon = icons[action as keyof typeof icons] ?? ClipboardCheck;
            return (
              <div key={event.id} className="row event">
                <div className="line">
                  <Icon />
                  <div>
                    <strong>{title}</strong>
                    {audit && (
                      <button
                        className="link"
                        onClick={() => inspect(audit.id)}
                      >
                        {t("Audit")} #{audit.id}
                      </button>
                    )}
                    <small>
                      {[detail, context].filter(Boolean).join(" · ")}
                    </small>
                  </div>
                </div>
                <small>
                  {label(event.role)} ·{" "}
                  <time dateTime={event.at}>
                    {date(event.at, true)} · {event.at.slice(11, 19)} UTC
                  </time>
                </small>
              </div>
            );
          })
        }
      </Paged>
    </section>
  );
}

function AssetHistory({
  asset,
  history,
  inspect,
  readAudit,
}: {
  asset: Asset;
  history: Audit[];
  inspect: (id: number) => void;
  readAudit: (id: number) => Promise<Detail>;
}) {
  const { t, date, label } = useText();
  const [busy, setBusy] = useState(false),
    [previous, setPrevious] = useState<Detail>(),
    [error, warn] = useState(false);
  if (!history.length) return null;
  async function select(id: number) {
    setPrevious(undefined);
    warn(false);
    if (!id) return;
    setBusy(true);
    try {
      setPrevious(await readAudit(id));
    } catch {
      warn(true);
    } finally {
      setBusy(false);
    }
  }
  const earlier = previous?.snapshot.assets.find((a) => a.id === asset.id);
  return (
    <details className="preview">
      <summary>{t("Audit history for this asset")}</summary>
      <select
        aria-label={t("Inspect audit")}
        disabled={busy}
        defaultValue=""
        onChange={(e) => void select(Number(e.target.value))}
      >
        <option value="">{t("Inspect audit")}</option>
        {history.map((a) => (
          <option key={a.id} value={a.id}>
            #{a.id} · {date(a.captured_at, true)}
          </option>
        ))}
      </select>
      {busy && <p role="status">{t("Working…")}</p>}
      {error && <p role="alert">{t("Request failed")}</p>}
      {previous && (
        <div aria-live="polite">
          {!earlier ? (
            <p>{t("Not present in this audit")}</p>
          ) : earlier.platform !== asset.platform ? (
            <p>{t("Other platform")}</p>
          ) : (
            <div className="counts">
              {["fail", "pass", "unknown", "na"].map((k) => (
                <span key={k}>
                  {label(k)}{" "}
                  <b>
                    {
                      previous.results.filter(
                        (c) => c.asset === asset.id && c.result === k,
                      ).length
                    }
                  </b>
                </span>
              ))}
            </div>
          )}
          <button onClick={() => inspect(previous.id)}>
            {t("Audit")} #{previous.id}
          </button>
        </div>
      )}
    </details>
  );
}
