<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import DownloadHeader from '../../components/HeaderNav.vue';
import { getLanguage, setLanguageZh, setLanguageEn, getDisplayMode, setDisplayModeLine, setDisplayModeCard, filterDownloadEntries, showDownloadLink, getUseDirectLink, getDefaultSort, useLegacyCatalogSort, getShowFileSize } from "../../util/GlobalSettingsUtil.js";
import SiteFooter from '../../components/SiteFooter.vue';
import { navTop, setPageTitle } from "../../config.js";
import { readList } from "../../util/ReadList.js";
import GameLine from "../../components/GameLine.vue";
import GameCard from '../../components/GameCard.vue';
import GameLineHeader from '../../components/GameLineHeader.vue';
import PageBar from '../../components/PageBar.vue';
import { usePagination } from '../../util/usePagination.js';
import Icon from "../../components/icons/Icon.vue";
import introZh from '../../markdown/zh-hans/mw-levels.md';
import { getAuthor, getDownloadEntries, getName, getVideoDesc, filterList, getStrFromList, processFileNamesWithVolumes, getDownloadInfo, getCodeLabel, getMwLevelFileUrl, toResourceDirectUrl } from "../../util/GameUtil.js"
import { fuzzyMatch, normalizedIncludes, searchWithFuzzyFallback } from "../../util/SearchUtil.js"
import ClipboardButton from '../../components/ButtonClipboard.vue';
import axios from 'axios';
import { useFloating, flip, shift, offset, autoUpdate } from '@floating-ui/vue';
import { loadSmwpCatalog } from "../../util/SmwpEntry.js"
import { formatSmwpVersion, getSmwpDownloadLinks, groupSmwpDataDownloads, normalizeSmwpVersions, smwpDownloadTitle, smwpRuntimesOf } from "../../util/SmwpCatalog.js"
import ButtonBackToTop from '../../components/ButtonBackToTop.vue';
import ButtonDarkMode from '../../components/ButtonDarkMode.vue';
import GlobalSettings from '../../components/GlobalSettings.vue';
import Tooltip from '../../components/ToolTip.vue';
import { createGameImageResolver } from "../../util/ImageUtil.js";
import FullscreenModal from '../../components/FullscreenModal.vue';
import { disableScroll, enableScroll } from '../../util/ScrollLock.js';
import { useBackGuard } from '../../util/useBackGuard.js';
import { batchFetchFileSizes } from "../../util/OpenListApi.js";
import { readLegacySearchParam, writeLegacySearchParam } from "../../util/UrlParams.js";
const originalLan = ref(getLanguage());

const lan = "zh"

const useDirectLink = getUseDirectLink()
const showFileSize = getShowFileSize()

// 根据直链开关转换资源站链接（非资源站链接不受影响）
const resourceUrl = (url) => useDirectLink.value ? toResourceDirectUrl(url) : url

const pageId = "mw-levels"

const titleZh = navTop.find(item => item.id === pageId).title;

setPageTitle(titleZh, "zh");

const games = ref([]);

// Fetch game list.

const imageResolver = createGameImageResolver('mw-levels');

Promise.all([readList("list-mw.yaml"), loadSmwpCatalog(), imageResolver.init()]).then(([list, smwpCatalog]) => {
  for (const entry of list) {
    entry.category = "mw";

    if (entry.file_url) {
      entry.file_urls = [{
        name: `社区资源站`,
        url: entry.file_url
      }];
    } else if (entry.file_name) {
      // Automatically generate resource site link.
      if (Array.isArray(entry.file_name)) {
        entry.file_urls = [];
        // For array, we generate all download links and give each link a name.
        const displayNames = processFileNamesWithVolumes(entry.file_name);
        for (let i = 0; i < entry.file_name.length; i++) {
          const file_name_entry = entry.file_name[i];
          if (file_name_entry == null) {
            continue;
          }
          entry.file_urls.push({
            name: `社区资源站 (${displayNames[i]})`,
            url: getMwLevelFileUrl(entry, file_name_entry)
          });
        }
      } else {
        // For single file, we generate a download link.
        entry.file_urls = [{
          name: "社区资源站",
          url: getMwLevelFileUrl(entry, entry.file_name)
        }];
      }
    }

    entry.smwpVersions = normalizeSmwpVersions(entry.smwp_ver);
    if (entry.smwpVersions.length && !entry.has_bundled_smwp) {
      Object.assign(entry, getSmwpDownloadLinks(entry.smwpVersions, smwpCatalog));
    } else {
      entry.smwpRuntimes = [];
    }

    // Generate data file URLs if data_file_name is provided.
    if (!entry.data_file_url) {
      if (entry.data_file_name) {
        if (Array.isArray(entry.data_file_name)) {
          entry.data_file_urls = [];
          const displayNames = processFileNamesWithVolumes(entry.data_file_name);
          for (let j = 0; j < entry.data_file_name.length; j++) {
            const data_file_name_entry = entry.data_file_name[j];
            if (data_file_name_entry == null) {
              continue;
            }
            entry.data_file_urls.push({
              name: `社区资源站 (${displayNames[j]})`,
              url: getMwLevelFileUrl(entry, data_file_name_entry)
            });
          }
        } else {
          entry.data_file_urls = [{
            name: "社区资源站",
            url: getMwLevelFileUrl(entry, entry.data_file_name)
          }];
        }
      }
    } else {
      entry.data_file_urls = [{
        name: `社区资源站`,
        url: entry.data_file_url
      }];
    }

    // For compability, we still have a "fake" currentVer field.
    entry.currentVer = {
      code : entry.code,
      date : entry.date,
      download_url : entry.download_url,
      file_url : entry.file_url,
      source_url : entry.source_url,
      data_file_name : entry.data_file_name,
      data_file_url : entry.data_file_url,
      data_file_urls : entry.data_file_urls,
      data_download_url : entry.data_download_url,
      data_code : entry.data_code,
    }

    // Check validity of urls.
    if (entry.currentVer.source_url != null && entry.currentVer.source_url[0] == "~") {
      entry.currentVer.source_url = entry.currentVer.source_url.substring(1);
      entry.currentVer.source_url_invalid = true
    } else {
      entry.currentVer.source_url_invalid = false
    }

    if (entry.currentVer.download_url != null && entry.currentVer.download_url[0] == "~") {
      entry.currentVer.download_url = entry.currentVer.download_url.substring(1);
      entry.currentVer.download_url_invalid = true
    } else {
      entry.currentVer.download_url_invalid = false
    }

    // 检查永硕E盘链接是否无提取码（暂无法访问）
    if (!entry.currentVer.download_url_invalid && entry.currentVer.download_url) {
      const ysepanPattern = /(ysepan|ys168|ysupan)\.com/;
      if (ysepanPattern.test(entry.currentVer.download_url) && !entry.code) {
        entry.currentVer.download_url_invalid = true;
        entry.currentVer.download_url_ysepan_no_code = true;
      }
    }

    games.value.push(entry);
  }
  defaultSort();
  checkUrlGameParam();
});
const getGameSlug = (entry) => {
  const name = entry.game;
  const author = getStrFromList(entry.author);
  const authorStr = Array.isArray(author) ? author.join('-') : author;
  const slug = `${name}-${authorStr}`.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '');
  return slug;
};

