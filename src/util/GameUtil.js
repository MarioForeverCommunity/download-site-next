import { sourceName, downloadName, videoName } from "../config.js"
import { encodeResourceUrl } from "./ResourceUrl.js"
import { normalizedIncludes } from "./SearchUtil.js"
import { SMWP_MW44_URL, normalizeSmwpVersions, usesMw44Folder } from "./SmwpCatalog.js"
import { dataLangOf, localizedField } from "../i18n/index.js"
import { detectPlatform, isMobilePlatform } from "./Misc.js"
import {
  buildMfFileUrl,
  buildMwLevelFileUrl,
  buildMwLevelFileUrlEn,
  buildMwrLevelFileUrl,
  buildMwCupLevelFileUrl,
  buildMwrAuthorFolderUrl,
  buildOriginalMfDownloadUrl,
  MW_LEVEL_BASE_PATH,
  MW_LEVEL_EN_BASE_PATH,
} from "./DownloadRules.js"

export function mfRatingScore(rating = "") {
  return [...rating].filter((mark) => mark === "★").length + (rating.includes("☆") ? 0.5 : 0);
}

export function getOriginalMfDownloadUrl(version, type, locale) {
  const raw = buildOriginalMfDownloadUrl(version, type, dataLangOf(locale));
  return raw ? encodeResourceUrl(raw) : null;
}

export function getSourceLink(item, lan) {
  if (lan == "en" && item.currentVer.source_url_alt) {
    return item.currentVer.source_url_alt;
  }
  return item.currentVer.source_url;
}

export function getSourceLinkValidity(item, lan) {
  if (lan == "en" && item.currentVer.source_url_alt) {
    return !item.currentVer.source_url_invalid_alt;
  }
  return !item.currentVer.source_url_invalid;
}

function sourceDomainMatches(url, domain) {
  try {
    return typeof domain === "string" ? url.includes(domain) : domain.test(url);
  } catch {
    return false;
  }
}

export function matchSourceEntry(url, matches = sourceDomainMatches) {
  if (!url) return null;
  return sourceName.find((entry) => matches(url, entry.domain)) || null;
}

