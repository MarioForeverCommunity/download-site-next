import { buildNameIndex, createCachedResource, normalizeDate, normalizeListKey as normalizeKey, readList } from "./ReadList.js"
import { parseVer, isMobilePlatform, normalizeMfLanguageInfo } from "./Misc.js"
import { getMfFileUrl } from "./GameUtil.js"
import { unwrapInvalidUrl } from "./DownloadRules.js"
import { withMfAutoTags } from "./MfTagRules.js"

let mfNameIndex = null

export const withAutoTags = withMfAutoTags

const normalizeMfEntry = (raw) => {
  const entry = { ...raw }
  entry.category = "mf"
  const languageInfo = normalizeMfLanguageInfo(entry.language)
  entry.language = languageInfo.languages
  entry.languageSpecified = languageInfo.specified

  if (entry.ver == null) {
    entry.ver = ""
  }

  if (entry.type === "international" && entry.author_alias) {
    entry.first_author = entry.author_alias
  } else if (typeof entry.author === "object") {
    entry.first_author = entry.author[0]
  } else {
    entry.first_author = entry.author
  }

  if (typeof entry.ver !== "object") {
    const date = normalizeDate(entry.date)
    entry.currentVerStr = entry.ver
    entry.currentVerStrAlt = entry.ver_alt
    entry.ver = [{
      [entry.ver]: {
        code: entry.code,
        date,
        download_url: entry.download_url,
        download_url_alt: entry.download_url_alt,
        file_name: entry.file_name,
        file_url: entry.file_url,
        source_url: entry.source_url,
        source_url_alt: entry.source_url_alt,
        ver_alt: entry.ver_alt,
        data_download_url: entry.data_download_url,
        data_file_name: entry.data_file_name,
        data_file_url: entry.data_file_url
      }
    }]
  } else {
    entry.currentVerStr = Object.keys(entry.ver[0])[0]
    const firstVerObj = parseVer(entry.ver[0])
    entry.currentVerStrAlt = firstVerObj ? firstVerObj.ver_alt : null
    for (const verRaw of entry.ver) {
      const verKey = Object.keys(verRaw)[0]
      const verObj = verRaw[verKey]
      if (verObj && verObj.date) {
        verObj.date = normalizeDate(verObj.date)
      }
    }
  }

  // 国际作品 old-versions/ 处理
  if (entry.type === "international" && Array.isArray(entry.ver) && entry.ver.length > 0) {
    // 找到所有current: true的索引
    const currentIndexes = entry.ver.map((verRaw, idx) => {
      const verObj = verRaw[Object.keys(verRaw)[0]]
      return verObj.current === true ? idx : -1
    }).filter(idx => idx !== -1)
    // 找到日期最新的最大时间戳
    const maxDate = Math.max(...entry.ver.map(verRaw => {
      const verObj = verRaw[Object.keys(verRaw)[0]]
      return verObj.date instanceof Date ? verObj.date.getTime() : new Date(verObj.date).getTime()
    }))
    // 找到所有日期为maxDate的索引
    const allLatestIdxs = entry.ver.map((verRaw, idx) => {
      const verObj = verRaw[Object.keys(verRaw)[0]]
      const verTime = verObj.date instanceof Date ? verObj.date.getTime() : new Date(verObj.date).getTime()
      return verTime === maxDate ? idx : -1
    }).filter(idx => idx !== -1)
    // 只保留第一个为真正最新
    const trueLatestIdx = allLatestIdxs.length > 0 ? allLatestIdxs[0] : -1

    entry.ver.forEach((verRaw, idx) => {
      const verKey = Object.keys(verRaw)[0]
      const verObj = verRaw[verKey]
      const isMobile = isMobilePlatform(verKey, verObj.file_name, verObj.platform)
      // file_name 归档
      if (verObj.file_name) {
        const verTime = verObj.date instanceof Date ? verObj.date.getTime() : new Date(verObj.date).getTime()
        if (
          !verObj.repacker &&
            (
              verObj.current === false ||
              (
                !currentIndexes.includes(idx) &&
                (
                  (verTime !== maxDate) || (allLatestIdxs.includes(idx) && idx !== trueLatestIdx)
                )
              )
            ) &&
            !verObj.file_name.startsWith("old-versions/") &&
            !isMobile
        ) {
          verObj.file_name = "old-versions/" + verObj.file_name
        }
      }
      // data_file_name 归档
      if (verObj.data_file_name) {
        const verTime = verObj.date instanceof Date ? verObj.date.getTime() : new Date(verObj.date).getTime()
        if (
          !verObj.repacker &&
            (
              verObj.current === false ||
              (
                !currentIndexes.includes(idx) &&
                (
                  (verTime !== maxDate) || (allLatestIdxs.includes(idx) && idx !== trueLatestIdx)
                )
              )
            ) &&
            !verObj.data_file_name.startsWith("old-versions/") &&
            !isMobile
        ) {
          verObj.data_file_name = "old-versions/" + verObj.data_file_name
        }
      }
    })
  }

  for (const verRaw of entry.ver) {
    const verKey = Object.keys(verRaw)[0]
    const verObj = verRaw[verKey]
    if (!verObj) continue

    if (verObj.file_url) {
      verObj.file_url_zh = verObj.file_url
      verObj.file_url_en = verObj.file_url
    } else if (verObj.file_name) {
      verObj.file_url_zh = getMfFileUrl(verObj.file_name, verObj, entry, "zh", false, verKey)
      verObj.file_url_en = getMfFileUrl(verObj.file_name, verObj, entry, "en", false, verKey)
    }

    if (verObj.data_file_url) {
      verObj.data_file_url_zh = verObj.data_file_url
      verObj.data_file_url_en = verObj.data_file_url
    } else if (verObj.data_file_name) {
      verObj.data_file_url_zh = getMfFileUrl(verObj.data_file_name, verObj, entry, "zh", true, verKey)
      verObj.data_file_url_en = getMfFileUrl(verObj.data_file_name, verObj, entry, "en", true, verKey)
    }

    if (verObj.source_url != null) {
      const invalidUrl = unwrapInvalidUrl(verObj.source_url)
      verObj.source_url = invalidUrl.url
      verObj.source_url_invalid = invalidUrl.invalid
    } else {
      verObj.source_url_invalid = false
    }

    if (verObj.source_url_alt != null) {
      const invalidUrl = unwrapInvalidUrl(verObj.source_url_alt)
      verObj.source_url_alt = invalidUrl.url
      verObj.source_url_invalid_alt = invalidUrl.invalid
    } else {
      verObj.source_url_invalid_alt = false
    }

    if (verObj.download_url != null) {
      const invalidUrl = unwrapInvalidUrl(verObj.download_url)
      verObj.download_url = invalidUrl.url
      verObj.download_url_invalid = invalidUrl.invalid
    } else {
      verObj.download_url_invalid = false
    }

    if (verObj.download_url_alt != null) {
      const invalidUrl = unwrapInvalidUrl(verObj.download_url_alt)
      verObj.download_url_alt = invalidUrl.url
      verObj.download_url_invalid_alt = invalidUrl.invalid
    } else {
      verObj.download_url_invalid_alt = false
    }
  }

  entry.currentVer = parseVer(entry.ver[0])
  if (entry.currentVer && entry.currentVer.date) {
    entry.currentVer.date = normalizeDate(entry.currentVer.date)
  }

  withAutoTags(entry)

  return entry
}

const mfListCache = createCachedResource(async () => {
  const list = await readList("list-mf.yaml")
  const entries = list.map((entry) => normalizeMfEntry(entry))
  mfNameIndex = buildNameIndex(entries, "game", "game_alt")
  return entries
}, { onReset: () => { mfNameIndex = null } })

export const ensureMfList = () => mfListCache.load()

export const findMfByName = (name) => {
  const target = normalizeKey(name)
  return mfNameIndex?.get(target) || []
}

export const resolveVerRaw = (entry, desiredVerStr) => {
  if (!entry?.ver || entry.ver.length === 0) return null
  if (!desiredVerStr) return entry.ver[0]

  const desired = normalizeKey(desiredVerStr)
  const exact = entry.ver.find((verRaw) => normalizeKey(Object.keys(verRaw)[0]) === desired)
  if (exact) return exact

  const byAlt = entry.ver.find((verRaw) => {
    const verObj = parseVer(verRaw)
    return verObj?.ver_alt && normalizeKey(verObj.ver_alt) === desired
  })
  return byAlt || entry.ver[0]
}
