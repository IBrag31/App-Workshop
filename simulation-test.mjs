import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { evaluate } from "./src/estimates.ts";
import { balance, finance, parseMoney } from "./src/model.ts";

const q = {
  purchase: 5000,
  parts: 2000,
  travel: 1000,
  other: 0,
  hours: 200,
  rate: 2000,
  resale: 15000,
  goal: 6000,
};
assert.deepEqual(evaluate(q), {
  cost: 8000,
  profit: 7000,
  labor: 4000,
  after: 3000,
  roi: 87.5,
  hour: 3500,
  maximum: 6000,
  minimum: 14000,
  gap: -1000,
});
assert.equal(evaluate({ ...q, purchase: 0 }).profit, 12000);
assert.equal(evaluate({ ...q, resale: 100 }).profit, -7900);
assert.equal(evaluate({ ...q, purchase: null }).profit, null);
assert.equal(evaluate({ ...q, other: null }).cost, null);
assert.equal(evaluate({ ...q, rate: null }).after, null);
assert.equal(evaluate({ ...q, hours: 0 }).hour, null);
assert.equal(evaluate({ ...q, hours: 0 }).after, 7000);
assert.equal(evaluate({ ...q, purchase: 0, parts: 0, travel: 0 }).roi, null);
assert.equal(evaluate({ ...q, goal: 19000 }).maximum, -7000);
assert.equal(evaluate({ ...q, rate: 1501, hours: 150 }).labor, 2252);
assert.equal(parseMoney("20,50"), parseMoney("20.50"));
console.log(
  "Référence, perte, décimales, gratuité, objectif impossible, données absentes et zéros OK",
);
const profile = await mkdtemp(tmpdir() + "/sim07-");
let ctx, p;
const url = new URL(
  "/App-Workshop/",
  process.env.WORKSHOP_ORIGIN || "http://127.0.0.1:4173",
).href;
const errors = [];
async function start(dir, offline = false) {
  ctx = await chromium.launchPersistentContext(dir, {
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    viewport: { width: 390, height: 844 },
  });
  p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("dialog", (d) => d.accept());
  if (offline) await ctx.setOffline(true);
  await p.goto(url);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  if (!offline) {
    await loc(".badge").click();
    await click("Ouvrir mon atelier");
    await ctx.setOffline(true);
  }
}
const loc = (s) => p.locator(s),
  tab = (i) => loc("nav button").nth(i).click(),
  click = (name) => p.getByRole("button", { name, exact: true }).click(),
  field = (k) => loc(".simulation [name=" + k + "]"),
  fill = (k, v) => field(k).fill(v);
const data = (store) =>
  p.evaluate(
    (store) =>
      new Promise((resolve) => {
        const open = indexedDB.open("workshop");
        open.onsuccess = () => {
          const r = open.result.transaction(store).objectStore(store).getAll();
          r.onsuccess = () => {
            open.result.close();
            resolve(r.result);
          };
        };
      }),
    store,
  );
