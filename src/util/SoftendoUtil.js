import { dataLangOf, labelFrom, normalizeLocale } from "../i18n/index.js";
import { getOriginalMfDownloadUrl } from "./OriginalMfUtil.js";
import { readList } from "./ReadList.js";
import { encodeResourceUrl } from "./ResourceUrl.js";
import { getSoftendoWorkerBase } from "./SoftendoWorkerUrl.js";

// Base URLs for Softendo downloads (English version - original)
const BASE_URLS_EN = {
  mario: {
    installer: "https://file.marioforever.net/mario-forever/games/softendo/installer/",
    portable: "https://file.marioforever.net/mario-forever/games/softendo/portable/"
  },
  mff: {
    installer: "https://file.marioforever.net/mario-forever/games/softendo/flash/exe-installer/",
    portable_swf: "https://file.marioforever.net/mario-forever/games/softendo/flash/swf/mario-forever-flash/",
    portable_exe: "https://file.marioforever.net/mario-forever/games/softendo/flash/exe/"
  },
  flash: {
    installer: "https://file.marioforever.net/mario-forever/games/softendo/flash/exe-installer/",
    portable_swf: "https://file.marioforever.net/mario-forever/games/softendo/flash/swf/other/",
    portable_exe: "https://file.marioforever.net/mario-forever/games/softendo/flash/exe/",
    portable_zip: "https://file.marioforever.net/mario-forever/games/softendo/flash/zip/"
  },
  "non-mario": {
    installer: "https://file.marioforever.net/mario-forever/games/softendo/non-mario/installer/",
    portable: "https://file.marioforever.net/mario-forever/games/softendo/non-mario/portable/",
    kliktopia: "https://file.marioforever.net/mario-forever/games/softendo/non-mario/portable/kliktopia-repackage/"
  },
  banesoft: {
    installer: "https://file.marioforever.net/mario-forever/games/banesoft/installer/",
    portable: "https://file.marioforever.net/mario-forever/games/banesoft/portable/"
  }
};

// Base URLs for Softendo downloads (Chinese version)
const BASE_URLS_ZH = {
  mario: {
    installer: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/安装版/",
    portable: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/绿色版/"
  },
  mff: {
    installer: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/flash/exe-installer/",
    portable_swf: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/flash/swf/mario-forever-flash/",
    portable_exe: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/flash/exe/"
  },
  flash: {
    installer: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/flash/exe-installer/",
    portable_swf: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/flash/swf/other/",
    portable_exe: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/flash/exe/",
    portable_zip: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/flash/zip/"
  },
  "non-mario": {
    installer: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/non-mario/installer/",
    portable: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/non-mario/portable/",
    kliktopia: "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/non-mario/portable/kliktopia-repackage/"
  },
  banesoft: {
    installer: "https://file.marioforever.net/Mario Forever/Banesoft 相关游戏下载/安装版/",
    portable: "https://file.marioforever.net/Mario Forever/Banesoft 相关游戏下载/绿色版/"
  }
};

// Special URLs for NSMF games (Chinese version only)
const NSMF_URLS_ZH = {
  installer: "https://file.marioforever.net/Mario Forever/New Super Mario Forever 下载/安装版/",
  portable: "https://file.marioforever.net/Mario Forever/New Super Mario Forever 下载/绿色版/"
};

function getBaseUrl(type, lan, nsmf, gameName) {
  // The File Hub paths are written in the content language, so a full locale
  // code (`zh-Hant`) resolves to the same tree as its language (`zh`).
  const language = dataLangOf(lan);
  const workerBase = getSoftendoWorkerBase(gameName, language);
  if (workerBase) return workerBase;
  // NSMF games use special URLs (Chinese only)
  if (nsmf && language === "zh") {
    return NSMF_URLS_ZH;
  }
  return language === "zh" ? BASE_URLS_ZH[type] : BASE_URLS_EN[type];
}

export function isKliktopiaRepackage(verKey) {
  return verKey && verKey.toLowerCase().includes("kliktopia repackage");
}

function processPortableItem(value, baseUrl, label) {
  if (Array.isArray(value)) {
    // 如果值是数组，生成多个链接
    return value.map((item, index) => ({
      label: value.length > 1 ? `${label} ${index + 1}` : label,
      branch: label,
      url: encodeResourceUrl(baseUrl + item)
    }));
  }
  if (typeof value === "string") {
    return [{ label, url: encodeResourceUrl(baseUrl + value) }];
  }
  return [];
}

export function getInstallerUrl(type, fileName, lan = "en", nsmf = false, gameName) {
  if (!fileName) return null;
  const urls = getBaseUrl(type, lan, nsmf, gameName);
  if (!urls || !urls.installer) return null;
  return encodeResourceUrl(urls.installer + fileName);
}

