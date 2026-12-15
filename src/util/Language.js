import { computed, ref, watch } from "vue";
import { getLocale, legacyLangOf, setLocale } from "../i18n/index.js";

// Global settings outlive the browser session, like the theme and the design
// choice (see Theme.js / Design.js): a cookie written without `expires` is
// dropped when the browser closes, so these choices live in localStorage and
// keep applying after later site releases change the built-in defaults.
function readSetting(key) {
  try {
    return localStorage.getItem(key);
  } catch (_e) {
    // Private mode / disabled storage: behave as if nothing was saved.
    return null;
  }
}

function writeSetting(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch (_e) {
    // Ignore: the choice still applies for this page view.
  }
}

export function getLanguage() {
  const saved = readSetting("language");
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
  setLocale(language === "zh" ? "zh-Hans" : "en", { updateUrl: false });
}

export function setLanguageZh() {
  writeSetting("language", "zh");
  syncLocaleForLegacyLanguage("zh");
  // 派发语言切换事件
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('language-changed'));
    window.dispatchEvent(new CustomEvent('custom-language-changed', { detail: { language: 'zh' } }));
  }
  return "zh";
}

export function setLanguageEn() {
  writeSetting("language", "en");
  syncLocaleForLegacyLanguage("en");
  // 派发语言切换事件
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('language-changed'));
    window.dispatchEvent(new CustomEvent('custom-language-changed', { detail: { language: 'en' } }));
  }
  return "en";
}

/**
 * 当前界面语言（新版多语言代码）。旧版页面请继续使用 `getLanguage()`，
 * 它只返回 `zh` / `en`。
 */
export function getLocaleCode() {
  return getLocale();
}

// 展示模式（列表 / 卡片）是全局共享状态：新版文档里同一页面的多个目录组件
// 必须同步切换，因此用响应式 ref 保存，同时继续写回设置供刷新后沿用。
const displayMode = ref(readSetting("displayMode") === "card" ? "card" : "line");

export function getDisplayMode() {
  return displayMode.value;
}

/** 新版组件用：共享的响应式展示模式，切换时同页其它组件一起更新。 */
export function getDisplayModeState() {
  return displayMode;
}

export function setDisplayModeLine() {
  displayMode.value = "line";
  writeSetting("displayMode", "line");
  return "line";
}

export function setDisplayModeCard() {
  displayMode.value = "card";
  writeSetting("displayMode", "card");
  return "card";
}

// 资源站直链开关（全局共享状态，localStorage 持久化）
const useDirectLink = ref(readSetting("useDirectLink") === "true");

watch(useDirectLink, (value) => {
  writeSetting("useDirectLink", value);
});

export function getUseDirectLink() {
  return useDirectLink;
}

// 文件大小提示开关（全局共享状态，新旧版共用，localStorage 持久化）。
// 默认开启；关闭后不再请求文件大小，也不显示「获取中……」与大小提示。
const showFileSize = ref(readSetting("showFileSize") !== "false");

watch(showFileSize, (value) => {
  writeSetting("showFileSize", value);
});

export function getShowFileSize() {
  return showFileSize;
}

// MF 目录「展开所有版本 / 每个版本单独列出」开关（全局共享状态，新旧版共用，
// localStorage 持久化）。两套设计读写同一个键，切换设计或刷新后都沿用。
const expandAllVersions = ref(readSetting("expandAllVersions") === "true");

watch(expandAllVersions, (value) => {
  writeSetting("expandAllVersions", value);
});

export function getExpandAllVersions() {
  return expandAllVersions;
}

// 全局默认排序（全局共享状态，localStorage 持久化），缺省值为日期倒序
const DEFAULT_SORT_VALUES = ["name_asc", "name_desc", "author_asc", "author_desc", "date_asc", "date_desc"];
const savedDefaultSort = readSetting("defaultSort");
const defaultSort = ref(DEFAULT_SORT_VALUES.includes(savedDefaultSort) ? savedDefaultSort : "date_desc");

watch(defaultSort, (value) => {
  writeSetting("defaultSort", value);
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

// 作品目录每页显示的记录数（0 表示全部显示），新版设计的目录页共用，缺省 50 条
const PAGE_SIZE_VALUES = [25, 50, 100, 200, 0];
const savedPageSize = readSetting("pageSize");
const pageSize = ref(
  savedPageSize != null && PAGE_SIZE_VALUES.includes(Number(savedPageSize))
    ? Number(savedPageSize)
    : 50
);

watch(pageSize, (value) => {
  writeSetting("pageSize", value);
});

export function getPageSize() {
  return pageSize;
}

export function setPageSize(value) {
  const size = Number(value);
  pageSize.value = PAGE_SIZE_VALUES.includes(size) ? size : 50;
}

// 图集自动播放的切换间隔（毫秒，0 表示不自动切换、停在第一张），新版图集共用，缺省 3 秒
const GALLERY_AUTOPLAY_VALUES = [0, 3000, 5000, 8000];
const savedGalleryAutoplay = readSetting("galleryAutoplay");
const galleryAutoplay = ref(
  savedGalleryAutoplay != null && GALLERY_AUTOPLAY_VALUES.includes(Number(savedGalleryAutoplay))
    ? Number(savedGalleryAutoplay)
    : 3000
);

watch(galleryAutoplay, (value) => {
  writeSetting("galleryAutoplay", value);
});

export function getGalleryAutoplay() {
  return galleryAutoplay;
}

export function setGalleryAutoplay(value) {
  const ms = Number(value);
  galleryAutoplay.value = GALLERY_AUTOPLAY_VALUES.includes(ms) ? ms : 3000;
}
