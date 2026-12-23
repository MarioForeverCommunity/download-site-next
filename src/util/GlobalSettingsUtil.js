import { computed, reactive, ref, watch } from "vue";
import { getLocale, legacyLangOf, setLocale } from "../i18n/index.js";
import {
  readStoredJson,
  readStoredString,
  writeStoredJson,
  writeStoredString,
} from "./StorageUtil.js";
import {
  hasInvalidUrlMarker,
  isFileHubLink as pointsToFileHub,
} from "./DownloadRules.js";

// Global settings outlive the browser session, like the theme and the design
// choice (see Theme.js / Design.js): a cookie written without `expires` is
// dropped when the browser closes, so these choices live in localStorage and
// keep applying after later site releases change the built-in defaults.
export function getLanguage() {
  const saved = readStoredString("language");
  if (saved == "zh") {
    return "zh";
  }
  if (saved == "en") {
    return "en";
  }
  for (const lan of navigator.languages) {
    if (lan.indexOf("zh") >= 0) {
      return "zh";
    } else if (lan.indexOf("en") >= 0) {
      return "en";
    }
  }
  return "en";
}

// The legacy design only knows `zh` / `en`. When its language switch is used we
// also move the shared locale, unless the current locale already hands over to
// the same legacy language — a Traditional Chinese visitor who switches inside
// the legacy UI keeps their Traditional choice for the next visit to the new one.
function syncLocaleForLegacyLanguage(language) {
  if (legacyLangOf(getLocale()) === language) return;
  setLocale(language === "zh" ? "zh-Hans" : "en");
}

export function setLanguageZh() {
  writeStoredString("language", "zh");
  syncLocaleForLegacyLanguage("zh");
  // 派发语言切换事件
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('language-changed'));
    window.dispatchEvent(new CustomEvent('custom-language-changed', { detail: { language: 'zh' } }));
  }
  return "zh";
}

export function setLanguageEn() {
  writeStoredString("language", "en");
  syncLocaleForLegacyLanguage("en");
  // 派发语言切换事件
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('language-changed'));
    window.dispatchEvent(new CustomEvent('custom-language-changed', { detail: { language: 'en' } }));
  }
  return "en";
}

// 展示模式（列表 / 卡片）是全局共享状态：新版文档里同一页面的多个目录组件
// 必须同步切换，因此用响应式 ref 保存，同时继续写回设置供刷新后沿用。
const displayMode = ref(readStoredString("displayMode") === "card" ? "card" : "line");

export function getDisplayMode() {
  return displayMode.value;
}

/** 新版组件用：共享的响应式展示模式，切换时同页其它组件一起更新。 */
export function getDisplayModeState() {
  return displayMode;
}

export function setDisplayModeLine() {
  displayMode.value = "line";
  writeStoredString("displayMode", "line");
  return "line";
}

export function setDisplayModeCard() {
  displayMode.value = "card";
  writeStoredString("displayMode", "card");
  return "card";
}

// 资源站直链开关（全局共享状态，localStorage 持久化）
const useDirectLink = ref(readStoredString("useDirectLink") === "true");

watch(useDirectLink, (value) => {
  writeStoredString("useDirectLink", value);
});

export function getUseDirectLink() {
  return useDirectLink;
}

// 文件大小提示开关（全局共享状态，新旧版共用，localStorage 持久化）。
// 默认开启；关闭后不再请求文件大小，也不显示「获取中……」与大小提示。
const showFileSize = ref(readStoredString("showFileSize") !== "false");

watch(showFileSize, (value) => {
  writeStoredString("showFileSize", value);
});

export function getShowFileSize() {
  return showFileSize;
}

// MF 目录「展开所有版本 / 每个版本单独列出」开关（全局共享状态，新旧版共用，
// localStorage 持久化）。两套设计读写同一个键，切换设计或刷新后都沿用。
const expandAllVersions = ref(readStoredString("expandAllVersions") === "true");

watch(expandAllVersions, (value) => {
  writeStoredString("expandAllVersions", value);
});

export function getExpandAllVersions() {
  return expandAllVersions;
}

// 全局默认排序（全局共享状态，localStorage 持久化），缺省值为日期倒序
const DEFAULT_SORT_VALUES = ["name_asc", "name_desc", "author_asc", "author_desc", "date_asc", "date_desc"];
const savedDefaultSort = readStoredString("defaultSort");
const defaultSort = ref(DEFAULT_SORT_VALUES.includes(savedDefaultSort) ? savedDefaultSort : "date_desc");

watch(defaultSort, (value) => {
  writeStoredString("defaultSort", value);
});

export function getDefaultSort() {
  return defaultSort;
}

