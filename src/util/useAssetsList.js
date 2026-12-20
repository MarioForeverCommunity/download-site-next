import { buildNameIndex, createCachedResource, normalizeDate, normalizeListKey as normalizeKey, readList } from "./ReadList.js"
import { parseVer } from "./Misc.js"
import { loadImageIndex } from "./ImageUtil.js"

let assetsNameIndex = null

const normalizeAssetEntry = (raw) => {
  const entry = { ...raw }
  if (entry.variants) {
    entry.variants = entry.variants.map((variant) => {
      const variantKey = Object.keys(variant)[0]
      const variantData = variant[variantKey]
      const date = normalizeDate(variantData?.date)
      return {
        [variantKey]: {
          ...variantData,
          date,
          download_url: entry.download_url,
          download_url_alt: entry.download_url_alt,
          code: entry.code,
          code_alt: entry.code_alt,
          source_url: variantData?.source_url === undefined ? entry.source_url : variantData.source_url,
          source_url_alt: variantData?.source_url_alt === undefined ? entry.source_url_alt : variantData.source_url_alt
        }
      }
    })
    entry.currentVer = parseVer(entry.variants[0])
    entry.currentVerStr = Object.keys(entry.variants[0])[0]
    entry.ver = entry.variants
    entry._variantName = entry.currentVerStr
  } else {
    const date = normalizeDate(entry.date)
    entry.currentVer = {
      ver: entry.ver,
      date,
      file_name: entry.file_name,
      download_url: entry.download_url,
      download_url_alt: entry.download_url_alt,
      code: entry.code,
      code_alt: entry.code_alt,
      source_url: entry.source_url,
      source_url_alt: entry.source_url_alt
    }
    entry.currentVerStr = entry.ver
    entry.ver = entry.ver ? [{ [entry.ver]: entry.currentVer }] : []
  }
  return entry
}

const assetsListCache = createCachedResource(async () => {
  const list = await readList("list-assets.yaml")
  if (list.some(entry => entry.image?.endsWith("/"))) await loadImageIndex()
  const entries = list.map((entry) => normalizeAssetEntry(entry))
  assetsNameIndex = buildNameIndex(entries, "name", "name_alt")
  return entries
}, { onReset: () => { assetsNameIndex = null } })

export const ensureAssetsList = () => assetsListCache.load()

export const findAssetsByName = (name) => {
  const target = normalizeKey(name)
  return assetsNameIndex?.get(target) || []
}

export const resolveVariantRaw = (entry, desiredVariant, desiredVer) => {
  if (!entry?.ver || entry.ver.length === 0) return null
  const desiredVariantKey = desiredVariant ? normalizeKey(desiredVariant) : null
  const desiredVerKey = desiredVer ? normalizeKey(desiredVer) : null

  const candidates = entry.ver.filter((verRaw) => {
    const variantKey = Object.keys(verRaw)[0]
    const variantOk = desiredVariantKey ? normalizeKey(variantKey) === desiredVariantKey : true
    if (!variantOk) return false
    if (!desiredVerKey) return true
    const verObj = parseVer(verRaw)
    return normalizeKey(verObj?.ver) === desiredVerKey
  })

  if (candidates.length === 0) return null
  if (candidates.length === 1) return candidates[0]

  candidates.sort((a, b) => {
    const aObj = parseVer(a)
    const bObj = parseVer(b)
    const aTime = aObj?.date instanceof Date ? aObj.date.getTime() : -1
    const bTime = bObj?.date instanceof Date ? bObj.date.getTime() : -1
    return bTime - aTime
  })
  return candidates[0]
}

// 获取变体的显示名称：英文环境优先使用 variant_alt，缺省回退变体原名
export const getVariantDisplayName = (entry, variantName, lan = "zh") => {
  if (!entry || !variantName) return null
  if (lan !== "en") return variantName
  const raw = resolveVariantRaw(entry, variantName, null)
  const data = raw ? raw[Object.keys(raw)[0]] : null
  return data?.variant_alt || variantName
}
