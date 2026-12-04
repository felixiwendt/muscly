// Erzeugt die PNG-Icons in public/icons aus scripts/icon.svg.
// Aufruf: node scripts/generate-icons.mjs
import sharp from "sharp";
import { mkdir, readFile } from "node:fs/promises";

const svg = await readFile(new URL("./icon.svg", import.meta.url));
const out = new URL("../public/icons/", import.meta.url);
await mkdir(out, { recursive: true });

// "any"-Icons: volle Fläche. "maskable": Motiv auf 80 % verkleinert (Safe Zone).
const targets = [
  ["icon-192.png", 192, 1],
  ["icon-512.png", 512, 1],
  ["maskable-512.png", 512, 0.8],
  ["apple-touch-icon.png", 180, 1],
  ["favicon-32.png", 32, 1],
];

for (const [name, size, scale] of targets) {
  const inner = Math.round(size * scale);
  const pad = Math.round((size - inner) / 2);
  await sharp(svg)
    .resize(inner, inner)
    .extend({ top: pad, bottom: size - inner - pad, left: pad, right: size - inner - pad, background: "#0b0d0c" })
    .png()
    .toFile(new URL(name, out).pathname);
  console.log("✓", name);
}
