import { getName, getAuthorList, getDownloadEntries, toResourceDirectUrl, getVideoDesc, getMwLevelFileUrl, getMwLevelFileUrlEn, getMwCupLevelFileUrl, getMwrLevelFileUrl, processFileNamesWithVolumes, matchSourceEntry } from "../GameUtil.js";
import { getMfEngine, getMfSoftware, detectPlatform, isMobilePlatform, getMfLanguageLabel, normalizeMfLanguageInfo } from "../Misc.js";
import { getAssetResourceURLs } from "../AssetUtil.js";
import { normalizeSmwpVersions, smwpRuntimesOf } from "../SmwpCatalog.js";
import { getSoftendoGameName, getSoftendoYearRange, getSoftendoYears, getTypeLabel, getFullTypeLabel, getLanguageLabel, isKliktopiaRepackage } from "../SoftendoUtil.js";
import { isSoftendoWorkerGame, unwrapInvalidUrl } from "../DownloadRules.js";
import { resolveTag } from "../TagUtil.js";
import { getAssetImagesSync, getGameImageSync, getLogoImageSync, getShowcaseImagesSync } from "../ImageUtil.js";
import { getUseDirectLink } from "../GlobalSettingsUtil.js";
import { formatIsoDate, toDate } from "../DateUtil.js";
export { formatIsoDate };
import { downloadName, sourceName } from "../../config.js";
import { dataLangOf, localizedField, localizeText, prefersAltLinks, tFor } from "../../i18n/index.js";

// ── locale handling ──────────────────────────────────────────
// The builders take an interface locale (`zh-Hans`, `zh-Hant`, `en`, `pl`, …).
// Two different things are derived from it:
//
//  - `contentLangOf()` — the language the YAML data and the File Hub paths are
//    written in. Every legacy helper (GameUtil / AssetUtil / SoftendoUtil) speaks
//    that smaller `zh` / `en` vocabulary, so it is what they receive.
//  - `tr()` — the interface strings (download-button labels, service names),
//    which come from the i18n catalogues and therefore follow the visitor's
//    language, Traditional Chinese included.
//
// Link variants follow `prefersAltLinks()`: Chinese (Simplified *and*
// Traditional, which read the same data) leads with the primary link, every
// other locale — English, Polish, future ones — with the alternate link.
function contentLangOf(locale) {
  return dataLangOf(locale);
}

// Kept as the inverse of `prefersAltLinks()` so the two can never disagree.
function isContentZh(locale) {
  return !prefersAltLinks(locale);
}

function tr(locale, key, params) {
  return tFor(locale, key, params);
}

// Search indexes keep their original values (so selection, deep links and
// identity never change) and additionally carry a Traditional Chinese variant.
// `localizeText()` is a no-op for every locale without opencc, so other
// languages neither pay for nor see this.
function searchValues(values, locale) {
  const result = values.filter((value) => typeof value === "string" && value);
  for (const value of result.slice()) {
    const converted = localizeText(value, locale);
    if (converted && converted !== value && !result.includes(converted)) result.push(converted);
  }
  return result;
}

// Tags are data (`Single Level`, `Horror`, …) with labels and descriptions kept
// together in tagMetadata. Unknown tags fall back to their raw value, so a new
// YAML tag never renders as a message key.
function tagLabel(tag, locale) {
  return resolveTag(tag, locale).label;
}

// MW 杯的路径标签（届次 / 比赛阶段 / 轮次）映射到 `mwcupTag.*` 词条；
// 选手码、年份等无语义值只做繁体转换，不做外文翻译。
const MWCUP_TAG_KEYS = {
  "第一届": "edition_1",
  "第二届": "edition_2",
  "第三届": "edition_3",
  "第四届": "edition_4",
  "第五届": "edition_5",
  "第六届": "edition_6",
  "第七届": "edition_7",
  "第八届": "edition_8",
  "第九届": "edition_9",
  "第十届": "edition_10",
  "第十一届": "edition_11",
  "第十二届": "edition_12",
  "第十三届": "edition_13",
  "第十四届": "edition_14",
  "第十五届": "edition_15",
  "热身赛": "stage_warmup",
  "资格赛": "stage_qualification",
  "小组资格赛": "stage_group_qualification",
  "预赛": "stage_preliminary",
  "预选赛": "stage_qualifying",
  "初赛": "stage_first",
  "小组赛": "stage_group",
  "四分之一决赛": "stage_quarter",
  "复赛": "stage_second",
  "半决赛": "stage_semi",
  "正赛": "stage_main",
  "决赛": "stage_final",
  "第一轮": "round_1",
  "第二轮": "round_2",
  "第三轮": "round_3",
  "第四轮": "round_4",
  "第一题": "topic_1",
  "第二题": "topic_2",
  "第三题": "topic_3",
  "第四题": "topic_4",
};

function mwCupTagLabel(tag, locale) {
  const key = MWCUP_TAG_KEYS[tag];
  if (key) {
    const label = tr(locale, `mwcupTag.${key}`);
    if (label !== `mwcupTag.${key}`) return label;
  }
  return localizeText(String(tag), locale);
}

// ── shared helpers ────────────────────────────────────────────
const SOFTWARE_KEYS = ["mmf", "godot", "gamemaker", "flash", "klik", "other"];
export const ASSET_TYPE_KEYS = ["engine", "editor", "addon", "effect", "sprite", "tool", "mwtool"];

/**
 * Display name of a "made with" software slug (`mmf`, `godot`, …).
 *
 * @param {string|string[]} software
 * @param {string} locale - interface locale
 */
export function softwareLabel(software, locale) {
  if (!software) return "";
  return [software].flat().filter(Boolean).map((value) => (
    SOFTWARE_KEYS.includes(value)
      ? tr(locale, `software.${value}`)
      : String(value)
  )).join(" / ");
}

/**
 * Softendo titles predate the Clickteam Fusion rename, so that catalog keeps the
 * older "Multimedia Fusion" name while MF fangames show "Clickteam Fusion".
 *
 * @param {string} software
 * @param {string} locale - interface locale
 */
export function softendoSoftwareLabel(software, locale) {
  if (software === "mmf") return tr(locale, "software.softendoMmf");
  return softwareLabel(software, locale);
}

// Short "made with" pills for the Softendo catalog's type column. MMF is the
// abbreviation the community actually uses; GameMaker and Flash are short
// enough to print in full. `other` carries no information in a column that is
// already full of labels, so it never becomes a pill.
const SOFTENDO_SOFTWARE_TAGS = {
  mmf: "MMF",
  gamemaker: "GameMaker",
  flash: "Flash",
};

/**
 * Display name of an asset type slug (`engine`, `addon`, …).
 *
 * @param {string} type
 * @param {string} locale - interface locale
 */
export function assetTypeLabel(type, locale) {
  if (!type) return "";
  return ASSET_TYPE_KEYS.includes(type)
    ? tr(locale, `assetType.${type}`)
    : String(type);
}

