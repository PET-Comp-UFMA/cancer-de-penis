import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium, expect } from "@playwright/test";
import { freePort, removeOwnedTempDirectory, stopProcessTree } from "./helpers/postgres";

async function startPreview(root: string) {
  await fs.mkdir(path.join(root, ".auth-test"), { recursive: true });
  const fixture = await fs.mkdtemp(path.join(root, ".auth-test", "results-animation-app-"));
  await fs.cp(path.join(root, "src"), path.join(fixture, "src"), { recursive: true, filter: (file) => file !== path.join(root, "src", "pages") });
  await fs.mkdir(path.join(fixture, "src", "pages"), { recursive: true });
  await fs.copyFile(path.join(root, "src", "pages", "_app.tsx"), path.join(fixture, "src", "pages", "_app.tsx"));
  await fs.copyFile(path.join(root, "tests", "fixtures", "results-animation-preview.tsx"), path.join(fixture, "src", "pages", "index.tsx"));
  await fs.cp(path.join(root, "public"), path.join(fixture, "public"), { recursive: true });
  await fs.copyFile(path.join(root, "package.json"), path.join(fixture, "package.json"));
  await fs.copyFile(path.join(root, "tsconfig.json"), path.join(fixture, "tsconfig.json"));
  await fs.copyFile(path.join(root, "next.config.ts"), path.join(fixture, "next.config.ts"));
  await fs.symlink(path.join(root, "node_modules"), path.join(fixture, "node_modules"), process.platform === "win32" ? "junction" : "dir");

  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, [path.join(root, "node_modules", "next", "dist", "bin", "next"), "dev", "--webpack", "-p", String(port)], { cwd: fixture, detached: process.platform !== "win32", windowsHide: true, stdio: "ignore" });
  const deadline = Date.now() + 60_000;
  let ready = false;
  while (Date.now() < deadline) {
    try { ready = (await fetch(base, { signal: AbortSignal.timeout(3000) })).ok; } catch { /* compiling */ }
    if (ready) break;
    if (server.exitCode !== null) throw new Error(`Preview server exited with ${server.exitCode}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!ready) {
    if (await stopPreview(server)) await removeOwnedTempDirectory(fixture, /^results-animation-app-/);
    throw new Error("Isolated Next preview did not start");
  }
  return { base, server, fixture };
}

async function stopPreview(server: ReturnType<typeof spawn>) {
  const terminated = await stopProcessTree(server);
  server.stdout?.destroy();
  server.stderr?.destroy();
  server.unref();
  return terminated;
}

test("results animation: progress, announcements, motion preferences, navigation and cleanup", { timeout: 180_000 }, async () => {
  const root = process.cwd();
  const { base, server, fixture } = await startPreview(root);
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    browser = await chromium.launch({ headless: true, channel: process.env.AUTH_BROWSER_CHANNEL || "msedge" });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.addInitScript(() => {
      let rafCalls = 0;
      const original = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => {
        rafCalls += 1;
        return original(callback);
      };
      // Method syntax stays self-contained when tsx serializes this browser script.
      Object.defineProperty(window, "__testRafCalls", { get() { return rafCalls; } });
      Object.defineProperty(window, "__resetTestRafCalls", { value() { rafCalls = 0; } });
    });
    await page.goto(base, { waitUntil: "networkidle" });

    const showDefault = page.getByRole("button", { name: "Mostrar 56/96/0/100", exact: true });
    await showDefault.click();
    const dashboard = page.getByTestId("result-dashboard");
    const gauge = page.getByTestId("risk-gauge");
    const value = page.getByTestId("gauge-value");
    const fill = page.getByTestId("gauge-fill");
    const announcement = page.getByRole("status");
    const summary = page.getByTestId("result-summary");
    const legend = page.getByTestId("result-bands");
    const interpretation = page.getByTestId("result-interpretation");

    await expect(dashboard).toHaveAttribute("data-animation-state", "gauge");
    await expect(gauge).toHaveAttribute("data-animation-state", "running");
    await expect(summary).toBeVisible();
    await expect(legend).toBeVisible();
    await expect(interpretation).toBeVisible();
    await expect(summary).toHaveCSS("transition-duration", "0s");
    await expect(interpretation).toHaveCSS("transition-duration", "0s");
    await expect(legend.locator("li").last()).toHaveCSS("opacity", "1");
    await expect(legend.locator("li").last()).toHaveCSS("transition-duration", "0s");
    await expect(gauge).toHaveAttribute("data-animation-state", "running");
    await expect(announcement).toHaveAttribute("aria-live", "polite");

    const frameSamples = await page.evaluate(async () => {
      const samples: Array<{ value: string; dash: string; angle: string; announcement: string }> = [];
      const started = performance.now();
      while (performance.now() - started < 1000) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        const value = document.querySelector<HTMLElement>('[data-testid="gauge-value"]')?.textContent?.trim() ?? "";
        const path = document.querySelector<SVGPathElement>('[data-testid="gauge-fill"]');
        const animationState = document.querySelector('[data-testid="risk-gauge"]')?.getAttribute("data-animation-state");
        if (path && animationState === "running") samples.push({ value, dash: path.getAttribute("stroke-dasharray") ?? "", angle: path.getAttribute("data-angle") ?? "", announcement: document.querySelector('[role="status"]')?.textContent?.trim() ?? "" });
        if (animationState === "complete") break;
      }
      return samples;
    });
    assert.ok(frameSamples.length >= 3, `expected several animation frames, received ${frameSamples.length}`);
    assert.ok(frameSamples.some(({ value: current }) => current !== "56%"), "an intermediate gauge value was visible");
    for (const sample of frameSamples) {
      const percent = Number.parseFloat(sample.value);
      const dash = Number.parseFloat(sample.dash);
      const angle = Number.parseFloat(sample.angle);
      assert.equal(dash, percent, `dasharray matches visible value at ${sample.value}`);
      assert.ok(Math.abs(angle - percent * 1.8) < 0.001, `angle follows percentage at ${sample.value}`);
    }
    assert.ok(new Set(frameSamples.map(({ announcement }) => announcement)).size <= 1, "announcement does not update on every frame");

    await expect(gauge).toHaveAttribute("data-animation-state", "complete");
    await expect(dashboard).toHaveAttribute("data-animation-state", "ready");
    await expect(value).toHaveText("56%");
    await expect(fill).toHaveAttribute("stroke-dasharray", "56 100");
    await expect(summary).toBeVisible();
    await expect(legend).toBeVisible();
    await expect(summary).toHaveCSS("opacity", "1");
    await expect(legend).toHaveCSS("opacity", "1");
    await expect(legend.locator("li").last()).toHaveCSS("opacity", "1");
    await dashboard.screenshot({ path: path.join(root, ".auth-test", "results-animation-final.png"), animations: "disabled" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(root, ".auth-test", "results-animation-mobile.png"), fullPage: true, animations: "disabled" });
    await page.setViewportSize({ width: 1440, height: 1100 });
    await expect(announcement).not.toHaveText("");
    const nav = dashboard.getByRole("navigation", { name: "Resultados por domínio" });
    const domain56 = nav.getByRole("button", { name: "1. Domínio 56", exact: true });
    const domain96 = nav.getByRole("button", { name: "2. Domínio 96", exact: true });
    const domain0 = nav.getByRole("button", { name: "3. Domínio 0", exact: true });
    await domain56.click();
    await domain96.click();
    await domain56.click();
    await expect(dashboard).toHaveAttribute("data-animation-state", "gauge");
    await expect(gauge).toHaveAttribute("data-animation-state", "complete");
    await expect(dashboard).toHaveAttribute("data-animation-state", "ready");

    await domain96.click();
    await domain0.click();
    await expect(value).toHaveText("0%");
    await expect(fill).toHaveCount(0);
    await expect(announcement).not.toHaveText("");
    await expect(nav.getByRole("button", { name: "4. Domínio 100", exact: true })).toBeVisible();
    await nav.getByRole("button", { name: "4. Domínio 100", exact: true }).click();
    await expect(value).toHaveText("100%");
    await expect(fill).toHaveAttribute("stroke-dasharray", "100 100");
    await expect(fill).toHaveAttribute("data-angle", "180");

    await page.getByRole("button", { name: "Mostrar fracionário", exact: true }).click();
    await expect(value).toHaveText("38%");
    await expect(fill).toHaveAttribute("stroke-dasharray", "38 100");
    await expect(fill).toHaveAttribute("data-angle", "68.4");

    await page.getByRole("button", { name: "Mostrar cor customizada", exact: true }).click();
    await expect(fill).toHaveAttribute("stroke", "#663399");
    await expect(fill).toHaveAttribute("stroke-dasharray", "56 100");

    await page.getByRole("button", { name: "Desmontar resultado", exact: true }).click();
    await expect(dashboard).toHaveCount(0);
    assert.deepEqual(pageErrors, []);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => (window as unknown as { __resetTestRafCalls: () => void }).__resetTestRafCalls());
    await showDefault.click();
    await expect(gauge).toHaveAttribute("data-animation-state", "complete");
    await expect(dashboard).toHaveAttribute("data-animation-state", "ready");
    assert.equal(await page.evaluate(() => (window as unknown as { __testRafCalls: number }).__testRafCalls), 0, "reduced motion skips RAF");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(value).toHaveText("56%");
    await expect(fill).toHaveAttribute("stroke-dasharray", "56 100");

    await page.getByRole("button", { name: "Desmontar resultado", exact: true }).click();
    await page.getByRole("button", { name: "Mostrar 56/96/0/100", exact: true }).click();
    await expect(gauge).toHaveAttribute("data-animation-state", "running");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(gauge).toHaveAttribute("data-animation-state", "complete");
    assert.deepEqual(pageErrors, []);
  } finally {
    await browser?.close();
    if (await stopPreview(server)) await removeOwnedTempDirectory(fixture, /^results-animation-app-/);
  }
});
