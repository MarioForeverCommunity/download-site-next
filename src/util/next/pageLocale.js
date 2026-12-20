// Which locale a redesigned page can actually present.
//
// Two things decide it: the visitor's choice (util/i18n) and the page's own
// capability. Some catalogs are single-language by design — the MW level catalog
// and the assets catalog are Chinese-only, the engines index is English-only
// (config.js `show_zh` / `show_en`) — so on those pages the interface follows the
// language the content is written in, and the language menu only offers the
// locales that language has.
import { navTop } from "../../config.js";
import { getLabMergedLevels } from "../Lab.js";
import {
  dataLangOf,
  getLocale,
  localeInfo,
  localizedField,
  normalizeLocale,
} from "../../i18n/index.js";

export function nextNavEntry(entry) {
  if (entry?.mergedLevelsLabels && getLabMergedLevels().value) {
    return { ...entry, ...entry.mergedLevelsLabels };
  }
  return entry;
}

/** The config.js entry that describes a page, or null. */
export function entryForPage(pageId) {
  return nextNavEntry(navTop.find((item) => item.id === pageId) || null);
}

/**
 * Content languages a page can present, derived from the same `show_zh` /
 * `show_en` flags the navigation uses.
 *
 * @returns {string[]} e.g. `["zh", "en"]`, `["zh"]`, `["en"]`
 */
function pageLanguages(entry) {
  if (!entry) return ["zh", "en"];
  const languages = [];
  if (entry.show_zh !== false) languages.push("zh");
  if (entry.show_en !== false) languages.push("en");
  return languages.length ? languages : ["zh", "en"];
}

/**
 * The locale a page should render in for a given visitor choice.
 *
 * A page that cannot present the requested content language falls back to the
 * default locale of the language it does have, so a Japanese visitor on the
 * Chinese-only MW catalog gets Chinese content with a Chinese interface rather
 * than an English interface wrapped around Chinese records.
 */
export function localeForEntry(code, entry) {
  const info = localeInfo(code);
  const languages = pageLanguages(entry);
  if (languages.includes(info.data)) return info.code;
  return languages.includes("zh") ? "zh-Hans" : "en";
}

/** Resolved locale for a page id. */
export function pageLocale(pageId, code = getLocale()) {
  return localeForEntry(code, entryForPage(pageId));
}

/**
 * Resolve the locale a page should render from the locales it actually has.
 *
 * `pageLocale()` uses config.js's broad `show_zh` / `show_en` flags; this one uses
 * the page's real documents (or, for a page whose UI is fully translated, its
 * registered locale list). That way adding e.g. `mw-zh-hant.md` is enough for a
 * Traditional Chinese visitor to see it — no page or shell logic changes.
 *
 * @param {string} code - visitor's locale
 * @param {string[]} codes - canonical locales the page can present
 * @returns {string} a canonical locale code present in `codes` (or the request)
 */
export function localeForLocales(code, codes) {
  const list = (codes || []).filter(Boolean);
  if (list.length === 0) return normalizeLocale(code) || "zh-Hans";
  const wanted = normalizeLocale(code) || "zh-Hans";
  if (list.includes(wanted)) return wanted;

  // Same written language, preferring that language's default locale.
  const language = dataLangOf(wanted);
  const preferred = language === "zh" ? "zh-Hans" : "en";
  if (list.includes(preferred) && dataLangOf(preferred) === language) return preferred;
  // A Traditional Chinese visitor falls back to the Simplified write-up when a
  // page has no Traditional one. The reverse is deliberately not done: a
  // Simplified Chinese visitor on an English-content page (the engines and
  // Level Editors indexes) is better served by English than by silently
  // switching their interface to Traditional Chinese.
  if (wanted !== "zh-Hans") {
    const sameLanguage = list.find((item) => dataLangOf(item) === language);
    if (sameLanguage) return sameLanguage;
  }

  // Nothing in that language: fall back to the site's two base languages.
  if (list.includes("zh-Hans")) return "zh-Hans";
  if (list.includes("en")) return "en";
  return list[0];
}

