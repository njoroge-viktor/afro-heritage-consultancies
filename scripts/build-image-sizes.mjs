// Makes smaller copies of the client's photos so phones and small layouts don't download
// the full-size files. For every photo in public/images/site/images-manifest.json it writes
// <name>-480w.webp, -800w.webp and -1200w.webp (only widths smaller than the original)
// next to the original. The originals are never changed and are still served to large
// screens; the copies are only resized (same framing, so the watermark stays in place).
//
// Run after adding or replacing a photo:  npm run images
// Existing copies newer than their original are skipped; pass --force to redo them all.
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Keep in step with SIZES in src/lib/media.js.
export const SIZES = [480, 800, 1200];

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = `${root}public/images/site/`;
const force = process.argv.includes("--force");
const manifest = JSON.parse(readFileSync(`${dir}images-manifest.json`, "utf8"));

let made = 0;
let skipped = 0;
for (const photo of manifest.filter((m) => m.fallback && m.file.endsWith(".webp"))) {
  const src = dir + photo.file;
  for (const w of SIZES.filter((size) => size < photo.width)) {
    const out = src.replace(/\.webp$/, `-${w}w.webp`);
    if (!force && existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs) {
      skipped++;
      continue;
    }
    await sharp(src).resize({ width: w }).webp({ quality: 80, effort: 6 }).toFile(out);
    made++;
  }
}
console.log(`Made ${made} resized copies (${skipped} already up to date).`);
