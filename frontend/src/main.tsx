import { useState, useEffect, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ShieldAlert,
  Boxes,
  GitCompareArrows,
  BookOpen,
  FileText,
  History,
  Moon,
  Sun,
  LogOut,
  Upload,
  FlaskConical,
  PanelLeft,
  RefreshCw,
  KeyRound,
  CalendarDays,
  HardDrive,
  Check,
} from "lucide-react";
import {
  call,
  date,
  findings,
  type Catalog,
  type Detail,
  type Rule,
  type Control,
  type Comparison,
  type Activity,
} from "./model";
import { Empty, Modal, Finding, RuleInfo } from "./shared";
import { Overview } from "./Overview";
import { Findings, Inventory, Compare, Rules, Reports } from "./Views";
import "./style.css";

const nav = {
  Overview: LayoutDashboard,
  Findings: ShieldAlert,
  Inventory: Boxes,
  Compare: GitCompareArrows,
  Rules: BookOpen,
  Reports: FileText,
  Activity: History,
};
type Page = keyof typeof nav;
type Popup = "import" | "register" | Control | Rule;
const brand = (
  <div className="brand">
    <img src="/mark.svg" alt="" width="34" />
    Auditweft
  </div>
);
function App() {
  const [registry, showRegistry] = useState(false);
  const [token, login] = useState(""),
    [page, setPage] = useState<Page>("Overview"),
    [menu, toggle] = useState(false);
  const [light, theme] = useState(localStorage.getItem("theme") === "light");
  const [catalog, setCatalog] = useState<Catalog>(),
    [doc, setDoc] = useState<Detail>();
  const [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [popup, modal] = useState<Popup>(),
    [level, severity] = useState("");
  const [base, setBase] = useState<number>(),
    [diff, setDiff] = useState<Comparison>(),
    [events, log] = useState<Activity[]>([]);
  useEffect(() => {
    const name = light ? "light" : "dark";
    document.documentElement.dataset.theme = name;
    localStorage.setItem("theme", name);
  }, [light]);
  const admin = catalog?.role === "admin";
  const audit = catalog?.audits.find((a) => a.id === doc?.id);
  const history =
    catalog?.audits.filter(
      (a) =>
        a.scope === audit?.scope &&
        a.lab === audit?.lab &&
        a.captured_at <= audit!.captured_at,
    ) ?? [];
  const registered =
    catalog?.inventory.map((p) => ({ ...p.profile, scope: p.scope })) ?? [];
  async function run(action: () => Promise<void>) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      await action();
    } catch (e) {
      warn(e instanceof Error ? e.message : "Request failed");
    } finally {
      wait(false);
    }
  }
  async function refresh(key: string, id?: number) {
    const next = await call<Catalog>(key, "catalog");
    const selected = id ?? next.audits[0]?.id;
    const data = selected
      ? await call<Detail>(key, "audits/" + selected)
      : undefined;
    login(key);
    setCatalog(next);
    setDoc(data);
    modal(undefined);
    setDiff(undefined);
    setBase(undefined);
  }
  function pick(id?: number) {
    void run(async () => {
      await refresh(token, id);
      setPage("Overview");
    });
  }
  function compare(id: number) {
    void run(async () => {
      const r = await call<Comparison>(token, "compare/" + id + "/" + doc?.id);
      setDiff(r);
      setBase(id);
      setPage("Compare");
    });
  }
  function go(p: Page, l = "") {
    toggle(false);
    showRegistry(false);
    severity(l);
    warn("");
    if (p === "Activity") {
      void run(async () => {
        log(await call<Activity[]>(token, "activity"));
        setPage(p);
      });
      return;
    }
    if (p === "Compare" && history[1]) {
      compare(history[1].id);
      return;
    }
    setPage(p);
  }
  function submit(
    kind: "lab" | "import" | "register",
    e?: FormEvent<HTMLFormElement>,
  ) {
    e?.preventDefault();
    const form = e ? new FormData(e.currentTarget) : undefined;
    void run(async () => {
      if (kind === "register" && form) {
        const { scope, services, ...data } = Object.fromEntries(form.entries());
        const payload = {
          ...data,
          platform: data.kind === "directory" ? "ad" : data.platform,
          ip: data.ip || null,
          services: String(services)
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
        };
        await call(
          token,
          "inventory/" + encodeURIComponent(String(scope)),
          "POST",
          JSON.stringify(payload),
        );
        await refresh(token, doc?.id);
        showRegistry(true);
        setPage("Inventory");
        return;
      }
      let body = "{}";
      if (kind === "import") {
        const file = form?.get("file") as File;
        if (!file?.size || file.size > 1048576)
          throw Error("Choose a non-empty JSON document up to 1 MiB.");
        body = new TextDecoder("utf-8", { fatal: true }).decode(
          await file.arrayBuffer(),
        );
      }
      const saved = await call<{ id: number }>(
        token,
        kind === "lab" ? "lab" : "audits",
        "POST",
        body,
      );
      await refresh(token, saved.id);
      setPage("Overview");
    });
  }
  function update(c: Control, status: string) {
    void run(async () => {
      await call(
        token,
        ["audits", doc!.id, c.asset, c.rule].join("/"),
        "PATCH",
        JSON.stringify({ status, revision: c.revision }),
      );
      const data = await call<Detail>(token, "audits/" + doc!.id);
      setDoc(data);
      modal(data.results.find((x) => x.asset === c.asset && x.rule === c.rule));
    });
  }
  function save(a: string, f: string) {
    void run(async () => {
      const file = await call<Blob>(
        token,
        ["reports", doc!.id, a, f].join("/"),
      );
      const url = URL.createObjectURL(file),
        link = document.createElement("a");
      link.href = url;
      link.download = ["auditweft", doc!.id, a].join("-") + "." + f;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
  }
  const alert = error && <p role="alert">{error}</p>;
  const loading = busy && (
    <div className="loading" role="status">
      Working…
    </div>
  );
  if (!catalog)
    return (
      <main className="login">
        {loading}
        <section className="card">
          {brand}
          <h1>Open local workspace</h1>
          <p>
            Enter the access key from your installation. It stays in memory
            until you leave or refresh.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const key = String(
                new FormData(e.currentTarget).get("key"),
              ).trim();
              void run(() => refresh(key));
            }}
          >
            <label>
              Access key
              <input
                autoComplete="off"
                type="password"
                name="key"
                required
                maxLength={100}
              />
            </label>
            {alert}
            <button className="primary" disabled={busy}>
              <KeyRound />
              Unlock workspace
            </button>
          </form>
          <small>Get your key from the project directory</small>
          <code>uv run --no-sync python -m backend key</code>
        </section>
      </main>
    );
  const available = (Object.keys(nav) as Page[]).filter(
    (p) =>
      (admin || p !== "Activity") &&
      (doc || ["Overview", "Inventory", "Activity"].includes(p)),
  );
  const close = () => {
    modal(undefined);
    warn("");
  };
  return (
    <div className={"shell" + (menu ? " expanded" : "")} aria-busy={busy}>
      {loading}
      <aside>
        {brand}
        <nav aria-label="Workspace">
          {available.map((p) => {
            const Icon = nav[p];
            return (
              <div key={p}>
                {(p === "Overview" || p === "Rules") && (
                  <small>{p === "Overview" ? "Workspace" : "Resources"}</small>
                )}
                <button
                  aria-current={page === p ? "page" : undefined}
                  onClick={() => go(p)}
                >
                  <Icon />
                  {p}
                  {p === "Findings" && doc && <b>{findings(doc.summary)}</b>}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="local">
          <HardDrive />
          <div>
            Local storage<small>{catalog.rules} rules installed</small>
          </div>
        </div>
        <div className="profile">
          <b>{admin ? "A" : "V"}</b>
          <div>
            {admin ? "Administrator" : "Viewer"}
            <small>Local session</small>
          </div>
          <button
            className="bare"
            onClick={() => location.reload()}
            aria-label="Sign out"
          >
            <LogOut />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <div className="top">
          <button
            className="icon mobile"
            aria-label="Toggle navigation"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            <PanelLeft />
          </button>
          <div className="crumb">
            Workspace <i>/</i>
          </div>
          <strong>{audit?.scope ?? "Local"}</strong>
          {audit?.lab && (
            <span className="lab">
              <FlaskConical />
              Synthetic lab
            </span>
          )}
          <div className="tools">
            {audit && (
              <>
                <CalendarDays />
                <select
                  aria-label="Select audit"
                  value={audit.id}
                  onChange={(e) => pick(+e.target.value)}
                >
                  {catalog.audits.map((a) => (
                    <option key={a.id} value={a.id}>
                      {date(a.captured_at, true)} · #{a.id}{" "}
                      {a.id !== audit.id && (a.lab ? "Lab · " : "") + a.scope}
                    </option>
                  ))}
                </select>
              </>
            )}
            <button
              className="bare"
              aria-label="Refresh workspace"
              onClick={() => pick(doc?.id)}
            >
              <RefreshCw />
            </button>
            <button
              className="bare"
              aria-label="Toggle theme"
              onClick={() => theme(!light)}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </div>
        </div>
        <main>
          {!popup && alert}
          <div className="title">
            <div>
              <h1>
                {page === "Overview"
                  ? "Security overview"
                  : page === "Compare"
                    ? "Compare audits"
                    : page}
              </h1>
              {audit && (
                <p>
                  Audit #{audit.id} <i>·</i> {date(audit.captured_at, true)} at{" "}
                  {audit.captured_at.slice(11, 16)} UTC
                </p>
              )}
            </div>
            <div className="line">
              {doc && page !== "Reports" && (
                <button onClick={() => go("Reports")}>
                  <FileText />
                  Reports
                </button>
              )}
              {admin && (
                <button className="primary" onClick={() => modal("import")}>
                  <Upload />
                  Import evidence
                </button>
              )}
            </div>
          </div>
          {page === "Activity" && (
            <section className="card table">
              <header>
                <h2>Latest 200 actions</h2>
              </header>
              {!events.length && <Empty>No actions yet.</Empty>}
              {events.map((x) => (
                <div className="row" key={x.id}>
                  <span>
                    {x.action} · {x.target}
                  </span>
                  <small>
                    {x.role} · {new Date(x.at).toUTCString()}
                  </small>
                </div>
              ))}
            </section>
          )}
          {page === "Inventory" && (
            <Inventory
              assets={doc?.snapshot.assets ?? []}
              registered={registered}
              registry={registry || !doc}
              showRegistry={showRegistry}
              history={history}
              inspect={pick}
              scope={audit?.scope}
              lab={audit?.lab}
              add={admin ? () => modal("register") : undefined}
            />
          )}
          {!doc && page === "Overview" && (
            <section className="card welcome">
              <FlaskConical size={36} />
              <h2>Start your first review</h2>
              <p>
                {admin
                  ? "Import an authorized snapshot or explore a separate workspace with synthetic evidence."
                  : "Ask an administrator to import evidence."}
              </p>
              {admin && (
                <button onClick={() => submit("lab")}>
                  <FlaskConical />
                  Load synthetic lab
                </button>
              )}
            </section>
          )}
          {doc && page === "Overview" && (
            <Overview
              doc={doc}
              history={history}
              select={pick}
              open={modal}
              show={(l) => go("Findings", l)}
            />
          )}
          {doc && page === "Findings" && (
            <Findings key={level} doc={doc} level={level} open={modal} />
          )}
          {doc && page === "Rules" && <Rules doc={doc} open={modal} />}
          {doc && page === "Compare" && (
            <Compare
              earlier={history.slice(1)}
              base={base}
              choose={compare}
              diff={diff}
            />
          )}
          {doc && page === "Reports" && <Reports doc={doc} save={save} />}
        </main>
      </div>
      {popup && (
        <Modal
          close={close}
          title={
            popup === "import"
              ? "Import evidence"
              : popup === "register"
                ? "Register asset"
                : "rule" in popup
                  ? "Control details"
                  : "Rule definition"
          }
        >
          {alert}
          {popup === "import" ? (
            <>
              <p>
                Use an authorized UTF-8 snapshot. Only aggregate observations
                are accepted. Omit secrets and personal data.
              </p>
              <form onSubmit={(e) => submit("import", e)}>
                <label>
                  JSON file · up to 1 MiB
                  <input
                    name="file"
                    type="file"
                    accept=".json,application/json"
                    required
                  />
                </label>
                <button className="primary" disabled={busy}>
                  <Upload />
                  Evaluate snapshot
                </button>
              </form>
              {!catalog.audits.some((a) => a.scope === "harbor" && a.lab) && (
                <button onClick={() => submit("lab")}>
                  <FlaskConical />
                  Load synthetic lab
                </button>
              )}
            </>
          ) : popup === "register" ? (
            <form onSubmit={(e) => submit("register", e)}>
              <label>
                Scope
                <input
                  name="scope"
                  required
                  defaultValue={audit?.lab ? "" : audit?.scope}
                />
              </label>
              <label>
                Asset ID
                <input name="id" required placeholder="web-01" />
              </label>
              <label>
                Kind
                <select name="kind">
                  <option>server</option>
                  <option>workstation</option>
                  <option>directory</option>
                </select>
              </label>
              <label>
                Platform (directory implies AD)
                <select name="platform">
                  <option>linux</option>
                  <option>windows</option>
                </select>
              </label>
              <label>
                Operating system
                <input name="os" required />
              </label>
              <label>
                IP address
                <input name="ip" />
              </label>
              <label>
                Department
                <input name="department" required />
              </label>
              <label>
                Criticality
                <select name="criticality">
                  <option>standard</option>
                  <option>important</option>
                  <option>essential</option>
                </select>
              </label>
              <label>
                Services, comma separated
                <input name="services" />
              </label>
              <button className="primary" disabled={busy}>
                <Check />
                Register asset
              </button>
            </form>
          ) : "rule" in popup ? (
            <Finding
              doc={doc!}
              c={popup}
              when={audit!.captured_at}
              update={admin ? (s) => update(popup, s) : undefined}
            />
          ) : (
            <RuleInfo rule={popup} />
          )}
        </Modal>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
