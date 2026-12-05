import { readList } from "./ReadList.js"
import { parseVer } from "./Misc.js"
import { getMfFileUrl } from "./GameUtil.js"

let mfListPromise = null
let mfListCache = null
let mfNameIndex = null

const normalizeDate = (value) => {
  if (!value) return null
  if (value instanceof Date) return value
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

// 前端自动派生的标签（见下方 `withAutoTags`）在读取 YAML 后追加，不写回数据文件，
// 也不进入 JSON API（scripts/generate-api.js 直接读源数据，不经过这里的归一化）。
const INACTIVE_TAG = "Inactive"
const INACTIVE_MONTHS = 24

const isInactiveEntry = (entry) => {
  let latest = 0
  const versions = Array.isArray(entry.ver) ? entry.ver : []
  for (const verRaw of versions) {
    const verObj = parseVer(verRaw)
    const date = verObj ? normalizeDate(verObj.date) : null
    if (date && date.getTime() > latest) latest = date.getTime()
  }
  // 单版本写法在归一化前把日期放在作品级。
  if (!latest && !versions.length) {
    const date = normalizeDate(entry.date)
    if (date) latest = date.getTime()
  }
  // 没有日期就无法判断活跃度，不贴标签。
  if (!latest) return false
  const now = new Date()
  const cutoff = new Date(now.getFullYear(), now.getMonth() - INACTIVE_MONTHS, now.getDate())
  return latest < cutoff.getTime()
}

/**
 * 按最后更新时间给作品追加自动标签「不活跃」（就地修改 `entry.tag`）。
 *
 * @param {object} entry - YAML 条目或归一化后的条目（`ver` 需已转为数组）
 */
const withInactiveTag = (entry) => {
  if (!isInactiveEntry(entry)) return
  const tags = entry.tag == null
    ? []
    : (Array.isArray(entry.tag) ? entry.tag.slice() : [entry.tag])
  if (!tags.includes(INACTIVE_TAG)) tags.push(INACTIVE_TAG)
  entry.tag = tags
}

// 「Demo」也是自动标签：标题（game / game_alt）或最新版本号里带 Demo 及类似字样
// （试玩 / 预览 / Trial / Preview）的作品补上该标签。YAML 里已手动写了 Demo 的作品
// 不会重复添加；判定同样按作品进行，与版本展开无关。
const DEMO_TAG = "Demo"
const DEMO_PATTERN = /(^|[^a-z])(demo|preview|trial)([^a-z]|$)|试玩|試玩|预览|預覽/i

// 列表里展示的「最新版本」：有 current: true 时取第一个，否则取日期最新的那个。
const latestVersionOf = (entry) => {
  const versions = Array.isArray(entry.ver) ? entry.ver : []
  let best = null
  let bestTime = -Infinity
  for (const verRaw of versions) {
    const key = Object.keys(verRaw)[0]
    const verObj = verRaw[key]
    if (!verObj) continue
    if (verObj.current === true) return { key, verObj }
    const date = normalizeDate(verObj.date)
    const time = date ? date.getTime() : -Infinity
    if (!best || time > bestTime) {
      best = { key, verObj }
      bestTime = time
    }
  }
  return best
}

const looksLikeDemo = (entry) => {
  if (DEMO_PATTERN.test(entry.game || "") || DEMO_PATTERN.test(entry.game_alt || "")) return true
  const latest = latestVersionOf(entry)
  if (!latest) return false
  // 最新版本的检测范围：版本名（含 ver_alt）与实际文件名（分卷时为数组）。
  if (DEMO_PATTERN.test(latest.key) || DEMO_PATTERN.test(latest.verObj.ver_alt || "")) return true
  const files = Array.isArray(latest.verObj.file_name)
    ? latest.verObj.file_name
    : (latest.verObj.file_name ? [latest.verObj.file_name] : [])
  return files.some((name) => DEMO_PATTERN.test(String(name || "")))
}

const withDemoTag = (entry) => {
  if (!looksLikeDemo(entry)) return
  const tags = entry.tag == null
    ? []
    : (Array.isArray(entry.tag) ? entry.tag.slice() : [entry.tag])
  // 已手动指定的 Demo 不再重复添加（大小写不敏感，避免写出两个同名标签）。
  if (!tags.some((tag) => String(tag).toLowerCase() === DEMO_TAG.toLowerCase())) tags.push(DEMO_TAG)
  entry.tag = tags
}

/**
 * 追加所有前端自动派生的标签（不活跃 / Demo），就地修改 `entry.tag`。
 *
 * 派生结果不写回 YAML，也不进入 JSON API；新版经 `normalizeMfEntry()` 调用，
 * 旧版页面（MfGames.vue）直接读 YAML，所以在版本数据校验完后调用它，两个设计保持一致。
 *
 * @param {object} entry - YAML 条目或归一化后的条目（`ver` 需已转为数组）
 */
export const withAutoTags = (entry) => {
  withInactiveTag(entry)
  withDemoTag(entry)
}

const normalizeMfEntry = (raw) => {
  const entry = { ...raw }
  entry.category = "mf"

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
      const verObj = verRaw[Object.keys(verRaw)[0]]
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
            !verObj.file_name.toLowerCase().endsWith('.apk')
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
            !verObj.data_file_name.toLowerCase().endsWith('.apk')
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
      verObj.file_url_zh = getMfFileUrl(verObj.file_name, verObj, entry, "zh")
      verObj.file_url_en = getMfFileUrl(verObj.file_name, verObj, entry, "en")
    }

    if (verObj.data_file_url) {
      verObj.data_file_url_zh = verObj.data_file_url
      verObj.data_file_url_en = verObj.data_file_url
    } else if (verObj.data_file_name) {
      verObj.data_file_url_zh = getMfFileUrl(verObj.data_file_name, verObj, entry, "zh", true)
      verObj.data_file_url_en = getMfFileUrl(verObj.data_file_name, verObj, entry, "en", true)
    }

    if (verObj.source_url != null && verObj.source_url[0] === "~") {
      verObj.source_url = verObj.source_url.substring(1)
      verObj.source_url_invalid = true
    } else {
      verObj.source_url_invalid = false
    }

    if (verObj.source_url_alt != null && verObj.source_url_alt[0] === "~") {
      verObj.source_url_alt = verObj.source_url_alt.substring(1)
      verObj.source_url_invalid_alt = true
    } else {
      verObj.source_url_invalid_alt = false
    }

    if (verObj.download_url != null && verObj.download_url[0] === "~") {
      verObj.download_url = verObj.download_url.substring(1)
      verObj.download_url_invalid = true
    } else {
      verObj.download_url_invalid = false
    }

    if (verObj.download_url_alt != null && verObj.download_url_alt[0] === "~") {
      verObj.download_url_alt = verObj.download_url_alt.substring(1)
      verObj.download_url_invalid_alt = true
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

const getCandidateNames = (entry) => {
  const names = []
  if (entry.game) names.push(entry.game)
  if (entry.game_alt) names.push(entry.game_alt)
  const alias = entry.alias
  if (Array.isArray(alias)) {
    for (const a of alias) {
      if (a) names.push(a)
    }
  } else if (typeof alias === "string" && alias) {
    names.push(alias)
  }
  return names
}

const normalizeKey = (value) => {
  return String(value || "").trim().toLowerCase()
}

export const ensureMfList = async () => {
  if (mfListPromise) return mfListPromise
  mfListPromise = readList("list-mf.yaml").then((list) => {
    mfListCache = list.map((entry) => normalizeMfEntry(entry))
    mfNameIndex = new Map()
    for (const entry of mfListCache) {
      for (const n of getCandidateNames(entry)) {
        const key = normalizeKey(n)
        if (!key) continue
        if (!mfNameIndex.has(key)) {
          mfNameIndex.set(key, [entry])
        } else {
          mfNameIndex.get(key).push(entry)
        }
      }
    }
    return mfListCache
  })
  return mfListPromise
}

export const getMfList = () => mfListCache
export const getMfNameIndex = () => mfNameIndex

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
