import { isMobilePlatform } from "./Misc.js";
import { usesMw44Folder } from "./SmwpCatalog.js";

export const FILE_HUB_HOST = "file.marioforever.net";
const FILE_HUB = `https://${FILE_HUB_HOST}/`;

export function unwrapInvalidUrl(url) {
  const value = String(url || "");
  if (!value.startsWith("~")) return { url: value, invalid: false };
  return { url: value.slice(1), invalid: true };
}

export function hasInvalidUrlMarker(url, invalid = false) {
  return invalid === true || String(url || "").startsWith("~");
}

export function isFileHubLink(url) {
  const value = unwrapInvalidUrl(url).url;
  if (!value) return false;
  try {
    return new URL(value).hostname.toLowerCase() === FILE_HUB_HOST;
  } catch (_e) {
    return false;
  }
}

export function extractFileHubPath(url) {
  const value = unwrapInvalidUrl(url).url;
  if (!value || !isFileHubLink(value)) return null;
  try {
    const pathname = decodeURIComponent(new URL(value).pathname);
    return pathname.startsWith("/d/") ? pathname.slice(3) : pathname;
  } catch (_e) {
    return null;
  }
}

// Softendo titles whose files live in the Mario Worker trees.
export function isSoftendoWorkerGame(gameName) {
  return /Mario Worker/i.test(String(gameName || ""));
}

export function getSoftendoWorkerBase(gameName, language) {
  if (!isSoftendoWorkerGame(gameName)) return null;

  const base = language === "zh"
    ? `${FILE_HUB}Mario Worker/原版 Mario Worker 下载/`
    : `${FILE_HUB}mario-worker/original-mw/`;

  return {
    installer: base,
    portable: base,
    portable_exe: base,
    portable_swf: base,
    portable_zip: base,
    kliktopia: base,
  };
}

const MF_FILE_BASE_PATHS_ZH = {
  android: `${FILE_HUB}Mario Forever/手机游戏/`,
  repackaged: `${FILE_HUB}Mario Forever/重打包作品/`,
  chinese: `${FILE_HUB}Mario Forever/国内作品/`,
  international: `${FILE_HUB}Mario Forever/国外作品/`,
};

const MF_FILE_BASE_PATHS_EN = {
  android: `${FILE_HUB}mario-forever/games/mobile-fangames/`,
  repackaged: `${FILE_HUB}mario-forever/games/repackaged-fangames/`,
  chinese: `${FILE_HUB}mario-forever/games/chinese-fangames/`,
  international: `${FILE_HUB}mario-forever/games/international-fangames/`,
};

export const MW_LEVEL_BASE_PATH = `${FILE_HUB}Mario Worker/`;
export const MW_LEVEL_EN_BASE_PATH = `${FILE_HUB}mario-worker/levels/`;
const MWR_LEVEL_BASE_PATH = `${FILE_HUB}mario-worker/levels/`;
const MWCUP_LEVEL_BASE_PATH = `${FILE_HUB}Mario%20Worker/Mario%20Worker%20%E6%9D%AF/`;
const MWCUP_LEVEL_BASE_PATH_EN = `${FILE_HUB}mario-worker/levels/Mario%20Worker%20Cup/`;

function isoYear(value) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.getUTCFullYear().toString();
}

function encodePath(value) {
  return String(value).split("/").map(encodeURIComponent).join("/");
}