const checkUrlGameParam = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const gameSlug = urlParams.get('game');
  if (!gameSlug) return;

  const found = games.value.find(entry => {
    const slug = getGameSlug(entry);
    return slug === gameSlug;
  });

  if (found) {
    selectedGameDetail.value = found;
  }
};

const selectedDownload = ref(null); // For download modal.
const selectedSmwp = ref(null); // For SMWP download modal.
const selectedSmwpDownloads = computed(() => {
  return smwpRuntimesOf(selectedSmwp.value).filter(runtime => runtime.url);
});
const selectedSmwpDataDownloads = computed(() => {
  return groupSmwpDataDownloads(selectedSmwpDownloads.value);
});
const selectedSmwpFileUrls = computed(() => [...new Set(
  smwpRuntimesOf(selectedSmwp.value).flatMap(runtime => [runtime.url, runtime.dataUrl]).filter(Boolean)
)]);
const fileSizeMap = ref({}); // File sizes for download modal.
const fileSizeLoading = ref(false); // Loading state for file sizes.
let fileSizeRequest = 0;
const selectedVideo = ref(null); // For download modal.
const tiebaDialog = ref(null); // For tieba dialog.
const selectedGameDetail = ref(null); // For game detail modal.

// Data placement modal state and click delegation on markdown content
const showDataPlacement = ref(false);
const dataPlacementHtml = ref("");

// Android 返回键关闭页面内的各个弹框
useBackGuard(() => selectedDownload.value != null, () => { selectedDownload.value = null; });
useBackGuard(() => selectedSmwp.value != null, () => { selectedSmwp.value = null; });
useBackGuard(() => selectedVideo.value != null, () => { selectedVideo.value = null; });
useBackGuard(() => tiebaDialog.value != null, () => { tiebaDialog.value = null; });
useBackGuard(() => showDataPlacement.value, () => { showDataPlacement.value = false; });
const mdContainer = ref(null);
const mdClickHandler = (e) => {
  const opener = e.target.closest && e.target.closest('#open-data-placement');
  if (opener) {
    e.preventDefault();
    const contentEl = mdContainer.value?.querySelector?.('#smwp-data-placement');
    if (contentEl) {
      dataPlacementHtml.value = contentEl.innerHTML;
      showDataPlacement.value = true;
    }
  }
};

onMounted(() => {
  if (mdContainer.value) {
    mdContainer.value.addEventListener('click', mdClickHandler);
  }
});

onBeforeUnmount(() => {
  if (mdContainer.value) {
    mdContainer.value.removeEventListener('click', mdClickHandler);
  }
});

const getGameImage = (game) => {
  return imageResolver.resolve(game);
};

watch([selectedDownload, selectedSmwp, selectedVideo, tiebaDialog, selectedGameDetail, showDataPlacement], ([newDownload, newSmwp, newVideo, newTieba, newGameDetail, newShowDataPlacement]) => {
  if (newDownload || newSmwp || newVideo || newTieba || newGameDetail || newShowDataPlacement) {
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
    disableScroll();
  } else {
    document.documentElement.classList.remove('modal-open');
    document.body.classList.remove('modal-open');
    enableScroll();
  }
});

watch(selectedDownload, (newDownload) => {
  if (newDownload) {
    fetchFileSizes(newDownload);
  } else {
    fileSizeRequest++;
    fileSizeMap.value = {};
    fileSizeLoading.value = false;
  }
});

watch(selectedSmwp, async (newSmwp) => {
  if (newSmwp) {
    await fetchSmwpFileSize();
  } else {
    fileSizeRequest++;
    fileSizeMap.value = {};
    fileSizeLoading.value = false;
  }
});

watch(showFileSize, (enabled) => {
  if (!enabled) {
    fileSizeRequest++;
    fileSizeMap.value = {};
    fileSizeLoading.value = false;
    return;
  }
  if (selectedDownload.value) {
    fetchFileSizes(selectedDownload.value);
  } else if (selectedSmwp.value) {
    fetchSmwpFileSize();
  }
});

async function fetchSmwpFileSize() {
  const request = ++fileSizeRequest;
  fileSizeMap.value = {};
  fileSizeLoading.value = false;
  const urls = selectedSmwpFileUrls.value;
  if (!urls.length || !showFileSize.value) return;
  fileSizeLoading.value = true;

  try {
    await batchFetchFileSizes(urls, (url, size) => {
      if (request !== fileSizeRequest) return;
      fileSizeMap.value = { ...fileSizeMap.value, [url]: size };
    });
  } finally {
    if (request === fileSizeRequest) fileSizeLoading.value = false;
  }
}

function smwpFileSize(url) {
  return url ? (fileSizeMap.value[url] || null) : null;
}

// 下载弹框与详情共用「禁用无效链接」「仅保留社区资源站下载链接」两项设置
function getVisibleDownloadEntry(download, language = lan) {
  return filterDownloadEntries(getDownloadEntries(download, language))[0] || null;
}

async function fetchFileSizes(download) {
  if (!download) {
    fileSizeMap.value = {};
    return;
  }

  const request = ++fileSizeRequest;
  fileSizeMap.value = {};
  fileSizeLoading.value = false;
  if (!showFileSize.value) return;
  fileSizeLoading.value = true;

  const urls = [];

  // Collect all URLs from file_urls array
  if (download.file_urls) {
    urls.push(...download.file_urls.map(u => u.url));
  }

  // Collect the download link currently visible under global download settings.
  const downloadEntry = getVisibleDownloadEntry(download, lan);
  if (downloadEntry?.url) {
    urls.push(downloadEntry.url);
  }

  // Collect data file URLs
  if (download.currentVer?.data_file_urls) {
    urls.push(...download.currentVer.data_file_urls.map(u => u.url));
  }

  // Collect data download URL
  if (showDownloadLink(download.currentVer?.data_download_url, download.currentVer?.data_download_url_invalid)) {
    urls.push(download.currentVer.data_download_url);
  }

  try {
    await batchFetchFileSizes(urls, (url, size) => {
      if (request !== fileSizeRequest) return;
      fileSizeMap.value = { ...fileSizeMap.value, [url]: size };
    });
  } finally {
    if (request === fileSizeRequest) fileSizeLoading.value = false;
  }
}

