import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { schema, balance, finance, waiting, validate } from "./src/model.ts";
import { months, portfolio, shift } from "./src/analytics.ts";
const fixture = process.env.TEST_CASE;
const { purchase, amount, estimate, ref, brand } = fixture
  ? JSON.parse(fixture)
  : {
      purchase: 3600,
      amount: 900,
      estimate: 12000,
      ref: "TEST-A",
      brand: "Atelier",
    };
const d = validate(
  schema.parse({
    id: "a",
    type: "Lave-linge",
    ref,
    brand,
    purchase,
    estimate,
    status: "En réparation",
    expenses: [
      { id: "p", amount, forecast: false, category: "Pièces et livraison" },
    ],
    parts: [
      {
        id: "m",
        name: "Moteur",
        state: "Commandée",
        price: amount,
        forecast: false,
        expenseId: "p",
      },
    ],
  }),
);
assert(waiting(d));
assert.equal(portfolio([d]).active.length, 1);
assert.equal(balance([d]).capital, purchase + amount);
assert.equal(portfolio([d]).potential, estimate - purchase - amount);
if (fixture) {
  console.log(balance([d]).capital, portfolio([d]).potential);
  process.exit(0);
}
const sale = (id, sale, sold) =>
  schema.parse({
    type: "Four",
    id,
    status: "Vendu",
    purchase: 5000,
    acquired: "2024-12-03",
    sale,
    sold,
  });
const good = sale("b", 8900, "2025-01-15"),
  loss = sale("c", 2900, "2025-02-20"),
  historic = sale("h", 6000, null);
const pending = {
  ...d,
  id: "idea",
  parts: [],
  expenses: [],
  status: "Acquisition envisagée",
};
const devices = [d, good, loss, historic, pending];
const all = balance(devices);
assert.equal(all.capital, 4500);
assert.equal(all.expenses, 19500);
assert.equal(all.profit, 2800);
assert.equal(all.count, 3);
assert.equal(all.categories.get("Pièces et livraison"), 900);
assert.equal(balance(devices, "2025").profit, 1800);
assert.equal(balance(devices, "2025").expenses, 0);
assert.equal(balance(devices, "2025-02").profit, -2100);
assert.equal(balance(devices, "2025-03").count, 0);
assert.equal(balance(devices, "2025-03").roi, null);
assert.equal(
  balance(devices, { from: "2025-01-16", to: "2025-02-20" }).profit,
  -2100,
);
assert.equal(months(devices, "2025", 12)[0].profit, 3900);
assert.equal(shift("2025-01", -1), "2024-12");
assert.equal(balance([{ ...good, sale: 7000 }]).profit, 2000);
assert.equal(
  balance([{ ...good, sold: null, sale: null, status: "Acquis" }]).capital,
  5000,
);
assert.equal(balance([{ ...good, purchase: null }]).profit, null);
assert.equal(finance({ ...d, purchase: null }).potential, null);
assert.equal(portfolio([{ ...d, estimate: null }]).potential, null);
assert.equal(portfolio(devices).gaps.length, 2);
assert.equal(
  finance({ ...d, expenses: [...d.expenses, { amount: 500, forecast: true }] })
    .potential,
  7000,
);
assert.deepEqual(
  balance([
    {
      ...d,
      expenses: [
        ...d.expenses,
        { category: "Autres", amount: 0, forecast: false },
      ],
    },
  ]),
  balance([d]),
);
console.log("Calculs Analytics OK");
const url = new URL(
  "/App-Workshop/",
  process.env.WORKSHOP_ORIGIN || "http://127.0.0.1:4173",
).href;
const ctx = await chromium.launchPersistentContext("", {
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(15000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const loc = (s) => p.locator(s),
    click = (name) => p.getByRole("button", { name, exact: true }).click(),
    tab = (i) => loc("nav button").nth(i).click();
  await p.goto(url);
  await p
    .waitForFunction(
      () => navigator.serviceWorker.controller !== null,
      undefined,
      { timeout: 3500 },
    )
    .catch(async () => {
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await p.reload();
    });
  await loc(".badge").click();
  await click("Ouvrir mon atelier");
  await ctx.setOffline(true);
  await tab(4);
  await click("Sauvegardes");
  await loc(".upload input").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        version: 3,
        format: "workshop",
        devices,
        stock: [],
        suppliers: [],
      }),
    ),
  });
  await click("Confirmer l’import");
  await loc(".records button").first().waitFor();
  await p.reload();
  await loc(".analyticsLink").click();
  await click("Historique");
  const headline = () =>
    loc(".analytics .headline")
      .first()
      .innerText()
      .then((s) => s.replace(/\s/g, ""));
  assert.equal(await headline(), "28,00€");
  await loc(".barPlot").first().locator("button").last().click();
  assert((await loc(".readout").first().innerText()).includes("-21,00"));
  await click("Afficher 12 mois");
  for (const width of [320, 375, 390, 402, 768, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    assert(
      await loc(".barPlot").evaluateAll(
        (plots) =>
          plots.length === 2 &&
          plots.every(
            (el) =>
              el.scrollWidth <= el.clientWidth + 1 &&
              el.lastElementChild.getBoundingClientRect().right <=
                el.getBoundingClientRect().right + 1,
          ),
      ),
    );

    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
    if (process.env.SHOTS && [390, 1280].includes(width))
      await p.screenshot({
        path: process.env.SHOTS + "/" + width + ".png",
        fullPage: true,
      });
  }
  await loc(".drill").first().click();
  await loc(".sheet h1").waitFor();
  await click("Retour");
  assert.equal(await headline(), "28,00€");
  await click("Mois");
  await loc(".steps input").fill("2025-01");
  assert.equal(await headline(), "39,00€");
  await click("Période suivante");
  assert.equal(await headline(), "-21,00€");
  await click("Année");
  assert.equal(await headline(), "18,00€");
  await click("Dates");
  await loc(".dates input").first().fill("2025-02-21");
  await loc(".dates input").last().fill("2025-02-20");
  await loc(".analytics [role=alert]").waitFor();
  await loc(".dates input").first().fill("2025-02-01");
  assert.equal(await headline(), "-21,00€");
  await click("Retour");
  await tab(4);
  await click("Workshop Analytics");
  assert.equal(await headline(), "28,00€");
  assert.deepEqual(errors, []);
  console.log(
    "Restauration, relance hors ligne, périodes, fiches, largeurs et navigation OK",
  );
} finally {
  await ctx.close();
}
