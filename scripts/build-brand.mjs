// Regenerates custom_components/will_it_rain/brand/*.png from logo.svg.
//
// Usage (from the repository root):
//   npm install --no-save sharp
//   node scripts/build-brand.mjs
//
// The logo variants contain the text "Will It Rain?" set in "Noto Sans" Bold
// (falls back to DejaVu Sans). Install the font first, otherwise the text
// will look different.
//
// Output follows https://contributors.home-assistant.io/core/integrations/brands/
//   icon.png / icon@2x.png                 256x256 / 512x512
//   logo.png / logo@2x.png                 landscape, short side 256 / 512
//   dark_logo.png / dark_logo@2x.png       same, light text for dark themes

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "custom_components", "will_it_rain", "brand");
fs.mkdirSync(outDir, { recursive: true });

const iconSvg = fs.readFileSync(path.join(root, "logo.svg"), "utf8");
const inner = iconSvg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");

const logoSvg = (textColor) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="840" height="256" viewBox="0 0 840 256">
${inner}
<text x="236" y="154" font-family="Noto Sans, DejaVu Sans, sans-serif" font-weight="700" font-size="84" fill="${textColor}">Will It Rain?</text>
</svg>`;

// PNG options: lossless, max compression, interlaced (HA brands guidelines)
const png = { compressionLevel: 9, progressive: true };

async function icon(name, size) {
  await sharp(Buffer.from(iconSvg), { density: (72 * size) / 256 })
    .resize(size, size)
    .png(png)
    .toFile(path.join(outDir, name));
}

async function logo(name, color, height) {
  // Render large, trim the empty edges, then scale to the exact short side.
  const rendered = await sharp(Buffer.from(logoSvg(color)), { density: 72 * (height / 128) })
    .png()
    .toBuffer();
  await sharp(rendered).trim().resize({ height }).png(png).toFile(path.join(outDir, name));
}

await icon("icon.png", 256);
await icon("icon@2x.png", 512);
await logo("logo.png", "#1F2D3D", 256);
await logo("logo@2x.png", "#1F2D3D", 512);
await logo("dark_logo.png", "#F1F5F9", 256);
await logo("dark_logo@2x.png", "#F1F5F9", 512);

for (const file of fs.readdirSync(outDir).sort()) {
  const meta = await sharp(path.join(outDir, file)).metadata();
  console.log(`${file}: ${meta.width}x${meta.height}, interlaced=${meta.isProgressive}`);
}
