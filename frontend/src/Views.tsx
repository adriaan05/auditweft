import { useState, type ReactNode } from "react";
import { Download, Plus, Search } from "lucide-react";
import {
  type Asset,
  type Control,
  type Detail,
  type Comparison,
  type Audit,
  type Rule,
  filtered,
  levels,
  label,
  states,
  platform,
  predicate,
  date,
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
  const [index, set] = useState(0);
  const page = Math.min(index, Math.max(0, Math.ceil(rows.length / 20) - 1));
  return (
    <>
      {children(rows.slice(page * 20, page * 20 + 20))}
      <footer>
        <small>{rows.length} records</small>
        {rows.length > 20 && (
          <div className="line">
            <button disabled={!page} onClick={() => set(page - 1)}>
              Previous
            </button>
            {page + 1} / {Math.ceil(rows.length / 20)}
            <button
              disabled={(page + 1) * 20 >= rows.length}
              onClick={() => set(page + 1)}
            >
              Next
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
  open,
}: {
  doc: Detail;
  level: string;
  open: (c: Control) => void;
}) {
  const [severity, setSeverity] = useState(level),
    [result, setResult] = useState("fail"),
    [state, setState] = useState(""),
    [query, setQuery] = useState(""),
    [sort, setSort] = useState("");
  const items = filtered(doc, query, result, severity, state, sort);
  return (
    <section className="card table">
      <header className="filters">
        <SearchBox
          value={query}
          change={setQuery}
          hint="Control, asset, IP or team"
        />
        <Select
          title="All results"
          value={result}
          options={["fail", "pass", "unknown", "na"]}
          change={(s) => {
            setResult(s);
            setState("");
          }}
        />
        <Select
          title="All severities"
          value={severity}
          options={levels}
          change={setSeverity}
        />
        <Select
          title="All statuses"
          value={state}
          options={states}
          change={(s) => {
            setState(s);
            if (s) setResult("fail");
          }}
        />
        <Select
          title="Sort by risk"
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
  assets,
  registered,
  scope,
  lab,
  registry,
  showRegistry,
  add,
  history,
  inspect,
}: {
  assets: Asset[];
  registered: (Asset & { scope: string })[];
  scope?: string;
  lab?: boolean;
  registry: boolean;
  showRegistry: (value: boolean) => void;
  add?: () => void;
  history: Audit[];
  inspect: (id: number) => void;
}) {
  const [query, set] = useState("");
  const profiles = registry ? registered : assets.map((a) => ({ ...a, scope }));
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
                ? "Search all registered assets"
                : "Asset, department or service"
            }
          />
          {scope && (
            <button onClick={() => showRegistry(!registry)}>
              {registry ? "Show selected audit" : "View local registry"}
            </button>
          )}
          {add && (
            <button onClick={add}>
              <Plus /> Register asset
            </button>
          )}
        </header>
        <Paged rows={rows}>
          {(slice) => (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Platform</th>
                    <th>Department</th>
                    <th>Criticality</th>
                    <th>Services</th>
                    <th>Evidence</th>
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
                          {a.id}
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
                            ? "Lab audit"
                            : "In audit"
                          : "Registered profile"}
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
          <h2>Audit history</h2>
        </header>
        {history.map((a) => (
          <button className="row" key={a.id} onClick={() => inspect(a.id)}>
            #{a.id} · {date(a.captured_at, true)}
            <span>
              {a.summary.assets} assets · {a.summary.score ?? "—"}/100
            </span>
          </button>
        ))}
      </section>
    </>
  );
}
export function Compare({
  earlier,
  base,
  choose,
  diff,
}: {
  earlier: Audit[];
  base?: number;
  choose: (id: number) => void;
  diff?: Comparison;
}) {
  const [kind, set] = useState("");
  if (!earlier.length)
    return (
      <Empty>
        Choose a later audit or import an earlier snapshot of the same
        workspace.
      </Empty>
    );
  const changes = diff?.changes.filter((c) => !kind || kind === c.type) ?? [];
  return (
    <>
      <section className="card table">
        <header className="filters">
          <label>
            Compare with{" "}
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
          {diff && (
            <strong>
              Score {diff.before.score ?? "—"} → {diff.after.score ?? "—"} ·
              Evaluated {diff.before.evaluated} → {diff.after.evaluated}
            </strong>
          )}
        </header>
        <div
          className="transitions"
          role="group"
          aria-label="Filter transitions"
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
        <Paged key={kind} rows={changes}>
          {(items) => (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Rule</th>
                    <th>Before</th>
                    <th>After</th>
                    <th>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.asset + c.rule}>
                      <td>{c.asset}</td>
                      <td>{c.rule}</td>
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
          <h2>Configuration changes</h2>
        </header>
        <Paged rows={diff?.facts ?? []}>
          {(items) => (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Field</th>
                    <th>Before</th>
                    <th>After</th>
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
  const [query, set] = useState("");
  const rows = Object.values(doc.book).filter((r) =>
    [r.id, r.title, r.check.fact, platform[r.platform]]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <section className="card table">
      <header>
        <h2>Rules at import</h2>
        <SearchBox value={query} change={set} hint="Search the rulebook" />
      </header>
      <Paged rows={rows}>
        {(items) => (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Rule</th>
                  <th>Platform</th>
                  <th>Expected</th>
                  <th>Severity</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className="click" onClick={() => open(r)}>
                    <td>
                      <button className="plain">{r.title}</button>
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
  return (
    <>
      {["technical", "executive"].map((a) => (
        <section className="card" key={a}>
          <h2>{label(a)} report</h2>
          <p>
            {a === "technical"
              ? "All evaluated and unevaluated controls with asset IDs, observations and expected values. Handle as sensitive data."
              : "Failures grouped by control, affected counts and next steps. Omits asset IDs and raw observations. The scope name remains visible."}
          </p>
          <div className="filters">
            {["pdf", "html", "csv", "json"].map((f) => (
              <button key={f} onClick={() => save(a, f)}>
                <Download />
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </section>
      ))}
      <p>
        Snapshot SHA-256 <code>{doc.digest}</code>
      </p>
    </>
  );
}
