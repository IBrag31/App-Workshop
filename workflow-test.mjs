import { chromium } from "playwright-core";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import {
  schema,
  migrate,
  waiting,
  balance,
  finance,
  passed,
  underway,
  validate,
  partSchema,
} from "./src/model.ts";
import { supplierStats } from "./src/suppliers.ts";
const url = new URL(
  "/App-Workshop/",
  process.env.WORKSHOP_ORIGIN || "http://127.0.0.1:4173",
).href;
const fixture = process.env.TEST_CASE;
if (fixture) assert.equal(new URL(url).hostname, "127.0.0.1");
const { brand, ref, purchase, amount, estimate, name } = fixture
  ? JSON.parse(fixture)
  : {
      brand: "Atelier",
      ref: "TEST-ALPHA",
      purchase: 4000,
      amount: 1500,
      estimate: 10000,
      name: "Filtre test",
    };
const id = "unit";
const device = schema.parse({
  id,
  type: "Lave-linge",
  brand,
  ref,
  status: "En attente de pièces",
  purchase,
  estimate,
  source: "Ancien vendeur",
  condition: "Ancien état",
  acquired: "2024-12-01",
  checks: [{ label: "Essai de fonctionnement", done: false }],
  history: [
    { status: "En réparation", at: "2025-01-01T10:00:00.000Z" },
    { status: "En attente de pièces", at: "2025-01-02T10:00:00.000Z" },
  ],
  expenses: [
    { id: "paid", category: "Pièces et livraison", amount, forecast: false },
  ],
  parts: [
    {
      name,
      id: "part",
      state: "Commandée",
      price: amount,
      forecast: false,
      supplier: "Spareka",
      ordered: "2025-01-03",
      expenseId: "paid",
    },
  ],
});
const unit = migrate(device),
  cost = purchase + amount;
assert.equal(unit.status, "En réparation");
assert(waiting(unit));
assert(underway(unit));
assert(!passed(unit));
assert.deepEqual(migrate(unit), unit);
assert.equal(
  migrate({ ...device, history: [] }).status,
  "En attente de pièces",
);
assert.equal(finance(unit).potential, estimate - cost);
assert(!passed({ ...unit, checks: [] }));
for (const [state, expected] of [
  ["À commander", true],
  ["Expédiée", true],
  ["Commandée", true],
  ["En stock", true],
  ["Réservée", false],
  ["Installée", false],
  ["Réceptionnée", false],
  ["Retournée", false],
  ["Annulée", false],
]) {
  const part = { ...unit.parts[0], state };
  assert.equal(waiting({ ...unit, parts: [part] }), expected);
  assert(!waiting({ ...unit, parts: [{ ...part, needed: false }] }));
}
assert(!waiting({ ...unit, status: "Vendu" }));
assert.throws(() =>
  validate({ ...unit, status: "Vendu", sale: 100, sold: "2999-12-01" }),
);
assert.equal(supplierStats([unit.parts[0]]).delay, null);
assert.equal(
  supplierStats([
    {
      ...unit.parts[0],
      ordered: "2025-01-01",
      arrived: "2025-01-04",
      received: 1,
    },
  ]).delay,
  3,
);
const dir = await mkdtemp(tmpdir() + "/flow-");
let ctx, p;
const errors = [],
  dialogs = [];
const loc = (s) => p.locator(s),
  tab = (i) => loc("nav button").nth(i).click(),
  click = (name) => p.getByRole("button", { name, exact: true }).click(),
  field = (k, v) => loc("[name=" + k + "]").fill(v);
const read = () =>
  p.evaluate(
    () =>
      new Promise((resolve) => {
        const open = indexedDB.open("workshop");
        open.onsuccess = () => {
          const r = open.result
            .transaction("devices")
            .objectStore("devices")
            .get("unit");
          r.onsuccess = () => {
            open.result.close();
            resolve(r.result);
          };
        };
      }),
  );