function getSingleFileSize(download) {
  if (!download.file_urls || download.file_urls.length === 0) return null;
  const url = download.file_urls[0].url;
  return fileSizeMap.value[url] || null;
}

function getSingleDataFileSize(download) {
  if (!download.currentVer?.data_file_urls || download.currentVer.data_file_urls.length === 0) return null;
  const url = download.currentVer.data_file_urls[0].url;
  return fileSizeMap.value[url] || null;
}

// Sort operations.

const sort_option = ref({
  active : false,
  field : null,
  asc : true
});

const { displayedSort, selectSort } = useLegacyCatalogSort(sort_option, "game", "date");

// 按全局默认排序设置排序（缺省为日期倒序）
function applyDefaultSort(list) {
  const sort = getDefaultSort().value;
  if (sort === "name_asc" || sort === "name_desc") {
    const asc = sort === "name_asc";
    list.sort((a, b) => asc ? a.game.localeCompare(b.game) : b.game.localeCompare(a.game));
  } else if (sort === "author_asc" || sort === "author_desc") {
    const asc = sort === "author_asc";
    list.sort((a, b) => asc
      ? getAuthor(a, "zh").localeCompare(getAuthor(b, "zh"))
      : getAuthor(b, "zh").localeCompare(getAuthor(a, "zh"))
    );
  } else if (sort === "date_asc") {
    list.sort((a, b) => a.date - b.date);
  } else {
    list.sort((a, b) => b.date - a.date);
  }
}

function defaultSort() {
  applyDefaultSort(games.value);
  sort_option.value.field = null;
}

// 切换全局默认排序后，若当前未手动排序，则自动应用新的默认排序
watch(
  () => getDefaultSort().value,
  () => {
    if (sort_option.value.field === null) {
      defaultSort();
    }
  }
);

function sortByName() {
  if (!selectSort("game")) {
    defaultSort();
    return;
  }
  games.value = games.value.sort((a, b) => sort_option.value.asc ? a.game.localeCompare(b.game) : b.game.localeCompare(a.game));
}

function sortByAuthor() {
  if (!selectSort("author")) {
    defaultSort();
    return;
  }
  games.value = games.value.sort((a, b) => sort_option.value.asc ? getAuthor(a, "zh").localeCompare(getAuthor(b, "zh")) : getAuthor(b, "zh").localeCompare(getAuthor(a, "zh")));
}

function sortByDate() {
  if (!selectSort("date")) {
    defaultSort();
    return;
  }
  games.value = games.value.sort((a, b) => sort_option.value.asc ? a.date - b.date : b.date - a.date);
}

// Filter operations.

const filter_option = ref({
  active : false,
  name : readLegacySearchParam(),
  year : "",
  withImages : false,
});

// 旧版搜索框与新版共用地址栏参数（`?q=` / `?author=`，见 UrlParams.js）。
watch(() => filter_option.value.name, (value) => writeLegacySearchParam(value));

function clearName() {
  filter_option.value.name = "";
}
function clearFilter() {
  filter_option.value.name = "";
  filter_option.value.author = "";
  filter_option.value.year = "";
  filter_option.value.withImages = false;
  showOnlyBundledSmwp.value = false;
  selectedSmwpVer.value = "";
  selectedLevelTypes.value = "";
}

function openRandomGame() {
  const list = filteredGames.value;
  if (!list || list.length === 0) return;
  selectedGameDetail.value = list[Math.floor(Math.random() * list.length)];
}

const showOnlyBundledSmwp = ref(false);

const smwpVersionOptions = computed(() => {
  // 收集所有 SMWP 版本（如 v1.7.12、v1.8.0-beta.1），去掉 v 前缀
  const allVers = [...new Set(games.value.flatMap(entry => normalizeSmwpVersions(entry.smwp_ver)))]
    .filter(v => /^v\d+\.\d+\.\d+/.test(v))
    .map(v => v.slice(1));
  // 语义版本排序函数（去掉 -beta.X 后缀后比较主版本号，相同时比较预发布后缀）
  function semverDesc(a, b) {
    const pa = a.replace(/-.*$/, '').split('.').map(Number);
    const pb = b.replace(/-.*$/, '').split('.').map(Number);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; ++i) {
      if ((pa[i]||0) !== (pb[i]||0)) return (pb[i]||0) - (pa[i]||0);
    }
    // 数值部分相同：无预发布后缀 > 有预发布后缀；后缀编号大的在前（如 beta.2 > beta.1）
    const sa = a.includes('-') ? Number(a.split('-')[1].split('.').pop()) : Infinity;
    const sb = b.includes('-') ? Number(b.split('-')[1].split('.').pop()) : Infinity;
    if (sa !== sb) return sb - sa;
    return 0;
  }
  // 主版本集合（去掉 -beta.X 后缀后取前两位）
  const mainVersSet = new Set(allVers.map(v => v.replace(/-.*$/, '').split(".").slice(0,2).join(".")));
  const mainVers = Array.from(mainVersSet).sort(semverDesc);
  // 每个主版本下，主版本.x在最前，其次为所有完整版本
  const options = [];
  for (const main of mainVers) {
    // 该主版本下所有完整版本，去掉 -beta.X 后缀后匹配前缀
    const subVers = allVers.filter(v => v.replace(/-.*$/, '').startsWith(main+".")).sort(semverDesc);
    if (subVers.length > 1 || (subVers.length === 1 && subVers[0].includes('-'))) {
      // 多版本或单版本为预发布版（如 beta）时，显示主版本分组 + 子版本
      options.push({ label: `SMWP v${main}.x`, value: main, bold: true });
      options.push(...subVers.map(v => ({ label: `SMWP v${v}`, value: v })));
    } else if (subVers.length === 1) {
      // 只有一个稳定版本时，该版本加粗
      options.push({ label: `SMWP v${subVers[0]}`, value: subVers[0], bold: true });
    }
  }
  // 添加 MW 4.4 选项（加粗），置于最后
  options.push({ label: "MW 4.4", value: "MW 4.4", bold: true });
  // 添加 MW 4.0 选项（不加粗），置于最后
  options.push({ label: "MW 4.0", value: "MW 4.0" });
  return options;
});
const selectedSmwpVer = ref("");

