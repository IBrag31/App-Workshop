import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launchPersistentContext("", {
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const base = new URL(
    "/App-Workshop/",
    process.env.WORKSHOP_ORIGIN || "http://127.0.0.1:4173",
  );
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  assert.equal((await p.goto(base.href)).status(), 200);
  await p.waitForFunction(
    async () =>
      (await navigator.serviceWorker.getRegistration())?.active?.state ===
      "activated",
  );
  assert.equal(
    await p.evaluate(async () => (await navigator.serviceWorker.ready).scope),
    base.href,
  );
  const manifest = await p.evaluate(async () =>
    (await fetch(document.querySelector("link[rel=manifest]").href)).json(),
  );
  for (const key of ["scope", "id", "start_url"])
    assert.equal(manifest[key], base.pathname);
  assert.equal(manifest.display, "standalone");
  const assets = await p.evaluate(() =>
    Array.from(
      document.querySelectorAll("link[href],script[src]"),
      (el) => el.href || el.src,
    ),
  );
  assert(assets.includes(base.href + "180.png"));
  for (const icon of manifest.icons) assets.push(new URL(icon.src, base).href);
  for (const url of assets) assert(url.startsWith(base.href), url);

  const client = await p.context().newCDPSession(p);
  assert.deepEqual(
    (await client.send("Page.getInstallabilityErrors")).installabilityErrors,
    [],
  );
  const tab = (i) => p.locator("nav button").nth(i).click();
  for (const width of [1280, 768, 402, 390, 375, 320]) {
    await p.setViewportSize({ width, height: 844 });
    await p.screenshot({ path: "/tmp/" + width + ".png" });
    for (const i of [1, 2, 3, 4, 0]) {
      await tab(i);
      assert.equal(
        await p.locator("nav button").nth(i).getAttribute("aria-current"),
        "page",
      );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
  }
  await p.locator(".badge").click();
  await p.getByText("Ouvrir mon atelier").click();
  await tab(1);
  await p.getByText("Aucun appareil à afficher.").waitFor();
  await p.locator("header .primary").click();
  await p.locator("[name=type]").fill("Machine test");
  await p.getByText("Enregistrer").click();
  await p.locator(".records").getByText("Machine test").waitFor();
  await p.context().setOffline(true);
  assert((await p.reload()).fromServiceWorker());
  for (const url of assets)
    assert(await p.evaluate(async (u) => (await fetch(u)).ok, url), url);

  await tab(1);
  await p.locator(".records").getByText("Machine test").click();
  await p.getByRole("button", { name: "Modifier", exact: true }).click();
  assert.equal(await p.locator("[name=type]").inputValue(), "Machine test");
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser.close();
}