export function buildMfFileUrl(fileName, ver, entry, lan, isDataFile = false, verKey = "") {
  if (!fileName) return null;
  const platformFile = isDataFile ? (ver.file_name || fileName) : fileName;
  const isMobile = isMobilePlatform(verKey, platformFile, ver.platform);
  const paths = lan === "zh" ? MF_FILE_BASE_PATHS_ZH : MF_FILE_BASE_PATHS_EN;
  const linkedFileName = ver.repacker ? String(fileName).replace(/^old-versions\//, "") : fileName;
  if (isMobile) return `${paths.android}${entry.first_author}/${linkedFileName}`;
  if (ver.repacker) return `${paths.repackaged}${entry.first_author}/${linkedFileName}`;
  if (entry.type === "chinese") return `${paths.chinese}${isoYear(ver.date)}/${linkedFileName}`;
  if (entry.type === "international") return `${paths.international}${entry.first_author}/${linkedFileName}`;
  return null;
}

export function buildMwLevelFileUrl(entry, fileName) {
  const author = Array.isArray(entry.author) ? "合作作品" : entry.author;
  if (!author || !fileName) return null;
  if (usesMw44Folder(entry.smwp_ver)) {
    return `${MW_LEVEL_BASE_PATH}Mario Worker 4.4 作品/${author}/${fileName}`;
  }
  const folder = author === "合作作品" ? "合作作品" : `吧友作品/${author}`;
  return `${MW_LEVEL_BASE_PATH}${folder}/${fileName}`;
}

export function buildMwLevelFileUrlEn(entry, fileName) {
  const author = Array.isArray(entry.author) ? "合作作品" : entry.author;
  if (!author || !fileName) return null;
  return `${MW_LEVEL_EN_BASE_PATH}${encodeURIComponent(author)}/${fileName}`;
}

export function buildMwrLevelFileUrl(author, fileName) {
  const folder = String(author || "").trim();
  if (!folder || !fileName) return null;
  return `${MWR_LEVEL_BASE_PATH}${encodeURIComponent(folder)}/${encodeURIComponent(fileName)}`;
}

export function buildMwrAuthorFolderUrl(author) {
  const folder = String(author || "").trim();
  return folder ? `${MWR_LEVEL_BASE_PATH}${encodeURIComponent(folder)}/` : null;
}

export function buildMwCupLevelFileUrl(relativePath, english = false) {
  if (!relativePath) return null;
  const base = english ? MWCUP_LEVEL_BASE_PATH_EN : MWCUP_LEVEL_BASE_PATH;
  return `${base}${encodePath(relativePath)}`;
}

const ORIGINAL_MF_BASE_URLS = {
  zh: {
    installer: `${FILE_HUB}Mario Forever/Mario Forever 全版本下载/安装版/`,
    portable: `${FILE_HUB}Mario Forever/Mario Forever 全版本下载/绿色版/`,
    nsmfInstaller: `${FILE_HUB}Mario Forever/New Super Mario Forever 下载/安装版/`,
  },
  en: {
    installer: `${FILE_HUB}mario-forever/games/original-mf/installer/`,
    portable: `${FILE_HUB}mario-forever/games/original-mf/portable/`,
    nsmfInstaller: `${FILE_HUB}mario-forever/games/softendo/installer/`,
  },
};

export function buildOriginalMfDownloadUrl(version, type, language) {
  if (!version?.[type]) return null;
  const urls = ORIGINAL_MF_BASE_URLS[language] || ORIGINAL_MF_BASE_URLS.en;
  const base = type === "installer" && version.nsmf ? urls.nsmfInstaller : urls[type];
  return base ? `${base}${version[type]}` : null;
}

const SOFTENDO_BASE_EN = {
  mario: {
    installer: `${FILE_HUB}mario-forever/games/softendo/installer/`,
    portable: `${FILE_HUB}mario-forever/games/softendo/portable/`,
  },
  mff: {
    installer: `${FILE_HUB}mario-forever/games/softendo/flash/exe-installer/`,
    portable_swf: `${FILE_HUB}mario-forever/games/softendo/flash/swf/mario-forever-flash/`,
    portable_exe: `${FILE_HUB}mario-forever/games/softendo/flash/exe/`,
  },
  flash: {
    installer: `${FILE_HUB}mario-forever/games/softendo/flash/exe-installer/`,
    portable_swf: `${FILE_HUB}mario-forever/games/softendo/flash/swf/other/`,
    portable_exe: `${FILE_HUB}mario-forever/games/softendo/flash/exe/`,
    portable_zip: `${FILE_HUB}mario-forever/games/softendo/flash/zip/`,
  },
  "non-mario": {
    installer: `${FILE_HUB}mario-forever/games/softendo/non-mario/installer/`,
    portable: `${FILE_HUB}mario-forever/games/softendo/non-mario/portable/`,
    kliktopia: `${FILE_HUB}mario-forever/games/softendo/non-mario/portable/kliktopia-repackage/`,
  },
  banesoft: {
    installer: `${FILE_HUB}mario-forever/games/banesoft/installer/`,
    portable: `${FILE_HUB}mario-forever/games/banesoft/portable/`,
  },
};

const SOFTENDO_BASE_ZH = {
  mario: {
    installer: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/安装版/`,
    portable: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/绿色版/`,
  },
  mff: {
    installer: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/flash/exe-installer/`,
    portable_swf: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/flash/swf/mario-forever-flash/`,
    portable_exe: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/flash/exe/`,
  },
  flash: {
    installer: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/flash/exe-installer/`,
    portable_swf: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/flash/swf/other/`,
    portable_exe: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/flash/exe/`,
    portable_zip: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/flash/zip/`,
  },
  "non-mario": {
    installer: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/non-mario/installer/`,
    portable: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/non-mario/portable/`,
    kliktopia: `${FILE_HUB}Mario Forever/Softendo 其他游戏下载/non-mario/portable/kliktopia-repackage/`,
  },
  banesoft: {
    installer: `${FILE_HUB}Mario Forever/Banesoft 相关游戏下载/安装版/`,
    portable: `${FILE_HUB}Mario Forever/Banesoft 相关游戏下载/绿色版/`,
  },
};

const NSMF_URLS_ZH = {
  installer: `${FILE_HUB}Mario Forever/New Super Mario Forever 下载/安装版/`,
  portable: `${FILE_HUB}Mario Forever/New Super Mario Forever 下载/绿色版/`,
};

function getSoftendoBaseUrls(type, language, nsmf, gameName) {
  const workerBase = getSoftendoWorkerBase(gameName, language);
  if (workerBase) return workerBase;
  if (nsmf && language === "zh") return NSMF_URLS_ZH;
  return language === "zh" ? SOFTENDO_BASE_ZH[type] : SOFTENDO_BASE_EN[type];
}

export function isKliktopiaRepackage(verKey) {
  return Boolean(verKey && String(verKey).toLowerCase().includes("kliktopia repackage"));
}

function collectPortableItems(value, kind) {
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === "string").map((fileName) => ({ kind, fileName }));
  }
  return typeof value === "string" ? [{ kind, fileName: value }] : [];
}

export function softendoPortableItems(type, portable, nsmf, verKey, gameName) {
  if (!portable || !getSoftendoBaseUrls(type, "en", nsmf, gameName)) return [];
  if (typeof portable === "string") return [{ kind: "portable", fileName: portable }];
  const result = [];
  if (portable.exe) result.push(...collectPortableItems(portable.exe, "exe"));
  if (portable.swf) result.push(...collectPortableItems(portable.swf, "swf"));
  if (portable.zip) result.push(...collectPortableItems(portable.zip, "zip"));
  if (result.length === 0 && typeof portable === "object") {
    for (const key of Object.keys(portable)) {
      const value = portable[key];
      if (typeof value === "string" || Array.isArray(value)) {
        result.push(...collectPortableItems(value, key));
      }
    }
  }
  return result;
}

export function buildSoftendoPortableUrl(type, kind, fileName, language, nsmf, verKey, gameName) {
  const urls = getSoftendoBaseUrls(type, language, nsmf, gameName);
  if (!urls) return null;
  const useKliktopia = type === "non-mario" && isKliktopiaRepackage(verKey);
  const defaultBaseUrl = useKliktopia ? (urls.kliktopia || urls.portable) : urls.portable;
  let baseUrl;
  if (kind === "exe") baseUrl = urls.portable_exe || defaultBaseUrl;
  else if (kind === "swf") baseUrl = type === "mff" ? urls.portable_swf : (urls.portable_swf || defaultBaseUrl);
  else if (kind === "zip") baseUrl = urls.portable_zip || defaultBaseUrl;
  else baseUrl = defaultBaseUrl || urls.portable_zip || urls.portable_exe;
  return baseUrl ? `${baseUrl}${fileName}` : null;
}

export function buildSoftendoInstallerUrl(type, fileName, language, nsmf, gameName) {
  if (!fileName) return null;
  const urls = getSoftendoBaseUrls(type, language, nsmf, gameName);
  return urls?.installer ? `${urls.installer}${fileName}` : null;
}