// 关卡类型筛选（旧版仅简中）。YAML 的 Type 可以是单个字符串或数组。
const LEVEL_TYPE_OPTIONS = [
  { value: "mfl", label: "mfl" },
  { value: "smwl", label: "smwl" },
  { value: "mfs", label: "mfs" },
  { value: "smws", label: "smws" },
  { value: "smwp", label: "smwp" },
];
const selectedLevelTypes = ref("");
const matchesLevelType = (a) => {
  if (!selectedLevelTypes.value) return true;
  const types = Array.isArray(a.Type) ? a.Type : a.Type ? [a.Type] : [];
  return types.includes(selectedLevelTypes.value);
};

const filteredGames = computed(() => {
  const query = filter_option.value.name.trim();
  const matchesSmwpVersion = (a) => {
    if (!selectedSmwpVer.value) return true;
    const versions = normalizeSmwpVersions(a.smwp_ver);
    if (selectedSmwpVer.value === "unspecified") {
      // 选中"未指定"时，筛出没有指定SMWP版本的作品
      return versions.length === 0;
    }
    if (selectedSmwpVer.value === "MW 4.0" || selectedSmwpVer.value === "MW 4.4") {
      // MW 4.0 / MW 4.4 特殊处理
      return versions.includes(selectedSmwpVer.value);
    }
    if (!versions.length) return false;
    return versions.some(raw => {
      const ver = raw.replace(/^v/, "");
      // 精确匹配主版本或完整版本，若选中如1.7.11，则1.7.11和1.7.11b都包含
      if (/^\d+\.\d+$/.test(selectedSmwpVer.value)) {
        // 选中主版本如1.7，匹配1.7.x
        return ver.startsWith(selectedSmwpVer.value + ".");
      } else if (/^\d+\.\d+\.\d+(\.\d+)?$/.test(selectedSmwpVer.value)) {
        // 选中如1.7.11或1.7.12.1，匹配精确版本及带字母后缀的版本
        return ver === selectedSmwpVer.value || ver.startsWith(selectedSmwpVer.value) && /[a-zA-Z]$/.test(ver);
      } else if (/^\d+\.\d+\.\d+-beta\.\d+$/.test(selectedSmwpVer.value)) {
        // 选中如1.8.0-beta.1，精确匹配
        return ver === selectedSmwpVer.value;
      }
      return false;
    });
  };
  return searchWithFuzzyFallback(games.value, (a, fuzzy) => {
    const matchText = fuzzy ? fuzzyMatch : normalizedIncludes;
    return (
      query == ""
        || matchText(a.game, query)
        || matchText(getStrFromList(a.author), query)
        || matchText(getStrFromList(a.author_alt), query)
        || matchText(getStrFromList(a.author_alias), query)
        || filterList(query, a.alias)
        || (Array.isArray(a.file_name)
          ? a.file_name.some(fn => normalizedIncludes(fn, query))
          : normalizedIncludes(a.file_name, query))
    )
      && (isNaN(parseInt(filter_option.value.year)) || (parseInt(a.date.toISOString().split('-')[0]) == parseInt(filter_option.value.year)))
      && (!filter_option.value.withImages || imageResolver.resolve(a) !== null)
      && (!showOnlyBundledSmwp.value || a.has_bundled_smwp)
      && matchesSmwpVersion(a)
      && matchesLevelType(a);
  }, { enabled: query !== "" }).items;
});

// Page size comes from the shared global setting (see GlobalSettings).
const { page, pageCount, paged: pagedGames, setPage } = usePagination(filteredGames);

// Get last update date.

const lastUpdate = ref(null);

const yamlUpdateDate = ref(null);

const formatDate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
};

// Legacy catalogs only track their data file; the write-up's own commit date is
// no longer part of "last updated" (the redesigned pages track documents).
const getLatestDate = () => {
  if (!yamlUpdateDate.value) return null;
  return formatDate(new Date(yamlUpdateDate.value));
};

const updateLastUpdate = () => {
  lastUpdate.value = getLatestDate();
};

const fetchYamlUpdate = () => {
  return axios.get("https://api.github.com/repos/MarioForeverCommunity/download-site-next/commits?path=public%2Fdata%2Flist-mw.yaml&page=1&per_page=1").then((response) => {
    yamlUpdateDate.value = response.data[0].commit.committer.date;
  });
};

fetchYamlUpdate().then(() => {
  updateLastUpdate();
});

// Get window width.

const wideScreen = ref(window.innerWidth >= 1100);
window.addEventListener('resize', () => {
  wideScreen.value = window.innerWidth >= 1100;
})

// Display mode toggle (line/card)
const displayMode = ref(getDisplayMode()); // 'line' or 'card'

function toggleDisplayMode() {
  if (displayMode.value === 'line') {
    displayMode.value = setDisplayModeCard();
  } else {
    displayMode.value = setDisplayModeLine();
  }
}

// Optimized tooltip.

function tooltipMouseEnter(obj) {
  if (obj[0] != reference.value) {
    reference.value = obj[0];
    floatingText.value = obj[1];
  }
}

function tooltipMouseLeave(obj) {
  if (obj == reference.value) {
    reference.value = null;
    floatingText.value = null;
  }
}

const reference = ref(null);
const floating = ref(null);
const floatingText = ref(null);
const { floatingStyles } = useFloating(reference, floating,
  {
    middleware: [flip(), shift(), offset(10)],
    whileElementsMounted: autoUpdate,
  });

</script>

