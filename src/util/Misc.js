import { MF_LANGUAGE_NAMES } from "../i18n/mfLanguageNames.js";

export function parseVer(ver) {
  return ver[Object.keys(ver)[0]];
}

function normalizeSoftware(software) {
  if (Array.isArray(software)) {
    const values = [...new Set(software.map((value) => typeof value === "string" ? value.trim() : "").filter(Boolean))];
    return values.length ? values : undefined;
  }
  return typeof software === "string" ? software.trim() || undefined : undefined;
}

// A version can override its game's authoring software. Scalar values stay
// strings; arrays are normalized to a deduplicated list of software names.
export function getMfSoftware(entry, version) {
  return normalizeSoftware(version?.software) || normalizeSoftware(entry?.software) || "mmf";
}

function normalizeEngine(engine) {
  if (Array.isArray(engine)) {
    const values = [...new Set(engine.map((value) => value.trim()).filter(Boolean))];
    return values.length ? values : undefined;
  }
  return engine?.trim();
}

export function getMfEngine(entry, version) {
  return normalizeEngine(version?.engine) || normalizeEngine(entry?.engine) || "other";
}

const KNOWN_PLATFORMS = ["Windows", "Linux", "macOS", "Android", "iOS", "J2ME", "Flash"];

// 版本级 platform 字段只认已知平台名（忽略大小写与首尾空白），未知值回退到自动检测。
function normalizePlatform(platform) {
  if (typeof platform !== "string") return null;
  const value = platform.trim().toLowerCase();
  if (!value) return null;
  return KNOWN_PLATFORMS.find((name) => name.toLowerCase() === value) || null;
}

function hasJ2meFile(fileName) {
  const fileNames = Array.isArray(fileName) ? fileName : [fileName];
  return fileNames.some((name) => {
    const lowerName = String(name || "").toLowerCase();
    return lowerName.includes("j2me") || lowerName.endsWith(".jar");
  });
}

// 平台判定（版本级），全站唯一实现：旧版目录页的平台筛选、新版记录模型
// （src/util/next/records.js）、静态 API 与卡片 / 列表的平台角标都调用它，避免规则漂移。
// 版本级手动指定的已知平台强制覆盖后续的版本号 / 扩展名检测。
// 自动检测：版本号或文件名含 linux / macOS / android / ios（含 ipados），或对应的压缩包 /
// 镜像 / 移动端安装包扩展名。iOS 作品尚未收录，规则先留好，后续放上 .ipa 即可识别。
// Flash 作品按 .swf 扩展名识别。
export function detectPlatform(verKey, fileName, manualPlatform) {
  const manual = normalizePlatform(manualPlatform);
  if (manual) {
    return manual;
  }
  const verLower = String(verKey || "").toLowerCase();
  const fileNames = Array.isArray(fileName) ? fileName : [fileName];
  if (hasJ2meFile(fileNames)) {
    return "J2ME";
  }
  if (fileNames.some((name) => String(name || "").toLowerCase().endsWith(".swf"))) {
    return "Flash";
  }
  const rawName = fileNames[0];
  const fileLower = String(rawName || "").toLowerCase();
  // iOS 标记必须是独立词（"iOS"、"iOS 版"、"(iOS)"）：文件名里的 "Marios"、
  // "studios" 只是恰好含 ios 三个字母，不能算 iOS 作品。
  const iosWord = /(^|[^a-z])(ios|ipados)([^a-z]|$)/;
  if (verLower.includes("linux") || fileLower.includes("linux") ||
      fileLower.endsWith(".tar.xz") || fileLower.endsWith(".tar.gz") || fileLower.endsWith(".tgz")) {
    return "Linux";
  }
  if (verLower.includes("macos") || fileLower.includes("macos") || fileLower.endsWith(".dmg") || fileLower.endsWith(".app")) {
    return "macOS";
  }
  if (verLower.includes("android") || fileLower.includes("android") || fileLower.endsWith(".apk")) {
    return "Android";
  }
  // iOS / iPadOS：版本号或文件名带独立标记，或 App Store 安装包（.ipa）。
  if (iosWord.test(verLower) || iosWord.test(fileLower) || fileLower.endsWith(".ipa")) {
    return "iOS";
  }
  return "Windows";
}

const MOBILE_PLATFORMS = ["Android", "iOS", "J2ME"];

// 手机游戏平台（Android / iOS / J2ME）：统一复用 detectPlatform 的判定结果，
// 版本级手动指定的 platform 覆盖同样生效。
export function isMobilePlatform(verKey, fileName, manualPlatform) {
  return MOBILE_PLATFORMS.includes(detectPlatform(verKey, fileName, manualPlatform));
}

// 游玩说明分类：与平台判定共用同一规则，版本级 platform 覆盖同样生效。
// 有专属说明的平台直接返回其类型；J2ME 不显示说明；Windows 再按文件形态区分
// 安装程序 / 可执行文件 / 压缩包。
export function getMfPlayNoteType(verKey, fileName, manualPlatform) {
  const platform = detectPlatform(verKey, fileName, manualPlatform);
  if (platform === "J2ME") return null;
  if (platform === "Flash") return "flash";
  if (platform === "iOS") return "ios";
  if (platform === "macOS") return "macos";
  if (platform === "Linux") return "linux";
  if (platform === "Android") return "apk";
  const fileNames = (Array.isArray(fileName) ? fileName : [fileName])
    .filter(Boolean)
    .map((name) => String(name).toLowerCase());
  if (fileNames.some((name) => name.includes("install") || name.includes("setup") || name.includes("安装"))) {
    return "installer";
  }
  if (fileNames.some((name) => name.endsWith(".exe"))) return "exe";
  return "archive";
}

