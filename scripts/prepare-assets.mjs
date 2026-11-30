#!/usr/bin/env node
/**
 * Development-only asset preparation (never imported by the site; `sharp` is a devDependency).
 *
 *   npm run assets            prepare every entry in scripts/assets.manifest.mjs
 *   npm run assets -- --check only validate existing outputs against their size budgets
 *   npm run assets -- --manifest <file>   use another manifest (e.g. to try settings on copies)
 *
 * Per entry it can: remove a plain studio background (corner-sampled colour key), trim transparent
 * padding, add a white die-cut border that follows the silhouette, cap the size, and write optimised
 * WebP at one or more widths with consistent names. Source files are never modified: outputs must
 * live at a different path, and every run prints a size report so results can be checked visually
 * before a component is pointed at them.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const checkOnly = process.argv.includes("--check");
const manifestArg = process.argv.indexOf("--manifest");
const manifestPath = manifestArg > 0 ? path.resolve(process.argv[manifestArg + 1]) : path.join(root, "scripts/assets.manifest.mjs");
const { default: manifest } = await import(manifestPath);
const kb = (bytes) => `${Math.round(bytes / 1024)}KB`;

/**
 * Remove a plain studio backdrop: flood-fills from the image border through pixels close to the
 * (opaque) corner colour, so only background connected to the edges is removed. Light areas inside the
 * product (a white cup, a highlight) are never punched out. Edges get a soft 1-step falloff.
 */
async function keyBackground(input, tolerance) {
  const { data, info } = await input.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const at = (x, y) => (y * w + x) * 4;
  const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)].map((i) => [data[i], data[i + 1], data[i + 2], data[i + 3]]);
  if (corners.some((c) => c[3] < 250)) return sharp(data, { raw: info }); // already transparent: nothing to key
  const bg = [0, 1, 2].map((k) => corners.reduce((sum, c) => sum + c[k], 0) / corners.length);
  const dist = (i) => Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]);
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue;
    seen[p] = 1;
    const i = p * 4;
    const d = dist(i);
    if (d >= tolerance * 1.6) continue; // product: stop here
    data[i + 3] = d < tolerance ? 0 : Math.min(data[i + 3], Math.round((255 * (d - tolerance)) / (tolerance * 0.6)));
    if (d >= tolerance) continue; // soft edge pixel: keep it, don't spread past it
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - w);
    if (y < h - 1) stack.push(p + w);
  }
  return sharp(data, { raw: info });
}

/**
 * White die-cut border following the silhouette: the alpha mask grown by `width` px (blur, then a hard
 * threshold, as separate steps: sharp applies chained operations in its own fixed order), filled white
 * and placed under the original.
 */
async function dieCut(input, width) {
  const pad = width + 4;
  const padded = await input.extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const meta = await sharp(padded).metadata();
  const alpha = await sharp(padded).extractChannel("alpha").toColourspace("b-w").png().toBuffer();
  const blurred = await sharp(alpha).blur(Math.max(0.5, width / 2)).png().toBuffer();
  const grown = await sharp(blurred).threshold(10).blur(0.6).toColourspace("b-w").raw().toBuffer(); // hard edge, lightly anti-aliased
  const white = await sharp({ create: { width: meta.width, height: meta.height, channels: 3, background: "#ffffff" } })
    .joinChannel(grown, { raw: { width: meta.width, height: meta.height, channels: 1 } })
    .png()
    .toBuffer();
  return sharp(white).composite([{ input: padded }]);
}

let failures = 0;
const rows = [];
for (const entry of manifest) {
  const src = path.resolve(root, entry.src);
  const outBase = path.resolve(root, entry.out);
  const widths = entry.widths ?? [entry.maxWidth];
  const budget = (entry.budgetKB ?? 150) * 1024;
  const outputs = widths.map((w, i) => (i === widths.length - 1 && widths.length > 1 ? `${outBase}.webp` : widths.length > 1 ? `${outBase}-${w}.webp` : `${outBase}.webp`));
  if (outputs.some((o) => path.resolve(o) === path.resolve(src))) throw new Error(`Refusing to overwrite the source: ${entry.src}`);

  if (!checkOnly) {
    if (!fs.existsSync(src)) throw new Error(`Missing source: ${entry.src}`);
    let img = sharp(src).rotate();
    if (entry.keyBackground) img = await keyBackground(img, entry.keyBackground.tolerance ?? 28);
    if (entry.trim !== false) {
      // Trim transparent edges, then add back a small margin so shadows and outlines are never clipped.
      const trimmed = await img.png().toBuffer().then((b) => sharp(b).trim({ threshold: 1 }).png().toBuffer());
      const meta = await sharp(trimmed).metadata();
      const pad = Math.round(Math.max(meta.width, meta.height) * (entry.margin ?? 0.02));
      img = sharp(trimmed).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } });
    }
    if (entry.dieCut) img = await dieCut(sharp(await img.png().toBuffer()), entry.dieCut.width ?? 14);
    const master = await img.png().toBuffer();
    fs.mkdirSync(path.dirname(outBase), { recursive: true });
    for (const [i, w] of widths.entries()) {
      await sharp(master).resize({ width: w, withoutEnlargement: true }).webp({ quality: entry.quality ?? 82, alphaQuality: 90, effort: 6 }).toFile(outputs[i]);
    }
  }

  for (const out of outputs) {
    if (!fs.existsSync(out)) {
      failures++;
      rows.push([path.relative(root, out), "missing", "", ""]);
      continue;
    }
    const size = fs.statSync(out).size;
    const { width, height } = await sharp(out).metadata();
    const over = size > budget;
    if (over) failures++;
    rows.push([path.relative(root, out), `${width}×${height}`, kb(size), over ? `OVER budget ${kb(budget)}` : `ok (≤${kb(budget)})`]);
  }
  if (!checkOnly && fs.existsSync(src)) rows.push([`  ↳ from ${entry.src}`, "", kb(fs.statSync(src).size), ""]);
}

const widthCol = Math.max(...rows.map((r) => r[0].length));
for (const r of rows) console.log(`${r[0].padEnd(widthCol)}  ${r[1].padEnd(10)} ${r[2].padStart(6)}  ${r[3]}`);
if (failures) {
  console.error(`\n${failures} output(s) missing or over budget.`);
  process.exitCode = 1;
}