<template>
  <DownloadHeader
    pageId="mw-levels"
    :lan-var="originalLan"
    @change-lan-zh="originalLan = setLanguageZh(); "
    @change-lan-en="originalLan = setLanguageEn(); "
  />

  <div class="container md-container" ref="mdContainer">
    <h1>{{ titleZh }}</h1>
    <introZh />
    <p v-if="lastUpdate" class="last-update">最后更新：{{ lastUpdate }}</p>
  </div>

  <div class="hidden-container">
    <div class="container filter-container" :class="sort_option.active ? 'expand' : '' ">
      <!-- <Icon name="sort" v-if="!wideScreen" class="icon button" :class="sort_option.active ? 'active' : '' " @click="sort_option.active = !sort_option.active"></Icon> -->
      <div class="icon-container">
        <span class="filter-label">{{ lan == "en" ? "Filter" : "筛选" }}</span>
        <div class="inline-block search-box">
          <input v-model="filter_option.name" class="input" @input="onSearchInput">
          <span
            v-if="filter_option.name"
            class="clear-btn"
            @click="clearName"
            title="Clear"
          >✕</span>
        </div>&nbsp;
        <div class="inline-block">
          {{ lan == "en" ? "Year" : "年份" }}
          <select v-model="filter_option.year">
            <option value="">{{ lan == "en" ? "Select..." : "请选择.." }}</option>
            <option v-for="year in Array.from({length: new Date().getFullYear()-2006+1}, (_, i) => i + 2006).reverse()" :key="year">{{ year }}</option>
          </select>&nbsp;
        </div>
        <div class="inline-block">
          MW 版本
          <select v-model="selectedSmwpVer">
            <option value="" style="font-weight:bold">全部</option>
            <option
              v-for="opt in smwpVersionOptions"
              :key="opt.value"
              :value="opt.value"
              :style="opt.bold ? 'font-weight:bold' : ''"
            >{{ opt.label }}</option>
            <option value="unspecified" style="font-weight:bold">未指定</option>
          </select>&nbsp;
        </div>
        <div class="inline-block">
          关卡类型
          <select v-model="selectedLevelTypes">
            <option value="" style="font-weight:bold">全部</option>
            <option
              v-for="opt in LEVEL_TYPE_OPTIONS"
              :key="opt.value"
              :value="opt.value"
            >{{ opt.label }}</option>
          </select>&nbsp;
        </div>
        <div class="inline-block">
          <input v-model="showOnlyBundledSmwp" type="checkbox" id="filterBundledSmwp" />
          <label for="filterBundledSmwp">仅显示附带 MW 的作品</label>
        </div>
        <div class="inline-block">
          <input v-model="filter_option.withImages" type="checkbox" id="withImages">
          <label for="withImages">{{ lan == "en" ? "With images" : "有图片" }}</label>
        </div>
        <div class="toolbar-buttons">
          <div class="inline-block">
            <Tooltip :in-card="false" @show-tooltip="(obj)=>tooltipMouseEnter(obj)" @hide-tooltip="(obj) => tooltipMouseLeave(obj)">
              <Icon name="rotate" class="icon button" @click="clearFilter()" />
              <template #popper>{{ lan == 'en' ? 'Reset filters' : '重置筛选' }}</template>
            </Tooltip>
          </div>
          <div class="inline-block">
            <Tooltip :in-card="false" @show-tooltip="(obj)=>tooltipMouseEnter(obj)" @hide-tooltip="(obj) => tooltipMouseLeave(obj)">
              <Icon name="dice" class="icon button" @click="openRandomGame()" />
              <template #popper>{{ lan == 'en' ? 'Random game' : '随机游戏' }}</template>
            </Tooltip>
          </div>
          <div class="inline-block display-mode-toggle" v-if="wideScreen">
            <Tooltip :in-card="false" @show-tooltip="(obj)=>tooltipMouseEnter(obj)" @hide-tooltip="(obj) => tooltipMouseLeave(obj)">
              <div class="icon button" @click="toggleDisplayMode()">
                <Icon name="list" v-if="displayMode === 'card'" />
                <Icon name="grid" v-if="displayMode === 'line'" />
              </div>
              <template #popper>{{ displayMode === 'line' ? '切换到卡片' : '切换到列表' }}</template>
            </Tooltip>
          </div>
        </div>
        <div v-if="!wideScreen || (wideScreen && displayMode === 'card')" class="sort-container">
          <div class="visible-button" @click="sortByName();">
            名称
            <span v-if="displayedSort.field == 'game'">
              <Icon name="sortUp" class="icon button-shift" v-if="displayedSort.asc"></Icon>
              <Icon name="sortDown" class="icon button-shift" v-if="!displayedSort.asc"></Icon>
            </span>
            <span v-if="displayedSort.field != 'game'">
              <Icon name="sort" class="icon button-shift"></Icon>
            </span>
          </div>
          <div class="visible-button" @click="sortByAuthor();">
            作者
            <span v-if="displayedSort.field == 'author'">
              <Icon name="sortUp" class="icon button-shift" v-if="displayedSort.asc"></Icon>
              <Icon name="sortDown" class="icon button-shift" v-if="!displayedSort.asc"></Icon>
            </span>
            <span v-if="displayedSort.field != 'author'">
              <Icon name="sort" class="icon button-shift"></Icon>
            </span>
          </div>
          <div class="visible-button" @click="sortByDate();">
            日期
            <span v-if="displayedSort.field == 'date'">
              <Icon name="sortUp" class="icon button-shift" v-if="displayedSort.asc"></Icon>
              <Icon name="sortDown" class="icon button-shift" v-if="!displayedSort.asc"></Icon>
            </span>
            <span v-if="displayedSort.field != 'date'">
              <Icon name="sort" class="icon button-shift"></Icon>
            </span>
          </div>
          <span class="visible-button item-count-badge">{{ lan == "en" ? `${filteredGames.length} items` : `${filteredGames.length} 个条目` }}</span>
        </div>
      </div>
    </div>
  </div>

  <GameLineHeader
    v-if="wideScreen && displayMode === 'line'"
    lan="zh"
    category="mw"
    :sort_option="displayedSort"
    :item-count="filteredGames.length"
    @sort-by-name="sortByName();"
    @sort-by-author="sortByAuthor();"
    @sort-by-date="sortByDate();"
  />
  <template v-if="wideScreen && displayMode === 'line'">
    <div v-for="(game, idx) in pagedGames" :key="game.game + '|' + idx">
      <GameLine
        :game="game"
        lan="zh"
        :get-game-image="getGameImage"
        :query="filter_option.name"
        @select-game="(entry) => {selectedDownload = entry;}"
        @select-videos="(entry) => {selectedVideo = entry;}"
        @select-version="(entry) => {Object.assign(game, entry);}"
        @show-tooltip="(obj)=>tooltipMouseEnter(obj)"
        @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
        @show-tieba-dialog="(data) => {tiebaDialog = data;}"
        @show-game-detail="(entry) => {selectedGameDetail = entry;}"
        @select-smwp="(entry) => {selectedSmwp = entry;}"
      />
    </div>
  </template>
  <div v-if="(wideScreen && displayMode === 'card') || !wideScreen" class="card-container">
    <div v-for="(game, idx) in pagedGames" :key="game.game + '|' + idx">
      <GameCard
        :game="game"
        lan="zh"
        :get-game-image="getGameImage"
        :query="filter_option.name"
        @select-game="(entry) => {selectedDownload = entry;}"
        @select-videos="(entry) => {selectedVideo = entry;}"
        @select-version="(entry) => {Object.assign(game, entry);}"
        @show-tooltip="(obj)=>tooltipMouseEnter(obj)"
        @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
        @show-tieba-dialog="(data) => {tiebaDialog = data;}"
        @show-game-detail="(entry) => {selectedGameDetail = entry;}"
        @select-smwp="(entry) => {selectedSmwp = entry;}"
      />
    </div>
  </div>

  <PageBar
    :page="page"
    :page-count="pageCount"
    lan="zh"
    @change="setPage"
  />

  <Transition name="modal">
    <div v-if="selectedDownload != null" class="modal-bg" @click="selectedDownload = null;">
      <div class="modal-content" @click.stop="">
        <div class="download-title">
          下载 {{ selectedDownload.game }}
        </div>
        <!-- Single file: show file size above buttons -->
        <div v-if="!selectedDownload.file_urls || selectedDownload.file_urls.length <= 1" class="file-size-info">
          <span v-if="getSingleFileSize(selectedDownload)" class="file-size-text">文件大小: {{ getSingleFileSize(selectedDownload) }}</span>
          <span v-else-if="fileSizeLoading" class="file-size-loading">获取文件大小中...</span>
        </div>
        <!-- Multiple files: show loading indicator -->
        <div v-if="selectedDownload.file_urls && selectedDownload.file_urls.length > 1 && fileSizeLoading" class="file-size-loading">
          获取文件大小中...
        </div>
        <div class="button-line">
          <span v-if="selectedDownload.file_urls">
            <!-- Single file: normal button -->
            <template v-if="selectedDownload.file_urls.length <= 1">
              <a
                class="download"
                v-for="url in selectedDownload.file_urls"
                :key="url.url"
                :href="resourceUrl(url.url)"
                target="_blank"
              >{{ url.name }}</a>
            </template>
            <!-- Multiple files: show size in button -->
            <template v-else>
              <a
                class="download"
                v-for="url in selectedDownload.file_urls"
                :key="url.url"
                :href="resourceUrl(url.url)"
                target="_blank"
              >{{ url.name }}
                <span v-if="fileSizeMap[url.url]" class="btn-file-size">
                  ({{ fileSizeMap[url.url] }})
                </span>
              </a>
            </template>
          </span>
          <template v-if="getVisibleDownloadEntry(selectedDownload, 'zh')">
            <a
              class="download"
              :href="getVisibleDownloadEntry(selectedDownload, 'zh').url"
              target="_blank"
            >{{ getVisibleDownloadEntry(selectedDownload, 'zh').desc }}</a>
            <ClipboardButton
              v-if="getVisibleDownloadEntry(selectedDownload, 'zh').code"
              :code="getVisibleDownloadEntry(selectedDownload, 'zh').code"
              :link="getVisibleDownloadEntry(selectedDownload, 'zh').url"
              lan="zh"
            />
          </template>
        </div>
        <div v-if="selectedDownload.currentVer && (showDownloadLink(selectedDownload.currentVer.data_download_url, selectedDownload.currentVer.data_download_url_invalid) || (selectedDownload.currentVer.data_file_urls && selectedDownload.currentVer.data_file_urls.length > 0))" class="button-line" style="margin-top: 8px;">
          <span class="download-title">下载 {{ selectedDownload.game }} 数据包</span>
        </div>
        <!-- Single data file: show file size above buttons -->
        <div v-if="selectedDownload.currentVer && selectedDownload.currentVer.data_file_urls && selectedDownload.currentVer.data_file_urls.length <= 1 && (fileSizeLoading || getSingleDataFileSize(selectedDownload))" class="file-size-info">
          <span v-if="getSingleDataFileSize(selectedDownload)" class="file-size-text">数据包大小: {{ getSingleDataFileSize(selectedDownload) }}</span>
          <span v-else-if="fileSizeLoading" class="file-size-loading">获取数据包大小中...</span>
        </div>
        <!-- Multiple data files: show loading indicator -->
        <div v-if="selectedDownload.currentVer && selectedDownload.currentVer.data_file_urls && selectedDownload.currentVer.data_file_urls.length > 1 && fileSizeLoading" class="file-size-loading">
          获取数据包大小中...
        </div>
        <div v-if="selectedDownload.currentVer && (showDownloadLink(selectedDownload.currentVer.data_download_url, selectedDownload.currentVer.data_download_url_invalid) || (selectedDownload.currentVer.data_file_urls && selectedDownload.currentVer.data_file_urls.length > 0))" class="button-line">
          <span v-if="selectedDownload.currentVer.data_file_urls">
            <!-- Single data file: normal button -->
            <template v-if="selectedDownload.currentVer.data_file_urls.length <= 1">
              <a
                class="download"
                v-for="url in selectedDownload.currentVer.data_file_urls"
                :key="url.url"
                :href="resourceUrl(url.url)"
                target="_blank"
              >{{ url.name }}</a>
            </template>
            <!-- Multiple data files: show size in button -->
            <template v-else>
              <a
                class="download"
                v-for="url in selectedDownload.currentVer.data_file_urls"
                :key="url.url"
                :href="resourceUrl(url.url)"
                target="_blank"
              >{{ url.name }}
                <span v-if="fileSizeMap[url.url]" class="btn-file-size">
                  ({{ fileSizeMap[url.url] }})
                </span>
              </a>
            </template>
          </span>
          <template v-if="showDownloadLink(selectedDownload.currentVer.data_download_url, selectedDownload.currentVer.data_download_url_invalid)">
            <a class="download" :href="selectedDownload.currentVer.data_download_url" target="_blank">
              {{ getDownloadInfo(null, selectedDownload.currentVer.data_download_url, 'zh').desc }}
              <template v-if="selectedDownload.currentVer.data_code">
                ({{ getCodeLabel(selectedDownload.currentVer.data_download_url, 'zh') }}: {{ selectedDownload.currentVer.data_code }})
              </template>
            </a>
            <ClipboardButton
              v-if="selectedDownload.currentVer.data_code"
              :code="selectedDownload.currentVer.data_code"
              :link="selectedDownload.currentVer.data_download_url"
              lan="zh"
            />
          </template>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="modal">
    <div v-if="selectedVideo != null" class="modal-bg" @click="selectedVideo = null;">
      <div class="modal-content" @click.stop="">
        <div>
          相关视频：{{ getName(selectedVideo, "zh") }}
          <ul>
            <li v-for="video in selectedVideo.video" :key="Object.keys(video)[0]">
              <a :href="Object.values(video)[0]" target="_blank">{{ Object.keys(video)[0] }} ({{ getVideoDesc(Object.values(video)[0], "zh") }})</a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="modal">
    <div v-if="selectedSmwp != null" class="modal-bg" @click="selectedSmwp = null;">
      <div class="modal-content" @click.stop="">
        <div>
          {{ selectedSmwpDownloads.length > 1 ? "下载所需的 MW 版本" : `下载 ${smwpDownloadTitle(selectedSmwp)}` }}
        </div>
        <div
          v-for="runtime in selectedSmwpDownloads"
          :key="`${runtime.version}|${runtime.url}`"
        >
          <div v-if="selectedSmwpDownloads.length > 1" class="button-line" style="margin-top: 8px;">
            <span>{{ formatSmwpVersion(runtime.downloadVersion || runtime.version) }}</span>
          </div>
          <div v-if="fileSizeLoading || smwpFileSize(runtime.url)" class="file-size-info">
            <span v-if="smwpFileSize(runtime.url)" class="file-size-text">文件大小: {{ smwpFileSize(runtime.url) }}</span>
            <span v-else-if="fileSizeLoading" class="file-size-loading">获取文件大小中...</span>
          </div>
          <div class="button-line">
            <a class="download" :href="resourceUrl(runtime.url)" target="_blank">社区资源站</a>
          </div>
        </div>
        <template v-if="selectedSmwpDataDownloads.length">
          <div class="button-line" style="margin-top: 8px;">
            <span>下载数据包</span>
          </div>
          <div
            v-for="runtime in selectedSmwpDataDownloads"
            :key="runtime.url"
          >
            <div v-if="selectedSmwpDataDownloads.length > 1" class="button-line">
              <span>{{ runtime.versions.join(" / ") }}</span>
            </div>
            <div v-if="fileSizeLoading || smwpFileSize(runtime.url)" class="file-size-info">
              <span v-if="smwpFileSize(runtime.url)" class="file-size-text">数据包大小: {{ smwpFileSize(runtime.url) }}</span>
              <span v-else-if="fileSizeLoading" class="file-size-loading">获取数据包大小中...</span>
            </div>
            <div class="button-line">
              <a class="download" :href="resourceUrl(runtime.url)" target="_blank">社区资源站</a>
            </div>
          </div>
        </template>
      </div>
    </div>
  </Transition>

  <Transition name="modal">
    <div v-if="tiebaDialog != null" class="modal-bg" @click="tiebaDialog = null;">
      <div class="modal-content" @click.stop="">
        <div>
          选择要访问的链接
        </div>
        <div class="button-line">
          <a class="download" :href="tiebaDialog.originalUrl" target="_blank">百度贴吧源站</a>
          <a class="download" :href="tiebaDialog.archiveUrl" target="_blank">社区备份站</a>
        </div>
      </div>
    </div>
  </Transition>

  <FullscreenModal
    :show="selectedGameDetail != null"
    :game="selectedGameDetail"
    :lan="lan"
    category="mw-levels"
    @close="selectedGameDetail = null"
  />

  <Transition name="modal">
    <div v-if="showDataPlacement" class="modal-bg" @click="showDataPlacement = false;">
      <div class="modal-content" @click.stop="">
        <div v-html="dataPlacementHtml"></div>
      </div>
    </div>
  </Transition>

  <div
    ref="floating"
    class="floating-obj"
    v-if="floatingText"
    :style="floatingStyles"
    v-html="floatingText"
  >
  </div>

  <ButtonBackToTop />
  <ButtonDarkMode />
  <GlobalSettings />

  <SiteFooter />