function getDefaultSortColumns(nameField, dateField, authorField = "author") {
  const [sortField, direction] = defaultSort.value.split("_");
  const fields = { name: nameField, date: dateField, author: authorField };
  return fields[sortField]
    ? { field: fields[sortField], asc: direction === "asc" }
    : { field: dateField, asc: false };
}

export function getNextCatalogSort(current, fallback, field, firstAsc = true) {
  if (current.field !== field) return { field, asc: firstAsc };
  if (current.asc === firstAsc) return { field, asc: !firstAsc };
  const onDefault = fallback.field === field && fallback.asc === current.asc;
  return onDefault ? { field, asc: firstAsc } : fallback;
}

export function useLegacyCatalogSort(sort, nameField, dateField, authorField) {
  const fallback = computed(() => getDefaultSortColumns(nameField, dateField, authorField));
  const displayedSort = computed(() => sort.value.field ? sort.value : fallback.value);

  function selectSort(field) {
    const next = getNextCatalogSort(displayedSort.value, fallback.value, field);
    const isDefault = next.field === fallback.value.field && next.asc === fallback.value.asc;
    sort.value.field = isDefault ? null : next.field;
    sort.value.asc = next.asc;
    return !isDefault;
  }

  return { displayedSort, selectSort };
}

export function setDefaultSort(value) {
  defaultSort.value = value;
}

// 作品目录每页显示的记录数（0 表示全部显示，仅旧版提供），新旧版共用同一存储键，缺省 50 条。
// 新版不提供「全部显示」：旧版设为 0 时新版按最大的 200 条分页，不改动存储值以便切回旧版沿用。
const PAGE_SIZE_VALUES = [25, 50, 100, 200, 0];
export const NEXT_PAGE_SIZE_VALUES = [25, 50, 100, 200];
const MAX_NEXT_PAGE_SIZE = Math.max(...NEXT_PAGE_SIZE_VALUES);
const savedPageSize = readStoredString("pageSize");
const pageSize = ref(
  savedPageSize != null && PAGE_SIZE_VALUES.includes(Number(savedPageSize))
    ? Number(savedPageSize)
    : 50
);

watch(pageSize, (value) => {
  writeStoredString("pageSize", value);
});

export function getPageSize() {
  return pageSize;
}

/** 新版目录使用的每页条数：旧版的「全部显示」（0）在新版回落为最大档位。 */
export function getNextPageSize() {
  return computed(() => (pageSize.value === 0 ? MAX_NEXT_PAGE_SIZE : pageSize.value));
}

export function setPageSize(value) {
  const size = Number(value);
  pageSize.value = PAGE_SIZE_VALUES.includes(size) ? size : 50;
}

// 桌面端筛选面板抽屉化（全局共享状态，新版读取，localStorage 持久化）。
// 默认关闭：桌面端在结果旁内联显示筛选栏；开启后收进右侧抽屉，为列表与
// 卡片留出整行宽度。
const filterDrawer = ref(readStoredString("filterDrawer") === "true");

watch(filterDrawer, (value) => {
  writeStoredString("filterDrawer", value);
});

export function getFilterDrawer() {
  return filterDrawer;
}

// 桌面固定筛选栏胶囊组限高（300px，滚轮滚动），默认开启；关闭后完整展开。
// 仅新版非抽屉模式的桌面固定筛选栏读取，localStorage 持久化。
const filterChipCap = ref(readStoredString("filterChipCap") !== "false");

watch(filterChipCap, (value) => {
  writeStoredString("filterChipCap", value);
});

export function getFilterChipCap() {
  return filterChipCap;
}

// 图集自动播放的切换间隔（毫秒，0 表示不自动切换、停在第一张），新版图集共用，缺省 3 秒
const GALLERY_AUTOPLAY_VALUES = [0, 3000, 5000, 8000];
const savedGalleryAutoplay = readStoredString("galleryAutoplay");
const galleryAutoplay = ref(
  savedGalleryAutoplay != null && GALLERY_AUTOPLAY_VALUES.includes(Number(savedGalleryAutoplay))
    ? Number(savedGalleryAutoplay)
    : 3000
);

watch(galleryAutoplay, (value) => {
  writeStoredString("galleryAutoplay", value);
});

export function getGalleryAutoplay() {
  return galleryAutoplay;
}

export function setGalleryAutoplay(value) {
  const ms = Number(value);
  galleryAutoplay.value = GALLERY_AUTOPLAY_VALUES.includes(ms) ? ms : 3000;
}

