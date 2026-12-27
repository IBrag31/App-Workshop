import sharp from "sharp";
for (const n of [180, 192, 512])
  await sharp("public/logo.svg", { density: 256 })
    .resize(n)
    .png()
    .toFile("public/" + n + ".png");
