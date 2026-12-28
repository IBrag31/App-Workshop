import { chromium } from "playwright-core";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const dir = await mkdtemp(tmpdir() + "/workshop-vision-");
const url = new URL(
  "/App-Workshop/",
  process.env.WORKSHOP_ORIGIN || "http://127.0.0.1:4173",
).href;
const launch = () =>
  chromium.launchPersistentContext(dir, {
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    viewport: { width: 390, height: 844 },
    args: ["--use-fake-device-for-media-stream"],
  });
let ctx = await launch(),
  p;
const errors = [],
  requests = [];
const loc = (s) => p.locator(s),
  click = (name) => p.getByRole("button", { name, exact: true }).click(),
  shot = (name) =>
    process.env.SHOTS
      ? p.screenshot({
          path: process.env.SHOTS + "/" + name + ".png",
          fullPage: true,
          style:
            "nav{position:absolute!important;top:auto!important;bottom:0!important} body{position:relative!important}",
        })
      : Promise.resolve();
async function start(offline = false) {
  p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.error(m.text());
    }
  });
  p.on("dialog", (d) => d.accept());
  ctx.on("request", (r) => {
    if (r.url().startsWith("http")) requests.push([r.method(), r.url()]);
  });
  if (offline) await ctx.setOffline(true);
  await p.goto(url);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
}
const samples = [
  ["Siemens", "WM12E181FF/10", "Modell"],
  ["Bosch", "WTH85290FF/04", "Modèle"],
  ["Samsung", "TEST-A47.2", "Model"],
  ["LG", "TEST-K82/15", "Model"],
  ["Electrolux", "TEST-F37.3", "Modèle"],
  ["Whirlpool", "TEST-W24/05", "Modèle"],
  ["Hisense", "TEST-H93.7", "Model"],
  ["Miele", "TEST-M56/02", "Modell"],
];
async function plate(sample, mode = "net") {
  const src = await p.evaluate(
    ({ sample: [brand, code, label], mode }) => {
      const c = document.createElement("canvas");
      c.width = 1250;
      c.height = 520;
      const g = c.getContext("2d");
      g.fillStyle = "#eeeeee";
      g.fillRect(0, 0, c.width, c.height);
      if (mode === "flou") g.filter = "blur(4px)";
      if (mode === "incliné") {
        g.translate(625, 260);
        g.rotate(0.10472);
        g.translate(-625, -260);
      }
      g.fillStyle = "#111111";
      g.font = "bold 62px Arial";
      g.fillText(brand + "   /   TEST", 85, 112);
      g.font = mode === "petit" ? "17px Arial" : "56px Arial";
      g.fillText(label + " : " + code, 85, 220);
      g.fillText("220-240 V    50 Hz    2.4 kW", 85, 325);
      g.font = "40px Arial";
      g.fillText("Plaque de test  /  Testgerät  /  Sample", 85, 420);
      if (mode === "reflet") {
        const l = g.createLinearGradient(380, 0, 700, 0);
        l.addColorStop(0, "#ffffff00");
        l.addColorStop(0.52, "#fffffffc");
        l.addColorStop(1, "#ffffff00");
        g.fillStyle = l;
        g.fillRect(0, 0, c.width, c.height);
      }
      if (mode === "ombre") {
        const shade = g.createLinearGradient(0, 0, 850, 0);
        shade.addColorStop(0, "#000000f5");
        shade.addColorStop(1, "#00000000");
        g.fillStyle = shade;
        g.fillRect(0, 0, c.width, c.height);
      }
      return c.toDataURL();
    },
    { sample, mode },
  );
  await loc(".camera input")
    .first()
    .setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: Buffer.from(src.split(",")[1], "base64"),
    });
  await loc("canvas").waitFor();
}
async function run(sample, mode, language) {
  await plate(sample, mode);
  if (language) await loc(".vision select").selectOption(language);
  if (!process.env.BENCH) {
    const handle = await loc(".selection i").first().boundingBox();
    const other = await loc(".selection i").nth(1).getAttribute("style");
    await p.mouse.move(handle.x + 22, handle.y + 22);
    await p.mouse.down();
    await p.mouse.move(handle.x + 28, handle.y + 24);
    await p.mouse.up();
    assert.equal(other, await loc(".selection i").nth(1).getAttribute("style"));
    assert((await loc(".selection i").first().boundingBox()).x > handle.x + 3);
    await shot("cadrage");
    await click("Voir le cadrage");
    await p.waitForTimeout(100);
  }
  const t = Date.now();
  await click("Valider et analyser");
  await loc(".reading,.vision [role=alert]")
    .first()
    .waitFor({ timeout: 95000 });
  if (await loc(".vision [role=alert]").count())
    throw Error(await loc(".vision [role=alert]").innerText());
  async function measure(kind) {
    const raw = await loc(".reading textarea").inputValue();
    const exact = raw.includes(sample[1]);
    let row = Array(raw.length + 1).fill(0);
    for (const ch of sample[1]) {
      const next = [row[0] + 1];
      for (let j = 1; j <= raw.length; j++)
        next.push(
          Math.min(
            row[j] + 1,
            next[j - 1] + 1,
            row[j - 1] + Number(raw[j - 1] !== ch),
          ),
        );
      row = next;
    }
    console.log("distance", Math.min(...row), sample[1].length);
    console.log(
      sample[0],
      kind,
      mode,
      exact,
      Date.now() - t,
      await loc(".reading b").first().innerText(),
      raw.split("\n").slice(0, 2).join(" | "),
    );
    return exact;
  }
  const exact = await measure("standard");
  if (process.env.DEEP) {
    await click("Améliorer la lecture");
    await p.getByText(/^Passes OCR · [3-9]/).waitFor({ timeout: 95000 });
    console.log("Supplément", await loc(".reading .line small").innerText());
    await measure("approfondie");
  }
  return exact;
}
try {
  await start();
  await loc(".badge").click();
  await click("Ouvrir mon atelier");
  await loc("nav button").nth(2).click();
  await p.getByText("Non installé", { exact: true }).waitFor();
  assert(!requests.some((r) => r[1].includes("/vision/v7-1/")));
  await click("Installer le moteur");
  await loc('.engine span:text-is("Prêt"),.vision [role=alert]')
    .first()
    .waitFor({ timeout: 90000 });
  assert.equal(await loc(".engine span").innerText(), "Prêt");
  await shot("scanner");
  console.log(
    "install",
    requests.filter((r) => r[1].includes("/vision/")).length,
  );
  await ctx.close();
  ctx = await launch();
  await start(true);
  await loc("nav button").nth(2).click();
  await p.getByText("Prêt", { exact: true }).waitFor();
  const cases = process.env.BENCH
    ? [
        ...samples.map((s) => [s, "net"]),
        ...["flou", "incliné", "reflet"].map((m) => [samples[0], m]),
        ...["petit", "ombre", "flou", "incliné"].map((m) => [samples[1], m]),
      ]
    : [[samples[0], "net"]];
  if (process.env.BENCH) {
    for (const args of process.env.DEEP
      ? cases.filter(([sample]) => sample === samples[1])
      : cases) {
      await run(...args);
      await click("Reprendre une photo");
    }
  } else {
    const session = await ctx.newCDPSession(p);
    await session.send("Browser.setPermission", {
      permission: { name: "camera" },
      setting: "denied",
      origin: new URL(url).origin,
    });
    await click("Activer la caméra");
    await p.getByText(/Accès refusé/).waitFor();
    await ctx.grantPermissions(["camera"], { origin: new URL(url).origin });
    await click("Activer la caméra");
    await p.waitForFunction(
      () => document.querySelector("video")?.videoWidth > 0,
    );
    await loc(".immersive").waitFor();
    for (const [width, height] of [
      [320, 568],
      [844, 390],
      [768, 1024],
      [1280, 720],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      const b = await loc(".shutter").boundingBox();
      assert(
        Math.abs(b.x + b.width / 2 - width / 2) < 1 &&
          b.y > 0 &&
          b.y + b.height <= height,
      );
      assert(!(await loc("nav").isVisible()));
    }
    if (process.env.SHOTS)
      await p.screenshot({ path: process.env.SHOTS + "/capture.png" });
    const expected = await p.evaluate(() => {
      const v = document.querySelector("video"),
        r = document.querySelector(".guide").getBoundingClientRect();
      window.testTrack = v.srcObject.getVideoTracks()[0];
      const scale = Math.max(
        innerWidth / v.videoWidth,
        innerHeight / v.videoHeight,
      );
      return [r.left, r.top, r.right, r.bottom].map(
        (n, i) =>
          50 +
          (100 * (n - (i % 2 ? innerHeight : innerWidth) / 2)) /
            scale /
            (i % 2 ? v.videoHeight : v.videoWidth),
      );
    });
    await click("Capturer");
    await loc("canvas").waitFor();
    assert.equal(await p.evaluate(() => window.testTrack.readyState), "ended");
    const points = () =>
      loc(".selection i").evaluateAll((nodes) =>
        nodes.flatMap((n) => [
          parseFloat(n.style.left),
          parseFloat(n.style.top),
        ]),
      );
    const got = await points();
    [...got.slice(0, 2), ...got.slice(4, 6)].forEach((v, i) =>
      assert(Math.abs(v - expected[i]) < 0.001),
    );
    await click("Rotation droite");
    await loc("input[type=range]").first().press("ArrowRight");
    await click("Voir le cadrage");
    await click("Valider et analyser");
    await click("Annuler");
    await click("Reprendre une photo");
    await plate(samples[1], "incliné");
    await p.getByText("Réglages avancés").click();
    await click("Redresser automatiquement");
    const correction = Number(
      await loc(".vision details input[type=range]").first().inputValue(),
    );
    console.log("Correction sur +6°", correction);
    assert(Math.abs(correction + 6) <= 1);
    await click("Réinitialiser le cadrage");
    assert.equal(
      await loc(".vision details input[type=range]").first().inputValue(),
      "0",
    );
    await click("Reprendre une photo");
    assert(await run(samples[0], "net"));
    await shot("resultat");
    await click("Agrandir la photographie");
    await click("Zoom ×2");
    await click("Fermer");
    await loc(".reading textarea").fill("Correction test");
    const begin = Date.now();
    await click("Améliorer la lecture");
    await p.getByText(/^Passes OCR · [4-9]/).waitFor({ timeout: 95000 });
    console.log(
      "approfondie",
      Date.now() - begin,
      await loc(".reading b").first().innerText(),
    );
    assert.equal(
      await loc(".reading textarea").inputValue(),
      "Correction test",
    );
    await p
      .getByText(/^Passes OCR/)
      .first()
      .click();
    await shot("passes");
    await loc(".reading textarea").fill("Correction test");
    await click("Créer un dossier");
    await loc(".sheet [name=type]").fill("Four test");
    await loc(".sheet [name=ref]").fill("REF-TEST");
    await click("Enregistrer");
    const first = () => loc(".records button").first().click();
    await first();
    await click("Scanner la plaque");
    await click("Analyser la plaque 1");
    await click("Valider et analyser");
    await loc(".reading .primary").click();
    await click("Enregistrer");
    await click("Retour");
    await loc(".records img").waitFor();
    await p.reload();
    await loc("nav button").nth(1).click();
    await first();
    assert.equal(await loc(".scans > details").count(), 2);
    assert((await loc(".scans").textContent()).includes("Correction test"));
    await click("Retour");
    const backup = async () => {
      await loc("nav button").nth(4).click();
      await click("Sauvegardes");
    };
    await backup();
    const dl = p.waitForEvent("download");
    await click("Exporter en JSON");
    const buffer = await (
      await import("node:fs/promises")
    ).readFile(await (await dl).path());
    const record = JSON.parse(buffer.toString()).devices[0];
    assert.equal(record.ref, "REF-TEST");
    assert.equal(record.pictures.length, 1);
    const scan = record.pictures[0].scans[0];
    assert.equal(scan.transform.points.length, 4);
    assert(scan.passes.length >= 4);
    console.log(scan.passes.map((v) => [v.label, v.ms, v.line ? v.text : ""]));
    assert(scan.lines[0].characters.length);
    assert.equal(scan.deviceId, record.id);
    await click("Fermer");
    await loc("nav button").nth(1).click();
    await first();
    await click("Actions de la fiche");
    await click("Supprimer l’appareil");
    await loc(".records p").waitFor();
    await backup();
    await loc(".upload input").setInputFiles({
      name: "restore.json",
      mimeType: "application/json",
      buffer,
    });
    await click("Confirmer l’import");
    await first();
    assert.equal(await loc(".scans > details").count(), 2);
    await click("Retour");
    await p.evaluate(() => caches.delete("workshop-vision-v7-1"));
    await loc("nav button").nth(2).click();
    await p.getByText("Non installé", { exact: true }).waitFor();
    console.log("Garage, restauration et éviction OK");
  }
  assert.deepEqual(errors, []);
  assert(
    !requests.some(
      ([method, address]) => method !== "GET" || !address.startsWith(url),
    ),
  );
} catch (e) {
  console.error((await loc("body").innerText()).slice(-400));
  throw e;
} finally {
  await ctx.close();
  await rm(dir, { recursive: true, force: true });
}