function direct(url) {
  const useDirect = getUseDirectLink();
  return useDirect.value ? toResourceDirectUrl(url) : url;
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function authorNames(entry, lan) {
  // `author` / `author_alt` are YAML data, so the content language decides which
  // one is displayed — not the interface language.
  const list = getAuthorList(entry, contentLangOf(lan));
  if (list == null) return [];
  return Array.isArray(list) ? list.slice() : [list];
}

function authorText(entry, lan) {
  return authorNames(entry, lan).join(", ");
}

function netdiskDownloads(record, lan) {
  const entries = getDownloadEntries(record, contentLangOf(lan));
  return entries.map((item) => {
    // Name the service from config.js's downloadName table rather than showing
    // a generic "网盘" for every mirror.
    const entry = matchDownloadEntry(item.url);
    const service = entry ? siteNameOf(entry, lan) : null;
    return {
      label: netdiskLabel(item.desc, entry, lan),
      shortLabel: service || shortNetdiskLabel(item.desc),
      service,
      url: item.url,
      code: item.code || null,
      invalid: item.invalid,
      primary: false,
      kind: "netdisk",
    };
  });
}

// The full label of a netdisk button.
//
// `getDownloadInfo()` in GameUtil prints the *raw* table name — `desc_zh` for any
// Chinese content language, `desc_en` otherwise — and appends status markers
// ("(提取码: …)", "(已失效)", …). The extraction code is stripped before display,
// so what is left is the service name plus an optional marker. Rebuild it from the
// localized name from config.js's `desc_zh_hant` / `desc_en`; no character
// conversion is involved. Unknown services keep the hostname GameUtil produced.
function netdiskLabel(desc, entry, lan) {
  const text = withoutCode(desc);
  if (!entry) return text;
  const raw = isContentZh(lan) && entry.desc_zh ? entry.desc_zh : entry.desc_en;
  const name = siteNameOf(entry, lan) || raw;
  const marker = raw && text.startsWith(raw) ? text.slice(raw.length) : "";
  return `${name}${marker}`;
}

// Name of a site listed in config.js's `sourceName` / `downloadName` tables.
// The tables carry a hand-written name per language (`desc_zh`, `desc_zh_hant`,
// `desc_en`); `localizedField()` walks the locale's field chain and returns the
// authored value verbatim.
function siteNameOf(entry, lan) {
  return localizedField(entry, "desc", lan) || "";
}

// The config.js `downloadName` row matching a URL, or null for an unknown host.
function matchDownloadEntry(url) {
  if (!url) return null;
  for (const entry of downloadName) {
    const domain = entry.domain;
    let matched;
    try {
      matched = typeof domain === "string" ? url.includes(domain) : domain.test(url);
    } catch (_e) {
      matched = false;
    }
    if (matched) return entry;
  }
  return null;
}

// Resolve a URL to the human name of its hosting service (config.js downloadName).
export function netdiskServiceName(url, lan) {
  const entry = matchDownloadEntry(url);
  return entry ? siteNameOf(entry, lan) : null;
}

// Same lookup for a release post, using config.js's `sourceName` table.
export function sourceServiceName(url, lan) {
  const entry = matchSourceEntry(url);
  return entry ? siteNameOf(entry, lan) : null;
}

// Sources missing from config.js's `sourceName` table are grouped into one
// bucket instead of surfacing a bare hostname per site.
const OTHER_SOURCE_KEY = "other";

// A release post's site as a filter value. The key is the English service name
// so a facet selection survives a language switch; `sourceSiteLabel` turns it
// back into a label.
function sourceSite(url) {
  if (!url) return null;
  const entry = matchSourceEntry(String(url));
  return entry?.desc_en || entry?.desc_zh || OTHER_SOURCE_KEY;
}

// Deduplicate the sites of a build's primary and alternate release posts.
function sourceSites(urls) {
  const keys = [];
  for (const url of urls) {
    const key = sourceSite(url);
    if (key && !keys.includes(key)) keys.push(key);
  }
  return keys;
}

function sourceSiteLabel(key, lan) {
  if (!key) return "";
  if (key === OTHER_SOURCE_KEY) return tr(lan, "facet.other");
  const entry = sourceName.find((item) => (item.desc_en || item.desc_zh) === key);
  if (!entry) return key;
  return siteNameOf(entry, lan) || key;
}

// Records with no release post at all share one bucket instead of vanishing
// from the facet: every catalog has entries whose link is not known, and a
// filter that silently hides them cannot answer "how much is uncovered?".
const SOURCE_NONE_KEY = "__source_none__";

// Facet getter for `sources`: a record without a post reads as the bucket.
export function sourceFacetValue(record) {
  const sources = record && record.sources;
  return sources && sources.length ? sources : [SOURCE_NONE_KEY];
}

// Options for the release-source facet: only the sites present in the catalog,
// sorted by their English service name (the language-independent key) with the
// "other" bucket last, named in the current language. The "no release post"
// bucket is added last, and only when the catalog actually has such records.
export function sourceFacetOptions(records, lan) {
  const keys = new Set();
  let uncovered = false;
  for (const record of records) {
    const sources = record.sources || [];
    if (sources.length === 0) uncovered = true;
    for (const key of sources) keys.add(key);
  }
  const list = Array.from(keys)
    .sort((a, b) => {
      if (a === OTHER_SOURCE_KEY) return 1;
      if (b === OTHER_SOURCE_KEY) return -1;
      return a.localeCompare(b, "en", { sensitivity: "base" });
    })
    .map((key) => ({ value: key, label: sourceSiteLabel(key, lan) }));
  if (uncovered) list.push({ value: SOURCE_NONE_KEY, label: tr(lan, "facet.sourceNone") });
  return list;
}

// Tieba threads at or below this id are no longer reachable on the original
// site; the legacy design offers an archive link for them. Keep the threshold
// in sync with GameCard.vue / GameLine.vue / AssetCard.vue.
const TIEBA_ARCHIVE_MAX_POST_ID = 6856592056;

// Release posts may carry the site-wide `~` invalid-link prefix. The list
// normalizers (useMfList / useMwList) strip it and store the flag as
// `source_url_invalid`, so callers pass that flag in; the prefix check stays
// for lists that keep the raw value (assets). Either way the URL is clean and
// the flag is exposed for the drawer to annotate the button.
function releasePost(rawUrl, invalidFlag = false) {
  if (!rawUrl) return { url: null, backup: null, invalid: false };
  const unwrapped = unwrapInvalidUrl(rawUrl);
  const url = unwrapped.url;
  const invalid = unwrapped.invalid || invalidFlag === true;
  return { url, backup: tiebaArchiveUrl(url), invalid };
}

// Older Tieba posts have a mirror on archive.marioforever.net. Returns null for
// non-Tieba URLs and for posts newer than the archive cut-off.
export function tiebaArchiveUrl(url) {
  if (!url || !String(url).includes("tieba.baidu.com/p/")) return null;
  const match = String(url).match(/\/p\/(\d+)/);
  if (!match) return null;
  const postId = parseInt(match[1], 10);
  if (!Number.isFinite(postId) || postId > TIEBA_ARCHIVE_MAX_POST_ID) return null;
  return `https://archive.marioforever.net/post/${match[1]}`;
}

// Fall back to the URL's own host, so a mirror missing from config.js still
// names where the file comes from.
function urlHostname(url) {
  try {
    return new URL(url).hostname;
  } catch (_e) {
    return null;
  }
}

// The last path segment of a link built from a known file name (assets and
// Softendo use their own base paths, so this is the file name itself).
function fileNameFromUrl(url) {
  if (!url) return "";
  try {
    const path = decodeURIComponent(new URL(url).pathname);
    return path.split("/").filter(Boolean).pop() || "";
  } catch (_e) {
    return "";
  }
}

function shortNetdiskLabel(desc) {
  if (!desc) return "";
  return desc.replace(/\s*\((提取码|密码|Code|已失效|Invalid|暂无法访问|Temporarily Unavailable)[^)]*\)/g, "").trim();
}

// A catalog row can send the visitor straight to a file only when one file is all
// there is. A build split into several archives (several `file_name` entries) or
// one that ships an extra data package cannot be served by a single button, so
// the row opens the detail drawer instead and lets the visitor pick there.
function needsDownloadChoice(fileCount, dataPackages) {
  return fileCount > 1 || dataPackages > 0;
}

// A download label must not repeat its extraction code: the detail drawer prints
// the code in its own badge (and copies it on click), so a suffix here showed the
// same code twice on one button.
function withoutCode(desc) {
  if (!desc) return "";
  return desc.replace(/\s*\((提取码|密码|Code)\s*[:：][^)]*\)/g, "").trim();
}

// The title image must be first in the gallery (it is the recognisable image),
// followed by the showcase shots in natural order. The logo is a banner, not a
// screenshot: it never joins the gallery — the detail drawer shows it on its
// own, centred under the description heading.
function collectImages(entry, category, verKey) {
  const probe = verKey ? { ...entry, currentVerStr: verKey } : entry;
  const logoImage = getLogoImageSync(probe, category);
  const title = getGameImageSync(probe, category);
  const showcases = getShowcaseImagesSync(probe, category).map((item) => item.url);
  const images = [];
  const seen = new Set();
  for (const url of [title, ...showcases]) {
    if (!url || url === logoImage || seen.has(url)) continue;
    seen.add(url);
    images.push(url);
  }
  return { image: title || (images[0] || null), images, logoImage };
}

// A multi-version record that is not expanded still opens as one drawer, and
// that drawer shows the screenshots of every build: all version title screens
// first (newest → oldest), then the shared showcase shots. Images that repeat
// across builds — a game with one title file reused by every version — are kept
// once, so the gallery does not fill with duplicates.
function collectAllVersionImages(entry, versions) {
  const probes = [...versions]
    .sort((a, b) => {
      const at = a.date ? a.date.getTime() : -Infinity;
      const bt = b.date ? b.date.getTime() : -Infinity;
      return bt - at;
    })
    .map((version) => ({ ...entry, currentVerStr: version.verKey }));

  const images = [];
  const seen = new Set();
  // Same banner rule as `collectImages`: a version without its own title screen
  // falls back to the folder's first image, which can be the logo — keep it out.
  const logoImage = probes.length ? getLogoImageSync(probes[0], "mf-games") : null;
  const push = (url) => {
    if (!url || url === logoImage || seen.has(url)) return;
    seen.add(url);
    images.push(url);
  };

  // Title screens first, newest build to oldest.
  for (const probe of probes) push(getGameImageSync(probe, "mf-games"));
  for (const probe of probes) {
    for (const item of getShowcaseImagesSync(probe, "mf-games")) push(item.url);
  }
  return images;
}

// ── Mario Forever fangames ───────────────────────────────────

function cleanVersionLabel(value) {
  // A version written as "-" (or an em dash) in the YAML is a placeholder for
  // "no version", not a label; showing it as the version is confusing.
  if (value == null) return "";
  const text = String(value).trim();
  if (!text || text === "-" || text === "—" || text === "–") return "";
  return text;
}

// Display-only: spell the MW editor prefix out in full wherever a version is
// shown. Filter pills and Runtime keep their compact source labels; only the
// list / card / detail version text uses this. Other values (SMWP v1.7.12,
// MWR versions) are left untouched.
export function mwVersionDisplay(raw) {
  const text = String(raw || "").trim();
  const match = /^MW\s+(\d+(?:\.\d+)*)$/.exec(text);
  return match ? `Mario Worker ${match[1]}` : text;
}

export function mwEditorVersionDisplay(raw) {
  const text = String(raw || "").trim();
  if (!text) return "";
  return mwVersionDisplay(/^mw\b/i.test(text) ? text : `SMWP ${text}`);
}

// List / card / detail all print the same joined editor label, preferring the
// display array and falling back to the single-version fields.
export function mwVersionDisplayText(record) {
  if (!record) return "";
  const versions = Array.isArray(record.smwpDisplayVersions) && record.smwpDisplayVersions.length
    ? record.smwpDisplayVersions
    : [record.smwpDisplayVersion || record.smwpVersion || record.versionLabel || ""];
  return versions.filter(Boolean).map(mwEditorVersionDisplay).join(" / ");
}