</template>

<style scoped>
  @import "../../assets/general.css";
</style>

<style scoped>
  html {
    max-width: 100%;
    overflow-x: hidden;
  }

  .hidden-container {
    width: 100vw;
    margin-top: -10px;
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
  }

  .filter-container {
    padding: .25em 20px;
  }

  @media (max-width: 800px) {
    .filter-container {
      padding: .25em 1em;
    }
  }

  .icon-container {
    padding: .25em 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .5em 0;
  }

  .sort-container {
    flex-basis: max-content;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .5em 0;
  }

  .toolbar-buttons {
    margin-right: .3em;
  }

  .icon-container > :has(+ .toolbar-buttons) {
    margin-right: .3em;
  }

  .filter-label {
    margin-right: .25em;
  }

  .md-container {
    width: 100vw;
    box-sizing: border-box;
    padding: 10px 20px;
    margin: 20px auto;
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
    font-feature-settings: normal;
    font-kerning: auto;
    font-optical-sizing: auto;
    font-size-adjust: none;
    font-stretch: 100%;
    font-style: normal;
    font-variant-alternates: normal;
    font-variant-caps: normal;
    font-variant-east-asian: normal;
    font-variant-ligatures: normal;
    font-variant-numeric: normal;
    font-variant-position: normal;
    font-variation-settings: normal;
  }

  @media (max-width: 800px) {
    .md-container {
      padding: 10px 1em;
    }
  }

  @media (max-width: 1333px) and (min-width: 800px) {
    .md-container {
      width: 90vw;
      border-radius: 2px;
    }

    .hidden-container {
      width: 90vw;
      margin: auto;
      margin-top: -10px;
    }
  }

  @media (min-width: 1333px) {
    .md-container {
      width: 1200px;
      border-radius: 2px;
    }

    .hidden-container {
      width: 1200px;
      margin: auto;
      margin-top: -10px;
    }
  }

  .icon {
    color: #000;
    width: 16px;
    height: 16px;
    display: inline-block;
    vertical-align: middle;
    margin: 2px;
  }

  .button {
    border: 1px solid rgba(0, 0, 0, 0);
    padding: 4px;
    border-radius: .25em;
    transition: transform 0.25s ease, box-shadow 0.25s ease;
    cursor: pointer;
    display: inline-block;
    margin-left: 0px;
    margin-right: 0px;
  }

  .button:hover, .button:focus {
    border: 1px solid rgba(0, 0, 0, 0.15);
    box-shadow: rgba(0, 0, 0, 0.1) 2px 2px 6px;
    color: rgba(0, 0, 0, 0.65);
  }

  .button:hover {
    transform: translateY(-1px);
  }

  .button:active {
    background-color: #F0F0F1;
    border: 1px solid rgba(0, 0, 0, 0.15);
    box-shadow: rgba(0, 0, 0, 0.06) 1px 1px 2px;
    color: rgba(0, 0, 0, 0.65);
    transform: translateY(0);
  }

  .button.active {
    border: 1px solid rgba(0, 0, 0, 0.15);
    padding: 4px;
    border-radius: .25em;
    background-color: #eee;
    cursor: pointer;
  }

  .visible-button {
    border: 1px solid rgba(0, 0, 0, 0.15);
    padding: 2px .5em;
    margin-right: .3em;
    border-radius: .25em;
    transition: transform 0.25s ease, box-shadow 0.25s ease;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    -webkit-user-select: none;
    -ms-user-select: none;
    user-select: none;
    line-height: 1.5em;
  }

  .visible-button:hover, .visible-button:focus {
    box-shadow: rgba(0, 0, 0, 0.1) 2px 2px 6px;
  }

  .visible-button:active {
    background-color: #F0F0F1;
    box-shadow: rgba(0, 0, 0, 0.06) 1px 1px 2px;
    color: rgba(0, 0, 0, 0.65);
    transform: translateY(0);
  }

  body.dark .visible-button {
    background-color: #222222;
    border-color: #444;
    color: #ddd;
  }

  body.dark .visible-button:hover,
  body.dark .visible-button:focus {
    background-color: #333;
    border-color: #555;
    box-shadow: 0 0 8px rgba(0, 0, 0, 0.3);
  }

  body.dark .visible-button:active {
    background-color: #444 !important;
    box-shadow: rgba(0, 0, 0, 0.06) 1px 1px 2px !important;
    color: #bbb !important;
  }

  .item-count-badge {
    cursor: default;
  }

  .modal-bg {
    position: fixed;
    z-index: 1001;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    overflow: auto;
    background-color: rgba(0,0,0,0.4);
  }

  .modal-enter-active,
  .modal-leave-active {
    transition: opacity 0.5s ease;
  }

  .modal-enter-from,
  .modal-leave-to {
    opacity: 0;
  }

  .modal-content {
    position: absolute;
    top: 50%;
    left: 50%;
    margin-right: -50%;
    transform: translate(-50%, -50%);
    background-color: #fff;
    box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
    max-width: 80vw;
    max-height: 80vh;
    padding: 1em;
    border-radius: .5em;
    overflow-y: auto;
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
  }

  .download {
    color: white;
    cursor: pointer;
    background-color: #008cff;
    padding: .5em;
    border-radius: .5em;
    margin-right: .5em;
    margin: .25em;
    display: inline-block;
    line-height: 1.5em;
  }

  .download:hover, .download:focus {
    background-color: #30acff;
    text-decoration: none;
  }

  .download:active {
    background-color: #007cdf;
  }

  .btn-file-size {
    font-size: 0.85em;
    opacity: 0.85;
  }

  .file-size-info {
    margin-bottom: 8px;
    font-size: 0.9em;
  }

  .file-size-loading {
    color: #888;
  }

  .file-size-text {
    color: #666;
  }

  .btn-file-size {
    font-size: 0.85em;
    opacity: 0.85;
  }

  body.dark .file-size-loading,
  body.dark .file-size-text {
    color: #aaa;
  }

  .button-line {
    margin-top: .5em;
  }

  .input {
    cursor: text;
    color: #4e6e8e;
    display: inline-block;
    border: 1px solid #cfd4db;
    border-radius: 5px;
    outline: none;
    height: 1.3em;
    line-height: 1.3em;
  }

  .input:hover, .input:focus {
    cursor: auto;
    border-color: #008cff;
  }

  .search-box {
    position: relative;
    display: inline-block;
  }

  .clear-btn {
    position: absolute;
    right: 2px;
    top: 50%;
    transform: translateY(-50%);
    cursor: pointer;
    color: #999;
    font-size: 14px;
    line-height: 1;
    padding: 2px 4px;
    user-select: none;
  }

  .clear-btn:hover {
    color: #333;
  }

  select {
    cursor: text;
    color: #4e6e8e;
    display: inline-block;
    border: 1px solid #cfd4db;
    border-radius: 5px;
    outline: none;
    padding: .2em .3em;
  }

  select:hover, select:focus {
    cursor: pointer;
    border-color: #008cff
  }

  .button-shift {
    transform: translateY(-1px);
  }

  .floating-obj {
    background-color: #fff;
    color: #17181a;
    text-align: left;
    border: 1px solid #e6e4df;
    border-radius: 6px;
    width: max-content;
    max-width: calc(min(800px, 90vw));
    padding: 5px 8px;
    z-index: 1002;
    box-shadow: 0 6px 18px rgba(23, 24, 26, 0.14);
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
    font-size: 16px;
    line-height: 1.45;
  }

  body.dark .floating-obj {
    border-color: rgba(255, 255, 255, 0.12);
    background-color: rgba(22, 23, 26, 0.96);
    color: #f0f1f3;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
  }

  .level-type-filter {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    margin-right: 8px;
    white-space: nowrap;
  }