// Navigation labels are interface text, not YAML data. Keep these separate from
// the English data-field chain used by Japanese and Korean records.
const NAV_LABELS = {
  ja: {
    index: ["Mario Forever原作", "Mario Foreverオリジナル版とリメイクのダウンロード"],
    "mf-games": ["Mario Foreverファンゲーム", "Mario Foreverファンゲームカタログ"],
    engines: ["Mario Foreverエンジン", "Mario Foreverエンジンのダウンロード"],
    "mario-worker": ["レベルエディター", "Mario Foreverレベルエディターのダウンロード"],
    "mw-levels": ["Mario Worker作品", "Mario Worker 1.1・Super Mario Worker Project作品カタログ"],
    "mwr-levels": ["Mario Worker Remake作品", "Mario Worker Remake作品カタログ"],
    assets: ["制作素材", "Mario Forever制作素材カタログ"],
    softendo: ["Softendoゲーム", "Softendo（Buziol Games）ゲームカタログ"],
  },
  ko: {
    index: ["Mario Forever 원작", "Mario Forever 오리지널 및 리메이크 다운로드"],
    "mf-games": ["Mario Forever 팬 게임", "Mario Forever 팬 게임 카탈로그"],
    engines: ["Mario Forever 엔진", "Mario Forever 엔진 다운로드"],
    "mario-worker": ["레벨 에디터", "Mario Forever 레벨 에디터 다운로드"],
    "mw-levels": ["Mario Worker 레벨", "Mario Worker 1.1 및 Super Mario Worker Project 레벨 카탈로그"],
    "mwr-levels": ["Mario Worker Remake 레벨", "Mario Worker Remake 레벨 카탈로그"],
    assets: ["제작 자료", "Mario Forever 제작 자료 카탈로그"],
    softendo: ["Softendo 게임", "Softendo(Buziol Games) 게임 카탈로그"],
  },
};

export function localizedNavLabel(entry, key, code) {
  const locale = normalizeLocale(code);
  if (entry?.id === "mw-levels" && getLabMergedLevels().value) {
    if (locale === "ja") return key === "option" ? "Mario Worker作品" : "Mario Worker作品カタログ";
    if (locale === "ko") return key === "option" ? "Mario Worker 레벨" : "Mario Worker 레벨 카탈로그";
  }
  const labels = NAV_LABELS[locale]?.[entry?.id];
  return labels ? labels[key === "option" ? 0 : 1] : "";
}

/** Page title in a locale, via the entry's `title` / `title_alt` fields. */
export function pageTitleFor(entry, code) {
  if (!entry) return "";
  return localizedNavLabel(entry, "title", code) || localizedField(entry, "title", code) || entry.title || "";
}

/** Convert a page's eager Markdown glob to a map keyed by canonical locale. */
export function discoverDocs(modules) {
  const docs = {};
  for (const [path, component] of Object.entries(modules || {})) {
    const match = /\/markdown\/([^/]+)\/[^/]+\.md$/.exec(path);
    if (!match) continue;
    const code = normalizeLocale(match[1]);
    if (code) docs[code] = component;
  }
  return docs;
}

/**
 * Pick the markdown write-up matching a locale's content language.
 *
 * @param {string} code - locale code
 * @param {object} docs - `{ zh, en }` compiled markdown components
 */
export function pickDoc(code, docs) {
  const info = localeInfo(code);
  // A page may ship a document written specifically for one locale — the home
  // page has markdown/zh-hant/mf-index.md and markdown/pl/mf-index.md alongside the shared zh/en pair. Pages
  // with only two documents keep working via the content-language fallback.
  // The keys are canonical (`zh-Hans`, not `zh`), so the written-language
  // fallback is spelled out rather than looked up by `info.data`.
  if (docs[info.code]) return docs[info.code];
  if (info.data === "en") return docs.en || null;
  return docs["zh-Hans"] || null;
}

export function isEntryVisible(item, { contentLang, traditionalUi }) {
  if (!item) return false;
  if (item.show_new === false) return false;
  if (item.show_zh_hant === false && traditionalUi) return false;
  if (item.show_zh === false && contentLang === "zh") return false;
  if (item.show_en === false && contentLang !== "zh") return false;
  return true;
}
