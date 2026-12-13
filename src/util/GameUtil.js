import { sourceName, downloadName, videoName } from "../config.js"
import { encodeResourceUrl } from "./ResourceUrl.js"
import { normalizedIncludes } from "./SearchUtil.js"
import { SmwpVersions } from "./SmwpVersions.js"
import { localizedField } from "../i18n/index.js"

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

export function getSourceDesc(item, lan) {
  const link = getSourceLink(item, lan);
  if (!link) {
    return null;
  }
  for (const entry of sourceName) {
    if (link.match(entry.domain)) {
      return lan == "zh" && entry.desc_zh ? entry.desc_zh : entry.desc_en;
    }
  }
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
        code: null
      };
      if (entry.show_code == true && code) {
        result.code = code;
      }
      return result;
    }
  }
  const match = link.match(/http[s]?:\/\/([-a-zA-Z0-9@:%._+~#=]{2,256}\.[a-z]{2,6})\b[-a-zA-Z0-9@:%_+.~#?&//=]*/);
  if (match) {
    return {
      url: link,
      desc: match[1],
      code: null
    };
  }
  return {
    url: link,
    desc: link,
    code: null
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

export function getDownloadLink(item, lan) {
  const entries = getDownloadEntries(item, lan);
  if (entries.length == 0) {
    return null;
  }
  if (lan == "en" && item.currentVer && item.currentVer.download_url_alt) {
    for (let i = 0; i < entries.length; i++) {
      if (entries[i].url == item.currentVer.download_url_alt) {
        return entries[i].url;
      }
    }
  }
  return entries[0].url;
}

export function getDownloadLinkValidity(item, lan) {
  const link = getDownloadLink(item, lan);
  if (!link) {
    return false;
  }
  return !getDownloadInvalidFlag(item, link);
}

export function getDownloadDesc(item, lan) {
  const link = getDownloadLink(item, lan);
  if (!link) {
    return null;
  }
  const info = getDownloadInfo(item, link, lan);
  if (!info) {
    return null;
  }
  return info.desc;
}

export function getDownloadCode(item, lan) {
  const entries = getDownloadEntries(item, lan);
  for (let i = 0; i < entries.length; i++) {
    if (entries[i].code) {
      return entries[i].code;
    }
  }
  return null;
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
    return item.smwp_ver;
  }
  return null;
}

// 平台判定（版本级），全站唯一实现：旧版目录页的平台筛选、新版记录模型
// （src/util/next/records.js）与卡片 / 列表的平台角标都调用它，避免规则漂移。
// 版本号或文件名含 linux / macOS / android / ios（含 ipados），或对应的压缩包 /
// 镜像 / 移动端安装包扩展名。iOS 作品尚未收录，规则先留好，后续放上 .ipa 即可识别。
export function detectPlatform(verKey, fileName) {
  const verLower = String(verKey || "").toLowerCase();
  const rawName = Array.isArray(fileName) ? fileName[0] : fileName;
  const fileLower = String(rawName || "").toLowerCase();
  // iOS 标记必须是独立词（"iOS"、"iOS 版"、"(iOS)"）：文件名里的 "Marios"、
  // "studios" 只是恰好含 ios 三个字母，不能算 iOS 作品。
  const iosWord = /(^|[^a-z])(ios|ipados)([^a-z]|$)/;
  if (verLower.includes("linux") || fileLower.includes("linux") ||
      fileLower.endsWith(".tar.xz") || fileLower.endsWith(".tar.gz") || fileLower.endsWith(".tgz")) {
    return "Linux";
  }
  if (verLower.includes("macos") || fileLower.includes("macos") || fileLower.endsWith(".dmg")) {
    return "macOS";
  }
  if (verLower.includes("android") || fileLower.includes("android") || fileLower.endsWith(".apk")) {
    return "Android";
  }
  // iOS / iPadOS：版本号或文件名带独立标记，或 App Store 安装包（.ipa）。
  if (iosWord.test(verLower) || iosWord.test(fileLower) || fileLower.endsWith(".ipa")) {
    return "iOS";
  }
  if (fileLower.endsWith(".jar")) {
    return "J2ME";
  }
  return "Windows";
}

// 当前展示版本的平台（小写 slug，供角标判断）。角标必须精确到版本：
// 卡片与列表只根据正在显示的那个版本判断，切换版本后图标随之变化，
// 不再因为任意旧版本存在该平台而一直显示。
export function getMfPlatform(item) {
  if (!item || !item.currentVer) {
    return null;
  }
  return detectPlatform(item.currentVerStr, item.currentVer.file_name).toLowerCase();
}

export function getResourceURL(item, lan) {
  if (lan == "en") {
    return item.currentVer.file_url_en
  }
  return item.currentVer.file_url_zh
}

export function getAuthorFolderURL(item, author, lan) {
  // Android 游戏：统一指向 mobile-fangames，不分国内外。
  // `file_name` 可为数组（分卷 / 多文件），.apk 判断任一文件命中即可。
  const fileNames = item.currentVer && item.currentVer.file_name
    ? (Array.isArray(item.currentVer.file_name) ? item.currentVer.file_name : [item.currentVer.file_name])
    : [];
  if (fileNames.some((name) => String(name).toLowerCase().endsWith('.apk'))) {
    const folder = item.author_alias || author || item.first_author;
    if (!folder) {
      return null;
    }
    if (lan == "en") {
      return `https://file.marioforever.net/mario-forever/games/mobile-fangames/${encodeURIComponent(folder)}/`;
    }
    return `https://file.marioforever.net/Mario Forever/安卓游戏/${encodeURIComponent(folder)}/`;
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
    if (item.smwp_ver === 'MW 4.4' || item.smwp_ver === 'MW 4.0') {
      return `${MW_LEVEL_BASE_PATH}Mario Worker 4.4 作品/${encodeURIComponent(folder)}/`;
    }
    if (folder === '合作作品' || Array.isArray(folder)) {
      return 'https://file.marioforever.net/Mario Worker/合作作品/';
    }
    return `${MW_LEVEL_BASE_PATH}吧友作品/${encodeURIComponent(folder)}/`;
  }
  // 非 Android 保持原有逻辑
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

// MF 游戏资源站基础路径
const MF_FILE_BASE_PATHS_ZH = {
  android: "https://file.marioforever.net/Mario Forever/安卓游戏/",
  repackaged: "https://file.marioforever.net/Mario Forever/重打包作品/",
  chinese: "https://file.marioforever.net/Mario Forever/国内作品/",
  international: "https://file.marioforever.net/Mario Forever/国外作品/"
}

const MF_FILE_BASE_PATHS_EN = {
  android: "https://file.marioforever.net/mario-forever/games/mobile-fangames/",
  repackaged: "https://file.marioforever.net/mario-forever/games/repackaged-fangames/",
  chinese: "https://file.marioforever.net/mario-forever/games/chinese-fangames/",
  international: "https://file.marioforever.net/mario-forever/games/international-fangames/"
}

/**
 * 构建 MF 游戏下载链接
 * @param {string} fileName - 文件名
 * @param {object} ver - 版本对象
 * @param {object} entry - 游戏条目
 * @param {string} lan - 语言/来源 ("zh"/"en")
 * @param {boolean} [isDataFile=false] - 是否为数据文件
 * @returns {string|null} 下载 URL
 */
export function getMfFileUrl(fileName, ver, entry, lan, isDataFile = false) {
  if (!fileName) return null
  // 数据文件需同时检查自身与主文件是否为 APK
  const isApk = isDataFile
    ? (fileName.toLowerCase().endsWith(".apk") || (ver.file_name && ver.file_name.toLowerCase().endsWith(".apk")))
    : fileName.toLowerCase().endsWith(".apk")

  // 只有 .apk 走移动端目录。.ipa（iOS）暂时与普通作品放在同一套国内 / 国外 /
  // 重打包目录，不并入 mobile-fangames；以后要迁移时前端与
  // scripts/generate-api.js 必须同步修改，否则网页与 API 会给出不同链接。
  const paths = lan === "zh" ? MF_FILE_BASE_PATHS_ZH : MF_FILE_BASE_PATHS_EN

  if (isApk) {
    return encodeResourceUrl(`${paths.android}${entry.first_author}/${fileName}`)
  }
  if (ver.repacker) {
    return encodeResourceUrl(`${paths.repackaged}${fileName}`)
  }
  if (entry.type === "chinese") {
    const year = ver.date instanceof Date ? ver.date.toISOString().split("-")[0] : ""
    return encodeResourceUrl(`${paths.chinese}${year}/${fileName}`)
  }
  if (entry.type === "international") {
    return encodeResourceUrl(`${paths.international}${entry.first_author}/${fileName}`)
  }
  return null
}

// MW 关卡资源站基础路径
// MWR 作品在资源站上的目录：https://file.marioforever.net/mario-worker/levels/<作者>/<文件名>
// 不分中英文（资源站同一套路径），也没有 MW 的「吧友作品 / 合作作品」分层。
const MWR_LEVEL_BASE_PATH = "https://file.marioforever.net/mario-worker/levels/"

/**
 * 构建 MWR 关卡在资源站中的下载链接
 * @param {string} author - 作者名（资源站的文件夹名）
 * @param {string} fname - 文件名
 * @returns {string} 资源站 URL
 */
export function getMwrLevelFileUrl(author, fname) {
  const folder = String(author || "").trim()
  if (!folder || !fname) return null
  return `${MWR_LEVEL_BASE_PATH}${encodeURIComponent(folder)}/${encodeURIComponent(fname)}`
}

/**
 * 构建 MWR 作者在资源站中的目录链接
 * @param {string} author - 作者名（资源站的文件夹名）
 * @returns {string} 资源站目录 URL
 */
export function getMwrAuthorFolderUrl(author) {
  const folder = String(author || "").trim()
  if (!folder) return null
  return `${MWR_LEVEL_BASE_PATH}${encodeURIComponent(folder)}/`
}

const MW_LEVEL_BASE_PATH = "https://file.marioforever.net/Mario Worker/"
// English File Hub path for the same levels: one flat folder per author, no
// 吧友作品 / Mario Worker 4.4 作品 tiers. Collaborations keep the 合作作品 folder name
// because that is the literal directory on the hub.
const MW_LEVEL_EN_BASE_PATH = "https://file.marioforever.net/mario-worker/levels/"
// MW 杯关卡单独托管在 Mario Worker 杯目录下，中英文资源站各有一个镜像路径。
const MWCUP_LEVEL_BASE_PATH = "https://file.marioforever.net/Mario%20Worker/Mario%20Worker%20%E6%9D%AF/"
const MWCUP_LEVEL_BASE_PATH_EN = "https://file.marioforever.net/mario-worker/levels/Mario%20Worker%20Cup/"
const SMWP_BASE_PATH = "https://file.marioforever.net/smwp/"
const SMWP_MW44_URL = encodeResourceUrl("https://file.marioforever.net/Mario Worker/原版 Mario Worker 下载")

// Encode one path without escaping its separators: `file_name` may point into a
// sub-folder ("116的小作/xxx.smwl").
function encodePath(value) {
  return String(value).split("/").map(encodeURIComponent).join("/")
}

/**
 * 构建 MW 关卡下载链接（英文资源站路径）
 * @param {object} entry - 关卡条目
 * @param {string} fname - 文件名
 * @returns {string|null} 下载 URL
 */
export function getMwLevelFileUrlEn(entry, fname) {
  const author = Array.isArray(entry.author) ? "合作作品" : entry.author
  if (!author || !fname) return null
  return encodeResourceUrl(`${MW_LEVEL_EN_BASE_PATH}${encodeURIComponent(author)}/${fname}`)
}

/**
 * 构建 MW 关卡下载链接
 * @param {object} entry - 关卡条目
 * @param {string} fname - 文件名
 * @returns {string} 下载 URL
 */
export function getMwLevelFileUrl(entry, fname) {
  const author = Array.isArray(entry.author) ? "合作作品" : entry.author
  if (entry.smwp_ver === "MW 4.4" || entry.smwp_ver === "MW 4.0") {
    return encodeResourceUrl(`${MW_LEVEL_BASE_PATH}Mario Worker 4.4 作品/${author}/${fname}`)
  }
  const folder = author === "合作作品" ? "合作作品" : `吧友作品/${author}`
  return encodeResourceUrl(`${MW_LEVEL_BASE_PATH}${folder}/${fname}`)
}

/**
 * 构建 MW 杯关卡下载链接。相对路径来自官网 index.json，写入 list-mwcup.yaml。
 * @param {string} relativePath - 官网相对路径（如 2022年第十一届/初赛/第一题/A1-X.smwl）
 * @param {boolean} en - 是否使用英文资源站镜像
 * @returns {string|null} 下载 URL
 */
export function getMwCupLevelFileUrl(relativePath, en = false) {
  if (!relativePath) return null
  const base = en ? MWCUP_LEVEL_BASE_PATH_EN : MWCUP_LEVEL_BASE_PATH
  return `${base}${encodePath(relativePath)}`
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

/**
 * 构建 SMWP 下载链接
 * @param {object} entry - 关卡条目
 * @returns {string|null} SMWP 下载 URL
 */
export function getSmwpUrl(entry) {
  if (SmwpVersions[entry.smwp_ver]) {
    return `${SMWP_BASE_PATH}${SmwpVersions[entry.smwp_ver]}`;
  }
  if (entry.smwp_ver === "MW 4.4") {
    return SMWP_MW44_URL;
  }
  return null;
}

/**
 * 构建 SMWP 音乐包（数据包）下载链接
 * v1.5.0+: Data.7z；v1.4.0~1.4.5: Data.zip；更低版本和 MW 4.4 无数据包
 * @param {object} entry - 关卡条目
 * @returns {string|null} 数据包下载 URL
 */
export function getSmwpDataUrl(entry) {
  if (!entry.smwp_ver || entry.smwp_ver === "MW 4.4") return null;
  if (!SmwpVersions[entry.smwp_ver]) return null;

  const parts = entry.smwp_ver.replace(/^v/, "").split(".").map(Number);
  const major = parts[0] || 0;
  const minor = parts[1] || 0;

  let dataFile;
  if (major > 1 || (major === 1 && minor >= 5)) {
    dataFile = "Data.7z";
  } else if (major === 1 && minor === 4) {
    dataFile = "Data.zip";
  } else {
    return null;
  }

  return `${SMWP_BASE_PATH}${dataFile}`;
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
