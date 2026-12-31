import { chromium } from "playwright-core";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { waiting, finance, balance, validate, schema } from "./src/model.ts";
import assert from "node:assert/strict";
const dir = await mkdtemp(tmpdir() + "/parts-test-");
const url = new URL(
  "/App-Workshop/",
  process.env.WORKSHOP_ORIGIN || "http://127.0.0.1:4173",
).href;
const fixture = process.env.WORKSHOP_FIXTURE;
if (fixture) assert.equal(new URL(url).hostname, "127.0.0.1");
const errors = [];
let ctx,
  p,
  decline = false;
const loc = (s) => p.locator(s),
  tab = (i) => loc("nav button").nth(i).click(),
  click = (name) => p.getByRole("button", { name, exact: true }).click();
const input = (k) => loc(".parts [name=" + k + "]"),
  fill = (k, v) => input(k).fill(v),
  choose = (k, v) => input(k).selectOption(v);
const back = () => click("Retour"),
  save = () => click("Enregistrer"),
  add = () => click("Ajouter une pièce");
const data = () =>
  p.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open("workshop");
        req.onsuccess = () => {
          const r = req.result
            .transaction("devices")
            .objectStore("devices")
            .getAll();
          r.onsuccess = () => {
            req.result.close();
            resolve(r.result);
          };
        };
      }),
  );