// 省流量模式（仅新版读取，localStorage 持久化）：开启后图片默认不加载，
// 列表隐藏缩略图，卡片、详情截图与文档作品卡片显示占位符，点击图片位后才加载。
// 设置变更写入 localStorage：开启留到下次加载页面时生效，避免当前页面突然
// 收起图片；关闭则立即生效。
const savedDataSaver = readStoredString("dataSaver") === "true";
const dataSaver = ref(savedDataSaver);
const dataSaverPreference = ref(savedDataSaver);

watch(dataSaverPreference, (value) => {
  writeStoredString("dataSaver", value);
  if (!value) dataSaver.value = false;
});

export function getDataSaver() {
  return dataSaver;
}

/** 设置弹框用：已保存的省流量模式偏好；开启下次加载生效，关闭立即生效。 */
export function getDataSaverPreference() {
  return dataSaverPreference;
}

// 已点击加载过的图片（省流量模式）：跨列表 / 卡片切换与组件重建保留，
// 避免已经加载过的图片退回到占位符。
const revealedImages = reactive(new Set());

export function isImageRevealed(key) {
  return !!key && revealedImages.has(key);
}

export function revealImage(key) {
  if (key) revealedImages.add(key);
}

// ── 下载链接偏好（全局共享状态，新旧版共用，localStorage 持久化） ──────────────
//
// 三个开关：
//   hideInvalid  禁用无效链接（列表、详情、下载弹框）
//   hideSources  详情中隐藏发布页 / 站外来源链接（仅新版读取）
//   fileHubOnly  仅保留社区资源站（file.marioforever.net）下载链接
//
// 存储键沿用 `nextDownloadOptions`，旧版与新版读写同一份数据，切换设计后保持。
// 判定逻辑集中在这里，页面与组件不要再各写一份过滤规则。
const DOWNLOAD_OPTIONS_KEY = "nextDownloadOptions";

function readDownloadOptions() {
  return readStoredJson(DOWNLOAD_OPTIONS_KEY);
}

const savedDownloadOptions = readDownloadOptions();

export const downloadOptions = reactive({
  hideInvalid: savedDownloadOptions?.hideInvalid === true,
  hideSources: savedDownloadOptions?.hideSources === true,
  fileHubOnly: savedDownloadOptions?.fileHubOnly === true
});

watch(downloadOptions, (value) => {
  writeStoredJson(DOWNLOAD_OPTIONS_KEY, value);
});

/** 链接是否已失效：显式 `invalid` 标记，或 URL 以 `~` 前缀标记失效。 */
export function isInvalidLink(url, invalid) {
  return hasInvalidUrlMarker(url, invalid);
}

/** 链接是否指向社区资源站。直链（`/d/`）与目录链接同属该域名。 */
export function isFileHubLink(url) {
  return pointsToFileHub(url);
}

/**
 * 下载链接是否显示。适用于详情、下载弹框、Entry 卡片等一切「下载」入口。
 * 同时受「禁用无效链接」与「仅保留社区资源站下载链接」两项控制。
 */
export function showDownloadLink(url, invalid) {
  if (!url) return false;
  if (downloadOptions.hideInvalid && isInvalidLink(url, invalid)) return false;
  if (!downloadOptions.fileHubOnly) return true;
  return isFileHubLink(url);
}

/**
 * 非下载链接（发布页、Wiki、主页、源码等）是否显示。
 * 只受「禁用无效链接」控制 —— 「仅保留社区资源站下载链接」不作用于这些入口。
 */
export function showSourceLink(url, invalid) {
  if (!url) return false;
  return !(downloadOptions.hideInvalid && isInvalidLink(url, invalid));
}

/** 过滤一组下载项（`{ url, invalid }`），用于详情与下载弹框。 */
export function filterDownloadEntries(entries) {
  return (entries || []).filter((entry) => showDownloadLink(entry?.url, entry?.invalid));
}

function pickFirstAvailable(links) {
  const available = (links || []).filter((link) => link?.url);
  return available.find((link) => !isInvalidLink(link.url, link.invalid))
    || (downloadOptions.hideInvalid ? null : available[0])
    || null;
}

/**
 * 列表 / 卡片上的单个**非下载**入口（发布页等）：从一组链接里挑出应显示的那个。
 * 只受「禁用无效链接」控制。
 */
export function pickListLink(links) {
  return pickFirstAvailable(links);
}

/**
 * 列表 / 卡片上的单个**下载**入口：同时受「禁用无效链接」与
 * 「仅保留社区资源站下载链接」控制。
 */
export function pickDownloadLink(links) {
  const available = (links || []).filter((link) => link?.url);
  const allowed = downloadOptions.fileHubOnly
    ? available.filter((link) => isFileHubLink(link.url))
    : available;
  return pickFirstAvailable(allowed);
}