async function layout(name) {
  for (const width of [320, 375, 402, 768, 1280, 390]) {
    await p.setViewportSize({ width, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " " + width,
    );
  }
  if (process.env.SHOTS) {
    await p.evaluate(() => scrollTo(0, 0));
    await p.screenshot({
      path: process.env.SHOTS + "/" + name + ".png",
      fullPage: true,
      style: "body{position:relative}nav{position:absolute!important;bottom:0}",
    });
  }
}
try {
  await start(profile);
  await click("Paramètres");
  await loc(".ratePref input").fill("20,00");
  await click("Enregistrer le taux");
  await p.getByText("Taux enregistré.").waitFor();
  await click("Fermer");
  await tab(3);
  assert.equal(await field("rate").inputValue(), "20");
  await fill("purchase", "50,00");
  await fill("parts", "20.00");
  await fill("travel", "10");
  await fill("other", "0");
  await fill("hours", "2");
  await fill("resale", "150");
  await fill("goal", "60");
  const results = () =>
    loc(".simResults b")
      .allTextContents()
      .then((xs) => xs.map((s) => s.replace(/\s/g, "")));
  assert.deepEqual(await results(), [
    "80,00€",
    "70,00€",
    "87,50%",
    "35,00€",
    "80,00€",
    "40,00€",
    "30,00€",
  ]);
  await layout("simple");
  await click("Trois scénarios");
  await click("Pessimiste");
  assert.equal(await field("purchase").inputValue(), "");
  await click("Copier le scénario réaliste");
  await fill("resale", "65");
  await click("Optimiste");
  await click("Copier le scénario réaliste");
  await fill("resale", "170");
  await click("Réaliste");
  assert.equal(await loc(".simCompare article").count(), 3);
  await layout("scenarios");
  await loc(".simMeta summary").click();
  await fill("type", "Four");
  await fill("model", "TEST-07");
  await fill("brand", "Atelier");
  await field("source").selectOption("Don");
  await fill("url", "https://example.org/fixture");
  await fill("notes", "Test isolé");
  await click("Enregistrer");
  await p.getByText("Simulation enregistrée.").waitFor();
  assert.equal((await data("devices")).length, 0);
  await click("Historique");
  await click("Dupliquer");
  await fill("resale", "155");
  await click("Enregistrer");
  await p.getByText("Simulation enregistrée.").waitFor();
  await click("Historique");
  await loc(".simHistory input").nth(0).check();
  await loc(".simHistory input").nth(1).check();
  assert.equal(await loc(".simCompare article").count(), 2);
  await layout("historique");
  await loc(".simHistory .loss").first().click();
  await loc(".simHistory").nth(1).waitFor({ state: "detached" });
  await loc(".simOpen").first().click();
  await click("Créer une fiche appareil");
  await loc(".sheet h1").waitFor();
  let devices = await data("devices");
  assert.equal(devices.length, 1);
  assert.equal(devices[0].status, "Acquisition envisagée");
  assert(devices[0].expenses.every((e) => e.forecast));
  assert.equal(balance(devices).capital, 0);
  assert.equal(balance(devices).expenses, 0);
  assert.equal(finance(devices[0]).potential, 7000);
  await click("Retour");
  await fill("resale", "180");
  await click("Mettre à jour");
  await p.getByText("Simulation enregistrée.").waitFor();
  await click("Ouvrir la fiche");
  await click("Finances");
  await loc(".simReview").getByText("150,00 €").waitFor();
  await loc(".sheet button.status").click();
  await click("Acquis");
  assert.equal(await loc(".sheet [name=purchase]").inputValue(), "");
  await loc(".sheet [name=purchase]").fill("45");
  await click("Enregistrer");
  await loc(".sheet button.status").filter({ hasText: "Acquis" }).waitFor();
  devices = await data("devices");
  assert.equal(devices.length, 1);
  assert.equal(finance(devices[0]).capital, 4500);
  assert.equal(finance(devices[0]).forecast, 3000);
  assert.deepEqual(devices[0].reference.quote, q);
  await click("Retour");
  await ctx.close();
  await start(profile, true);
  await tab(3);
  await click("Historique");
  await loc(".simOpen").first().waitFor();
  assert.equal((await data("simulations"))[0].quotes[1].resale, 18000);
  await tab(4);
  await click("Sauvegardes");
  const dl = p.waitForEvent("download");
  await click("Exporter en JSON");
  const buffer = await readFile(await (await dl).path());
  const backup = JSON.parse(buffer);
  assert.equal(backup.version, 4);
  assert.equal(backup.simulations.length, 1);
  await ctx.close();
  await start("");
  await tab(4);
  await click("Sauvegardes");
  await loc(".upload input").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer,
  });
  await click("Confirmer l’import");
  await loc(".records button").first().waitFor();
  assert.deepEqual(await data("simulations"), backup.simulations);
  assert.deepEqual((await data("devices"))[0].reference.quote, q);
  await tab(3);
  await click("Historique");
  await loc(".simOpen").first().click();
  await click("Ouvrir la fiche");
  await click("Finances");
  await click("Modifier");
  await loc(".sheet [name=amount]").first().fill("18");
  for (const checkbox of await loc(".sheet [name=forecast]").all())
    await checkbox.uncheck();
  await loc(".sheet [name=minutes]").fill("90");
  await click("Enregistrer");
  await click("Enregistrer une vente");
  await loc("dialog [name=sale]").fill("130");
  await loc("dialog [name=sold]").fill("2025-03-15");
  await click("Enregistrer et clôturer la vente");
  await loc(".cancelSale").waitFor();
  await loc(".simReview").getByText("57,00 €").waitFor();
  assert.equal(balance(await data("devices")).profit, 5700);
  assert.deepEqual((await data("devices"))[0].reference.quote, q);
  await click("Retour");
  await click("Réinitialiser");
  assert.equal(await field("purchase").inputValue(), "");
  assert.deepEqual(errors, []);
  console.log(
    "Mode simple, comparaison, historique, conversion unique, achat réel, référence, relance et sauvegarde hors ligne OK",
  );
} catch (e) {
  console.error(
    errors,
    await loc("body")
      .innerText()
      .then((s) => s.slice(-460))
      .catch(() => ""),
  );
  throw e;
} finally {
  await ctx?.close();
  await rm(profile, { recursive: true, force: true });
}