function mfVersions(entry, lan) {
  const versions = Array.isArray(entry.ver) ? entry.ver : [];
  const mapped = versions.map((verRaw) => {
    const verKey = Object.keys(verRaw)[0];
    const ver = verRaw[verKey] || {};
    const platform = detectPlatform(verKey, ver.file_name, ver.platform);
    const software = getMfSoftware(entry, ver);
    const fileKey = isContentZh(lan) ? "file_url_zh" : "file_url_en";
    const dataKey = isContentZh(lan) ? "data_file_url_zh" : "data_file_url_en";
    const downloads = [];
    // Each File Hub button carries the file it points at, so the drawer can pair
    // every file name with its own size.
    const fileNames = (Array.isArray(ver.file_name) ? ver.file_name : ver.file_name ? [ver.file_name] : [])
      .filter(Boolean)
      .map((name) => String(name).replace(/^old-versions\//, ""));
    const dataFileNames = (Array.isArray(ver.data_file_name) ? ver.data_file_name : ver.data_file_name ? [ver.data_file_name] : [])
      .filter(Boolean)
      .map((name) => String(name).replace(/^old-versions\//, ""));

    if (ver[fileKey]) {
      downloads.push({
        label: tr(lan, "download.filehub"),
        shortLabel: "File Hub",
        file: fileNames[0] || "",
        url: direct(ver[fileKey]),
        code: null,
        invalid: false,
        primary: true,
        kind: "filehub",
      });
    }

    const probe = { ...entry, currentVer: ver, currentVerStr: verKey };
    downloads.push(...netdiskDownloads(probe, lan));

    const dataDownloads = [];
    if (ver[dataKey]) {
      dataDownloads.push({
        label: tr(lan, "download.filehub"),
        shortLabel: "File Hub",
        file: dataFileNames[0] || "",
        url: direct(ver[dataKey]),
        code: null,
        invalid: false,
        primary: true,
        kind: "filehub",
      });
    }
    if (ver.data_download_url) {
      // The link's label is its hosting service, like the download buttons: the
      // "data package" context comes from the section it sits in.
      const service = netdiskServiceName(ver.data_download_url, lan) || urlHostname(ver.data_download_url);
      dataDownloads.push({
        label: service || tr(lan, "download.netdiskData"),
        shortLabel: service || tr(lan, "download.netdisk"),
        service,
        url: ver.data_download_url,
        code: ver.data_code || null,
        invalid: false,
        primary: false,
        kind: "netdisk",
      });
    }

    // Version text is a display label: convert it for a Traditional interface.
    // `verKey` itself stays untouched, so picker selection, deep links and row
    // ids keep using the original value.
    const versionText = localizeText((!isContentZh(lan) && ver.ver_alt) ? ver.ver_alt : verKey, lan);
    return {
      verKey,
      label: cleanVersionLabel(versionText),
      // What the UI may print. `verKey` stays the identity (used for switching
      // and for the id), but a version written as "-" has nothing to show.
      displayLabel: cleanVersionLabel(versionText),
      date: toDate(ver.date),
      platform,
      software,
      engine: getMfEngine(entry, ver),
      // The release post belongs to the build, not the entry: each version may
      // point at its own thread. Both the primary and the alternate post are
      // kept, so the drawer can list them in the reader's language order.
      // Normalization already stripped the `~` prefix and recorded the flag in
      // `source_url_invalid`, so it must be passed on here.
      source: releasePost(ver.source_url, ver.source_url_invalid).url,
      sourceAlt: releasePost(ver.source_url_alt, ver.source_url_invalid_alt).url,
      sourceInvalid: releasePost(ver.source_url, ver.source_url_invalid).invalid,
      sourceAltInvalid: releasePost(ver.source_url_alt, ver.source_url_invalid_alt).invalid,
      // Release-source facet values: one entry per site this build's posts live on.
      sources: sourceSites([ver.source_url, ver.source_url_alt]),
      // `old-versions/` is a URL path prefix applied by the link builder; the
      // file names shown to the reader must not include it.
      files: fileNames,
      dataFiles: dataFileNames,
      downloads,
      dataDownloads,
      repacker: ver.repacker || null,
      repackerAlt: ver.repacker_alt || null,
      current: ver.current === true,
      isMobile: isMobilePlatform(verKey, ver.file_name, ver.platform),
      // Raw flag, resolved into `latest` below.
      explicitCurrent: ver.current === true,
    };
  });

  // "Latest" resolution, matching the legacy catalog:
  //  - any version explicitly marked `current: true` wins (several may be);
  //  - otherwise the newest date is the latest (first one on a tie), regardless
  //    of whether older versions carry `current: false` — that flag only opts a
  //    version out of being *explicitly* current, it does not suppress the
  //    date-based fallback. Without this, a catalog where every version is
  //    written as `current: false` would show no "latest" badge at all.
  const hasExplicit = mapped.some((v) => v.explicitCurrent);
  const latestKeys = new Set();

  if (hasExplicit) {
    for (const version of mapped) {
      if (version.explicitCurrent) latestKeys.add(version.verKey);
    }
  } else if (mapped.length > 0) {
    let maxTime = -Infinity;
    for (const version of mapped) {
      const time = version.date ? version.date.getTime() : -Infinity;
      if (time > maxTime) maxTime = time;
    }
    const first = mapped.find((version) => {
      const time = version.date ? version.date.getTime() : -Infinity;
      return time === maxTime;
    });
    if (first) latestKeys.add(first.verKey);
  }

  return mapped.map((version) => ({
    ...version,
    latest: latestKeys.has(version.verKey),
  }));
}

// Newest dated build first; builds without a date sink to the bottom and keep
// their catalog order.
function byDateDesc(a, b) {
  const time = (version) => (version.date ? version.date.getTime() : -Infinity);
  const left = time(a);
  const right = time(b);
  if (left === right) return 0;
  return left < right ? 1 : -1;
}

export function buildMfRecords(entries, lan) {
  return entries.map((entry) => {
    const versions = mfVersions(entry, lan);
    const languageInfo = normalizeMfLanguageInfo(entry.language);
    // `normalizeMfEntry()` replaces a missing source field with English while
    // retaining whether the declaration existed; do not reinterpret that
    // default as an explicit English declaration here.
    if (typeof entry.languageSpecified === "boolean") {
      languageInfo.specified = entry.languageSpecified;
    }
    let releaseDate = null;
    let updatedDate = null;
    for (const { date } of versions) {
      if (date && Number.isFinite(date.getTime()) && (!releaseDate || date < releaseDate)) {
        releaseDate = date;
      }
      if (date && Number.isFinite(date.getTime()) && (!updatedDate || date > updatedDate)) {
        updatedDate = date;
      }
    }
    const currentVerStr = entry.currentVerStr || (versions[0] && versions[0].verKey) || "";
    // Every build that counts as current, newest first. A work may keep several
    // parallel release lines current at once (a Windows and an Android build, for
    // instance), and the catalog's Latest column lists each of them rather than
    // hiding all but one.
    const latestVersions = versions.filter((v) => v.latest).sort(byDateDesc);
    // Prefer the newest current build as the one that stands for the record.
    const current = latestVersions[0]
      || versions.find((v) => v.verKey === currentVerStr)
      || versions[0] || null;
    // Display names are converted for zh-Hant; `authorZh` and `authorSearch`
    // below stay in the original script so search and the File Hub author-folder
    // URL still address the real folder.
    const names = authorNames(entry, lan).map((name) => localizeText(name, lan));
    const rawNames = authorNames(entry, "zh");
    // Region (`chinese` / `international`) is deliberately not part of the id:
    // a work has exactly one region, so it never distinguishes two records.
    const id = `mf::${entry.game}::${rawNames.join("|")}`;

    const { image, images, logoImage } = collectImages(entry, "mf-games", current ? current.verKey : currentVerStr);

    // `localizedField` walks the locale's own field chain, so `_zh_hans` /
    // `_ja` descriptions (once they exist) win over the generic fallbacks.
    // A Traditional Chinese interface has no authored title/description for most
    // fangames, so these two fields go through opencc (the only catalog fields
    // that do) — search fields below deliberately stay in the original script.
    const description = localizeText(localizedField(entry, "description", lan) || "", lan) || null;

    const tagKeys = entry.tag ? (Array.isArray(entry.tag) ? entry.tag : [entry.tag]) : [];
    const tags = tagKeys.map((tag) => ({ key: tag, label: tagLabel(tag, lan) }));

    return {
      id,
      kind: "mf",
      name: localizeText(getName(entry, contentLangOf(lan)), lan),
      nameZh: entry.game,
      nameAlt: entry.game_alt || null,
      author: names.join(", "),
      authors: names,
      authorZh: authorText(entry, "zh"),
      date: current ? current.date : null,
      releaseDate,
      // 仅多版本作品需要“最近更新”标记；单版本作品不显示。
      updatedDate: versions.length > 1 ? updatedDate : null,
      versionLabel: current ? current.label : "",
      // Every current build's version text, newest first; the row prints one per
      // line. A build written without a version ("-") contributes nothing.
      versionLabels: latestVersions.map((version) => version.label).filter(Boolean),
      versionCount: versions.length,
      region: entry.type || null,
      platform: current ? current.platform : null,
      software: current ? current.software : null,
      // Filter inputs consider every version, not just the displayed one: a
      // fangame may ship a Linux build that is not its current version, and the
      // platform filter must still find it.
      platforms: Array.from(new Set(versions.map((v) => v.platform).filter(Boolean))),
      softwares: Array.from(new Set(versions.flatMap((v) => [v.software].flat()).filter(Boolean))),
      engines: Array.from(new Set(versions.flatMap((v) => v.engine))),
      // Release-source filter values also span every version, matching the
      // platform/software facets above.
      sources: Array.from(new Set(versions.flatMap((v) => v.sources || []))),
      language: languageInfo.languages,
      languageSpecified: languageInfo.specified,
      languageLabel: getMfLanguageLabel(languageInfo.languages, lan),
      tags,
      image,
      images,
      // Banner shown under the description heading (never in the gallery).
      logoImage,
      // The detail drawer of a non-expanded multi-version record shows every
      // build's screenshots; everywhere else keeps using `images`.
      galleryImages: versions.length > 1 ? collectAllVersionImages(entry, versions) : images,
      description,
      downloads: current ? current.downloads : [],
      dataDownloads: current ? current.dataDownloads : [],
      // See `needsDownloadChoice`: several archives, a data package or several
      // current builds all mean the row's download button opens the drawer, where
      // the visitor picks the build and then the file.
      downloadChoice: !!current
        && (latestVersions.length > 1
          || needsDownloadChoice(current.files.length, current.dataDownloads.length)),
      versions,
      links: {
        home: localizedField(entry, "homepage", lan) || null,
        // Both release posts are exposed raw; the list row picks one by
        // language and skips invalid posts itself.
        source: releasePost(entry.currentVer && entry.currentVer.source_url, entry.currentVer && entry.currentVer.source_url_invalid).url,
        sourceAlt: releasePost(entry.currentVer && entry.currentVer.source_url_alt, entry.currentVer && entry.currentVer.source_url_invalid_alt).url,
        sourceInvalid: !!(entry.currentVer && entry.currentVer.source_url_invalid),
        sourceAltInvalid: !!(entry.currentVer && entry.currentVer.source_url_invalid_alt),
        repo: (current && current.repo) || entry.repo || null,
        wiki: (isContentZh(lan) ? entry.wiki_zh_url : entry.wiki_en_url) || entry.wiki_zh_url || null,
        video: collectVideos(entry, lan),
      },
      // Filenames are searchable, matching the legacy filter behaviour. A build
      // exposes `files` (an array — one file per volume), not a single `file`.
      titleSearch: searchValues([entry.game, entry.game_alt,
        ...(Array.isArray(entry.alias) ? entry.alias : entry.alias ? [entry.alias] : [])], lan),
      // File names are matched exactly (no typo tolerance), like the legacy list.
      fileSearch: versions.flatMap((version) => version.files || []),
      // Index every author separately so a single collaborator can be found,
      // with both the Chinese names and the author_alt English names; author_alias
      // is the File Hub folder spelling and is indexed too.
      authorSearch: searchValues([
        ...authorNames(entry, "zh"),
        ...authorNames(entry, "en"),
        entry.author_alias,
      ].filter(Boolean), lan),
      raw: entry,
    };
  });
}

function collectVideos(entry, lan) {
  const list = isContentZh(lan) ? (entry.video_zh || entry.video) : (entry.video_en || entry.video);
  if (!list) return [];
  return list.map((item) => {
    // The YAML key is the video's own name, written in Simplified Chinese: it is
    // a display label, so convert it for a Traditional interface. The URL is
    // keyed by the raw name and must not change.
    const rawKey = Object.keys(item)[0];
    const url = item[rawKey];
    // The site name is chrome, not data: pass the interface locale so a
    // Traditional Chinese page reads `desc_zh_hant` instead of Simplified.
    return { title: localizeText(rawKey, lan), url, site: getVideoDesc(url, lan) };
  });
}

// Expand a multi-version record into one record per version.
export function expandMfRecord(record) {
  if (!record || record.versions.length <= 1) return [record];
  // “更新”标记：所有当前的 current/latest 版本都参与判断（各自按发布日期是否在 30 天内），
  // 另外日期比这些 current 版本更新的非 current 版本也视为更新版本。
  let latestCurrentTime = -Infinity;
  for (const version of record.versions) {
    if (!version.latest || !version.date) continue;
    const time = version.date.getTime();
    if (Number.isFinite(time) && time > latestCurrentTime) latestCurrentTime = time;
  }
  return record.versions.map((version, index) => {
    // Each row represents one build, so it prefers that build's own title
    // screenshot (`title_<version>.*`); collectImages falls back to the shared
    // title when the image folder has no version-specific file.
    const { image, images } = collectImages(record.raw, "mf-games", version.verKey);
    return {
      ...record,
      id: `${record.id}::${version.verKey}`,
      date: version.date,
      // 展开所有版本时：当前版本以及日期更新的非当前版本，按自身日期判断是否标记“更新”。
      updatedDate: record.updatedDate && version.date && (
        version.latest
        || (Number.isFinite(latestCurrentTime)
          && Number.isFinite(version.date.getTime())
          && version.date.getTime() > latestCurrentTime)
      )
        ? version.date
        : null,
      versionLabel: version.displayLabel || version.label,
      // One row is one build, so it lists only its own version even when the work
      // keeps several builds current.
      versionLabels: [version.displayLabel || version.label].filter(Boolean),
      platform: version.platform,
      software: version.software,
      // An expanded row is a single build, so the faceted values must be that
      // build's too. Keeping the record-wide union made a Windows filter match
      // the Linux row of the same game (and vice versa) once versions were
      // listed separately.
      platforms: version.platform ? [version.platform] : [],
      softwares: [version.software].flat().filter(Boolean),
      engines: [version.engine].flat(),
      sources: version.sources || [],
      downloads: version.downloads,
      dataDownloads: version.dataDownloads,
      // The record-wide flag can be true because another build is split or because
      // several builds are current; this row is one build, so only its own files
      // decide whether the download button can go straight to a file.
      downloadChoice: needsDownloadChoice(version.files.length, version.dataDownloads.length),
      // The release post is version-scoped, so the row's link icon must point at
      // this build's thread instead of the record's first version.
      links: {
        ...record.links,
        source: version.source || null,
        sourceAlt: version.sourceAlt || null,
        sourceInvalid: version.sourceInvalid === true,
        sourceAltInvalid: version.sourceAltInvalid === true,
      },
      image,
      images,
      // A row produced by "expand all versions" is one build: its drawer must
      // not inherit the record-wide gallery of every version.
      galleryImages: images,
      current: version,
      isLatestVersion: version.latest,
      // Every version now has its own row, so the "N versions" badge would only
      // repeat what the rest of the list already shows. The work's total stays on
      // the row for the version-count sort, which ranks works, not builds.
      versionCount: 1,
      workVersionCount: record.versionCount,
      // Tags describe the work, not the build. An old build of a still-active
      // work must not pick up the automatic "Inactive" tag just because its own
      // date is old, and every row of an inactive work keeps that tag. The
      // spread above already carries `record.tags`; stating it here keeps the
      // rule explicit so per-version fields added later cannot leak into it.
      tags: record.tags,
      expandedFrom: record,
      expandedIndex: index,
    };
  });
}

// ── Mario Worker levels ──────────────────────────────────────

// Runtime flags (bundled editor / replacement BGM) are deliberately separate
// from content tags: they drive the runtime facet and badges, while MWR's
// tri-state tag filter and "Untagged" bucket must only see content tags.
function buildRuntimeTags(flags, locale, options = {}) {
  const kind = options.kind || "mw";
  const runtimeName = options.runtimeName || "MW";
  const tags = [];
  if (flags && flags.bundled) {
    tags.push({
      key: "mw",
      label: resolveTag("bundled_mw", locale).label,
      description: `${tr(locale, "detail.bundled")} ${runtimeName}`,
      tone: "mw",
    });
  }
  if (flags && flags.hasBgm) {
    tags.push({
      key: "bgm",
      label: "BGM",
      description: tr(locale, kind === "mwr" ? "detail.mwrBgmNote" : "detail.bgmNote"),
      tone: "bgm",
    });
  }
  return tags;
}

export function runtimeFacetValue(record) {
  if (!record) return null;
  const values = [record.bundled ? "bundled" : "download"];
  if (record.hasBgm) values.push("bgm");
  return values;
}

/**
 * Mario Worker level records.
 *
 * @param {object[]} entries - normalized list-mw.yaml
 * @param {string} [locale] - interface locale; the catalog itself is Chinese
 */
export function buildMwRecords(entries, locale = "zh-Hans") {
  const lan = locale;
  const tr2 = (key, params) => tr(lan, key, params);
  return entries.map((entry) => {
    const identityNames = authorNames(entry, lan);
    const names = identityNames.map((name) => localizeText(name, lan));
    // MW 杯目录来自 list-mwcup.yaml，走独立的资源站路径与记录标识。
    const isMwCup = entry.category === "mwcup";
    // The raw YAML usually has only `file_name`; the File Hub URL is derived
    // from it with the same helper the legacy page and the API script use.
    // Reading `file_urls` alone left most records without a download button.
    const fileNames = Array.isArray(entry.file_name)
      ? entry.file_name.filter((n) => n != null)
      : (entry.file_name ? [entry.file_name] : []);
    const displayNames = fileNames.length > 1
      ? processFileNamesWithVolumes(entry.file_name)
      : fileNames.map((name) => String(name).split("/").pop());

    // English / Polish read the flat English File Hub tree (one folder per
    // author, no 吧友作品 / 4.4 作品 tiers); Chinese locales keep the Chinese tree.
    const useEnHub = prefersAltLinks(lan);
    const levelFileUrl = (fileName) => (useEnHub
      ? getMwLevelFileUrlEn(entry, fileName)
      : getMwLevelFileUrl(entry, fileName));
    const downloads = isMwCup
      ? (() => {
        // 多关卡条目（file_name / path 为数组）逐个给出下载按钮。
        const paths = Array.isArray(entry.path)
          ? entry.path.filter((p) => p != null)
          : (entry.path ? [entry.path] : []);
        return paths.map((rel, index) => {
          const url = getMwCupLevelFileUrl(rel, useEnHub);
          if (!url) return null;
          return {
            label: paths.length > 1
              ? `${tr2("download.filehub")} (${displayNames[index] || `#${index + 1}`})`
              : tr2("download.filehub"),
            shortLabel: paths.length > 1 ? `#${index + 1}` : "File Hub",
            file: String(fileNames[index] || "").split("/").pop(),
            url: direct(url),
            code: null,
            invalid: false,
            primary: index === 0,
            kind: "filehub",
          };
        }).filter(Boolean);
      })()
      : fileNames.map((fileName, index) => ({
        label: fileNames.length > 1
          ? `${tr2("download.filehub")} (${displayNames[index] || `#${index + 1}`})`
          : tr2("download.filehub"),
        shortLabel: fileNames.length > 1 ? `#${index + 1}` : "File Hub",
        file: String(fileName).split("/").pop(),
        url: direct(levelFileUrl(fileName)),
        code: null,
        invalid: false,
        primary: index === 0,
        kind: "filehub",
      }));

    // An explicit `file_url` overrides the derived link.
    if (entry.file_url && !isMwCup) {
      downloads.unshift({
        label: tr2("download.filehub"),
        shortLabel: "File Hub",
        url: direct(entry.file_url),
        code: null,
        invalid: false,
        primary: true,
        kind: "filehub",
      });
      downloads.forEach((d, i) => { d.primary = i === 0; });
    }

    const netdisk = [];
    if (entry.download_url) {
      const code = entry.code || null;
      const { url, invalid } = unwrapInvalidUrl(entry.download_url);
      const service = netdiskServiceName(url, lan);
      const label = service || tr2("download.netdisk");
      netdisk.push({
        label,
        shortLabel: label,
        service,
        url,
        code,
        invalid,
        primary: false,
        kind: "netdisk",
      });
    }

    const dataFileNames = (Array.isArray(entry.data_file_name) ? entry.data_file_name : entry.data_file_name ? [entry.data_file_name] : [])
      .filter(Boolean)
      .map((name) => String(name).split("/").pop());

    // The data package lives in the same File Hub tree as the level itself, so it
    // is rebuilt here from the YAML fields: `useMwList` already produced Chinese
    // URLs with a hard-coded 「社区资源站」 label, but the button must follow the
    // interface language (label and English base path).
    const dataSourceNames = Array.isArray(entry.data_file_name)
      ? entry.data_file_name.filter((name) => name != null)
      : (entry.data_file_name ? [entry.data_file_name] : []);
    // A multi-file data package keeps the per-file suffix `useMwList` used, so
    // the buttons stay distinguishable ("(part1)", "(part2)", …).
    const dataVolumeNames = Array.isArray(entry.data_file_name)
      ? processFileNamesWithVolumes(entry.data_file_name)
      : null;
    const dataFileLinks = entry.data_file_url
      ? [{ url: entry.data_file_url, file: "" }]
      : dataSourceNames.map((name, index) => ({
        url: levelFileUrl(name),
        file: String(name).split("/").pop(),
        volume: dataVolumeNames ? dataVolumeNames[index] : null,
      }));

    const dataDownloads = dataFileLinks.map((item, index) => ({
      label: item.volume
        ? `${tr2("download.filehub")} (${item.volume})`
        : tr2("download.filehub"),
      shortLabel: dataFileLinks.length > 1 ? `#${index + 1}` : "File Hub",
      file: item.file || dataFileNames[index] || "",
      url: direct(item.url),
      code: null,
      invalid: false,
      primary: index === 0,
      kind: "filehub",
    }));
    if (entry.currentVer && entry.currentVer.data_download_url) {
      // Same as the MF builder: name the hosting service instead of a generic
      // "netdisk data" label.
      const service = netdiskServiceName(entry.currentVer.data_download_url, lan) || urlHostname(entry.currentVer.data_download_url);
      dataDownloads.push({
        label: service || tr2("download.netdiskData"),
        shortLabel: service || tr2("download.netdisk"),
        service,
        url: entry.currentVer.data_download_url,
        code: entry.currentVer.data_code || null,
        invalid: false,
        primary: false,
        kind: "netdisk",
      });
    }

    // MW 杯关卡的截图在 mwcup-levels/（按 file_name 去扩展名命名），普通 MW
    // 关卡仍在 mw-levels/，两者索引分开。
    const { image, images, logoImage } = collectImages(entry, isMwCup ? "mwcup-levels" : "mw-levels");

    const tags = [];
    if (isMwCup) {
      for (const tag of entry.tag || []) {
        if (tag) tags.push({ key: `mwcup:${tag}`, label: mwCupTagLabel(tag, lan), tone: "mw" });
      }
    }

    const allDownloads = [...downloads, ...netdisk];
    const sources = sourceSites([
      entry.currentVer && entry.currentVer.source_url,
      entry.currentVer && entry.currentVer.source_url_alt,
    ]);
    const smwpVersions = normalizeSmwpVersions(entry.smwp_ver);
    const displaySmwpVersion = (rawVersion) => {
      const sourceVersionLabel = cleanVersionLabel(rawVersion) || "";
      if (lan !== "zh-Hans"
        && (sourceVersionLabel === "MW 4.0" || sourceVersionLabel === "MW 4.4")) {
        return "MW 1.1";
      }
      return localizeText(sourceVersionLabel, lan);
    };
    const smwpDisplayVersions = Array.from(new Set(
      smwpVersions.map(displaySmwpVersion).filter(Boolean),
    ));
    const smwpVersion = smwpVersions[0] || null;
    const smwpDisplayVersion = smwpDisplayVersions[0] || "";
    // 与详情抽屉「运行环境」使用同一版本文本（含 SMWP 前缀及多版本拼接）。
    const runtimeVersionText = mwVersionDisplayText({
      smwpDisplayVersions,
      smwpDisplayVersion,
      smwpVersion,
    });
    const runtimeTags = buildRuntimeTags({
      bundled: entry.has_bundled_smwp,
      hasBgm: entry.has_bgm,
    }, lan, { kind: "mw", runtimeName: runtimeVersionText || "MW" });

    const sourceRuntimes = Array.isArray(entry.smwpRuntimes)
      ? entry.smwpRuntimes
      : (entry.has_bundled_smwp ? [] : smwpRuntimesOf(entry));
    const seenRuntimeLinks = new Set();
    const smwpRuntimes = sourceRuntimes.flatMap((runtime) => {
      if (!runtime || (!runtime.url && !runtime.dataUrl)) return [];
      const rawVersion = cleanVersionLabel(runtime.version) || smwpVersion;
      const useAltLink = prefersAltLinks(lan)
        && (rawVersion === "MW 4.0" || rawVersion === "MW 4.4");
      const url = useAltLink
        ? direct("https://file.marioforever.net/mario-worker/original-mw/Mario Worker 4.4 (2011).zip")
        : (runtime.url ? direct(runtime.url) : null);
      const dataUrl = runtime.dataUrl ? direct(runtime.dataUrl) : null;
      const linkKey = `${url || ""}|${dataUrl || ""}`;
      if (seenRuntimeLinks.has(linkKey)) return [];
      seenRuntimeLinks.add(linkKey);
      return [{
        version: rawVersion,
        displayVersion: displaySmwpVersion(rawVersion) || smwpDisplayVersion,
        downloadVersion: runtime.downloadVersion || null,
        url,
        dataUrl,
      }];
    });
    const primaryRuntime = smwpRuntimes[0] || null;
    const dataRuntime = smwpRuntimes.find(runtime => runtime.dataUrl);
    const smwpUrl = primaryRuntime?.url || null;
    const smwpDownloadVersion = primaryRuntime?.downloadVersion || null;
    const smwpDataUrl = dataRuntime?.dataUrl || null;

    return {
      id: `${isMwCup ? "mwcup" : "mw"}::${isMwCup ? (entry.path || entry.file_name) : entry.game}::${identityNames.join("|")}`,
      kind: isMwCup ? "mwcup" : "mw",
      name: localizeText(entry.game, lan),
      nameZh: entry.game,
      nameAlt: entry.game_alt || null,
      author: names.join(", "),
      authors: names,
      // Lists and cards show one label for a multi-author level (the legacy
      // design did the same); the details drawer still lists every author.
      displayAuthor: names.length > 1 ? tr2("detail.collab") : names.join(", "),
      authorZh: authorText(entry, "zh"),
      date: toDate(entry.date),
      releaseDate: isMwCup ? null : toDate(entry.date),
      versionLabel: smwpDisplayVersion,
      versionLabels: smwpDisplayVersions,
      versionCount: 1,
      region: null,
      platform: null,
      software: null,
      sources,
      tags,
      runtimeTags,
      image,
      images,
      // Banner shown under the description heading (never in the gallery).
      logoImage,
      description: localizeText(entry.description || "", lan) || null,
      downloads: allDownloads,
      dataDownloads,
      // Several files (or a data package) cannot be reached with one click: the
      // row opens the drawer so every file stays available there.
      downloadChoice: needsDownloadChoice(fileNames.length, dataDownloads.length),
      versions: [{
        verKey: smwpVersion || "",
        label: smwpDisplayVersion,
        displayLabel: smwpDisplayVersion,
        date: toDate(entry.date),
        // MW records have no date/version line in the drawer, but do show the
        // level's own file name(s) and the data package's file name(s).
        files: fileNames.map((name) => String(name).split("/").pop()),
        dataFiles: dataFileNames,
        downloads: allDownloads,
        dataDownloads,
        source: releasePost(entry.currentVer && entry.currentVer.source_url, entry.currentVer && entry.currentVer.source_url_invalid).url,
        sourceAlt: releasePost(entry.currentVer && entry.currentVer.source_url_alt).url,
        sourceInvalid: releasePost(entry.currentVer && entry.currentVer.source_url, entry.currentVer && entry.currentVer.source_url_invalid).invalid,
        sourceAltInvalid: releasePost(entry.currentVer && entry.currentVer.source_url_alt).invalid,
        current: true,
        platform: null,
        software: null,
        sources,
        repacker: null,
      }],
      links: {
        home: entry.homepage || null,
        source: releasePost(entry.currentVer && entry.currentVer.source_url, entry.currentVer && entry.currentVer.source_url_invalid).url,
        sourceAlt: releasePost(entry.currentVer && entry.currentVer.source_url_alt).url,
        sourceInvalid: releasePost(entry.currentVer && entry.currentVer.source_url, entry.currentVer && entry.currentVer.source_url_invalid).invalid,
        sourceAltInvalid: releasePost(entry.currentVer && entry.currentVer.source_url_alt).invalid,
        repo: entry.repo || null,
        wiki: entry.wiki_zh_url || null,
        video: (entry.video || []).map((item) => {
          const key = Object.keys(item)[0];
          return { title: localizeText(key, lan), url: item[key], site: getVideoDesc(item[key], lan) };
        }),
      },
      smwpVersion,
      smwpDisplayVersion,
      smwpVersions,
      smwpDisplayVersions,
      smwpRuntimes,
      smwpDownloadVersion,
      smwpUrl,
      smwpDataUrl,
      bundled: !!entry.has_bundled_smwp,
      hasBgm: !!entry.has_bgm,
      // Level file types (mfl / smwl / mfs / smws / smwp) from the YAML `Type`
      // field, used by the dedicated filter. One work may ship several types.
      levelTypes: (Array.isArray(entry.Type) ? entry.Type : entry.Type ? [entry.Type] : []).filter(Boolean),
      // `file_name` may be a list (multi-file / multi-volume builds), so each
      // name is indexed on its own instead of being stringified as one value.
      titleSearch: searchValues([entry.game, entry.game_alt, ...(Array.isArray(entry.alias) ? entry.alias : entry.alias ? [entry.alias] : [])], lan),
      // File names are matched exactly (no typo tolerance), like the legacy list.
      fileSearch: Array.isArray(entry.file_name) ? entry.file_name : entry.file_name ? [entry.file_name] : [],
      // Each author is its own search term, so a collaborator can be found by
      // name even on a multi-author level. Both the Chinese names and the
      // author_alt English names are indexed (searchValues adds the zh-Hant
      // variants when needed); author_alias is the File Hub folder spelling and
      // is indexed too. Multi-author levels are labelled 合作作品 in the UI, so
      // that label is accepted too.
      authorSearch: [
        ...searchValues([
          ...authorNames(entry, "zh"),
          ...authorNames(entry, "en"),
          entry.author_alias,
        ].filter(Boolean), lan),
        ...(names.length > 1 ? [tr2("detail.collab")] : []),
      ],
      raw: entry,
    };
  });
}

// ── Creation assets ──────────────────────────────────────────

// Assets are always expanded: one record per variant. Variants are separate
// downloadable builds (e.g. "Full" vs "Mod"), so collapsing them behind a
// picker hid most of the catalog behind one row.
export function buildAssetRecords(entries, lan) {
  const out = [];
  for (const entry of entries) {
    // Only an entry that actually declares `variants` has variant names. Every
    // asset has `ver` (the version), so testing `ver` would treat the version
    // string as a variant name — which is exactly the bug to avoid.
    const hasVariants = Array.isArray(entry.variants) && entry.variants.length > 0;

    if (!hasVariants) {
      out.push(buildAssetRecord(entry, entry.currentVer || {}, "", lan));
      continue;
    }

    for (const verRaw of entry.variants) {
      const verKey = Object.keys(verRaw)[0];
      const verObj = verRaw[verKey] || {};
      // Variant-level download fields inherit from the entry (the normalized
      // list already did this, but a raw YAML entry needs it too).
      const merged = {
        ...verObj,
        download_url: verObj.download_url ?? entry.download_url,
        download_url_alt: verObj.download_url_alt ?? entry.download_url_alt,
        code: verObj.code ?? entry.code,
        code_alt: verObj.code_alt ?? entry.code_alt,
        source_url: verObj.source_url === undefined ? entry.source_url : verObj.source_url,
        source_url_alt: verObj.source_url_alt === undefined ? entry.source_url_alt : verObj.source_url_alt,
      };
      out.push(buildAssetRecord(entry, merged, verKey, lan));
    }
  }
  return out;
}

function buildAssetRecord(entry, variant, variantKey, lan) {
  const source = releasePost(variant.source_url);
  const sourceAlt = releasePost(variant.source_url_alt);
  // One file name per File Hub link, so the drawer can pair each name with its
  // own size just like the game catalogs do.
  const assetFileNames = (Array.isArray(variant.file_name) ? variant.file_name : variant.file_name ? [variant.file_name] : [])
    .filter((name) => name != null)
    .map((name) => String(name).split("/").pop());
  // The File Hub button names itself from the interface locale, so a Traditional
  // visitor reads "社群資源網站" rather than GameUtil's Simplified base name.
  const downloads = getAssetResourceURLs(
    { ...entry, currentVer: variant }, contentLangOf(lan), tr(lan, "download.filehub"),
  ).map((item, index, arr) => ({
    label: item.name,
    shortLabel: arr.length > 1 ? `#${index + 1}` : "File Hub",
    file: assetFileNames[index] || fileNameFromUrl(item.url),
    url: direct(item.url),
    code: null,
    invalid: false,
    primary: index === 0,
    kind: "filehub",
  }));

  if (variant.download_url) {
    const service = netdiskServiceName(variant.download_url, lan);
    const label = service || tr(lan, "download.netdisk");
    downloads.push({
      label,
      shortLabel: label,
      service,
      url: variant.download_url,
      code: variant.code || null,
      invalid: false,
      primary: false,
      kind: "netdisk",
    });
  }
  if (variant.download_url_alt) {
    const service = netdiskServiceName(variant.download_url_alt, lan);
    downloads.push({
      label: service || tr(lan, "download.netdiskAlt"),
      shortLabel: service || tr(lan, "download.netdiskAltShort"),
      service,
      url: variant.download_url_alt,
      code: variant.code_alt || null,
      invalid: false,
      primary: false,
      kind: "netdisk",
    });
  }

  const images = getAssetImagesSync(entry.image);
  // Display-only fields: convert the Simplified source for a Traditional
  // interface, while `variantKey` / `id` below keep the original identity.
  const variantLabel = localizeText(variantKey
    ? ((!isContentZh(lan) && variant.variant_alt) ? variant.variant_alt : variantKey)
    : "", lan);
  const versionText = localizeText(cleanVersionLabel(variant.ver), lan);
  const versionLabel = versionText || variantLabel;
  const displayAuthors = authorNames(entry, lan).map((name) => localizeText(name, lan));

  return {
    // A variant name repeats across versions (Rainbow Engine ships "含开始页"
    // for 0.10.7.1, 0.10.7.0 and 0.10.6.1), so the version is part of the
    // record identity. Without it those rows share one id, and a deep link can
    // only ever open the first of them.
    id: `asset::${entry.name}::${variantKey}::${cleanVersionLabel(variant.ver)}`,
    kind: "asset",
    name: localizeText(getName(entry, contentLangOf(lan)), lan),
    nameZh: entry.name,
    nameAlt: entry.name_alt || null,
    author: displayAuthors.join(", "),
    authors: displayAuthors,
    // Raw author strings stay for search / folder URLs (see the MF builder).
    authorZh: authorText(entry, "zh"),
    date: toDate(variant.date || entry.date),
    releaseDate: variantKey ? toDate(variant.date) : null,
    versionLabel,
    variantLabel,
    versionCount: 1,
    region: null,
    platform: null,
    software: null,
    assetType: entry.type,
    assetTypeLabel: assetTypeLabel(entry.type, lan),
    tags: [],
    image: images[0] || null,
    images,
    description: localizeText(localizedField(entry, "description", lan) || "", lan) || null,
    downloads,
    dataDownloads: [],
    // A resource published as several files opens the drawer from the row.
    downloadChoice: needsDownloadChoice(downloads.filter((item) => item.kind === "filehub").length, 0),
    versions: [{
      verKey: variantKey || (variant.ver || ""),
      label: versionLabel,
      displayLabel: versionLabel,
      date: toDate(variant.date || entry.date),
      downloads,
      dataDownloads: [],
      source: source.url,
      sourceAlt: sourceAlt.url,
      sourceInvalid: source.invalid,
      sourceAltInvalid: sourceAlt.invalid,
      current: true,
      platform: null,
      software: null,
      repacker: null,
    }],
    links: {
      home: null,
      source: source.url,
      sourceAlt: sourceAlt.url,
      sourceInvalid: source.invalid,
      sourceAltInvalid: sourceAlt.invalid,
      repo: entry.repo || null,
      wiki: null,
      video: [],
    },
    titleSearch: [entry.name, entry.name_alt, ...(Array.isArray(entry.alias) ? entry.alias : entry.alias ? [entry.alias] : [])],
    // Variant file names: exact matching only, like the legacy assets page.
    fileSearch: assetFileNames,
    authorSearch: [authorText(entry, "zh"), authorText(entry, "en")],
    raw: entry,
  };
}

// ── Softendo / Buziol games ──────────────────────────────────

// A game's language is shown as one pill per language (never as a single
// "both languages" pill) so the type column answers "which languages does this
// ship in" at a glance. Labels reuse the language filter's own wording.
const LANGUAGE_TAG_KEYS = {
  en: "facet.english",
  pl: "facet.polish"
};

export function buildSoftendoRecords(entries, lan) {
  return entries.map((entry) => {
    const yearRange = getSoftendoYearRange(entry);
    const versions = (entry.ver || []).map((verRaw, index) => {
      const key = Object.keys(verRaw)[0];
      const ver = verRaw[key] || {};
      const downloads = [];
      if (ver.installer_url) {
        const toolbar = Boolean(ver.toolbar) || String(ver.installer_url).toLowerCase().includes("toolbar");
        downloads.push({
          label: `${tr(lan, "download.installer")}${toolbar ? tr(lan, "download.installerToolbar") : ""}`,
          shortLabel: tr(lan, "download.installer"),
          file: fileNameFromUrl(ver.installer_url),
          url: direct(ver.installer_url),
          code: null,
          invalid: false,
          primary: true,
          kind: "installer",
          tone: toolbar ? "toolbar" : "installer",
          toolbar,
          confirmToolbar: Boolean(ver.toolbar),
        });
      }
      for (const item of ver.portable_urls || []) {
        // Colour follows the legacy modal's scheme (documented in
        // markdown/en/softendo.md): green exe, purple archive, red swf, turquoise
        // kliktopia repackage.
        const rawLabel = String(item.label || "").toLowerCase();
        const ext = String(item.url || "").split(".").pop().toLowerCase().split("?")[0];
        const match = (kw) => rawLabel === kw || rawLabel.startsWith(`${kw} `) || rawLabel.startsWith(`${kw}-`);
        // rar belongs with zip/7z: all three are archives and share a colour.
        const portableTone = isKliktopiaRepackage(key)
          ? "kliktopia"
          : (match("exe") || ext === "exe") ? "exe"
            : (match("swf") || ext === "swf") ? "swf"
              : (match("zip") || match("7z") || match("rar")
                || ext === "zip" || ext === "7z" || ext === "rar") ? "archive"
                : null;
        // A label that is only the word "portable" is dropped: the button
        // already says 绿色版 / Portable, so repeating it adds nothing.
        const formatHint = item.label && !/^portable$/i.test(String(item.label).trim())
          ? ` (${String(item.label).toUpperCase()})`
          : "";
        downloads.push({
          label: `${tr(lan, "download.portable")}${formatHint}`,
          shortLabel: tr(lan, "download.portable"),
          file: fileNameFromUrl(item.url),
          url: direct(item.url),
          code: null,
          invalid: false,
          primary: !ver.installer_url,
          kind: "portable",
          tone: portableTone,
        });
      }
      for (const item of ver.selfextract_urls || []) {
        downloads.push({
          label: tr(lan, "download.selfextract"),
          shortLabel: tr(lan, "download.selfextractShort"),
          file: fileNameFromUrl(item.url),
          url: direct(item.url),
          code: null,
          invalid: false,
          tone: "selfextract",
          primary: false,
          kind: "selfextract",
        });
      }
      return {
        verKey: key,
        label: key,
        displayLabel: key,
        year: ver.year || null,
        date: toDate(ver.date),
        rating: ver.rating,
        downloads,
        dataDownloads: [],
        source: null,
        sourceAlt: null,
        current: index === 0,
        platform: null,
        software: null,
        repacker: null,
      };
    });

    const current = versions[0] || { downloads: [] };
    const genres = entry.genre ? (Array.isArray(entry.genre) ? entry.genre : [entry.genre]) : [];
    const language = entry.language ? (Array.isArray(entry.language) ? entry.language : [entry.language]) : [];
    const languageTags = language
      .filter((code) => LANGUAGE_TAG_KEYS[code])
      // `key` is the bare code so the pill can pick its own colour token
      // (`nx-dot-lang-en` / `nx-dot-lang-pl`).
      .map((code) => ({ key: code, label: tr(lan, LANGUAGE_TAG_KEYS[code]) }));
    const image = entry.screenshot || getGameImageSync(entry, "softendo");
    // The tool a game was made with leads the type column, so it is built here
    // rather than in the row: the card view reuses exactly the same pills.
    const softwareList = entry.software
      ? (Array.isArray(entry.software) ? entry.software : [entry.software])
      : [];
    const softwareTags = [...new Set(softwareList)]
      // A Flash-series game already says "Flash" in the series column, so that
      // one pill is dropped there; other tools it shipped with (MMF) remain.
      .filter((code) => SOFTENDO_SOFTWARE_TAGS[code] && !(code === "flash" && entry.type === "flash"))
      .map((code) => ({
        key: code,
        label: SOFTENDO_SOFTWARE_TAGS[code],
        // The pill stays short (MMF); its tooltip spells the tool's full name.
        fullLabel: softendoSoftwareLabel(code, lan),
      }));
    // "Mario" / "Non-Mario" follow the interface language (マリオ / マリオ以外,
    // 마리오 / 마리오 외); the other series names (MFF, Flash, Banesoft) keep
    // their existing labels.
    const typeLabel = entry.type === "mario"
      ? tr(lan, "facet.mario")
      : entry.type === "non-mario"
        ? tr(lan, "facet.nonMario")
        : getTypeLabel(entry.type);
    // The pill keeps the abbreviation (MFF); its tooltip states the series' full
    // name, matching the legacy card.
    const seriesFullLabel = entry.type === "mario"
      ? tr(lan, "facet.mario")
      : entry.type === "non-mario"
        ? tr(lan, "facet.nonMario")
        : getFullTypeLabel(entry.type);

    return {
      id: `softendo::${getSoftendoGameName(entry)}`,
      kind: "softendo",
      name: getSoftendoGameName(entry, lan),
      nameZh: getSoftendoGameName(entry, lan),
      // `alias` holds abbreviations (e.g. "MFBP") used only by search; showing
      // one under the title would read as a second, competing name.
      nameAlt: null,
      author: typeLabel,
      authors: [typeLabel],
      authorZh: getTypeLabel(entry.type),
      date: null,
      yearLabel: yearRange.display,
      initialYear: yearRange.initialYear,
      latestYear: yearRange.latestYear,
      years: getSoftendoYears(entry),
      versionLabel: yearRange.display,
      versionCount: versions.length,
      region: null,
      platform: null,
      software: entry.software || null,
      softendoType: entry.type,
      seriesFullLabel,
      isMwGame: isSoftendoWorkerGame(entry.game),
      softwareTags,
      tags: genres.map((genre) => ({ key: genre, label: tagLabel(genre, lan) })),
      // Language pills sit in the type column next to the genres, but stay out
      // of `tags` so the tag filter keeps listing genres only.
      languageTags,
      language,
      languageLabel: getLanguageLabel(entry.language, lan),
      image,
      images: image ? [image] : [],
      description: localizedField(entry, "description", lan) || null,
      downloads: current.downloads,
      dataDownloads: [],
      versions,
      links: { home: null, source: null, repo: null, wiki: null, video: [] },
      titleSearch: [...new Set([getSoftendoGameName(entry, lan), getSoftendoGameName(entry), ...(entry.alias || [])])],
      authorSearch: [getSoftendoGameName(entry)],
      raw: entry,
    };
  });
}

// ── facet helpers ────────────────────────────────────────────

/**
 * Build a single-choice facet with per-option counts, so the sidebar can show
 * how many records each choice would leave.
 *
 * `getter` may return an array when a record qualifies for several values (a
 * fangame can ship Windows and Linux builds). Pass `countFrom` when the count
 * must consider every version of a record rather than only the currently shown
 * one — otherwise a platform that only exists on a non-current version would
 * report 0 while the filter still matched it.
 */
export function makeFacet({ key, label, options, getter, countFrom, as, single, searchable, searchPlaceholder, noOptionMatch, excludeable, hint }) {
  const counts = new Map();
  const countGetter = countFrom || getter;
  for (const record of options.records) {
    const value = countGetter(record);
    if (value == null) continue;
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) {
      if (item == null) continue;
      counts.set(item, (counts.get(item) || 0) + 1);
    }
  }
  return {
    key,
    label,
    as,
    single,
    searchable,
    searchPlaceholder,
    noOptionMatch,
    excludeable,
    hint,
    options: options.list.map((option) => ({
      ...option,
      count: counts.get(option.value) || 0,
    })),
    test: (record, value) => {
      const recordValue = getter(record);
      if (Array.isArray(recordValue)) return recordValue.includes(value);
      return recordValue === value;
    },
  };
}

export function distinctValues(records, getter) {
  const set = new Set();
  for (const record of records) {
    const value = getter(record);
    if (value == null) continue;
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) set.add(item);
  }
  return Array.from(set);
}

export { slugify };

// ── Mario Worker Database (MWDB) levels ──────────────────────
// A separate catalog from `mw` (the community File Hub levels) even though the
// files are all Mario Worker content: MWDB is an independent CloudLevels site,
// some of its records carry a numeric id, but entries added from other sources
// will not. Record identity is therefore derived from the entry itself
// (name + author + date + a short tie-breaker) rather than from a source id.
//
// `download_url` points at MWDB's own `download.php?id=…` on purpose: that is
// the site's counting download entry, so browsing our catalog keeps their
// statistics honest. Where the uploaded package turned out to be nothing but a
// netdisk pointer, the mirroring step put the real netdisk URL there instead;
// the service name is then derived from the URL (config.js), not stored.
// MWDB's tag list mixes five independent dimensions. For the one-line class
// column only the most identifying ones matter, in this order: content kind
// (Level / Map / Scenario), engine build, theme, difficulty, style.
// `name + author` repeats in this catalog (46 pairs), so those entries need a
// tie-breaker in their id. Like the image folders, the *first* occurrence keeps
// the plain key and later ones get a suffix — computed once per catalog build,
// so it stays stable across re-scrapes and does not depend on a MWDB id.
function mwrDuplicateSuffixes(entries) {
  const seen = new Map();
  const suffixes = new Map();
  for (const entry of entries) {
    const key = `${entry.game}::${entry.author}`;
    const n = seen.get(key) || 0;
    seen.set(key, n + 1);
    if (n > 0) {
      const seed = entry.id != null ? String(entry.id) : (entry.file_name || key);
      let hash = 0;
      for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
      suffixes.set(entry, `::${n + 1}`);
    }
  }
  return suffixes;
}

// MWR 3.0 links to the Community File Hub. Older bundled versions link to
// their corresponding Mario Forever Remake (PAL) builds. Android and MCM
// link to their own releases.
const MWR_EDITOR_URLS = {
  "3.0": "https://file.marioforever.net/mario-worker/mario-worker-remake/MWRemake%20v3.03.rar",
  "2.5": "https://download.marioforever.net/mf-games.html?design=next&id=mf%3A%3AMario+Forever+Remake+%28PAL%29%3A%3ATheMarioVariable%3A%3Av3.7",
  "2.1": "https://download.marioforever.net/mf-games.html?design=next&id=mf%3A%3AMario+Forever+Remake+%28PAL%29%3A%3ATheMarioVariable%3A%3Av3.1",
  "2.0": "https://download.marioforever.net/mf-games.html?design=next&id=mf%3A%3AMario+Forever+Remake+%28PAL%29%3A%3ATheMarioVariable%3A%3Av3.1",
  "Android": "https://www.mediafire.com/file/peppr8pao5sxfxd/Mario_Worker_Android_v1.3.1.apk/file",
  "MCM": "https://file.marioforever.net/mario-worker/mario-constructor-master/Mario.Constructor.Master.2.3.zip",
};

function mwrEditorUrl(version) {
  const key = String(version || "").trim();
  return MWR_EDITOR_URLS[key] || null;
}

const MWR_TAG_RANK = [
  ["Level", "Map", "Scenario"],
  ["MWRemake 3.0", "MWRemake 2.5", "MWRemake 2.0", "MWRemake 1.7", "MWRemake 1.2"],
  ["Overworld", "Underground", "Starland", "Skyland", "Castle", "Underwater",
    "Nightland", "Desert", "Beach", "Forest", "Iceland", "Volcano", "Tank",
    "Tower", "Lava", "Dark", "Maze"],
  ["Easycore", "Normalcore", "Hardcore", "Frustration"],
  ["Original", "Remake", "Fastrun", "Autoscroll"],
];

function prioritizeMwrTags(tags) {
  const remaining = new Set(tags);
  const ordered = [];
  for (const group of MWR_TAG_RANK) {
    for (const value of group) {
      if (remaining.delete(value)) ordered.push(value);
    }
  }
  // Anything the ranking does not know about still shows, after the known ones.
  for (const tag of tags) {
    if (remaining.delete(tag)) ordered.push(tag);
  }
  return ordered;
}

function mwrRuntimeDisplayName(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  if (v === "MCM") return "Mario Constructor Master";
  if (v === "Android") return "Mario Worker Android";
  return `Mario Worker Remake ${v}`.trim();
}

export function buildMwrRecords(entries, lan) {
  const duplicateSuffixes = mwrDuplicateSuffixes(entries);
  return entries.map((entry) => {
    // `author` may be a list, exactly like the MW catalog: a work can be made by
    // several people. Display joins them; the File Hub folder is the first name
    // (that is the folder the upload was filed under).
    const authors = (Array.isArray(entry.author) ? entry.author : (entry.author ? [entry.author] : []))
      .filter(Boolean)
      .map((name) => String(name));
    const authorJoined = authors.join(", ");
    const primaryAuthor = authors[0] || "";
    // `author_alt` is the English name list: non-Chinese interfaces display it,
    // Chinese ones keep `author` — the same data-language rule as MF / MW. The
    // identity fields (`id`, `authorZh`, the File Hub folder) stay on the raw
    // `author` value, so deep links and folders never follow the interface.
    const displayNameList = authorNames(entry, lan).filter(Boolean);
    const shownAuthors = displayNameList.length ? displayNameList : authors;
    const shownAuthorJoined = shownAuthors.join(", ");
    const allTags = entry.tags || [];
    // `tags` carries every tag: the tri-state tag filter (useCatalog) builds its
    // pill list by walking each record's tags, so trimming here would hide most
    // of the 25 MWDB tags from the filter. The *display* cap lives in the row /
    // card components instead — see `ROW_TAG_LIMIT` usage below.
    const tags = prioritizeMwrTags(allTags)
      .map((tag) => ({ key: tag, label: tagLabel(tag, lan) }));
    const runtimeTags = buildRuntimeTags({
      bundled: entry.has_bundled_mwr,
      hasBgm: entry.has_bgm,
    }, lan, { kind: "mwr", runtimeName: mwrRuntimeDisplayName(entry.mwr_ver) || "MW" });

    // Screenshots and the write-up follow the same folder convention as the MW
    // catalog (`data/mwr-levels/<game>/` in download-site-data), so the shared image index and
    // `getDescriptionSync()` resolve them by game name — no per-record paths.
    const imageProbe = { game: entry.game, author: primaryAuthor };
    const { image, images, logoImage } = collectImages(imageProbe, "mwr-levels");

    // `file_name` may be a list, like the MW catalog: an upload can be split into
    // several files or volumes (a level pack plus a music pack, `part1.rar` +
    // `part2.rar`, …). Each name pairs with its own download button so the drawer
    // can show one row per file instead of a single combined label.
    const fileNames = (Array.isArray(entry.file_name) ? entry.file_name : entry.file_name ? [entry.file_name] : [])
      .filter((name) => name != null && name !== "")
      .map((name) => String(name).split("/").pop());
    // Multi-volume display names ("part1", "part2") come from the shared helper the
    // MW catalog uses, so both catalogs label split archives identically.
    const displayNames = fileNames.length > 1
      ? processFileNamesWithVolumes(fileNames)
      : fileNames;

    const downloads = [];
    // File Hub links are derived from author + file name, exactly like the MW
    // catalog: the Community File Hub mirrors MWR works under
    // `/mario-worker/levels/<author>/<file>`. They come first (primary) because
    // they are the stable, site-owned copy; the original MWDB / netdisk link
    // stays available as a second button.
    fileNames.forEach((fileName, index) => {
      const multi = fileNames.length > 1;
      const suffix = multi ? (displayNames[index] || `#${index + 1}`) : null;
      const hubUrl = getMwrLevelFileUrl(primaryAuthor, fileName);
      if (!hubUrl) return;
      downloads.push({
        label: multi ? `${tr(lan, "download.filehub")} (${suffix})` : tr(lan, "download.filehub"),
        shortLabel: multi ? `#${index + 1}` : "File Hub",
        file: fileName,
        url: direct(hubUrl),
        code: null,
        invalid: false,
        primary: index === 0,
        kind: "filehub",
      });
    });

    if (entry.download_url) {
      // When the entry has no file name there is no File Hub link, so the
      // original source must remain the primary button.
      const noHub = downloads.length === 0;
      // `~` prefix marks a dead link (deleted netdisk file, denied access, or an
      // empty folder). Strip it and flag the button instead of handing the
      // browser a URL starting with `~` — same convention as every other list.
      const { url: dlUrl, invalid: dlInvalid } = unwrapInvalidUrl(entry.download_url);
      // The hosting service is derived from the URL through config.js, exactly
      // like every other catalog: a netdisk link names its host, a plain link
      // names MWDB (where the download actually happens).
      const service = netdiskServiceName(dlUrl, lan);
      // A single download link covers every file in the entry, so it gets one
      // button regardless of how many `file_name` values there are — the link
      // points to one page (MWDB or a netdisk folder), not per-file.
      downloads.push({
        label: service || "MW Database",
        shortLabel: service || "MW Database",
        file: null,
        url: dlUrl,
        code: entry.code || null,
        invalid: dlInvalid,
        // The File Hub copy above is the primary button; this is the original
        // MWDB / netdisk source and stays visible next to it.
        primary: noHub,
        kind: service ? "netdisk" : "filehub",
      });
    }

    return {
      // Same shape as the other catalogs (`mw::name::author`): no date, no
      // source-specific id. A short hash is appended only when the name+author
      // pair actually repeats in this catalog (e.g. two `World 8` uploads by
      // the same author), keeping deep links stable for ordinary entries.
      id: `mwr::${entry.game}::${authorJoined}${duplicateSuffixes.get(entry) || ""}`,
      kind: "mwr",
      name: entry.game,
      nameZh: entry.game,
      nameAlt: entry.game_alt || null,
      author: shownAuthorJoined,
      authors: shownAuthors,
      displayAuthor: shownAuthorJoined,
      // The File Hub folder / deep-link key uses the first author verbatim.
      authorZh: primaryAuthor,
      date: toDate(entry.date),
      releaseDate: toDate(entry.date),
      // `mwr_ver` is the bare version number ("3.0") or a named build
      // (Android / MCM). The row and card read `versionLabel` for their version
      // column; the drawer hides that line and states the editor in its runtime
      // section instead (see NxDetail's `showVersionName`).
      versionLabel: cleanVersionLabel(entry.mwr_ver) || "",
      versionCount: 1,
      region: null,
      platform: null,
      software: null,
      sources: sourceSites([entry.source_url]),
      tags,
      runtimeTags,
      image,
      images,
      // Banner shown under the description heading (never in the gallery).
      logoImage,
      description: null,
      downloads,
      dataDownloads: [],
      // Split uploads (part1 / part2 …) open the drawer instead of one of them.
      downloadChoice: needsDownloadChoice(fileNames.length, 0),
      versions: [{
        verKey: entry.mwr_ver || "",
        label: cleanVersionLabel(entry.mwr_ver) || "",
        displayLabel: cleanVersionLabel(entry.mwr_ver) || "",
        date: toDate(entry.date),
        files: entry.file_name ? [entry.file_name] : [],
        dataFiles: [],
        downloads,
        dataDownloads: [],
        source: releasePost(entry.source_url).url,
        sourceAlt: null,
        sourceInvalid: false,
        sourceAltInvalid: false,
        current: true,
        platform: null,
        software: null,
        sources: sourceSites([entry.source_url]),
        repacker: null,
      }],
      links: {
        home: null,
        source: releasePost(entry.source_url).url,
        sourceAlt: null,
        sourceInvalid: false,
        sourceAltInvalid: false,
        repo: null,
        wiki: null,
        video: [],
      },
      // MWDB-specific fields the drawer prints directly.
      // Feed the shared runtime section: it reads smwpVersion/smwpUrl and
      // already renders "requires MWR x.y" with the editor download button.
      smwpVersion: entry.mwr_ver || null,
      smwpUrl: entry.has_bundled_mwr ? null : mwrEditorUrl(entry.mwr_ver),
      smwpDataUrl: null,
      bundled: !!entry.has_bundled_mwr,
      hasBgm: !!entry.has_bgm,
      mwrId: entry.id,
      // Single formats stay a one-element array; multi-format uploads keep all
      // values so the facet and the drawer can show them together.
      mwrType: entry.type ? (Array.isArray(entry.type) ? entry.type : [entry.type]) : [],
      mwrVer: entry.mwr_ver || null,
      mwrTags: allTags,
      // The row/card show only the most identifying tags (MWDB lets an uploader
      // tick all 25, which would make a row taller than its thumbnail); the
      // filter and the drawer still see every tag.
      tagDisplayLimit: 5,
      titleSearch: [entry.game, entry.game_alt].filter(Boolean),
      fileSearch: entry.file_name ? [entry.file_name] : [],
      // Every author is indexed in both spellings, so a work is findable by the
      // Chinese name or the `author_alt` English one.
      authorSearch: Array.from(new Set([...authors, ...displayNameList])),
      raw: entry,
    };
  });
}