export function getPortableUrls(type, portable, lan = "en", nsmf = false, verKey = null, gameName) {
  if (!portable) return [];
  const urls = getBaseUrl(type, lan, nsmf, gameName);
  if (!urls) return [];

  // portable is a simple string filename
  if (typeof portable === "string") {
    const useKliktopia = type === "non-mario" && isKliktopiaRepackage(verKey);
    const baseUrl = useKliktopia ? (urls.kliktopia || urls.portable) : (urls.portable || urls.portable_zip || urls.portable_exe);
    if (!baseUrl) return [];
    return [{ label: "portable", url: encodeResourceUrl(baseUrl + portable) }];
  }

  // portable is an object with exe/swf/zip keys (for flash/mff types)
  const result = [];

  // Determine base URL for non-mario kliktopia repackage
  const useKliktopia = type === "non-mario" && isKliktopiaRepackage(verKey);
  const defaultBaseUrl = useKliktopia ? urls.kliktopia : urls.portable;

  // Handle exe (for flash/mff types)
  if (portable.exe) {
    const exeBase = urls.portable_exe || defaultBaseUrl;
    if (exeBase) {
      result.push(...processPortableItem(portable.exe, exeBase, "exe"));
    }
  }

  // Handle swf (for flash/mff types)
  if (portable.swf) {
    const swfBase = type === "mff" ? urls.portable_swf : (urls.portable_swf || defaultBaseUrl);
    if (swfBase) {
      result.push(...processPortableItem(portable.swf, swfBase, "swf"));
    }
  }

  // Handle zip (for flash types)
  if (portable.zip) {
    const zipBase = urls.portable_zip || defaultBaseUrl;
    if (zipBase) {
      result.push(...processPortableItem(portable.zip, zipBase, "zip"));
    }
  }

  // Handle other keys (for non-mario/mario/banesoft types)
  if (result.length === 0 && typeof portable === "object") {
    const baseUrl = defaultBaseUrl || urls.portable_zip || urls.portable_exe;
    if (baseUrl) {
      const keys = Object.keys(portable).filter(k => portable[k]);
      for (const key of keys) {
        const value = portable[key];
        if (typeof value === "string" || Array.isArray(value)) {
          result.push(...processPortableItem(value, baseUrl, key));
        }
      }
    }
  }

  return result;
}

export function getTypeLabel(type) {
  const labels = {
    mario: "Mario",
    mff: "MFF",
    flash: "Flash",
    "non-mario": "Non-Mario",
    banesoft: "Banesoft"
  };
  return labels[type] || type;
}

export function getFullTypeLabel(type) {
  const fullLabels = {
    mff: "Mario Forever Flash"
  };
  return fullLabels[type] || getTypeLabel(type);
}

export function getTypeColor(type) {
  const colors = {
    mario: { bg: "#ff3330", border: "#b71c1c" },
    mff: { bg: "#ff9800", border: "#e65100" },
    flash: { bg: "#9c27b0", border: "#6a1b9a" },
    "non-mario": { bg: "#008cff", border: "#0d47a1" },
    banesoft: { bg: "#4caf50", border: "#2e7d32" }
  };
  return colors[type] || { bg: "#888", border: "#555" };
}

export function getSoftwareLabel(software) {
  const labels = {
    mmf: "Multimedia Fusion",
    flash: "Flash",
    gamemaker: "GameMaker",
    other: "Other"
  };
  // 支持数组格式的 software
  if (Array.isArray(software)) {
    return software.map(s => labels[s] || s).filter(Boolean);
  }
  return labels[software] || software || "";
}

/**
 * 根据 type 和所有版本的 portable 判断默认的 software 值
 * - 如果所有版本中同时存在 exe 和 zip（即使在不同版本），返回 ["flash", "mmf"]
 * - 否则返回 "flash"
 */
export function getSoftwareDefault(type, entry) {
  if (type !== "mff" && type !== "flash") {
    return null;
  }

  // 收集所有 portable 数据
  const portables = [];

  if (entry.portable) {
    portables.push(entry.portable);
  }

  if (entry.ver && Array.isArray(entry.ver)) {
    for (const verRaw of entry.ver) {
      const verObj = verRaw[Object.keys(verRaw)[0]];
      if (verObj.portable) {
        portables.push(verObj.portable);
      }
    }
  }

  // 检查所有版本中是否存在 exe 和 zip（允许分布在不同版本）
  let hasAnyExe = false;
  let hasAnyZip = false;

  for (const portable of portables) {
    if (portable && typeof portable === "object") {
      if (portable.exe && (typeof portable.exe === "string" || (Array.isArray(portable.exe) && portable.exe.length > 0))) {
        hasAnyExe = true;
      }
      if (portable.zip && (typeof portable.zip === "string" || (Array.isArray(portable.zip) && portable.zip.length > 0))) {
        hasAnyZip = true;
      }
    }
  }

  if (hasAnyExe || hasAnyZip) {
    // mff 分类一律不再添加 mmf software，仅 flash 分类保留 mmf
    if (type === "mff") {
      return "flash";
    }
    return ["flash", "mmf"];
  }

  return "flash";
}

