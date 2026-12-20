import { encodeResourceUrl } from "./ResourceUrl.js"
import { hasInvalidUrlMarker, unwrapInvalidUrl } from "./DownloadRules.js"

export function getAssetSource(asset, lan) {
  const version = asset.currentVer || asset
  const primary = { raw: version.source_url === undefined ? asset.source_url : version.source_url, invalid: version.source_url_invalid || asset.source_url_invalid }
  const alt = { raw: version.source_url_alt === undefined ? asset.source_url_alt : version.source_url_alt, invalid: version.source_url_invalid_alt || asset.source_url_invalid_alt }
  const links = (lan === "en" ? [alt, primary] : [primary, alt])
    .filter(({ raw }) => raw)
    .map(({ raw, invalid }) => ({
      url: unwrapInvalidUrl(raw).url,
      invalid: hasInvalidUrlMarker(raw, invalid),
    }))
    .filter(({ url }) => url)
  return links.find(({ invalid }) => !invalid) || links[0] || null
}

// Base paths for asset downloads from community resource site (社区资源站)
const ASSET_BASE_PATHS = {
  effect: "https://file.marioforever.net/Mario Forever/引擎/CTF特效/",
  addon: "https://file.marioforever.net/Mario Forever/引擎/拓展资源包/",
  sprite: "https://file.marioforever.net/Mario Forever/游戏素材/",
  tool: "https://file.marioforever.net/Mario Forever/游戏工具/",
  mwtool: "https://file.marioforever.net/Mario Worker/辅助工具/"
}

// 引擎类型基础路径
const ENGINE_BASE_PATH = "https://file.marioforever.net/Mario Forever/引擎/"

// 英文路径（后缀与原对象存储 CDN 一致，域名换为资源站 file.marioforever.net）
const ASSET_BASE_PATHS_EN = {
  effect: "https://file.marioforever.net/mario-forever/engines/clickteam-fusion-effects/",
  addon: "https://file.marioforever.net/mario-forever/engines/resource-packs/",
  sprite: "https://file.marioforever.net/mario-forever/resources/",
  tool: "https://file.marioforever.net/mario-forever/tools/",
  mwtool: "https://file.marioforever.net/mario-worker/tools/"
}

const ENGINE_BASE_PATH_EN = "https://file.marioforever.net/mario-forever/engines/"

/**
 * 根据资源类型、文件名（及可选路径）构建下载链接
 * @param {string} type - 资源类型
 * @param {string} fileName - 文件名
 * @param {string} [path=""] - 中文子路径
 * @param {string} [lan="zh"] - 语言 ("zh"/"en")，en 使用英文路径
 * @param {string} [pathAlt=""] - 英文子路径
 * @returns {string|null} 完整的 URL
 */
export function getAssetFileUrl(type, fileName, path = "", lan = "zh", pathAlt = "") {
  if (!fileName) return null
  if (type === "editor") {
    const zhPath = path?.trim().replace(/^\/+|\/+$/g, "")
    const enPath = pathAlt?.trim().replace(/^\/+|\/+$/g, "")
    if (enPath && (lan === "en" || !zhPath)) {
      return encodeResourceUrl(`https://file.marioforever.net/mario-worker/${enPath}/${fileName}`)
    }
    return zhPath ? encodeResourceUrl(`https://file.marioforever.net/Mario Worker/${zhPath}/${fileName}`) : null
  }
  if (type === "engine") {
    const directory = lan === "en" ? pathAlt || path : path
    const pathPart = directory ? directory + "/" : ""
    const basePath = lan === "en" ? ENGINE_BASE_PATH_EN : ENGINE_BASE_PATH
    return encodeResourceUrl(`${basePath}${pathPart}${fileName}`)
  }
  const baseUrl = lan === "en" ? ASSET_BASE_PATHS_EN[type] : ASSET_BASE_PATHS[type]
  return baseUrl ? encodeResourceUrl(baseUrl + fileName) : null
}

/**
 * 获取资源文件的展示名称（去除路径与扩展名）
 * @param {string} fileName - 原始文件名
 * @returns {string} 展示名称
 */
function getAssetFileDisplayName(fileName) {
  let displayFileName = fileName.split("/").pop()
  displayFileName = displayFileName.replace(/\.[^.]*$/, "")
  return displayFileName
}

/**
 * 为资源条目生成下载链接列表
 * @param {object} assetEntry - 资源条目，需包含 currentVer.file_name 与 type
 * @param {string} [lan="zh"] - 语言 ("zh"/"en")，en 使用英文路径与 path_alt
 * @param {string} [baseName] - 可选的按钮名称覆盖（新版用界面语言的下载文案）
 * @returns {Array<{name: string, url: string}>} 下载链接列表
 */
export function getAssetResourceURLs(assetEntry, lan = "zh", baseName) {
  if (!assetEntry?.currentVer || !assetEntry.currentVer.file_name) {
    return []
  }
  const fileNames = Array.isArray(assetEntry.currentVer.file_name)
    ? assetEntry.currentVer.file_name.filter(fn => fn != null)
    : [assetEntry.currentVer.file_name]

  const siteName = baseName || (lan === "en" ? "Community File Hub" : "社区资源站")

  return fileNames.flatMap((fileName) => {
    const url = getAssetFileUrl(assetEntry.type, fileName, assetEntry.path, lan, assetEntry.path_alt)
    if (!url && assetEntry.type === "editor") return []
    const displayFileName = getAssetFileDisplayName(fileName)
    return [{
      name: fileNames.length > 1 ? `${siteName} (${displayFileName})` : siteName,
      url
    }]
  })
}