</style>
<style>

  a {
    color: #008cff;
    text-decoration: none;
    font-weight: normal;
  }

  a:hover {
    color: #006eff;
    text-decoration: underline;
  }

  table {
    width: 100%;
  }

  p {
    margin: .5em 0;
  }

  ul {
    margin: .5em 0;
    padding-left: 30px;
  }

  h1 {
    font-size: 30px;
    margin-top: 12px;
  }

  p, ol, ul, h5, h6, table, button {
    border: 0;
    font-size: 100%;
    font: inherit;
    vertical-align: baseline;
    line-height: 1.5em;
  }

  h4 {
    font-size: 17px;
    margin-top: 1em;
    margin-bottom: 0.5em;
    font-weight: bold;
  }

  table {
    border-collapse: collapse;
    border-spacing: 0;
  }

  table thead {
    background: #404248;
    color: #fff;
    text-align: left;
  }

  table tr:first-child {
    border-top: 0 !important;
  }

  table tr {
    border-top: solid 1px #eee;
  }

  table td {
    padding: 0.5em 1em 0.5em 1em;
  }

  table th {
    padding: 0.5em 1em 0.5em 1em;
  }

  .md-button {
    color: white;
    cursor: pointer;
    background-color: #008cff;
    padding: .5em;
    border-radius: .5em;
    margin-right: .5em;
    margin: .25em;
    display: inline-block;
  }

  .md-button:hover, .md-button:focus {
    background-color: #30acff;
    text-decoration: none;
  }

  .md-button:active {
    background-color: #007cdf;
  }

  .md-button:hover {
    color: white;
  }
</style>