export async function readSoftendoCatalog() {
  return Promise.all([
    readList("list-softendo.yaml"),
    readList("list-original-mf.yaml").catch((error) => {
      console.error("Failed to load original MF versions:", error);
      return [];
    }),
  ]);
}

export function normalizeSoftendoCatalog([list, originalMfVersions], lan) {
  const games = normalizeSoftendoList(list, lan);
  const originalMf = normalizeOriginalMfSoftendoEntry(originalMfVersions, lan);
  return originalMf ? [originalMf, ...games] : games;
}

export function normalizeOriginalMfSoftendoEntry(originalMfVersions, lan) {
  const versions = originalMfVersions.filter((version) => version.installer || version.portable).map((version) => {
    const portableUrl = getOriginalMfDownloadUrl(version, "portable", lan);
    return {
      [version.ver]: {
        ...version,
        year: new Date(version.date).getUTCFullYear(),
        installer_url: getOriginalMfDownloadUrl(version, "installer", lan),
        portable_urls: portableUrl ? [{ label: "portable", url: portableUrl }] : [],
      },
    };
  });
  if (!versions.length) return null;

  const [currentVerStr, currentVer] = Object.entries(versions[0])[0];
  return {
    game: "Mario Forever",
    category: "softendo",
    type: "mario",
    software: "mmf",
    genre: ["Platformer"],
    screenshot: `${import.meta.env.BASE_URL}data/original-mf/MF_TitleScreen_4.4.webp`,
    ver: versions,
    currentVerStr,
    currentVer,
  };
}

export function normalizeSoftendoList(list, lan = "en") {
  const games = [];
  for (const entry of list) {
    const game = { ...entry };
    // Use `game` or `name` field for the title
    game.game = entry.game || entry.name;
    game.category = "softendo";

    // Handle software field with default for mmf/flash types
    // 优先使用显式指定的 software，否则根据 portable 判断
    if (entry.software) {
      game.software = entry.software;
    } else if (entry.type === "mff" || entry.type === "flash") {
      game.software = getSoftwareDefault(entry.type, entry);
    } else {
      game.software = "";
    }

    // Check if this is an NSMF game
    const isNsmf = entry.nsmf === true;

    // Normalize to ver array format
    if (entry.ver && Array.isArray(entry.ver)) {
      // Already multi-version, normalize each version
      game.ver = entry.ver.map((verRaw) => {
        const verKey = Object.keys(verRaw)[0];
        const verObj = verRaw[verKey];
        return {
          [verKey]: {
            ...verObj,
            year: verObj.year,
            installer_url: getInstallerUrl(entry.type, verObj.installer, lan, isNsmf, game.game),
            portable_urls: getPortableUrls(entry.type, verObj.portable, lan, isNsmf, verKey, game.game),
            // selfextract 的 URL 构建逻辑与 portable 相同
            selfextract_urls: getPortableUrls(entry.type, verObj.selfextract, lan, isNsmf, verKey, game.game)
          }
        };
      });
      // Set current version to first
      const firstVerKey = Object.keys(game.ver[0])[0];
      const firstVerObj = game.ver[0][firstVerKey];
      game.currentVerStr = firstVerKey;
      game.currentVer = firstVerObj;
    } else {
      // Single version entry (no ver field in original YAML)
      const year = entry.year;
      const verObj = {
        year,
        installer: entry.installer,
        portable: entry.portable,
        installer_url: getInstallerUrl(entry.type, entry.installer, lan, isNsmf, game.game),
        portable_urls: getPortableUrls(entry.type, entry.portable, lan, isNsmf, String(year), game.game),
        // selfextract 的 URL 构建逻辑与 portable 相同
        selfextract_urls: getPortableUrls(entry.type, entry.selfextract, lan, isNsmf, String(year), game.game)
      };
      game.ver = [{ [String(year)]: verObj }];
      game.currentVerStr = "";
      game.currentVer = verObj;
      game._singleVersion = true;
    }

    games.push(game);
  }
  return games;
}

export function getSoftendoGameName(entry, locale) {
  if (entry.game_zh && normalizeLocale(locale) === "zh-Hans") return entry.game_zh;
  return entry.game || entry.name || "";
}

export function findSoftendoEntry(entries, name) {
  const target = name?.trim().toLowerCase();
  if (!target) return null;
  return entries.find((item) => [getSoftendoGameName(item), ...[item.alias].flat()]
    .some((alias) => alias?.trim().toLowerCase() === target)) || null;
}

