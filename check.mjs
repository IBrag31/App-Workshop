import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launchPersistentContext("", {
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto("http://127.0.0.1:4173");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const client = await p.context().newCDPSession(p);
  assert.deepEqual(
    (await client.send("Page.getInstallabilityErrors")).installabilityErrors,
    [],
  );
  const tab = (i) => p.locator("nav button").nth(i).click();
  for (const width of [1280, 768, 390, 320]) {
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
  await p.getByText("Machine test").waitFor();
  await p.context().setOffline(true);
  await p.reload();
  await tab(1);
  await p.getByText("Machine test").click();
  assert.equal(await p.locator("[name=type]").inputValue(), "Machine test");
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser.close();
}
