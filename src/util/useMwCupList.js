import { readList } from "./ReadList.js"
import { getSmwpUrl, getSmwpDataUrl } from "./GameUtil.js"

let mwCupListPromise = null
let mwCupListCache = null

const normalizeDate = (value) => {
  if (!value) return null
  if (value instanceof Date) return value
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

// list-mwcup.yaml 由官网 index.json 生成；这里只补齐新版目录需要的归一化字段。
// path 是官网相对路径，下载链接由 GameUtil.getMwCupLevelFileUrl 拼接。
const normalizeMwCupEntry = (raw) => {
  const entry = { ...raw }
  entry.category = "mwcup"
  entry.date = normalizeDate(entry.date)
  entry.Type = entry.type || ""
  entry.homepage = "https://mwcup.marioforever.net/"
  // 发布来源统一归到 MW 杯官网，供新版“发布来源”筛选使用。
  entry.source_url = entry.homepage

  if (entry.smwp_ver) {
    const smwpUrl = getSmwpUrl(entry)
    if (smwpUrl) entry.smwp_url = smwpUrl
    const smwpDataUrl = getSmwpDataUrl(entry)
    if (smwpDataUrl) entry.smwp_data_url = smwpDataUrl
  }

  entry.currentVer = {
    file_name: entry.file_name,
    path: entry.path,
    source_url: entry.source_url,
    download_url: entry.download_url,
    code: entry.code
  }
  return entry
}

export const ensureMwCupList = async () => {
  if (mwCupListPromise) return mwCupListPromise
  mwCupListPromise = readList("list-mwcup.yaml").then((list) => {
    mwCupListCache = list.map(normalizeMwCupEntry)
    return mwCupListCache
  })
  return mwCupListPromise
}

export const getMwCupList = () => mwCupListCache
