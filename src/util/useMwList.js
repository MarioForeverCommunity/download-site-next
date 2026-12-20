import { buildNameIndex, createCachedResource, normalizeDate, normalizeListKey as normalizeKey, readList } from "./ReadList.js"
import { processFileNamesWithVolumes, getMwLevelFileUrl } from "./GameUtil.js"
import { loadSmwpCatalog } from "./SmwpEntry.js"
import { getSmwpDownloadLinks, normalizeSmwpVersions } from "./SmwpCatalog.js"
import { getGameImageSync, getShowcaseImagesSync } from "./ImageUtil.js"
import { unwrapInvalidUrl } from "./DownloadRules.js"

let mwNameIndex = null

const normalizeMwEntry = (raw, smwpCatalog) => {
  const entry = { ...raw }
  entry.category = "mw"
  entry.date = normalizeDate(entry.date)

  if (entry.file_url) {
    entry.file_urls = [{
      name: "社区资源站",
      url: entry.file_url
    }]
  } else if (entry.file_name) {
    if (Array.isArray(entry.file_name)) {
      entry.file_urls = []
      const displayNames = processFileNamesWithVolumes(entry.file_name)
      for (let i = 0; i < entry.file_name.length; i++) {
        const fileNameEntry = entry.file_name[i]
        if (fileNameEntry == null) continue
        entry.file_urls.push({
          name: `社区资源站 (${displayNames[i]})`,
          url: getMwLevelFileUrl(entry, fileNameEntry)
        })
      }
    } else {
      entry.file_urls = [{
        name: "社区资源站",
        url: getMwLevelFileUrl(entry, entry.file_name)
      }]
    }
  }

  entry.smwpVersions = normalizeSmwpVersions(entry.smwp_ver)
  if (entry.smwpVersions.length && !entry.has_bundled_smwp) {
    Object.assign(entry, getSmwpDownloadLinks(entry.smwpVersions, smwpCatalog))
  } else {
    entry.smwpRuntimes = []
  }

  if (!entry.data_file_url) {
    if (entry.data_file_name) {
      if (Array.isArray(entry.data_file_name)) {
        entry.data_file_urls = []
        const displayNames = processFileNamesWithVolumes(entry.data_file_name)
        for (let j = 0; j < entry.data_file_name.length; j++) {
          const dataFileNameEntry = entry.data_file_name[j]
          if (dataFileNameEntry == null) continue
          entry.data_file_urls.push({
            name: `社区资源站 (${displayNames[j]})`,
            url: getMwLevelFileUrl(entry, dataFileNameEntry)
          })
        }
      } else {
        entry.data_file_urls = [{
          name: "社区资源站",
          url: getMwLevelFileUrl(entry, entry.data_file_name)
        }]
      }
    }
  } else {
    entry.data_file_urls = [{
      name: "社区资源站",
      url: entry.data_file_url
    }]
  }
  entry.currentVer = {
    date: entry.date,
    download_url: entry.download_url,
    source_url: entry.source_url,
    code: entry.code,
    file_name: entry.file_name,
    file_url: entry.file_url,
    data_file_name: entry.data_file_name,
    data_file_url: entry.data_file_url,
    data_download_url: entry.data_download_url,
    data_file_urls: entry.data_file_urls,
    data_code: entry.data_code
  }
  if (entry.currentVer.source_url != null) {
    const invalidUrl = unwrapInvalidUrl(entry.currentVer.source_url)
    entry.currentVer.source_url = invalidUrl.url
    entry.currentVer.source_url_invalid = invalidUrl.invalid
  } else {
    entry.currentVer.source_url_invalid = false
  }

  if (entry.currentVer.download_url != null) {
    const invalidUrl = unwrapInvalidUrl(entry.currentVer.download_url)
    entry.currentVer.download_url = invalidUrl.url
    entry.currentVer.download_url_invalid = invalidUrl.invalid
  } else {
    entry.currentVer.download_url_invalid = false
  }

  return entry
}

const mwListCache = createCachedResource(async () => {
  const [list, smwpCatalog] = await Promise.all([readList("list-mw.yaml"), loadSmwpCatalog()])
  const entries = list.map((entry) => normalizeMwEntry(entry, smwpCatalog))
  mwNameIndex = buildNameIndex(entries, "game", "game_alt")
  return entries
}, { onReset: () => { mwNameIndex = null } })

export const ensureMwList = () => mwListCache.load()

export function resolveMwLevel(name, author) {
  let candidates = mwNameIndex?.get(normalizeKey(name)) || []
  if (author) {
    const target = normalizeKey(author)
    const matches = candidates.filter((entry) => [entry.author, entry.author_alt]
      .flat().some((value) => value && normalizeKey(value) === target))
    if (matches.length) candidates = matches
  }
  if (candidates.length <= 1) return candidates[0] || null

  const scored = candidates.map((entry) => {
    const title = getGameImageSync(entry, "mw-levels")
    const showcases = getShowcaseImagesSync(entry, "mw-levels")
    const imageCount = (title ? 1 : 0) + (showcases ? showcases.length : 0)
    const date = entry.date instanceof Date ? entry.date.getTime() : -1
    return { entry, imageCount, date }
  })
  scored.sort((a, b) => (b.imageCount - a.imageCount) || (b.date - a.date))
  return scored[0].entry
}
