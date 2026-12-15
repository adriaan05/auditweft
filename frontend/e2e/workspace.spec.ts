import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const secrets = JSON.parse(
  readFileSync(join(process.env.AW_TEST_HOME!, "keys.json"), "utf8"),
);
async function unlock(page: Page, role = "admin") {
  await page.goto("/");
  await page.getByLabel("Access key").fill(secrets[role]);
  await page.getByText("Unlock workspace").click();
  await expect(page.getByText("Security overview")).toBeVisible();
}
test("import, verify, triage, export and enforce read-only access", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await unlock(page);
  await page.getByText("Import evidence").click();
  const file = page.locator("input[type=file]");
  await file.setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{"),
  });
  await page.getByText("Evaluate snapshot").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await file.setInputFiles("../examples/directory.json");
  await page.getByText("Evaluate snapshot").click();
  await page.getByText("Minimum password length below baseline").click();
  await expect(page.getByText("min_length = 14")).toHaveCount(0);
  await expect(page.getByText("Technical context")).toBeVisible();
  await expect(page.getByText("min_length ≥ 14")).toBeVisible();
  await page.getByLabel("Remediation status").selectOption("planned");
  await expect(page.getByText(/^Planned ·/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByText("View all").click();
  await page.getByRole("searchbox").fill("admin");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("navigation").getByText("Reports").click();
  const download = page.waitForEvent("download");
  await page.getByText("PDF", { exact: true }).first().click();
  expect((await download).suggestedFilename()).toContain("technical.pdf");
  await page.getByLabel("Sign out").click();
  await unlock(page, "viewer");
  await expect(page.getByText("Import evidence")).toHaveCount(0);
  await expect(page.getByRole("navigation").getByText("Activity")).toHaveCount(
    0,
  );
  await expect(page.getByText("Planned", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
test("responsive workspace and accessibility", async ({ page }) => {
  await unlock(page);
  if (await page.getByText("Start your first review").count()) {
    await page.getByText("Import evidence").click();
    await page
      .locator("input[type=file]")
      .setInputFiles("../examples/directory.json");
    await page.getByText("Evaluate snapshot").click();
    await expect(page.getByText("View all")).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Toggle theme").click();
  await page.getByLabel("Toggle navigation").click();
  await page.getByRole("navigation").getByText("Inventory").click();
  await expect(page.getByText("Audit history")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByLabel("Toggle navigation").click();
  await page.getByRole("navigation").getByText("Overview").click();
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
});
test("synthetic lab, audit selection, history and snapshots", async ({
  page,
}) => {
  await unlock(page);
  await page.getByText("Import evidence").click();
  await page.getByRole("dialog").getByText("Load synthetic lab").click();
  await expect(page.getByText("harbor", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Legacy SMB1 server support enabled").first(),
  ).toBeVisible();
  const snap = async (name: string) => {
    if (process.env.AW_SCREENSHOTS === "1") {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: "../docs/images/" + name + ".png",
        fullPage: name !== "finding",
        animations: "disabled",
      });
    }
  };
  await snap("overview");
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
  await page.getByText("Legacy SMB1 server support enabled").first().click();
  await expect(page.getByText("Recommended action")).toBeVisible();
  await snap("finding");
  await page.keyboard.press("Escape");
  await page.getByLabel("Toggle theme").click();
  await page.getByRole("navigation").getByText("Compare").click();
  await expect(page.getByText("Configuration changes")).toBeVisible();
  const resolved = page.getByRole("button", { name: /2\s*Resolved/i });
  await resolved.click();
  await expect(page.locator("tbody").first().locator("tr")).toHaveCount(2);
  await snap("compare");
  await page.getByRole("navigation").getByText("Overview").click();
  await page.getByRole("button", { name: /10 Jun 2026 score/ }).click();
  await expect(page.getByText(/10 Jun 2026 at/)).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.mouse.move(1, 1);
  await page.keyboard.press("Tab");
  await snap("mobile");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("manual asset registration stays outside measured assets", async ({
  page,
}) => {
  await unlock(page);
  await page.getByRole("navigation").getByText("Inventory").click();
  await page.getByText("Register asset").click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Scope").fill("demo");
  await form.getByLabel("Asset ID").fill("manual-01");
  await form.getByLabel("Operating system").fill("Linux");
  await form.getByLabel("Department").fill("QA");
  await form.getByRole("button", { name: "Register asset" }).click();
  await expect(page.getByText("Registered profile")).toBeVisible();
  await expect(page.getByText("manual-01")).toBeVisible();
});

test("Spanish lab review, history, coverage, report privacy and activity", async ({
  page,
}) => {
  await unlock(page);
  const nav = (name: string) =>
    page.getByRole("navigation").getByText(name, { exact: true }).click();
  await page.getByText("Import evidence").click();
  const load = page.getByRole("dialog").getByText("Load synthetic lab");
  if (await load.count()) await load.click();
  else {
    await page.keyboard.press("Escape");
    await nav("Activity");
    await page.getByLabel("All actions").selectOption("import");
    await page
      .locator(".event")
      .filter({ hasText: "harbor" })
      .first()
      .getByRole("button")
      .click();
  }
  await expect(page.getByText("harbor", { exact: true })).toBeVisible();
  await page.getByLabel("Switch to Spanish").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  if (process.env.AW_SCREENSHOTS === "1") {
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(1, 1);
    await page.screenshot({
      path: "../docs/images/overview-es.png",
      fullPage: true,
      animations: "disabled",
    });
  }
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.getByRole("button", { name: "1 sin evaluar" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.locator("tbody button").click();
  await expect(page.getByRole("dialog")).toContainText("LIN-010");
  await page.keyboard.press("Escape");
  await nav("Inventario");
  await page.getByRole("button", { name: "files-01" }).click();
  await page.getByText("Historial del activo").click();
  await page.getByLabel("Consultar auditoría").selectOption({ index: 1 });
  await expect(page.locator("details .counts")).toContainText("Incumple 2");
  await page.getByText("Volver al inventario").click();
  await nav("Comparar");
  await page.getByRole("searchbox").fill("bloqueo");
  await expect(page.locator("tbody").first().locator("tr")).toHaveCount(1);
  await page.locator(".rulelink").click();
  await expect(page.getByRole("dialog")).toContainText("AD-003");
  await page.keyboard.press("Escape");
  await nav("Informes");
  await page.locator("summary").last().click();
  const executive = page.locator("details").last();
  await expect(executive).toContainText("16 reglas afectadas");
  await expect(executive).not.toContainText("files-01");
  await expect(executive).not.toContainText("smb1_server");
  await page.locator("summary").first().click();
  await expect(page.locator("details").first()).toContainText("files-01");
  await expect(page.locator("details").first()).toContainText("83 resultados");
  const download = page.waitForEvent("download");
  await page.getByText("CSV", { exact: true }).last().click();
  await download;
  await nav("Actividad");
  await expect(
    page.getByText("Todos los espacios", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Todas las acciones").selectOption("export");
  await page.getByRole("searchbox").fill("ejecutivo");
  await expect(page.locator(".event").first()).toContainText("Ejecutivo · CSV");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Cambiar tema").click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
  await page.locator(".event").first().getByRole("button").click();
  await expect(page.getByText("Resumen de seguridad")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Abrir espacio local")).toBeVisible();
  await page.getByLabel("Cambiar a inglés").click();
  await expect(page.getByLabel("Access key")).toHaveValue("");
});