export function selectSoftendoDownloadVersion(entry, { ver, defaultVer, download, portableBranch }) {
  const requested = ver || defaultVer;
  const match = requested && entry.ver.find((item) => Object.hasOwn(item, requested));
  if (ver && !match) return null;
  let versions = ver ? [match] : entry.ver;

  const method = download || (portableBranch ? "portable" : null);
  if (method) {
    versions = versions.map((item) => {
      const [key, version] = Object.entries(item)[0];
      const installerUrl = method === "installer" ? version.installer_url : null;
      const portableUrls = method === "portable"
        ? version.portable_urls.filter((file) => !portableBranch ||
          [file.branch, file.label].some((label) => label?.toLowerCase() === portableBranch.toLowerCase()))
        : [];
      if (!installerUrl && !portableUrls.length) return null;
      return { [key]: { ...version, installer_url: installerUrl, portable_urls: portableUrls, selfextract_urls: [] } };
    }).filter(Boolean);
  }

  return versions.find((item) => Object.hasOwn(item, requested)) || versions[0] || null;
}

export function getSoftendoYearRange(entry) {
  if (!entry.ver || !Array.isArray(entry.ver)) {
    const year = entry.currentVer?.year || entry.year || null;
    if (year === null) return { initialYear: null, latestYear: null, display: "?" };
    return { initialYear: year, latestYear: year, display: String(year) };
  }

  let earliestYear = null;
  let latestYear = null;

  for (const verRaw of entry.ver) {
    const verKey = Object.keys(verRaw)[0];
    if (isKliktopiaRepackage(verKey)) continue;
    const verObj = verRaw[verKey];
    if (verObj.year) {
      if (earliestYear === null || verObj.year < earliestYear) {
        earliestYear = verObj.year;
      }
      if (latestYear === null || verObj.year > latestYear) {
        latestYear = verObj.year;
      }
    }
  }

  const initialYear = entry.initial_year || earliestYear;

  if (initialYear === null && latestYear === null) {
    return { initialYear: null, latestYear: null, display: "?" };
  }

  if (initialYear !== null && latestYear !== null && initialYear !== latestYear) {
    return { initialYear, latestYear, display: `${initialYear} - ${latestYear}` };
  }

  const year = initialYear !== null ? initialYear : latestYear;
  return { initialYear: year, latestYear: year, display: String(year) };
}

export function getSoftendoYears(entry) {
  const { initialYear } = getSoftendoYearRange(entry);
  const years = new Set([initialYear]);
  for (const version of Array.isArray(entry.ver) ? entry.ver : []) {
    const key = Object.keys(version)[0];
    if (!isKliktopiaRepackage(key)) years.add(version[key]?.year);
  }
  return [...years].filter(Number.isInteger);
}

export function compareSoftendoYearRanges(a, b, asc) {
  const initialOrder = (a.initialYear ?? Infinity) - (b.initialYear ?? Infinity);
  if (asc) {
    return initialOrder || (a.latestYear ?? Infinity) - (b.latestYear ?? Infinity) || 0;
  }
  return (b.latestYear ?? -Infinity) - (a.latestYear ?? -Infinity) || initialOrder || 0;
}

const GENRE_LABELS_ZH = {
  "Endless": "无尽",
  "Find and Click": "益智",
  "Minix": "Minix",
  "Multiplayer": "多人游戏",
  "Other": "其他",
  "Platformer": "平台跳跃",
  "Puzzle": "解谜",
  "Shmup": "STG",
  "Level Editor": "关卡编辑",
  "Vertical-scroll": "纵向滚屏"
};

export function getGenreLabel(genre, lan) {
  if (dataLangOf(lan) === "zh") {
    return GENRE_LABELS_ZH[genre] || genre;
  }
  return genre;
}

// Small labelled sets are keyed by locale first, then by the locale's content
// language, then English (`labelFrom`), so the redesigned UI gets Traditional
// Chinese while the legacy UI keeps working with its bare `zh` / `en`.
// The language names are data values (a game's audio/text language), not UI
// chrome, but they are a fixed site-owned set — so every registered locale gets
// its own wording. `pl` must be listed explicitly: with only `en` as fallback a
// Polish interface would print the English name under the Polish "Język" label.
const LANGUAGE_LABELS = {
  en: { zh: "英语", "zh-Hant": "英文", en: "English", pl: "Angielski", ja: "英語", ko: "영어" },
  pl: { zh: "波兰语", "zh-Hant": "波蘭文", en: "Polish", pl: "Polski", ja: "ポーランド語", ko: "폴란드어" }
};

export function getLanguageLabel(language, lan) {
  if (!language) return "";
  const langs = Array.isArray(language) ? language : [language];
  return langs.map((l) => labelFrom(LANGUAGE_LABELS[l], lan) || l).join(" / ");
}
