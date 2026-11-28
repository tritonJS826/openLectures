/* ==========================================================================
   build-og.mjs — builds the Open Graph / social preview images.

   Messengers (Telegram, WhatsApp, …) and social networks do NOT support AVIF,
   so the AVIF covers can't be used for link previews. This script renders a
   JPEG card (1200×630) for every lecture from its AVIF cover, plus a branded
   fallback used by pages that have no cover.

     public/og/<city>/<slug>.jpg   ← one per lecture
     public/og/default.jpg         ← site-wide fallback

   Run from the repo root:
     node scripts/build-og.mjs        (or: npm run og)

   Astro runs it automatically before `astro build` via `npm run build`.
   The output is generated (see .gitignore) and no new URL routes are created.
   ========================================================================== */
import { readdir, readFile, mkdir, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

// sharp ships with Astro (image service). If it can't be loaded, skip OG
// generation rather than failing the whole build.
let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.warn("sharp is unavailable — skipping Open Graph images.");
  process.exit(0);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = path.join(ROOT, "src", "content", "lectures");
const LECTURES = path.join(ROOT, "public", "lectures");
const OUT = path.join(ROOT, "public", "og");

const WIDTH = 1200;
const HEIGHT = 630;
const QUALITY = 82;

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function listDir(dir, { files = false } = {}) {
  try {
    return (await readdir(dir, { withFileTypes: true })).filter((e) =>
      files ? e.isFile() : e.isDirectory(),
    );
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

/** Render the fallback card (brand colours, no cover art). */
async function buildDefault() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs>
    <radialGradient id="glow" cx="78%" cy="18%" r="75%">
      <stop offset="0%" stop-color="#ffb347" stop-opacity="0.22"/>
      <stop offset="60%" stop-color="#ffb347" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#06070d"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)"/>
  <circle cx="150" cy="150" r="26" fill="#ffb347"/>
  <text x="196" y="163" font-family="DejaVu Sans, Arial, Helvetica, sans-serif"
        font-size="34" font-weight="600" fill="#8b93a7">открытый лекторий · open lectures</text>
  <text x="150" y="360" font-family="DejaVu Sans, Arial, Helvetica, sans-serif"
        font-size="104" font-weight="700" fill="#f5f7fa">Open Lectures</text>
  <text x="150" y="440" font-family="DejaVu Sans, Arial, Helvetica, sans-serif"
        font-size="40" fill="#ffb347">Бесплатные лекции любому желающему</text>
  <text x="150" y="510" font-family="DejaVu Sans, Arial, Helvetica, sans-serif"
        font-size="34" fill="#8b93a7">Niš · Beograd · Novi Sad · Zlatibor</text>
</svg>`;

  await sharp(Buffer.from(svg))
    .resize(WIDTH, HEIGHT)
    .jpeg({ quality: QUALITY, mozjpeg: true })
    .toFile(path.join(OUT, "default.jpg"));
  console.log("default → public/og/default.jpg");
}

async function buildLecture(city, slug, cover) {
  const source = path.join(LECTURES, city, slug, "images", cover);
  if (!(await exists(source))) {
    console.warn(`skip ${city}/${slug}: missing images/${cover}`);
    return;
  }
  const outDir = path.join(OUT, city);
  await mkdir(outDir, { recursive: true });
  await sharp(source)
    .resize(WIDTH, HEIGHT, { fit: "cover", position: "attention" })
    .jpeg({ quality: QUALITY, mozjpeg: true })
    .toFile(path.join(outDir, `${slug}.jpg`));
  console.log(`${city}/${slug} → public/og/${city}/${slug}.jpg`);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await buildDefault();

  for (const cityDir of await listDir(CONTENT)) {
    const city = cityDir.name;
    for (const entry of await listDir(path.join(CONTENT, city), { files: true })) {
      if (!entry.name.endsWith(".json")) continue;
      const data = JSON.parse(await readFile(path.join(CONTENT, city, entry.name), "utf8"));
      if (!data.image || !data.slug) continue;
      await buildLecture(city, data.slug, data.image);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