export function getSourceDesc(item, lan) {
  const link = getSourceLink(item, lan);
  if (!link) {
    return null;
  }
  // Keep the classic view's String.match semantics for configured domains.
  const entry = matchSourceEntry(link, (url, domain) => url.match(domain));
  if (entry) return lan == "zh" && entry.desc_zh ? entry.desc_zh : entry.desc_en;
  return link.match(/http[s]?:\/\/([-a-zA-Z0-9@:%._+~#=]{2,256}\.[a-z]{2,6})\b[-a-zA-Z0-9@:%_+.~#?&//=]*/)[1];
}

export function getName(item, lan) {
  if (lan == "en" && item.game_alt != null) {
    return item.game_alt;
  }
  return item.game || item.name;
}

export function getAuthor(item, lan) {
  const ret = lan == "en" && item.author_alt != null ? item.author_alt : item.author;
  if (typeof ret == "object") {
    return ret.join("\n");
  }
  return ret;
}

export function getAuthorList(item, lan) {
  return lan == "en" && item.author_alt != null ? item.author_alt : item.author;
}

export function getStrFromList(src) {
  if (src == null) {
    return null;
  }
  if (typeof src == "object") {
    return src.join("\n");
  }
  return src;
}

function getDownloadInvalidFlag(item, link) {
  if (!item || !item.currentVer || !link) {
    return false;
  }
  const current = item.currentVer;
  if (link === current.download_url_alt) {
    if (current.download_url_invalid_alt !== undefined) {
      return current.download_url_invalid_alt;
    }
    if (current.download_url_alt_invalid !== undefined) {
      return current.download_url_alt_invalid;
    }
    return false;
  }
  if (link === current.download_url) {
    if (current.download_url_invalid !== undefined) {
      return current.download_url_invalid;
    }
    return false;
  }
  return false;
}

function getYsepanNoCodeFlag(item, link) {
  if (!item || !item.currentVer || !link) {
    return false;
  }
  const current = item.currentVer;
  if (link === current.download_url && current.download_url_ysepan_no_code) {
    return true;
  }
  return false;
}

function getDownloadCodeForLink(item, link) {
  if (!item || !item.currentVer || !link) {
    return null;
  }
  const current = item.currentVer;
  if (link === current.download_url_alt) {
    return current.code_alt || null;
  }
  if (link === current.download_url) {
    return current.code || null;
  }
  return null;
}

export function getDownloadInfo(item, link, lan) {
  if (!link) {
    return null;
  }
  const invalid = item ? getDownloadInvalidFlag(item, link) : false;
  const ysepanNoCode = item ? getYsepanNoCodeFlag(item, link) : false;
  const code = item ? getDownloadCodeForLink(item, link) : null;
  const ysepanPattern = /(ysepan|ys168|ysupan)\.com/;
  for (const entry of downloadName) {
    if (link.match(entry.domain)) {
      let desc = lan == "zh" && entry.desc_zh ? entry.desc_zh : entry.desc_en;
      if (entry.show_code == true && code) {
        const isYsepan = ysepanPattern.test(link);
        desc += ` (${lan == "zh" ? (isYsepan ? "密码: " : "提取码: ") : "Code: "}${code})`;
      }
      if (ysepanNoCode) {
        desc += ` (${lan == "zh" ? "暂无法访问" : "Temporarily Unavailable"})`;
      } else if (invalid) {
        desc += ` (${lan == "zh" ? "已失效" : "Invalid"})`;
      }
      const result = {
        url: link,
        desc: desc,
        code: null,
        invalid: Boolean(invalid || ysepanNoCode)
      };
      if (entry.show_code == true && code) {
        result.code = code;
      }
      return result;
    }
  }
  const match = link.match(/http[s]?:\/\/([-a-zA-Z0-9@:%._+~#=]{2,256}\.[a-z]{2,6})\b[-a-zA-Z0-9@:%_+.~#?&//=]*/);
  return {
    url: link,
    desc: match ? match[1] : link,
    code: null,
    // Unrecognized services keep the same plain hostname button as before.
    invalid: false
  };
}

export function getDownloadEntries(item, lan) {
  if (!item || !item.currentVer) {
    return [];
  }
  const links = [];
  // 英文版 + chinese 作品：交换顺序（先 alt 后 main）
  // 英文版 + international 作品：不交换顺序（先 main 后 alt）
  // 中文版：不交换顺序（先 main 后 alt）
  const shouldSwap = lan == "en" && item.type == "chinese";
  if (shouldSwap) {
    if (item.currentVer.download_url_alt) {
      links.push(item.currentVer.download_url_alt);
    }
    if (item.currentVer.download_url) {
      links.push(item.currentVer.download_url);
    }
  } else {
    if (item.currentVer.download_url) {
      links.push(item.currentVer.download_url);
    }
    if (item.currentVer.download_url_alt) {
      links.push(item.currentVer.download_url_alt);
    }
  }
  const result = [];
  for (let i = 0; i < links.length; i++) {
    const info = getDownloadInfo(item, links[i], lan);
    if (info) {
      result.push(info);
    }
  }
  return result;
}

export function getVideoDesc(link, lan) {
  if (!link) {
    return null;
  }
  for (const entry of videoName) {
    if (link.match(entry.domain)) {
      // `localizedField` walks the locale's authored field chain, so a
      // Traditional Chinese interface reads `desc_zh_hant`; the legacy design's
      // bare `zh` / `en` arguments keep returning exactly what they did before.
      return localizedField(entry, "desc", lan) || entry.desc_en || entry.desc_zh;
    }
  }
  return link.match(/http[s]?:\/\/([-a-zA-Z0-9@:%._+~#=]{2,256}\.[a-z]{2,6})\b[-a-zA-Z0-9@:%_+.~#?&//=]*/)[1];
}

export function getVersion(item, lan) {
  if (item.category == "mf") {
    return lan == "en" && item.currentVerStrAlt ? item.currentVerStrAlt : item.currentVerStr
  }
  if (item.category == "mw") {
    return normalizeSmwpVersions(item.smwp_ver).join(" / ") || null;
  }
  return null;
}

// 当前展示版本的平台（小写 slug，供角标判断）。角标必须精确到版本：
// 卡片与列表只根据正在显示的那个版本判断，切换版本后图标随之变化，
// 不再因为任意旧版本存在该平台而一直显示。
export function getMfPlatform(item) {
  if (!item || !item.currentVer) {
    return null;
  }
  return detectPlatform(item.currentVerStr, item.currentVer.file_name, item.currentVer.platform).toLowerCase();
}

export function getResourceURL(item, lan) {
  if (lan == "en") {
    return item.currentVer.file_url_en
  }
  return item.currentVer.file_url_zh
}

export function getAuthorFolderURL(item, author, lan) {
  // 手机游戏（Android / iOS / J2ME）：按平台识别，统一指向手机游戏 / mobile-fangames，不分国内外。
  if (item.currentVer && isMobilePlatform(item.currentVerStr, item.currentVer.file_name, item.currentVer.platform)) {
    const folder = item.author_alias || author || item.first_author;
    if (!folder) {
      return null;
    }
    if (lan == "en") {
      return `https://file.marioforever.net/mario-forever/games/mobile-fangames/${encodeURIComponent(folder)}/`;
    }
    return `https://file.marioforever.net/Mario Forever/手机游戏/${encodeURIComponent(folder)}/`;
  }
  // Mario Worker 作品：标题层与英文资源站不同 —— 中文站分「吧友作品 / Mario Worker 4.4 作品」，
  // 英文站压平成 <作者>/
  if (item.category === 'mw') {
    const folder = author || item.author;
    if (!folder) return null;
    if (lan == 'en') {
      const flat = Array.isArray(folder) ? '合作作品' : folder;
      return `${MW_LEVEL_EN_BASE_PATH}${encodeURIComponent(flat)}/`;
    }
    // MW 4.4 / MW 4.0 作品使用单独的目录
    if (usesMw44Folder(item.smwp_ver)) {
      return `${MW_LEVEL_BASE_PATH}Mario Worker 4.4 作品/${encodeURIComponent(folder)}/`;
    }
    if (folder === '合作作品' || Array.isArray(folder)) {
      return 'https://file.marioforever.net/Mario Worker/合作作品/';
    }
    return `${MW_LEVEL_BASE_PATH}吧友作品/${encodeURIComponent(folder)}/`;
  }
  // 非手机游戏保持原有逻辑
  if (item.type !== "international") {
    return null;
  }
  const folder = item.author_alias || author || item.first_author;
  if (!folder) {
    return null;
  }
  if (lan == "en") {
    return `https://file.marioforever.net/mario-forever/games/international-fangames/${encodeURIComponent(folder)}/`;
  }
  return `https://file.marioforever.net/Mario Forever/国外作品/${encodeURIComponent(folder)}/`;
}

/**
 * 构建 MF 游戏下载链接
 * @param {string} fileName - 文件名
 * @param {object} ver - 版本对象
 * @param {object} entry - 游戏条目
 * @param {string} lan - 语言/来源 ("zh"/"en")
 * @param {boolean} [isDataFile=false] - 是否为数据文件
 * @param {string} [verKey=""] - 版本号文本，供平台识别使用
 * @returns {string|null} 下载 URL
 */
export function getMfFileUrl(fileName, ver, entry, lan, isDataFile = false, verKey = "") {
  const raw = buildMfFileUrl(fileName, ver, entry, lan, isDataFile, verKey)
  return raw ? encodeResourceUrl(raw) : null
}

/**
 * 构建 MWR 关卡在资源站中的下载链接
 * @param {string} author - 作者名（资源站的文件夹名）
 * @param {string} fname - 文件名
 * @returns {string} 资源站 URL
 */
export function getMwrLevelFileUrl(author, fname) {
  return buildMwrLevelFileUrl(author, fname)
}

/**
 * 构建 MWR 作者在资源站中的目录链接
 * @param {string} author - 作者名（资源站的文件夹名）
 * @returns {string} 资源站目录 URL
 */
export function getMwrAuthorFolderUrl(author) {
  return buildMwrAuthorFolderUrl(author)
}

/**
 * 构建 MW 关卡下载链接（英文资源站路径）
 * @param {object} entry - 关卡条目
 * @param {string} fname - 文件名
 * @returns {string|null} 下载 URL
 */
export function getMwLevelFileUrlEn(entry, fname) {
  const raw = buildMwLevelFileUrlEn(entry, fname)
  return raw ? encodeResourceUrl(raw) : null
}

/**
 * 构建 MW 关卡下载链接
 * @param {object} entry - 关卡条目
 * @param {string} fname - 文件名
 * @returns {string} 下载 URL
 */
export function getMwLevelFileUrl(entry, fname) {
  const raw = buildMwLevelFileUrl(entry, fname)
  return raw ? encodeResourceUrl(raw) : null
}

/**
 * 构建 MW 杯关卡下载链接。相对路径来自官网 index.json，写入 list-mwcup.yaml。
 * @param {string} relativePath - 官网相对路径（如 2022年第十一届/初赛/第一题/A1-X.smwl）
 * @param {boolean} en - 是否使用英文资源站镜像
 * @returns {string|null} 下载 URL
 */
export function getMwCupLevelFileUrl(relativePath, en = false) {
  return buildMwCupLevelFileUrl(relativePath, en)
}

/**
 * 将资源站下载链接转换为直链（在 https://file.marioforever.net/ 后插入 d/）
 * 不适用的情况（file_name 以斜杠结尾的条目判断方法与直链相同）：
 * - 非资源站链接（如网盘等）
 * - 目录条目（file_name 以斜杠结尾，生成的 URL 也以斜杠结尾）
 * - SMWP MW 4.4 的文件夹链接
 * @param {string} url - 原始 URL
 * @returns {string} 直链 URL
 */
export function toResourceDirectUrl(url) {
  if (!url || typeof url !== "string") return url;
  if (!url.startsWith("https://file.marioforever.net/")) return url;
  if (url.endsWith("/")) return url;
  if (url === SMWP_MW44_URL) return url;
  return url.replace("https://file.marioforever.net/", "https://file.marioforever.net/d/");
}

export function getDataResourceURL(item, lan) {
  if (lan == "en") {
    return item.currentVer.data_file_url_en
  }
  return item.currentVer.data_file_url_zh
}

export function hasDownloadableContent(item) {
  if (!item || !item.currentVer) {
    return false;
  }
  const hasDownloadUrl = item.currentVer.download_url || item.currentVer.download_url_alt;
  const hasFileName = item.currentVer.file_name;
  const hasFileUrl = item.currentVer.file_url_zh || item.currentVer.file_url_en || item.currentVer.file_url;
  const hasFileUrls = item.file_urls && item.file_urls.length > 0;
  const hasDataDownloadUrl = item.currentVer.data_download_url || item.currentVer.data_download_url_alt;
  const hasDataFileName = item.currentVer.data_file_name;
  const hasDataFileUrl = item.currentVer.data_file_url_zh || item.currentVer.data_file_url_en;
  return hasDownloadUrl || hasFileName || hasFileUrl || hasFileUrls || hasDataDownloadUrl || hasDataFileName || hasDataFileUrl;
}

export function filterList(target, aliasList) {
  if (aliasList == null) {
    return false;
  }
  for (const alias of aliasList) {
    if (normalizedIncludes(alias, target)) {
      return true;
    }
  }
  return false;
}

export function processFileNamesWithVolumes(fileNames) {
  if (!fileNames || !Array.isArray(fileNames)) {
    return fileNames ? [processSingleFileName(fileNames)] : [];
  }

  const processed = fileNames.map((fn, idx) => {
    if (fn == null) return null;
    return {
      original: fn,
      index: idx
    };
  }).filter(item => item !== null);

  const displayNames = processed.map(item => {
    let displayName = item.original.split('/').pop();
    displayName = removeExtensions(displayName);
    try {
      displayName = decodeURIComponent(displayName);
    } catch (error) {
      console.error('Failed to decode URI component:', displayName, error);
    }
    return { ...item, displayName };
  });

  const nameGroups = new Map();
  displayNames.forEach((item, i) => {
    const baseName = getBaseNameWithoutVolume(item.displayName);
    if (!nameGroups.has(baseName)) {
      nameGroups.set(baseName, []);
    }
    nameGroups.get(baseName).push({ ...item, originalIndex: i });
  });

  const result = new Array(displayNames.length);

  nameGroups.forEach((group, baseName) => {
    if (group.length > 1) {
      const volumePattern = /\.(7z|rar|zip)\.(\d+)$/i;
      group.forEach(item => {
        const match = item.original.match(volumePattern);
        if (match) {
          const volumeNum = parseInt(match[2], 10);
          result[item.originalIndex] = `${baseName} (分卷 ${volumeNum})`;
        } else {
          result[item.originalIndex] = item.displayName;
        }
      });
    } else {
      result[group[0].originalIndex] = group[0].displayName;
    }
  });

  return result;
}

function processSingleFileName(fileName) {
  let displayName = fileName.split('/').pop();
  displayName = removeExtensions(displayName);
  try {
    displayName = decodeURIComponent(displayName);
  } catch (error) {
    console.error('Failed to decode URI component:', displayName, error);
  }
  return displayName;
}

function removeExtensions(fileName) {
  const volumePattern = /\.(7z|rar|zip)\.\d+$/i;
  if (volumePattern.test(fileName)) {
    return fileName.replace(volumePattern, '');
  }
  return fileName.replace(/\.[^.]*$/, '');
}

function getBaseNameWithoutVolume(displayName) {
  const volumePattern = /\s*\(分卷 \d+\)$/;
  return displayName.replace(volumePattern, '');
}

export function getCodeLabel(link, lan) {
  const ysepanPattern = /(ysepan|ys168|ysupan)\.com/;
  const isYsepan = link && ysepanPattern.test(link);
  return lan == "zh" ? (isYsepan ? "密码" : "提取码") : "Code";
}
