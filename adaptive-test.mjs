import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const ctx = await chromium.launchPersistentContext("", {
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  hasTouch: true,
});
try {
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const loc = (s) => p.locator(s),
    nav = loc("nav"),
    space = loc("#workspace"),
    tab = (i) => nav.locator("button").nth(i).click();
  const resize = async (width, height = 900) => {
    await p.setViewportSize({ width, height });
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
        ),
    );
  };
  await p.goto(
    new URL(
      "/App-Workshop/",
      process.env.WORKSHOP_ORIGIN || "http://127.0.0.1:4173",
    ).href,
  );
  await nav.waitFor();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await ctx.setOffline(true);
  async function check(width, name) {
    const overflow = await p.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          "html,#workspace,main,.navigation,.finance,.stats,.activity button,.actions button,.orderBrief,.simulation,.sheet,.partCounters,.plots,.metrics,.records,nav button",
        ),
      )
        .filter((x) => x.offsetWidth && x.scrollWidth > x.clientWidth + 2)
        .map((x) => [x.className || x.tagName, x.scrollWidth, x.clientWidth]),
    );
    if (overflow.length) errors.push([width, name, overflow]);
  }
  let balance;
  for (const w of [
    375, 390, 430, 767, 768, 1024, 1199, 1200, 1280, 1440, 1920,
  ]) {
    await resize(w, w < 768 ? 812 : w === 768 ? 1024 : 900);
    await tab(0);
    const values = await loc(".finance").textContent();
    balance ??= values;
    assert.equal(values, balance);
    const box = await nav.boundingBox();
    const compact = w < 768;
    assert.equal(await loc(".brand").isVisible(), !compact);
    if (!compact)
      assert.equal(
        await loc(".brand button").getAttribute("aria-expanded"),
        String(w >= 1200),
      );
    if (process.env.SHOTS && [390, 768, 1440].includes(w))
      await p.screenshot({ path: process.env.SHOTS + "/" + w + ".png" });
    for (const i of [0, 1, 2, 3, 4]) {
      if (i) await tab(i);
      if (i === 3) await loc(".simPage").waitFor();
      await check(w, i);
      if (compact) {
        const scan = await loc("nav em").boundingBox();
        assert.equal(scan.width, 56);
        assert.equal(scan.height, 56);
        assert(Math.abs(scan.x + 28 - w / 2) < 2);
        assert.equal(box.y + box.height, 812);
        for (const delta of [15, 120, 5000, -150, 5000]) {
          await space.evaluate((el, dy) => el.scrollBy(0, dy), delta);
          assert.deepEqual(await nav.boundingBox(), box);
          assert.deepEqual(await loc("nav em").boundingBox(), scan);
        }
        assert(
          await space.evaluate(
            (el) =>
              el.scrollHeight - el.scrollTop - el.clientHeight < 2 &&
              window.scrollY === 0,
          ),
        );
        assert(
          await loc("main:visible").evaluate(
            (el) =>
              el.lastElementChild.getBoundingClientRect().bottom <=
              document.querySelector("nav em").getBoundingClientRect().top + 1,
          ),
        );
      }
    }
    console.log(w, "OK");
  }
  await resize(390, 844);
  await nav.locator("button").nth(1).tap();
  await loc(".search input").fill("test");
  // Simulate only the browser signal, not the native iOS keyboard.
  await p.evaluate(() => {
    Object.defineProperty(visualViewport, "height", {
      value: 490,
      configurable: true,
    });
    visualViewport.dispatchEvent(new Event("resize"));
  });
  await loc("html.typing").waitFor();
  assert.equal((await space.boundingBox()).height, 490);
  await p.evaluate(() => {
    delete visualViewport.height;
    visualViewport.dispatchEvent(new Event("resize"));
  });
  await nav.waitFor();
  assert.equal(
    await nav.evaluate((el) => el.getBoundingClientRect().bottom),
    844,
  );
  await p.keyboard.press("Tab");
  for (const w of [430, 768, 1280, 375, 1024]) {
    await resize(w, 650);
    assert.equal(await loc(".search input").inputValue(), "test");
    assert.equal(
      await nav.locator("[aria-current]").getAttribute("title"),
      "Garage",
    );
  }
  await resize(768);
  await loc(".brand button").focus();
  await p.keyboard.press("Enter");
  await check(768, "expanded");
  await p.reload();
  await loc(".brand button[aria-expanded=true]").waitFor();
  for (const i of [0, 1, 2, 3, 4]) {
    await tab(i);
    if (i === 3) await loc(".simPage").waitFor();
    await check(768, "expanded " + i);
  }
  for (const label of [
    "Analytics",
    "Pièces détachées",
    "Archives",
    "Notifications",
    "Réglages",
    "Sauvegarde et restauration",
    "Fournisseurs",
  ]) {
    await nav.getByRole("button", { name: label, exact: true }).click();
    if (["Analytics", "Pièces détachées", "Archives"].includes(label)) {
      await loc(
        label === "Analytics"
          ? ".analytics"
          : label === "Archives"
            ? ".archiveBar"
            : ".parts",
      ).waitFor();
      await check(768, label);
    } else {
      await loc("dialog[open]").waitFor();
      await p.keyboard.press("Escape");
    }
  }
  await tab(0);
  await loc(".brand button").click();
  await resize(1440, 560);
  await p.mouse.move(640, 350);
  await p.mouse.wheel(0, 700);
  await p.waitForFunction(
    () => document.querySelector("#workspace").scrollTop > 0,
  );
  await p.reload();
  await loc(".brand button[aria-expanded=false]").waitFor();
  await nav.getByRole("button", { name: "Réglages" }).click();
  await loc("dialog .primary").first().click();
  await nav.getByRole("button", { name: "Fournisseurs" }).click();
  await loc(".suppliers").waitFor();
  await check(1440, "suppliers");
  await nav.getByRole("button", { name: "Sauvegarde et restauration" }).click();
  await loc(".upload").first().waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Navigation, préférences, redimensionnement, défilement, bilan et accès hors ligne OK",
  );
} finally {
  await ctx.close();
}
