import { describe, it, expect } from "vitest";
import { filtered, label, predicate, findings, type Detail } from "./model";
const doc = {
  snapshot: { assets: [{ id: "edge", platform: "ad", department: "Ops" }] },
  book: {
    A: {
      title: "Retention",
      category: "Audit",
      severity: "low",
      check: { fact: "history" },
    },
    B: {
      title: "Length",
      category: "Policy",
      severity: "critical",
      check: { fact: "length" },
    },
  },
  results: [
    { asset: "edge", rule: "A", result: "unknown" },
    { asset: "edge", rule: "B", result: "fail", status: "planned" },
  ],
} as unknown as Detail;
describe("local review table", () => {
  it("sorts by risk and combines search terms", () =>
    expect(
      filtered(doc, "ops EDGE", "", "", "", "").map((c) => c.rule),
    ).toEqual(["B", "A"]));
  it("finds missing observations independently of failures", () =>
    expect(filtered(doc, "retention", "unknown", "low", "", "")[0].rule).toBe(
      "A",
    ));
  it("searches translated titles and preserves the original policy", () => {
    const translate = (s: string) => (s === "Retention" ? "Retención" : s);
    expect(
      filtered(doc, "retención", "", "", "", "", translate).map((c) => c.rule),
    ).toEqual(["A"]);
    expect(
      filtered(doc, "Retention", "", "", "", "", translate).map((c) => c.rule),
    ).toEqual(["A"]);
    expect(doc.book.A.title).toBe("Retention");
  });
  it("filters by workflow status", () =>
    expect(filtered(doc, "", "fail", "", "planned", "")).toHaveLength(1));
  it("does not label absent evidence as inapplicable", () =>
    expect(label("unknown")).not.toBe(label("na")));
  it("preserves false and zero in expectations", () => {
    expect(predicate({ fact: "x", op: "eq", value: false })).toBe("x = false");
    expect(predicate({ fact: "x", op: "lte", value: 0 })).toBe("x ≤ 0");
  });
  it("counts informational observations", () =>
    expect(
      findings({ counts: { info: 1, high: 2 } } as Detail["summary"]),
    ).toBe(3));
});
