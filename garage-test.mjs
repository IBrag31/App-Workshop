import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
const profile = await mkdtemp(tmpdir() + "/workshop-");
const launch = () =>
  chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    viewport: { width: 390, height: 844 },
  });
let ctx = await launch(),
  p = await ctx.newPage();
const base = new URL(
  "/App-Workshop/",
  process.env.WORKSHOP_ORIGIN || "http://127.0.0.1:4173",
).href;
const errors = [];
async function start() {
  p.setDefaultTimeout(15000);
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("dialog", (d) => d.accept());
  await p.goto(base);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
}
const loc = (s) => p.locator(s),
  button = (name) => p.getByRole("button", { name, exact: true }).click(),
  tab = (i) => loc("nav button").nth(i).click(),
  field = (k, v) => loc(".sheet [name=" + k + "]").fill(v),
  first = () => loc(".records button").first().click(),
  close = () => button("Fermer");
async function backup() {
  await tab(4);
  await button("Sauvegardes");
}
async function file(data) {
  await loc(".upload input").setInputFiles(data);
  await loc("summary").first().waitFor();
}
try {
  await start();
  await loc(".badge").click();
  await button("Ouvrir mon atelier");
  await tab(1);
  await loc("header .primary").click();
  await field("type", "Four test");
  await field("brand", "Essai");
  await loc("[name=source]").selectOption("Don");
  await field("sourceDetail", "Test local");
  await loc("[name=condition]").selectOption("À restaurer");
  await loc("[name=status]").selectOption("En réparation");
  await button("Finances");
  await field("purchase", "12,34");
  await field("estimate", "40");
  await button("Ajouter une dépense");
  await field("amount", "3,66");
  await button("Réparation");
  await button("Ajouter une intervention");
  await field("description", "Essai technique");
  await button("Ajouter une pièce");
  await field("name", "Filtre");
  await field("price", "4,80");
  await button("Suggestions · Four test");
  await loc(".tick input").last().check();
  await button("Photos");
  await loc(".uploads input").last().setInputFiles("public/512.png");
  await loc(".slot img").first().waitFor();
  await button("Enregistrer");
  await loc(".records img").waitFor();
  await loc(".moreFilters summary").click();
  await loc(".moreFilters select").first().selectOption("BAO");
  assert.equal(await loc(".records button").count(), 0);
  await loc(".moreFilters select").first().selectOption("Don");
  await loc(".moreFilters select").last().selectOption("À restaurer");
  await loc(".records img").waitFor();
  await loc("input[type=search]").fill("introuvable");
  assert.equal(await loc(".records button").count(), 0);
  await loc("input[type=search]").fill("essai");
  await loc("[aria-label=Marque]").selectOption("Essai");
  await loc(".filters button").filter({ hasText: "En réparation" }).click();
  await first();
  await button("Modifier");
  assert.equal(await loc("[name=sourceDetail]").inputValue(), "Test local");
  await field("ref", "REF-TEST");
  await button("Enregistrer");
  await button("Retour");
  assert.equal(await loc("input[type=search]").inputValue(), "essai");
  assert.equal(await loc("[aria-label=Marque]").inputValue(), "Essai");
  await loc(".records").getByText("REF-TEST").waitFor();
  await first();
  await button("Actions de la fiche");
  await button("Archiver");
  await button("Actions de la fiche");
  await button("Restaurer");
  await button("Modifier");
  await button("Annuler");
  assert((await loc(".sheet").innerText()).includes("Archivé"));
  await button("Retour");
  await backup();
  const dl = p.waitForEvent("download");
  await button("Exporter en JSON");
  const path = await (await dl).path();
  await close();
  await tab(1);
  await first();
  await button("Modifier");
  await button("Photos");
  await loc(".slot img").first().click();
  await button("Supprimer la photo");
  await button("Enregistrer");
  await button("Retour");
  assert.equal(await loc(".records img").count(), 0);
  await first();
  await button("Actions de la fiche");
  await button("Supprimer l’appareil");
  await loc(".records p").waitFor();
  await backup();
  await file({
    name: "restore.json",
    mimeType: "application/json",
    buffer: await (await import("node:fs/promises")).readFile(path),
  });
  await button("Confirmer l’import");
  await loc(".records img").waitFor();
  await ctx.close();
  ctx = await launch();
  p = await ctx.newPage();
  await start();
  await tab(1);
  await loc(".records img").waitFor();
  assert.match(
    (await loc(".records").innerText()).replace(/\s/g, ""),
    /16,00€.*24,00€/s,
  );
  await tab(0);
  await button("Paramètres");
  await button("Afficher la démonstration");
  await tab(1);
  assert(!(await loc(".records").innerText()).includes("REF-TEST"));
  await loc(".badge").click();
  await button("Ouvrir mon atelier");
  await loc(".records img").waitFor();
  console.log("Garage, photos, modes et restauration OK");
  await backup();
  const csv = {
    name: "sample.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "id;type;status;purchase;sale;partsCost\nunitA;Exemple;Vendu;5;12;1,30\nunitB;Projet;Acquisition envisagée;20;;",
    ),
  };
  await loc(".paste textarea").fill(csv.buffer.toString());
  await button("Prévisualiser");
  await loc("summary").first().waitFor();
  await button("Confirmer l’import");
  await loc(".records button").nth(1).waitFor();
  await button("Archives");
  await loc(".records")
    .getByText(/Sans date/)
    .waitFor();
  await button("Garage actif");
  await backup();
  await file(csv);
  assert(await p.getByText("Confirmer l’import").isDisabled());
  await close();
  await tab(0);
  assert.equal((await loc("strong").innerText()).replace(/\s/g, ""), "0,00€");
  await button("Historique global");
  assert.equal((await loc("strong").innerText()).replace(/\s/g, ""), "5,70€");
  await backup();
  await loc(".upload input").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":99,"devices":[]}'),
  });
  await p.getByText(/Sauvegarde invalide/).waitFor();
  assert.equal(await loc("summary").count(), 0);
  console.log("CSV, doublons et sauvegarde invalide OK");
  await close();
  await tab(1);
  await loc(".records button").filter({ hasText: "REF-TEST" }).click();
  await button("En réparation");
  await button("Prêt à vendre");
  await button("Finances");
  await button("Enregistrer une vente");
  await field("sale", "50,20");
  await field("sold", "2026-03-10");
  await button("Enregistrer et clôturer la vente");
  await loc(".figures .gain").filter({ hasText: /34,20/ }).waitFor();
  await button("Retour");
  await p.reload();
  await tab(1);
  assert.equal(
    await loc(".records button").filter({ hasText: "REF-TEST" }).count(),
    0,
  );
  await button("Archives");
  const record = loc(".records button").filter({ hasText: "REF-TEST" });
  assert.match(
    (await record.innerText()).replace(/\s/g, ""),
    /Vendu.*16,00€.*\+34,20€/s,
  );
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(
    errors,
    await loc("dialog[open]")
      .first()
      .innerText({ timeout: 300 })
      .catch(() => ""),
  );
  throw e;
} finally {
  await ctx.close();
  await rm(profile, { recursive: true, force: true });
}
