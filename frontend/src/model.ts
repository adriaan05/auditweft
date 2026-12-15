export const levels = ["critical", "high", "medium", "low", "info"] as const;
export const states = ["open", "planned", "in_progress", "accepted", "retest"];
export type Level = (typeof levels)[number];
export type Outcome = "pass" | "fail" | "unknown" | "na";
export type Asset = {
  id: string;
  platform: "ad" | "windows" | "linux";
  kind: string;
  os: string;
  ip?: string;
  criticality: string;
  department: string;
  services: string[];
  facts?: Record<string, number | boolean>;
};
type Predicate = {
  fact: string;
  value: boolean | number;
  op: "eq" | "lte" | "gte";
};
export type Rule = {
  id: string;
  title: string;
  description: string;
  severity: Level;
  category: string;
  explanation: string;
  impact: string;
  recommendation: string;
  check: Predicate;
  when?: Predicate;
  references: string[];
  mappings: string[];
  version: string;
  platform: Asset["platform"];
  digest: string;
};
export type Control = {
  asset: string;
  rule: string;
  result: Outcome;
  status?: string;
  revision?: number;
  history?: { at: string; status: string }[];
};
export type Summary = {
  assets: number;
  score: number | null;
  passed_weight: number;
  possible_weight: number;
  applicable: number;
  evaluated: number;
  counts: Record<Level, number>;
};
export type Audit = {
  id: number;
  scope: string;
  lab: boolean;
  captured_at: string;
  summary: Summary;
  digest: string;
};
export type Detail = {
  id: number;
  book: Record<string, Rule>;
  results: Control[];
  snapshot: { assets: Asset[] };
  summary: Summary;
  digest: string;
};
export type Catalog = {
  role: "admin" | "viewer";
  rules: number;
  audits: Audit[];
  inventory: { profile: Asset; scope: string }[];
};
export type Comparison = {
  before: Summary;
  after: Summary;
  changes: {
    type: string;
    asset: string;
    rule: string;
    before: string | null;
    after: string | null;
  }[];
  facts: { asset: string; field: string; before: unknown; after: unknown }[];
};
export type Activity = {
  id: number;
  action: string;
  role: string;
  target: string;
  at: string;
};
export const label = (s: string) =>
  s === "na"
    ? "Not applicable"
    : s === "info"
      ? "Informational"
      : s.charAt(0).toUpperCase() + s.slice(1).replaceAll("_", " ");
export const platform = {
  ad: "Active Directory",
  windows: "Windows",
  linux: "Linux",
};
export const date = (s: string, full = false, locale = "en-GB") =>
  new Date(s).toLocaleDateString(locale, {
    day: "2-digit",
    month: "short",
    year: full ? "numeric" : undefined,
    timeZone: "UTC",
  });
export const findings = (s: Summary) =>
  Object.values(s.counts).reduce((a, b) => a + b, 0);
export function predicate(p: Predicate) {
  return [p.fact, { eq: "=", lte: "≤", gte: "≥" }[p.op], String(p.value)].join(
    " ",
  );
}
export function filtered(
  doc: Detail,
  search: string,
  outcome: string,
  severity: string,
  state: string,
  sort: string,
  translate: (key: string) => string = (key) => key,
) {
  const assets = new Map(doc.snapshot.assets.map((a) => [a.id, a]));
  return doc.results
    .filter((c) => {
      const r = doc.book[c.rule],
        a = assets.get(c.asset)!;
      const haystack = [
        c.asset,
        r.id,
        r.title,
        r.category,
        translate(r.title),
        translate(r.category),
        r.check.fact,
        a.department,
        platform[a.platform],
        a.ip,
        a.criticality,
        a.os,
      ]
        .join(" ")
        .toLowerCase();
      return (
        (!outcome || c.result === outcome) &&
        (!severity || r.severity === severity) &&
        (!state || c.status === state) &&
        search
          .toLowerCase()
          .trim()
          .split(/\s+/)
          .every((word) => haystack.includes(word))
      );
    })
    .sort((a, b) =>
      sort === "asset"
        ? a.asset.localeCompare(b.asset)
        : sort === "rule"
          ? a.rule.localeCompare(b.rule)
          : levels.indexOf(doc.book[a.rule].severity) -
              levels.indexOf(doc.book[b.rule].severity) ||
            a.rule.localeCompare(b.rule),
    );
}
export async function call<T>(
  key: string,
  path: string,
  method = "GET",
  body?: string,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: {
      Authorization: "Bearer " + key,
      ...(method === "GET" ? {} : { "Content-Type": "application/json" }),
    },
    body,
    credentials: "omit",
    redirect: "error",
  });
  if (!response.ok)
    throw Error(
      (await response.json().catch(() => ({}))).detail ??
        "Request failed. Check the local service.",
    );
  return path.startsWith("reports/")
    ? ((await response.blob()) as T)
    : await response.json();
}
