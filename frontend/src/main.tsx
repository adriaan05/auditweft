import { useText, Language } from "./i18n";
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
  findings,
  type Catalog,
  type Detail,
  type Rule,
  type Control,
  type Comparison,
  type Activity,
} from "./model";
import { Modal, Finding, RuleInfo } from "./shared";
import { Overview } from "./Overview";
import {
  ActivityLog,
  Findings,
  Inventory,
  Compare,
  Rules,
  Reports,
} from "./Views";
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
  const [language, setLanguage] = useState(
    localStorage.getItem("language") === "es" ? "es" : "en",
  );
  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem("language", language);
  }, [language]);
  return (
    <Language.Provider value={language}>
      <Workspace
        switchLanguage={() => setLanguage(language === "es" ? "en" : "es")}
      />
    </Language.Provider>
  );
}
function Workspace({ switchLanguage }: { switchLanguage: () => void }) {
  const { t, label, date } = useText();

  const languageButton = (
    <button
      className="language"
      type="button"
      onClick={switchLanguage}
      aria-label={t("Switch to Spanish")}
    >
      {t("ES")}
    </button>
  );
  const [missing, setMissing] = useState(false);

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
  const globalLog = page === "Activity";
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
      warn(e instanceof Error ? e.message : t("Request failed"));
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
  function go(p: Page, l = "", unknown = false) {
    setMissing(unknown);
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
  const alert = error && <p role="alert">{t(error)}</p>;
  const loading = busy && (
    <div className="loading" role="status">
      {t("Working…")}
    </div>
  );
  if (!catalog)
    return (
      <main className="login">
        {loading}
        <section className="card">
          <div className="between">
            {brand}
            {languageButton}
          </div>
          <h1>{t("Open local workspace")}</h1>
          <p>
            {t(
              "Enter the access key from your installation. It stays in memory until you leave or refresh.",
            )}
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
              {t("Access key")}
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
              {t("Unlock workspace")}
            </button>
          </form>
          <small>{t("Get your key from the project directory")}</small>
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
        <nav aria-label={t("Workspace")}>
          {available.map((p) => {
            const Icon = nav[p];
            return (
              <div key={p}>
                {(p === "Overview" || p === "Rules") && (
                  <small>
                    {p === "Overview" ? t("Workspace") : t("Resources")}
                  </small>
                )}
                <button
                  aria-current={page === p ? "page" : undefined}
                  onClick={() => go(p)}
                >
                  <Icon />
                  {t(p)}
                  {p === "Findings" && doc && <b>{findings(doc.summary)}</b>}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="local">
          <HardDrive />
          <div>
            {t("Local storage")}
            <small>
              {catalog.rules} {t("rules installed")}
            </small>
          </div>
        </div>
        <div className="profile">
          <b>{admin ? "A" : "V"}</b>
          <div>
            {admin ? t("Administrator") : t("Viewer")}
            <small>{t("Local session")}</small>
          </div>
          <button
            className="bare"
            onClick={() => location.reload()}
            aria-label={t("Sign out")}
          >
            <LogOut />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <div className="top">
          <button
            className="icon mobile"
            aria-label={t("Toggle navigation")}
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            <PanelLeft />
          </button>
          <div className="crumb">
            {t("Workspace")} <i>/</i>
          </div>
          <strong>
            {globalLog ? t("All workspaces") : (audit?.scope ?? "Local")}
          </strong>
          {!globalLog && audit?.lab && (
            <span className="lab">
              <FlaskConical />
              {t("Synthetic lab")}
            </span>
          )}
          <div className="tools">
            {languageButton}
            {!globalLog && audit && (
              <>
                <CalendarDays />
                <select
                  aria-label={t("Select audit")}
                  value={audit.id}
                  onChange={(e) => pick(+e.target.value)}
                >
                  {catalog.audits.map((a) => (
                    <option key={a.id} value={a.id}>
                      {date(a.captured_at, true)} · #{a.id}{" "}
                      {a.id !== audit.id &&
                        (a.lab ? t("Lab") + " · " : "") + a.scope}
                    </option>
                  ))}
                </select>
              </>
            )}
            <button
              className="bare"
              aria-label={t("Refresh workspace")}
              onClick={() => (globalLog ? go("Activity") : pick(doc?.id))}
            >
              <RefreshCw />
            </button>
            <button
              className="bare"
              aria-label={t("Toggle theme")}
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
                  ? t("Security overview")
                  : page === "Compare"
                    ? t("Compare audits")
                    : t(page)}
              </h1>
              {page === "Activity" ? (
                <p>{t("Latest 200 events")}</p>
              ) : (
                audit && (
                  <p>
                    {t("Audit")} #{audit.id} <i>·</i>{" "}
                    {date(audit.captured_at, true)} {t("at")}{" "}
                    {audit.captured_at.slice(11, 16)} UTC
                  </p>
                )
              )}
            </div>
            <div className="line">
              {doc && page !== "Activity" && page !== "Reports" && (
                <button onClick={() => go("Reports")}>
                  <FileText />
                  {t("Reports")}
                </button>
              )}
              {admin && (
                <button className="primary" onClick={() => modal("import")}>
                  <Upload />
                  {t("Import evidence")}
                </button>
              )}
            </div>
          </div>
          {page === "Activity" && (
            <ActivityLog
              events={events}
              audits={catalog.audits}
              inspect={pick}
            />
          )}
          {page === "Inventory" && (
            <Inventory
              readAudit={(id) => call<Detail>(token, "audits/" + id)}
              doc={doc}
              open={modal}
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
              <h2>{t("Start your first review")}</h2>
              <p>
                {admin
                  ? t(
                      "Import an authorized snapshot or explore a separate workspace with synthetic evidence.",
                    )
                  : t("Ask an administrator to import evidence.")}
              </p>
              {admin && (
                <button onClick={() => submit("lab")}>
                  <FlaskConical />
                  {t("Load synthetic lab")}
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
              show={(l, unknown) => go("Findings", l, unknown)}
            />
          )}
          {doc && page === "Findings" && (
            <Findings
              key={level + missing}
              missing={missing}
              doc={doc}
              level={level}
              open={modal}
            />
          )}
          {doc && page === "Rules" && <Rules doc={doc} open={modal} />}
          {doc && page === "Compare" && (
            <Compare
              doc={doc}
              open={modal}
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
              ? t("Import evidence")
              : popup === "register"
                ? t("Register asset")
                : "rule" in popup
                  ? t("Control details")
                  : t("Rule definition")
          }
        >
          {alert}
          {popup === "import" ? (
            <>
              <p>
                {t(
                  "Use an authorized UTF-8 snapshot. Only aggregate observations are accepted. Omit secrets and personal data.",
                )}
              </p>
              <form onSubmit={(e) => submit("import", e)}>
                <label>
                  {t("JSON file · up to 1 MiB")}
                  <input
                    name="file"
                    type="file"
                    accept=".json,application/json"
                    required
                  />
                </label>
                <button className="primary" disabled={busy}>
                  <Upload />
                  {t("Evaluate snapshot")}
                </button>
              </form>
              {!catalog.audits.some((a) => a.scope === "harbor" && a.lab) && (
                <button onClick={() => submit("lab")}>
                  <FlaskConical />
                  {t("Load synthetic lab")}
                </button>
              )}
            </>
          ) : popup === "register" ? (
            <form onSubmit={(e) => submit("register", e)}>
              <label>
                {t("Scope")}
                <input
                  name="scope"
                  required
                  defaultValue={audit?.lab ? "" : audit?.scope}
                />
              </label>
              <label>
                {t("Asset ID")}
                <input name="id" required placeholder="web-01" />
              </label>
              <label>
                {t("Kind")}
                <select name="kind">
                  <option value="server">{label("server")}</option>
                  <option value="workstation">{label("workstation")}</option>
                  <option value="directory">{label("directory")}</option>
                </select>
              </label>
              <label>
                {t("Platform (directory implies AD)")}
                <select name="platform">
                  <option>linux</option>
                  <option>windows</option>
                </select>
              </label>
              <label>
                {t("Operating system")}
                <input name="os" required />
              </label>
              <label>
                {t("IP address")}
                <input name="ip" />
              </label>
              <label>
                {t("Department")}
                <input name="department" required />
              </label>
              <label>
                {t("Criticality")}
                <select name="criticality">
                  <option value="standard">{label("standard")}</option>
                  <option value="important">{label("important")}</option>
                  <option value="essential">{label("essential")}</option>
                </select>
              </label>
              <label>
                {t("Services, comma separated")}
                <input name="services" />
              </label>
              <button className="primary" disabled={busy}>
                <Check />
                {t("Register asset")}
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