async function launch(offline = false, profile = dir) {
  ctx = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    viewport: { width: 390, height: 844 },
  });
  p = await ctx.newPage();
  p.setDefaultTimeout(18000);
  p.on("dialog", (d) => {
    if (decline) {
      decline = false;
      return d.dismiss();
    }
    return d.accept();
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
async function load(buffer) {
  await tab(4);
  await click("Sauvegardes");
  await loc(".upload input").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer,
  });
  await click("Confirmer l’import");
  await loc(".records button").first().waitFor();
}
const demo = [
  {
    id: "sample1",
    type: "Test mécanique",
    brand: "Atelier",
    status: "En réparation",
    purchase: 20,
    partsCost: 4,
    category: "Pièces et livraison",
  },
  {
    id: "sample2",
    type: "Test historique",
    status: "Vendu",
    purchase: 28,
    sale: 40,
  },
];
const book = () => loc(".partList button").first().waitFor();
const list = () => loc(".partList button");
const open = (name) => list().filter({ hasText: name }).first().click();
const partName = fixture ? "Charbons moteur" : "Roulement";
const detail = () => loc(".partEntry").filter({ hasText: partName }).click();
const target = (devices) => devices.find((d) => d.id === key);
let key;
async function layout() {
  for (const [width, height] of [
    [320, 568],
    [375, 812],
    [390, 844],
    [402, 874],
    [768, 1024],
    [1366, 800],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Débordement " + width,
    );
  }
}
try {
  await launch();
  await load(
    fixture ? await readFile(fixture) : Buffer.from(JSON.stringify(demo)),
  );
  const initial = await data();
  key = initial.find((d) => d.status === "En réparation").id;
  const original = target(initial),
    stats = balance(initial);
  assert.equal(original.expenses.length, 1);
  if (fixture) {
    assert.equal(stats.count, 3);
    assert.equal(stats.profit, Number(process.env.EXPECT_PROFIT));
    assert.equal(stats.capital, Number(process.env.EXPECT_CAPITAL));
  }
  await tab(0);
  await click("Pièces détachées");
  await add();
  await fill("name", partName);
  await choose("device", key);
  await choose("state", "Commandée");
  await choose("expense", original.expenses[0].id);
  await save();
  await book();
  let device = target(await data());
  assert.equal(device.status, "En réparation");
  assert(waiting(device));
  assert.equal(device.expenses.length, 1);
  assert.equal(device.parts[0].expenseId, device.expenses[0].id);
  assert.deepEqual(balance(await data()), stats);
  assert.equal(device.parts[0].ordered, null);
  assert.equal(device.parts[0].supplier, null);
  console.log("Association validée, capital et ventes inchangés");
  await add();
  await fill("name", "Kit test");
  await fill("quantity", "3");
  await input("price").pressSequentially("2,30");
  await fill("shipping", "1,10");
  await choose("supplier", "Amazon");
  await choose("supplier", "Spareka");
  await fill("ordered", "2024-12-01");
  assert.equal(await input("paid").inputValue(), "");
  await choose("state", "Commandée");
  await loc(".parts input[type=file]").first().setInputFiles("public/192.png");
  await loc(".parts img").waitFor();
  await loc(".parts input[type=file]")
    .last()
    .setInputFiles({
      name: "test.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%%EOF"),
    });
  await loc(".parts a[download]").nth(1).waitFor();
  await save();
  await book();
  await layout();
  if (!fixture && process.env.SHOTS)
    await p.screenshot({
      path: process.env.SHOTS + "/parts.png",
      fullPage: true,
    });
  assert.equal(await list().count(), 2);
  await loc(".partCounters button").nth(1).click();
  assert.equal(await list().count(), 2);
  await loc(".parts input[type=search]").fill("Spareka");
  assert.equal(await list().count(), 1);
  await back();
  await tab(1);
  const row = () =>
    loc(".records button").filter({ hasText: original.brand }).first().click();
  await row();
  await click("Réparation");
  await click("Associer une pièce existante");
  await open("Kit test");
  await choose("expense", "new");
  await save();
  await detail();
  await click("Tout réceptionner");
  await save();
  await loc(".partEntry").first().waitFor();
  device = target(await data());
  assert.equal(device.status, "En réparation");
  assert(waiting(device));
  assert.equal(finance(device).capital, finance(original).capital);
  assert.equal(finance(device).forecast, 800);
  const kit = () => loc(".partEntry").filter({ hasText: "Kit test" }).click();
  await kit();
  if (!fixture && process.env.SHOTS)
    await p.screenshot({
      path: process.env.SHOTS + "/kit.png",
      style: ".parts footer{position:static}",
      fullPage: true,
    });
  assert.equal(await input("paid").inputValue(), "");
  await fill("received", "1");
  await save();
  await loc(".partEntry").first().waitFor();
  assert(waiting(target(await data())));
  await kit();
  await click("Tout réceptionner");
  await save();
  await loc(".partEntry").first().waitFor();
  assert.equal(target(await data()).status, "En réparation");
  assert(!waiting(target(await data())));
  await kit();
  await click("Installer");
  await save();
  await loc(".partEntry").first().waitFor();
  await kit();
  await fill("price", "3,30");
  await choose("forecast", "false");
  assert.equal(await input("paid").inputValue(), "");
  await save();
  await loc(".partEntry").first().waitFor();
  device = target(await data());
  assert.equal(device.expenses.length, 2);
  assert.equal(finance(device).capital, finance(original).capital + 1100);
  await kit();
  await choose("state", "Retournée");
  await fill("refund", "11");
  await save();
  await loc(".partEntry").first().waitFor();
  assert.deepEqual(balance(await data()), stats);
  await kit();
  await choose("device", "");
  await save();
  await detail();
  await layout();
  await back();
  await loc(".partEntry").first().waitFor();
  await back();
  await ctx.close();
  await launch(true);
  await tab(4);
  await click("Pièces détachées");
  await book();
  assert.equal(await list().count(), 2);
  await back();
  await click("Sauvegardes");
  const dl = p.waitForEvent("download");
  await click("Exporter en JSON");
  const buffer = await readFile(await (await dl).path());
  const backup = JSON.parse(buffer.toString());
  assert.equal(backup.version, 4);
  assert.equal(backup.stock.length, 1);
  assert.equal(target(backup.devices).expenses[1].changes.at(-1).refund, 1100);
  assert(backup.stock[0].invoice && backup.stock[0].photo);
  const bad = structuredClone(target(backup.devices));
  bad.parts.push({ ...bad.parts[0], id: "another" });
  assert.throws(() => validate(schema.parse(bad)));
  await ctx.close();
  await launch(false, "");
  await load(buffer);
  assert.deepEqual(balance(await data()), stats);
  await tab(4);
  await click("Pièces détachées");
  await open("Kit test");
  decline = true;
  await click("Supprimer la pièce");
  await input("name").waitFor();
  await click("Supprimer la pièce");
  await book();
  assert.equal(await list().count(), 1);
  await open(partName);
  await choose("device", "");
  await save();
  await book();
  await open(partName);
  await choose("device", key);
  await choose("expense", "new");
  await save();
  await loc(".parts [role=alert]").waitFor();
  await choose("expense", original.expenses[0].id);
  await save();
  await book();
  assert.deepEqual(balance(await data()), stats);
  const sold = initial.find((d) => d.status === "Vendu");
  await add();
  await fill("name", "Test vendu");
  await choose("supplier", "__other");
  await fill("supplierName", " spareka ");
  await input("rememberSupplier").check();
  await choose("device", sold.id);
  await choose("state", "Commandée");
  await save();
  await book();
  assert.equal((await data()).find((d) => d.id === sold.id).status, "Vendu");
  await open("Test vendu");
  assert.equal(await input("supplier").inputValue(), "Spareka");
  assert.equal(
    await input("supplier")
      .locator("option")
      .filter({ hasText: /spareka/i })
      .count(),
    1,
  );
  await choose("state", "Annulée");
  await save();
  await book();
  assert.deepEqual(balance(await data()), stats);
  await back();
  const legacy = schema.parse({
    id: "old",
    type: "Test migration",
    status: "Archivé",
    previous: "En réparation",
  });
  legacy.parts = [
    {
      name: "Filtre test",
      state: "Reçue",
      price: 550,
      ref: null,
      supplier: "Ancien magasin",
    },
  ];
  legacy.expenses = [
    { category: "Pièces détachées", amount: 550, forecast: false, date: null },
  ];
  await load(
    Buffer.from(
      JSON.stringify({ version: 1, format: "workshop", devices: [legacy] }),
    ),
  );
  await tab(0);
  await click("Pièces détachées");
  await open("Filtre test");
  assert.equal(await input("state").inputValue(), "Réceptionnée");
  await choose("state", "Commandée");
  await save();
  await book();
  const archive = (await data()).find((d) => d.id === "old");
  assert.equal(archive.parts[0].supplier, "Ancien magasin");
  assert.equal(archive.status, "Archivé");
  assert.equal(archive.expenses.length, 1);
  assert.deepEqual(errors, []);
  console.log(
    "Réception partielle, installation, prix, remboursement, stock, suppression, sauvegarde et relance hors ligne OK",
  );
} catch (e) {
  console.error((await loc("[role=alert]").allTextContents()).join(" "));
  throw e;
} finally {
  await ctx?.close();
  await rm(dir, { recursive: true, force: true });
}
