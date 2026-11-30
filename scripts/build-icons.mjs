/* ==========================================================================
   build-icons.mjs — builds the PWA / app icons from the brand mark.

   The mark matches the inline favicon in BaseLayout.astro: a dark rounded
   square with an amber dot. It is rendered once as SVG, then rasterised into
   the PNG sizes a web app manifest needs.

     public/icon.svg               ← source mark (any purpose)
     public/icon-192.png           ← manifest icon (any)
     public/icon-512.png           ← manifest icon (any)
     public/icon-maskable-512.png  ← manifest icon (maskable, full-bleed)
     public/icon-180.png           ← apple-touch-icon (full-bleed)

   Run from the repo root:
     node scripts/build-icons.mjs     (or: npm run icons)

   Astro runs it automatically before `astro build` via `npm run build`.
   The PNGs are committed, so this is deterministic and idempotent.
   ========================================================================== */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

// sharp ships with Astro (image service). If it can't be loaded, skip icon
// generation rather than failing the whole build.
let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.warn("sharp is unavailable — skipping app icons.");
  process.exit(0);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public");

// Brand colours (keep in sync with BaseLayout.astro favicon + --accent).
const BG = "#06070d";
const ACCENT = "#ffb347";

/** Rounded app mark — mirrors the favicon (32px grid scaled to 512). */
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="128" fill="${BG}"/>
  <circle cx="256" cy="256" r="104" fill="${ACCENT}"/>
</svg>`;

/** Full-bleed mark for maskable / apple-touch icons (OS applies its own mask). */
const MASK = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${BG}"/>
  <circle cx="256" cy="256" r="104" fill="${ACCENT}"/>
</svg>`;

async function png(svg, size, file) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(OUT, file));
  console.log(`${file} (${size}×${size})`);
}

async function main() {
  await writeFile(path.join(OUT, "icon.svg"), MARK + "\n");
  console.log("icon.svg");
  await png(MARK, 192, "icon-192.png");
  await png(MARK, 512, "icon-512.png");
  await png(MASK, 512, "icon-maskable-512.png");
  await png(MASK, 180, "icon-180.png");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
