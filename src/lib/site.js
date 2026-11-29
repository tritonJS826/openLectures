export const LANGS = ["ru", "en", "sr"];
export const DEFAULT_LANG = "ru";
export const SITE = "https://openlectures.netlify.app";
export const TG = "https://t.me/NisLrktor";

// Google Analytics 4 measurement ID (gtag.js), loaded in BaseLayout.
export const GA_ID = "G-530MP49MQS";
// Google Search Console ownership token, rendered only on the default language.
export const SITE_VERIFICATION = "pf5xCPJNGuaX6KXcMd13fm-gsItBwLHK9rma9XsoFcU";

const LOCALES = { ru: "ru-RU", en: "en-US", sr: "sr-Latn-RS" };

export function t(data, lang) {
  return data[lang] || data[DEFAULT_LANG];
}

export function brandName(ui, city) {
  const base = ui.brand.name; // "Open Lectures"
  return city ? `${base} · ${city.name[ui.__lang || DEFAULT_LANG]}` : base;
}

export function cityBrandName(ui, city, lang) {
  return city ? `${ui.brand.name} · ${city.name[lang]}` : ui.brand.name;
}

/** "27 декабря 2026, воскресенье, 18:00" → { dateText, time } */
export function parseWhen(when) {
  const parts = String(when).split(", ");
  const time = parts.length > 1 ? parts[parts.length - 1] : "";
  const dateText = parts[0] || "";
  return { dateText, time };
}

export function dayMon(iso, lang) {
  const d = new Date(`${iso}T12:00:00Z`);
  const day = String(d.getUTCDate()).padStart(2, "0");
  let mon = new Intl.DateTimeFormat(LOCALES[lang] || LOCALES.ru, { month: "short" })
    .format(d)
    .replace(/\./g, "")
    .slice(0, 3);
  if (lang === "en") mon = mon.toUpperCase();
  return { day, mon };
}

export function lectureHref(lang, city, slug) {
  return `/${lang}/${city}/lectures/${slug}/`;
}

export function imageSrc(city, slug, file) {
  return `/lectures/${city}/${slug}/images/${file}`;
}

/**
 * Social preview (Open Graph) image. Messengers don't support AVIF, so
 * build-og.mjs renders a JPEG card per lecture from its cover.
 */
export const OG_DEFAULT = "/og/default.jpg";

export function ogImageSrc(city, slug) {
  return `/og/${city}/${slug}.jpg`;
}

export function materialsRepo(city, slug) {
  return `https://github.com/tritonJS826/openLectures/tree/main/public/lectures/${city}/${slug}`;
}

/** Sort by date ascending (upcoming) or descending (archive). */
export function byDate(entries, dir = "asc") {
  const mul = dir === "desc" ? -1 : 1;
  return [...entries].sort((a, b) => mul * a.data.date.localeCompare(b.data.date));
}