const load = async (buffer) => {
  await tab(4);
  await click("Sauvegardes");
  await loc(".upload input").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer,
  });
  await click("Confirmer l’import");
  await loc(".records button").first().waitFor();
};
async function start(profile = dir, offline = false) {
  ctx = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    viewport: { width: 390, height: 844 },
  });
  p = await ctx.newPage();
  p.setDefaultTimeout(16000);
  p.on("dialog", (d) => {
    dialogs.push(d.message());
    d.accept();
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  if (offline) await ctx.setOffline(true);
  await p.goto(url);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  if (!offline) {
    await loc(".badge").click();
    await click("Ouvrir mon atelier");
    await ctx.setOffline(true);
  }
}
async function screen(name) {
  for (const width of [320, 375, 402, 768, 1280, 390]) {
    await p.setViewportSize({ width, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " " + width,
    );
  }
  if (name === "vente") await loc("dialog .cancel").scrollIntoViewIfNeeded();
  if (!fixture && process.env.SHOTS)
    await p.screenshot({
      path: process.env.SHOTS + "/" + name + ".png",
      fullPage: name === "resume",
      style:
        name === "resume"
          ? "body{position:relative}nav{position:absolute!important;bottom:0}"
          : "",
    });
}
try {
  await start();
  await load(
    Buffer.from(
      JSON.stringify({
        version: 2,
        format: "workshop",
        devices: [device],
        stock: [],
      }),
    ),
  );
  await tab(0);
  const cards = loc(".activity button");
  assert.deepEqual(await loc(".activity b").allTextContents(), [
    "0",
    "1",
    "1",
    "0",
  ]);
  assert.equal(await loc(".liveDevices button").count(), 1);
  await screen("resume");
  await loc(".analyticsLink").click();
  assert((await loc(".expenseGap").innerText()).includes("Spareka"));
  await loc(".expenseGap summary").click();
  await click("Reprendre la date de commande");
  assert.equal(await loc("[name=payment]").inputValue(), "2025-01-03");
  await field("payment", "2025-01-05");
  await screen("paiement");
  await click("Enregistrer la date");
  await loc(".expenseGap").waitFor({ state: "detached" });
  assert.equal(balance([await read()], "2025-01").expenses, amount);
  await click("Retour");

  await cards.nth(2).click();
  await loc(".records button").click();
  await click("Réparation");
  await loc(".partEntry").click();
  assert.equal(await loc("[name=paid]").inputValue(), "2025-01-05");
  await field("paid", "2025-01-07");
  assert.equal(await loc("[name=ordered]").inputValue(), "2025-01-03");
  await loc("[name=supplier]").selectOption("__other");
  await field("supplierName", "Atelier de test");
  await loc("[name=rememberSupplier]").check();
  await screen("commande");
  await click("Tout réceptionner");
  await click("Enregistrer");
  await loc(".partEntry").waitFor();
  let d = await read();
  assert.equal(d.expenses.length, 1);
  assert.equal(d.expenses[0].date, "2025-01-07");
  await loc(".partEntry").click();
  assert.equal(await loc("[name=paid]").inputValue(), "2025-01-07");
  await field("arrived", "2025-01-10");
  await click("Enregistrer");
  await loc(".partEntry").waitFor();
  d = await read();
  assert.equal(d.expenses[0].date, "2025-01-07");
  assert.equal(d.parts[0].arrived, "2025-01-10");
  assert.equal(d.parts[0].supplier, "Atelier de test");
  assert.equal(d.source, "Ancien vendeur");
  assert.equal(d.condition, "Ancien état");
  assert.equal(finance(d).potential, estimate - cost);
  assert(!waiting(d));
  assert.equal(d.status, "En réparation");
  assert.equal(finance(d).capital, cost);
  for (const flag of [true, false]) {
    await loc(".extraWait input").setChecked(flag);
    await click("Enregistrer");
    await loc("button.status").waitFor();
    assert.equal(waiting(await read()), flag);
  }
  await loc("#checks input[type=checkbox]").first().check();
  await click("Enregistrer");
  await loc("button.status").filter({ hasText: "Prêt à vendre" }).waitFor();
  assert(dialogs.some((s) => s.includes("Prêt à vendre")));
  await click("Finances");
  await click("Enregistrer une vente");
  await field("sale", String(estimate / 100));
  assert.equal(await loc(".closeDeal").count(), 0);
  await field("sold", "2999-12-01");
  assert.equal(await loc(".closeDeal").count(), 0);
  await field("sold", "2025-02-01");
  await screen("vente");
  await click("Enregistrer et clôturer la vente");
  await loc(".cancelSale").waitFor();
  d = await read();
  assert.equal(d.status, "Vendu");
  assert.equal(finance(d).capital, 0);
  assert.equal(balance([d], "2025-02").cost, cost);
  assert.equal(finance(d).actual, estimate - cost);
  console.log("Vente, capital, bénéfice, date et contrôle qualité OK");
  await click("Retour");
  await tab(1);
  assert.equal(await loc(".records button").count(), 0);
  await tab(4);
  await click("Archives");
  await screen("archives");
  await loc(".records button").click();
  await click("Modifier");
  assert.equal(
    await loc(".sheet [name=source]").inputValue(),
    "Ancien vendeur",
  );
  assert.equal(
    await loc(".sheet [name=condition]").inputValue(),
    "Ancien état",
  );
  await field("sourceDetail", "Complément");
  await screen("acquisition");
  await click("Enregistrer");
  await loc("button.status").waitFor();
  assert.equal((await read()).status, "Vendu");
  await click("Finances");
  await click("Modifier la vente");
  await field("sale", "10");
  await field("fee", "1,50");
  await field("sold", "2025-03-01");
  await click("Confirmer la modification");
  await loc("dialog").waitFor({ state: "detached" });
  d = await read();
  assert.equal(balance([d], "2025-02").count, 0);
  assert.equal(balance([d], "2025-03").profit, 1000 - cost - 150);
  assert.equal(d.expenses.length, 1);
  await click("Annuler la vente");
  await loc("button.status").filter({ hasText: "Prêt à vendre" }).waitFor();
  d = await read();
  assert.equal(finance(d).capital, cost);
  assert.equal(balance([d]).sales, 0);
  await click("Retour");
  await tab(1);
  await loc(".records button").first().waitFor();
  await tab(4);
  await click("Fournisseurs");
  await loc(".suppliers .partList button")
    .filter({ hasText: "Atelier de test" })
    .waitFor();
  await click("Ajouter un fournisseur");
  await field("name", "Test local");
  await field("website", "https://example.org");
  await click("Enregistrer");
  await loc(".suppliers .partList button")
    .filter({ hasText: "Test local" })
    .click();
  await field("name", "Test renommé");
  await click("Archiver");
  await p.getByText(/Test renommé · Archivé/).waitFor();
  await loc(".suppliers .partList button")
    .filter({ hasText: "Spareka" })
    .click();
  await screen("fournisseur");
  await click("Retour");
  await click("Retour");
  await click("Sauvegardes");
  const dl = p.waitForEvent("download");
  await click("Exporter en JSON");
  const buffer = await readFile(await (await dl).path());
  await ctx.close();
  await start(dir, true);
  assert.deepEqual(await read(), d);
  await ctx.close();
  await start("");
  await load(buffer);
  assert.deepEqual(await read(), d);
  await tab(1);
  await loc(".records button").first().waitFor();
  await tab(4);
  await click("Fournisseurs");
  await loc(".suppliers .partList button")
    .filter({ hasText: "Atelier de test" })
    .waitFor();
  await p.getByText(/Test renommé · Archivé/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Perte, correction de mois, annulation, fournisseurs, migration, relance et restauration hors ligne OK",
  );
} catch (e) {
  console.error((await loc("[role=alert]").allTextContents()).join(" "));
  throw e;
} finally {
  await ctx?.close();
  await rm(dir, { recursive: true, force: true });
}