// 是否为手机设备（按 User Agent 判断，窄窗口的桌面浏览器不算手机）。
// 侧边栏抽屉与游玩说明共用同一判定。
export function isPhoneDevice() {
  if (typeof navigator === "undefined") return true;
  const data = navigator.userAgentData;
  if (data && typeof data.mobile === "boolean") return data.mobile;
  const ua = navigator.userAgent || "";
  if (/iPhone|iPod|Windows Phone/i.test(ua)) return true;
  if (/Android/i.test(ua)) return /Mobile/i.test(ua);
  return false;
}

// Markdown 说明里的外部链接（http / https / 协议相对地址）需要新窗口打开
export function isExternalHref(href) {
  return typeof href === "string" && /^(?:https?:)?\/\//i.test(href.trim());
}

export const DEFAULT_MF_LANGUAGE = "en";

const DISPLAY_LANGUAGE_FALLBACKS = {
  de: "German",
  en: "English",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  ja: "Japanese",
  ko: "Korean",
  pl: "Polish",
  pt: "Portuguese",
  ru: "Russian",
  zh: "Chinese",
};

/**
 * Reduce a locale identifier to its short primary language code.
 * Regional and script suffixes are deliberately ignored, so zh-Hans,
 * zh-Hant and zh-CN all become zh.
 *
 * @param {unknown} value
 * @returns {string|null}
 */
export function normalizeMfLanguageCode(value) {
  if (typeof value !== "string") return null;
  const candidate = value.trim().replace(/_/g, "-");
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(candidate)) return null;
  return candidate.split("-")[0].toLowerCase();
}

/**
 * Resolve the effective language list for one MF work.
 *
 * An omitted language field means English, but `specified` remains false so
 * the catalog can hide the whole language facet while no work has been
 * classified yet. Any non-empty valid declaration is preserved verbatim
 * (apart from normalization and de-duplication), without adding English.
 *
 * @param {unknown} value
 * @returns {{ languages: string[], specified: boolean }}
 */
export function normalizeMfLanguageInfo(value) {
  const rawValues = Array.isArray(value) ? value : value == null ? [] : [value];
  const languages = [];
  for (const rawValue of rawValues) {
    const code = normalizeMfLanguageCode(rawValue);
    if (code && !languages.includes(code)) languages.push(code);
  }
  if (languages.length) return { languages, specified: true };
  return { languages: [DEFAULT_MF_LANGUAGE], specified: false };
}

/** Return the effective language array used by catalog records and API rows. */
export function normalizeMfLanguages(value) {
  return normalizeMfLanguageInfo(value).languages;
}

/**
 * Whether at least one MF work explicitly supplied a valid language value.
 * Normalized entries carry `languageSpecified` because their default English
 * value can no longer reveal whether the source field existed.
 */
export function hasAnyExplicitMfLanguage(entries) {
  return Array.isArray(entries) && entries.some((entry) => {
    if (typeof entry?.languageSpecified === "boolean") return entry.languageSpecified;
    return normalizeMfLanguageInfo(entry?.language).specified;
  });
}

/**
 * Distinct language values that were explicitly declared by the catalog data.
 * Effective defaults are deliberately excluded, so English is not offered as a
 * filter option unless at least one work actually lists it.
 */
export function getDeclaredMfLanguages(entries) {
  const declared = [];
  if (!Array.isArray(entries)) return declared;
  for (const entry of entries) {
    if (entry?.languageSpecified === false) continue;
    const languageInfo = normalizeMfLanguageInfo(entry?.language);
    if (!languageInfo.specified) continue;
    for (const language of languageInfo.languages) {
      if (!declared.includes(language)) declared.push(language);
    }
  }
  return declared;
}

function capitalizeLabel(value) {
  return String(value || "").replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
}

function normalizeMfDisplayLocale(locale) {
  const code = String(locale || "en").trim().replace(/_/g, "-").toLowerCase();
  if (code === "zh" || code.startsWith("zh-hans") || code.startsWith("zh-cn") || code.startsWith("zh-sg")) {
    return "zh-Hans";
  }
  if (code.startsWith("zh-hant") || code.startsWith("zh-tw") || code.startsWith("zh-hk") || code.startsWith("zh-mo")) {
    return "zh-Hant";
  }
  if (code.startsWith("pl")) return "pl";
  if (code.startsWith("ja")) return "ja";
  if (code.startsWith("ko")) return "ko";
  return "en";
}

/**
 * Friendly language name for facet options. ISO 639-1 codes use the explicit
 * six-locale table in `src/i18n/mfLanguageNames.js`; longer codes and future
 * additions fall back to Intl before showing the raw code.
 *
 * @param {string|string[]} language
 * @param {string} locale
 * @returns {string}
 */
export function getMfLanguageLabel(language, locale = "en") {
  const values = Array.isArray(language) ? language : [language];
  const displayLocale = normalizeMfDisplayLocale(locale);
  let displayNames = null;
  try {
    displayNames = typeof Intl.DisplayNames === "function"
      ? new Intl.DisplayNames([displayLocale], { type: "language", fallback: "code" })
      : null;
  } catch (_error) {
    displayNames = null;
  }
  return values
    .map((value) => normalizeMfLanguageCode(value) || String(value || "").trim())
    .filter(Boolean)
    .map((code) => {
      const localized = MF_LANGUAGE_NAMES[code]?.[displayLocale];
      if (localized) return localized;
      try {
        const label = displayNames?.of(code);
        if (label && label.toLowerCase() !== code.toLowerCase()) return capitalizeLabel(label);
      } catch (_error) {
        // Fall through to the stable names / raw code below.
      }
      return DISPLAY_LANGUAGE_FALLBACKS[code] || code;
    })
    .join(", ");
}
