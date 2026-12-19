<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import DownloadHeader from '../../components/HeaderNav.vue';
import { getLanguage, setLanguageZh, setLanguageEn, getDisplayMode, setDisplayModeLine, setDisplayModeCard, getUseDirectLink, getDefaultSort, getExpandAllVersions, useLegacyCatalogSort, getShowFileSize, filterDownloadEntries, showDownloadLink } from "../../util/GlobalSettingsUtil.js";
import { navTop } from "../../config.js";
import SiteFooter from '../../components/SiteFooter.vue';
import { readList } from "../../util/ReadList.js";
import GameLine from "../../components/GameLine.vue";
import GameCard from '../../components/GameCard.vue';
import GameLineHeader from '../../components/GameLineHeader.vue';
import PageBar from '../../components/PageBar.vue';
import { usePagination } from '../../util/usePagination.js';
import { getAuthor, getName, getAuthorList } from "../../util/GameUtil.js";
import { getMfEngine, getMfSoftware, parseVer, getMfPlayNoteType, isPhoneDevice, isMobilePlatform, detectPlatform } from "../../util/Misc.js";
import { mfEngineLabel } from "../../util/MfEngineLabels.js";
import introZh from '../../markdown/zh-hans/mf-games.md';
import introEn from '../../markdown/en/mf-games.md';
import Icon from "../../components/icons/Icon.vue";
import { getVideoDesc, getResourceURL, filterList, getDataResourceURL, getStrFromList, getDownloadEntries, getDownloadInfo, getCodeLabel, getMfFileUrl, toResourceDirectUrl } from "../../util/GameUtil.js"
import { setPageTitle } from "../../config.js"
import { fuzzyMatch, normalizedIncludes, shouldUseFuzzyFallback } from "../../util/SearchUtil.js"
import { getTagLabel, getTagColor, matchTagStates, nextTagState } from "../../util/TagUtil.js"
import ClipboardButton from '../../components/ButtonClipboard.vue';
import axios from 'axios';
import Tooltip from '../../components/ToolTip.vue';
import ButtonBackToTop from '../../components/ButtonBackToTop.vue';
import ButtonDarkMode from '../../components/ButtonDarkMode.vue';
import GlobalSettings from '../../components/GlobalSettings.vue';
import { useFloating, flip, shift, offset, autoUpdate } from '@floating-ui/vue';
import { createGameImageResolver, getShowcaseImagesSync, getLogoImageSync, getGameImageSync } from "../../util/ImageUtil.js";
import { withAutoTags } from "../../util/useMfList.js";
import { readLegacySearchParam, writeLegacySearchParam } from "../../util/UrlParams.js";
import FullscreenModal from '../../components/FullscreenModal.vue';
import TagGlossaryList from '../../components/TagGlossaryList.vue';
import TagTipLayer from '../../components/TagTipLayer.vue';
import { disableScroll, enableScroll } from '../../util/ScrollLock.js';
import { useBackGuard } from '../../util/useBackGuard.js';
import { getFormattedFileSize } from '../../util/OpenListApi.js';

const lan = ref(getLanguage());

const useDirectLink = getUseDirectLink();
const showFileSize = getShowFileSize();

const pageId = "mf-games"

// Credits modal state and click delegation on markdown content
const showCredits = ref(false);
const creditsHtml = ref("");
const mdContainer = ref(null);
const mdClickHandler = (e) => {
  const opener = e.target.closest && e.target.closest('#open-credits');
  if (opener) {
    e.preventDefault();
    const contentEl = mdContainer.value?.querySelector?.('#credits-content');
    if (contentEl) {
      creditsHtml.value = contentEl.innerHTML;
      showCredits.value = true;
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

// Change title.

const titleZh = navTop.find(item => item.id === pageId).title;
const titleEn = navTop.find(item => item.id === pageId).title_alt;

setPageTitle(lan.value == "zh" ? titleZh : titleEn, lan.value);

// Fetch game list.

const games = ref([]);

const imageResolver = createGameImageResolver('mf-games');

Promise.all([readList("list-mf.yaml"), imageResolver.init()]).then(([list]) => {
  for (const entry of list) {
    entry.category = "mf";
    // Support single and multiple versions.
    if (entry.ver == null) {
      entry.ver = "";
    }
    if (entry.type === "international" && entry.author_alias) {
      entry.first_author = entry.author_alias;
    } else if (typeof entry.author == "object") {
      entry.first_author = entry.author[0];
    } else {
      entry.first_author = entry.author;
    }
    if (typeof(entry.ver) != "object") {
      entry.currentVerStr = entry.ver;
      entry.currentVerStrAlt = entry.ver_alt;
      entry.ver = [{
        [entry.ver]: {
          code : entry.code,
          date : entry.date,
          download_url : entry.download_url,
          download_url_alt : entry.download_url_alt,
          file_name : entry.file_name,
          file_url : entry.file_url,
          source_url : entry.source_url,
          source_url_alt : entry.source_url_alt,
          ver_alt : entry.ver_alt,
          data_download_url : entry.data_download_url,
          repo : entry.repo
        }
      }];
    } else {
      entry.currentVerStr = Object.keys(entry.ver[0])[0];
      entry.currentVerStrAlt = entry.ver[0][entry.currentVerStr].ver_alt;
    }

    // 国际作品 old-versions/ 处理
    if (entry.type === "international" && Array.isArray(entry.ver) && entry.ver.length > 0) {
      // 找到所有current: true的索引
      const currentIndexes = entry.ver.map((verRaw, idx) => {
        const verObj = verRaw[Object.keys(verRaw)[0]];
        return verObj.current === true ? idx : -1;
      }).filter(idx => idx !== -1);
        // 找到日期最新的最大时间戳
      const maxDate = Math.max(...entry.ver.map(verRaw => {
        const verObj = verRaw[Object.keys(verRaw)[0]];
        return new Date(verObj.date).getTime();
      }));
        // 找到所有日期为maxDate的索引
      const allLatestIdxs = entry.ver.map((verRaw, idx) => {
        const verObj = verRaw[Object.keys(verRaw)[0]];
        return new Date(verObj.date).getTime() === maxDate ? idx : -1;
      }).filter(idx => idx !== -1);
        // 只保留第一个为真正最新
      const trueLatestIdx = allLatestIdxs.length > 0 ? allLatestIdxs[0] : -1;
      entry.ver.forEach((verRaw, idx) => {
        const verKey = Object.keys(verRaw)[0];
        const verObj = verRaw[verKey];
        const isMobile = isMobilePlatform(verKey, verObj.file_name, verObj.platform);
        // file_name 归档
        if (verObj.file_name) {
          if (
            !verObj.repacker &&
              (
                verObj.current === false ||
                (
                  !currentIndexes.includes(idx) &&
                  (
                    (new Date(verObj.date).getTime() !== maxDate) || (allLatestIdxs.includes(idx) && idx !== trueLatestIdx)
                  )
                )
              ) &&
              !verObj.file_name.startsWith("old-versions/") &&
              !isMobile
          ) {
            verObj.file_name = "old-versions/" + verObj.file_name;
          }
        }
        // data_file_name 归档
        if (verObj.data_file_name) {
          if (
            !verObj.repacker &&
              (
                verObj.current === false ||
                (
                  !currentIndexes.includes(idx) &&
                  (
                    (new Date(verObj.date).getTime() !== maxDate) || (allLatestIdxs.includes(idx) && idx !== trueLatestIdx)
                  )
                )
              ) &&
              !verObj.data_file_name.startsWith("old-versions/") &&
              !isMobile
          ) {
            verObj.data_file_name = "old-versions/" + verObj.data_file_name;
          }
        }
      });
    }

    // Automatically generate file_url if file_name is provided.
    for (const verRaw of entry.ver) {
      const verKey = Object.keys(verRaw)[0];
      const ver = verRaw[verKey];
      if (!ver.file_url) {
        if (ver.file_name) {
          // 按平台识别手机游戏（Android / iOS / J2ME），使用包含作者名的手机游戏路径
          ver.file_url_zh = getMfFileUrl(ver.file_name, ver, entry, "zh", false, verKey);
          ver.file_url_en = getMfFileUrl(ver.file_name, ver, entry, "en", false, verKey);
        }
      } else {
        ver.file_url_zh = ver.file_url;
        ver.file_url_en = ver.file_url;
      }
      if (!ver.data_file_url) {
        if (ver.data_file_name) {
          // 数据文件跟随主文件的平台，手机游戏使用包含作者名的手机游戏路径
          ver.data_file_url_zh = getMfFileUrl(ver.data_file_name, ver, entry, "zh", true, verKey);
          ver.data_file_url_en = getMfFileUrl(ver.data_file_name, ver, entry, "en", true, verKey);
        }
      } else {
        ver.data_file_url_zh = ver.data_file_url;
        ver.data_file_url_en = ver.data_file_url;
      }

      // Check validity of urls.
      if (ver.source_url != null && ver.source_url[0] == "~") {
        ver.source_url = ver.source_url.substring(1);
        ver.source_url_invalid = true
      } else {
        ver.source_url_invalid = false
      }

      if (ver.source_url_alt != null && ver.source_url_alt[0] == "~") {
        ver.source_url_alt = ver.source_url_alt.substring(1);
        ver.source_url_invalid_alt = true
      } else {
        ver.source_url_invalid_alt = false
      }

      if (ver.download_url != null && ver.download_url[0] == "~") {
        ver.download_url = ver.download_url.substring(1);
        ver.download_url_invalid = true
      } else {
        ver.download_url_invalid = false
      }

      if (ver.download_url_alt != null && ver.download_url_alt[0] == "~") {
        ver.download_url_alt = ver.download_url_alt.substring(1);
        ver.download_url_alt_invalid = true
      } else {
        ver.download_url_alt_invalid = false
      }
    }
    entry.currentVer = parseVer(entry.ver[0]);
    // 自动派生的标签（「不活跃」与「Demo」，仅前端生成，不写入 YAML）。
    // 判定按作品进行，标签挂在作品上：展开版本时每个版本行都继承作品标签，
    // 活跃作品的旧版本不会因为自身日期久远而被单独加「不活跃」。
    withAutoTags(entry);
    games.value.push(entry);
  }

  defaultSort();
  checkUrlGameParam();
  /* // 收集所有链接
    const allLinks = [];
    for (const entry of games.value) {
      if (Array.isArray(entry.ver)) {
        for (const verRaw of entry.ver) {
          const ver = verRaw[Object.keys(verRaw)[0]];
          if (ver.file_url_zh) allLinks.push(ver.file_url_zh);
        }
      }
    }
    console.log(allLinks); // 这里是所有作品所有版本的 file_url_zh */
});

const getGameSlug = (entry, language) => {
  const name = getName(entry, language);
  const author = getAuthorList(entry);
  const authorStr = Array.isArray(author) ? author.join('-') : author;
  const slug = `${name}-${authorStr}`.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '');
  return slug;
};

const checkUrlGameParam = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const gameSlug = urlParams.get('game');
  if (!gameSlug) return;

  const found = games.value.find(entry => {
    const slugZh = getGameSlug(entry, 'zh');
    const slugEn = getGameSlug(entry, 'en');
    return slugZh === gameSlug || slugEn === gameSlug;
  });

  if (found) {
    selectedGameDetail.value = found;
  }
};

const selectedDownload = ref(null); // For download modal.
const selectedFileSize = ref(null); // File size for download modal.
const selectedDataFileSize = ref(null); // Data file size for download modal.
const fileSizeLoading = ref(false); // Loading state for file size.
let fileSizeRequest = 0;
const selectedVideo = ref(null); // For download modal.
const tiebaDialog = ref(null); // For tieba dialog.
const selectedGameDetail = ref(null); // For game detail modal.

watch([selectedDownload, selectedVideo, tiebaDialog, selectedGameDetail, showCredits], ([newDownload, newVideo, newTieba, newGameDetail, newShowCredits]) => {
  if (newDownload || newVideo || newTieba || newGameDetail || newShowCredits) {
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
    fetchFileSize(newDownload);
  } else {
    fileSizeRequest++;
    selectedFileSize.value = null;
    selectedDataFileSize.value = null;
    fileSizeLoading.value = false;
  }
});

watch(showFileSize, (enabled) => {
  if (enabled && selectedDownload.value) {
    fetchFileSize(selectedDownload.value);
  } else {
    fileSizeRequest++;
    selectedFileSize.value = null;
    selectedDataFileSize.value = null;
    fileSizeLoading.value = false;
  }
});

// Android 返回键关闭页面内的各个弹框
useBackGuard(() => showCredits.value, () => { showCredits.value = false; });
useBackGuard(() => selectedDownload.value != null, () => { selectedDownload.value = null; });
useBackGuard(() => selectedVideo.value != null, () => { selectedVideo.value = null; });
useBackGuard(() => tiebaDialog.value != null, () => { tiebaDialog.value = null; });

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
    list.sort((a, b) => asc
      ? getName(a, lan.value).localeCompare(getName(b, lan.value))
      : getName(b, lan.value).localeCompare(getName(a, lan.value))
    );
  } else if (sort === "author_asc" || sort === "author_desc") {
    const asc = sort === "author_asc";
    list.sort((a, b) => asc
      ? getAuthor(a, lan.value).localeCompare(getAuthor(b, lan.value))
      : getAuthor(b, lan.value).localeCompare(getAuthor(a, lan.value))
    );
  } else if (sort === "date_asc") {
    list.sort((a, b) => a.currentVer.date - b.currentVer.date);
  } else {
    list.sort((a, b) => b.currentVer.date - a.currentVer.date);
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

// 按当前排序选项重新排序（名称/作者依赖当前语言）
function reapplyCurrentSort() {
  if (sort_option.value.field === "game") {
    games.value = games.value.sort((a, b) => sort_option.value.asc
      ? getName(a, lan.value).localeCompare(getName(b, lan.value))
      : getName(b, lan.value).localeCompare(getName(a, lan.value))
    );
  } else if (sort_option.value.field === "author") {
    games.value = games.value.sort((a, b) => sort_option.value.asc
      ? getAuthor(a, lan.value).localeCompare(getAuthor(b, lan.value))
      : getAuthor(b, lan.value).localeCompare(getAuthor(a, lan.value))
    );
  } else if (sort_option.value.field === null) {
    applyDefaultSort(games.value);
  }
  // 手动日期排序不依赖语言，无需处理
}

// 中英文切换后按当前语言重新应用名称/作者排序
watch(lan, () => {
  reapplyCurrentSort();
});

function sortByName() {
  if (!selectSort("game")) {
    defaultSort();
    return;
  }
  games.value = games.value.sort((a, b) => sort_option.value.asc ? getName(a, lan.value).localeCompare(getName(b, lan.value)) : getName(b, lan.value).localeCompare(getName(a, lan.value)));
}

function sortByAuthor() {
  if (!selectSort("author")) {
    defaultSort();
    return;
  }
  games.value = games.value.sort((a, b) => sort_option.value.asc ? getAuthor(a, lan.value).localeCompare(getAuthor(b, lan.value)) : getAuthor(b, lan.value).localeCompare(getAuthor(a, lan.value)));
}

function sortByDate() {
  if (!selectSort("date")) {
    defaultSort();
    return;
  }
  games.value = games.value.sort((a, b) => sort_option.value.asc ? a.currentVer.date - b.currentVer.date : b.currentVer.date - a.currentVer.date);
}

// Filter operations.

const filter_option = ref({
  active : false,
  name : readLegacySearchParam(),
  year : "",
  type : "",
  platform : "",
  software : "",
  engine : "",
  tags : {},
  multiImage : false,
});

// 旧版搜索框与新版共用地址栏参数（`?q=` / `?author=`，见 UrlParams.js）。
watch(() => filter_option.value.name, (value) => writeLegacySearchParam(value));

const engineOptions = computed(() => {
  const locale = lan.value === "en" ? "en" : "zh-Hans";
  const engines = new Set(games.value.flatMap(entry =>
    entry.ver.flatMap(verRaw => getMfEngine(entry, parseVer(verRaw)))
  ));
  engines.delete("other");
  const options = Array.from(engines, value => ({ value, label: mfEngineLabel(value, locale) }));
  options.sort((a, b) => a.label.localeCompare(b.label, locale));
  options.push({ value: "other", label: mfEngineLabel("other", locale) });
  return options;
});

const availableTags = computed(() => {
  const tagSet = new Set();
  for (const entry of games.value) {
    if (entry.tag) {
      if (Array.isArray(entry.tag)) {
        entry.tag.forEach(t => tagSet.add(t));
      } else {
        tagSet.add(entry.tag);
      }
    }
  }
  const sorted = Array.from(tagSet).sort();
  // Add "Untagged" for games without tags
  const hasUntagged = games.value.some(entry => !entry.tag || (Array.isArray(entry.tag) && entry.tag.length === 0));
  if (hasUntagged) {
    sorted.push("Untagged");
  }
  return sorted;
});

const tagGameCount = computed(() => {
  const countMap = {};
  let untaggedCount = 0;
  for (const entry of games.value) {
    const tags = entry.tag
      ? (Array.isArray(entry.tag) ? entry.tag : [entry.tag])
      : [];
    if (tags.length === 0) {
      untaggedCount++;
    }
    for (const t of tags) {
      countMap[t] = (countMap[t] || 0) + 1;
    }
  }
  if (untaggedCount > 0) {
    countMap["Untagged"] = untaggedCount;
  }
  return countMap;
});

function clearName() {
  filter_option.value.name = "";
}
function clearFilter() {
  filter_option.value.name = "";
  filter_option.value.year = "";
  filter_option.value.type = "";
  filter_option.value.platform = "";
  filter_option.value.software = "";
  filter_option.value.engine = "";
  filter_option.value.tags = {};
  filter_option.value.multiImage = false;
}

function openRandomGame() {
  const list = filteredGames.value;
  if (!list || list.length === 0) return;
  selectedGameDetail.value = list[Math.floor(Math.random() * list.length)];
}

const showTagModal = ref(false);
const showTagGuide = ref(false);
const tempTagStates = ref({});
const tagSearchQuery = ref("");

const filteredTags = computed(() => {
  const query = tagSearchQuery.value.trim();
  if (!query) return availableTags.value;
  return availableTags.value.filter((tag) =>
    normalizedIncludes(getTagLabel(tag, lan.value), query) || normalizedIncludes(tag, query)
  );
});

const activeTagCount = computed(() => Object.keys(filter_option.value.tags).length);

const tempTagMatchCount = computed(() => {
  const states = tempTagStates.value;
  if (Object.keys(states).length === 0) return games.value.length;
  return games.value.filter(a => {
    const aTags = a.tag ? (Array.isArray(a.tag) ? a.tag : [a.tag]) : [];
    if (states["Untagged"]) {
      const tagStatesWithoutUntagged = { ...states };
      delete tagStatesWithoutUntagged["Untagged"];
      const untaggedState = states["Untagged"];
      const untaggedEntryTags = aTags.length === 0 ? ["Untagged"] : aTags;
      return matchTagStates(untaggedEntryTags, tagStatesWithoutUntagged)
        && (untaggedState === "or" ? aTags.length === 0 : untaggedState === "and" ? aTags.length === 0 : aTags.length > 0);
    }
    return matchTagStates(aTags, states);
  }).length;
});

function openTagModal() {
  tempTagStates.value = { ...filter_option.value.tags };
  tagSearchQuery.value = "";
  showTagGuide.value = false;
  showTagModal.value = true;
  disableScroll();
}

function confirmTagModal() {
  filter_option.value.tags = { ...tempTagStates.value };
  tagSearchQuery.value = "";
  showTagGuide.value = false;
  showTagModal.value = false;
  enableScroll();
}

function cancelTagModal() {
  tagSearchQuery.value = "";
  showTagGuide.value = false;
  showTagModal.value = false;
  enableScroll();
}

// Android 返回键关闭标签筛选弹框
useBackGuard(() => showTagModal.value, cancelTagModal);

function cycleTagState(tag) {
  const current = tempTagStates.value[tag] || null;
  const next = nextTagState(current);
  const newStates = { ...tempTagStates.value };
  if (next) {
    newStates[tag] = next;
  } else {
    delete newStates[tag];
  }
  tempTagStates.value = newStates;
}

function removeTagState(tag) {
  const newStates = { ...tempTagStates.value };
  delete newStates[tag];
  tempTagStates.value = newStates;
}

// Remembered across visits and shared with the redesigned catalog's option.
const expandAllVersions = getExpandAllVersions();

// 「有多张图片」：统计除 logo 外的全部图片（各版本的标题图与 showcase 截图）是否超过 1 张
function hasMultipleImages(game) {
  const logoImage = getLogoImageSync(game, "mf-games");
  const verKeys = Array.isArray(game.ver)
    ? game.ver.map((verRaw) => Object.keys(verRaw)[0])
    : [];
  const probes = [game.currentVerStr || null, ...verKeys].filter(Boolean);
  const urls = new Set();
  for (const verKey of probes.length ? probes : [null]) {
    const probe = verKey ? { ...game, currentVerStr: verKey } : game;
    const images = [
      getGameImageSync(probe, "mf-games"),
      ...getShowcaseImagesSync(probe, "mf-games").map((img) => img.url),
    ];
    for (const url of images) {
      if (url && url !== logoImage) urls.add(url);
    }
    if (urls.size > 1) return true;
  }
  return false;
}

const filteredGames = computed(() => {
  const year = filter_option.value.year;
  const platform = filter_option.value.platform;
  const software = filter_option.value.software;
  const engine = filter_option.value.engine;
  const hasYearFilter = !isNaN(parseInt(year));
  const hasPlatformFilter = platform !== "";
  const hasSoftwareFilter = software !== "";
  const matchesEngine = (entry, version) => !engine || [getMfEngine(entry, version)].flat().includes(engine);
  const matchesSoftware = (entry, version) => !software || [getMfSoftware(entry, version)].flat().includes(software);

  const query = filter_option.value.name.trim();
  const matchesEntry = (a, fuzzy) => {
    const matchText = fuzzy ? fuzzyMatch : normalizedIncludes;
    return (
      query == ""
        || matchText(a.game, query)
        || matchText(a.game_alt, query)
        || matchText(getStrFromList(a.author), query)
        || matchText(getStrFromList(a.author_alt), query)
        || matchText(getStrFromList(a.author_alias), query)
        || filterList(query, a.alias)
        || (Array.isArray(a.ver) && a.ver.some(verRaw => {
          const verObj = verRaw[Object.keys(verRaw)[0]];
          return normalizedIncludes(verObj.file_name, query);
        }))
    )
      && (filter_option.value.type === "" || a.type == filter_option.value.type || filter_option.value.force)
      && (Object.keys(filter_option.value.tags).length === 0 || (() => {
        const aTags = a.tag ? (Array.isArray(a.tag) ? a.tag : [a.tag]) : [];
        if (filter_option.value.tags["Untagged"]) {
          const tagStatesWithoutUntagged = { ...filter_option.value.tags };
          delete tagStatesWithoutUntagged["Untagged"];
          const untaggedState = filter_option.value.tags["Untagged"];
          const untaggedEntryTags = aTags.length === 0 ? ["Untagged"] : aTags;
          return matchTagStates(untaggedEntryTags, tagStatesWithoutUntagged)
            && (untaggedState === "or" ? aTags.length === 0 : untaggedState === "and" ? aTags.length === 0 : aTags.length > 0);
        }
        return matchTagStates(aTags, filter_option.value.tags);
      })())
      // Pre-check: entry must have more than one picture besides its logo
      && (!filter_option.value.multiImage || hasMultipleImages(a))
      // Pre-check: entry must have at least one version matching year
      && (!hasYearFilter || (Array.isArray(a.ver) && a.ver.some((verRaw) => {
        const verObj = verRaw[Object.keys(verRaw)[0]];
        return parseInt(verObj.date.toISOString().split('-')[0]) == parseInt(year);
      })))
      // Pre-check: entry must have at least one version matching platform
      && (!hasPlatformFilter || (Array.isArray(a.ver) && a.ver.some((verRaw) => {
        const verKey = Object.keys(verRaw)[0];
        const verObj = verRaw[verKey];
        return detectPlatform(verKey, verObj.file_name, verObj.platform) === platform;
      })))
      // Pre-check: entry must have at least one version matching software
      && (!hasSoftwareFilter || (Array.isArray(a.ver) && a.ver.some((verRaw) => {
        const verObj = verRaw[Object.keys(verRaw)[0]];
        return matchesSoftware(a, verObj);
      })));
  };
  const strictEntries = games.value.filter((a) => matchesEntry(a, false));
  const sortExpandedRows = (rows) => {
    if (sort_option.value.field === "game") {
      rows.sort((a, b) => sort_option.value.asc
        ? getName(a, lan.value).localeCompare(getName(b, lan.value))
        : getName(b, lan.value).localeCompare(getName(a, lan.value))
      );
    } else if (sort_option.value.field === "author") {
      rows.sort((a, b) => sort_option.value.asc
        ? getAuthor(a, lan.value).localeCompare(getAuthor(b, lan.value))
        : getAuthor(b, lan.value).localeCompare(getAuthor(a, lan.value))
      );
    } else if (sort_option.value.field === "date") {
      rows.sort((a, b) => sort_option.value.asc
        ? a.currentVer.date - b.currentVer.date
        : b.currentVer.date - a.currentVer.date
      );
    } else {
      applyDefaultSort(rows);
    }
  };
  const buildRows = (entries, fuzzy) => {
    const matchText = fuzzy ? fuzzyMatch : normalizedIncludes;
    if (!expandAllVersions.value) {
      if (!hasYearFilter && !hasPlatformFilter && !hasSoftwareFilter && !engine) {
        return entries;
      }
      return entries
        .map((entry) => {
          if (!Array.isArray(entry.ver)) return entry;
          const matchingVers = entry.ver.filter((verRaw) => {
            const verKey = Object.keys(verRaw)[0];
            const verObj = verRaw[verKey];
            let match = true;
            if (hasYearFilter) {
              match = match && parseInt(verObj.date.toISOString().split('-')[0]) == parseInt(year);
            }
            if (hasPlatformFilter) {
              match = match && detectPlatform(verKey, verObj.file_name, verObj.platform) === platform;
            }
            if (hasSoftwareFilter) {
              match = match && matchesSoftware(entry, verObj);
            }
            return match && matchesEngine(entry, verObj);
          });
          if (matchingVers.length === 0) return null;
          // 所有版本都匹配时返回原始对象，保留 Object.assign 版本切换的持久性
          if (matchingVers.length === entry.ver.length) {
            return entry;
          }
          // 检查当前版本是否匹配，若不匹配则切换到第一个匹配版本
          const currentMatches = entry.currentVer && matchingVers.some(verRaw => {
            const verKey = Object.keys(verRaw)[0];
            return verKey === entry.currentVerStr;
          });
          if (currentMatches) {
            return {
              ...entry,
              ver: matchingVers,
              _original: entry,
            };
          }
          // 切换到第一个匹配版本
          const firstMatchingVerRaw = matchingVers[0];
          const firstMatchingVerKey = Object.keys(firstMatchingVerRaw)[0];
          const firstMatchingVerObj = firstMatchingVerRaw[firstMatchingVerKey];
          return {
            ...entry,
            ver: matchingVers,
            currentVer: firstMatchingVerObj,
            currentVerStr: firstMatchingVerKey,
            currentVerStrAlt: firstMatchingVerObj.ver_alt || firstMatchingVerKey,
            _original: entry,
          };
        })
        .filter(Boolean);
    } else {
    // flatMap 优化：每个版本单独一条，所有筛选条件都在 verRaw 层判断。
    // 必须以 list（已应用名称/类型等条目级筛选）为起点：直接用 games
    // 会绕过这些条目级预筛选。
      const expanded = entries.flatMap((entry) => {
      // 名称/作者/别名等只需判断一次，并沿用本次构建的匹配模式
        const nameMatch = (
          query == ""
          || matchText(entry.game, query)
          || matchText(entry.game_alt, query)
          || matchText(getStrFromList(entry.author), query)
          || matchText(getStrFromList(entry.author_alt), query)
          || matchText(getStrFromList(entry.author_alias), query)
          || filterList(query, entry.alias)
        );
        if (!Array.isArray(entry.ver)) return [];
        // 计算每个版本的最新版标记
        let latestIndexes = [];
        if (entry.ver.length > 0) {
        // 先找所有 current: true
          const currentIndexes = entry.ver.map((verRaw, idx) => {
            const verObj = verRaw[Object.keys(verRaw)[0]];
            return verObj.current === true ? idx : -1;
          }).filter(idx => idx !== -1);
          if (currentIndexes.length > 0) {
            latestIndexes = currentIndexes;
          } else {
          // 没有 current: true，找日期最新，只保留第一个
            const maxDate = Math.max(...entry.ver.map(verRaw => {
              const verObj = verRaw[Object.keys(verRaw)[0]];
              return new Date(verObj.date).getTime();
            }));
            const firstIdx = entry.ver.findIndex(verRaw => {
              const verObj = verRaw[Object.keys(verRaw)[0]];
              return new Date(verObj.date).getTime() === maxDate;
            });
            latestIndexes = firstIdx !== -1 ? [firstIdx] : [];
          }
        }
        return entry.ver.map((verRaw, idx) => {
          const verKey = Object.keys(verRaw)[0];
          const verObj = verRaw[verKey];
          // file_name匹配
          const fileNameMatch = normalizedIncludes(verObj.file_name, query);
          if ((!nameMatch && !fileNameMatch) || !matchesEngine(entry, verObj)) return null;
          // 年份判断
          const yearMatch = isNaN(parseInt(filter_option.value.year)) || (parseInt(verObj.date.toISOString().split('-')[0]) == parseInt(filter_option.value.year));
          // 类型判断
          const typeVal = verObj.type || entry.type;
          const typeMatch = filter_option.value.type === "" || typeVal == filter_option.value.type || filter_option.value.force;
          const platformVal = detectPlatform(verKey, verObj.file_name, verObj.platform);
          const platformMatch = filter_option.value.platform === "" || platformVal === filter_option.value.platform;
          const softwareMatch = matchesSoftware(entry, verObj);
          const entryTags = entry.tag ? (Array.isArray(entry.tag) ? entry.tag : [entry.tag]) : [];
          const tagMatch = Object.keys(filter_option.value.tags).length === 0
          || (() => {
            if (filter_option.value.tags["Untagged"]) {
              const tagStatesWithoutUntagged = { ...filter_option.value.tags };
              delete tagStatesWithoutUntagged["Untagged"];
              const untaggedState = filter_option.value.tags["Untagged"];
              const untaggedEntryTags = entryTags.length === 0 ? ["Untagged"] : entryTags;
              return matchTagStates(untaggedEntryTags, tagStatesWithoutUntagged)
                && (untaggedState === "or" ? entryTags.length === 0 : untaggedState === "and" ? entryTags.length === 0 : entryTags.length > 0);
            }
            return matchTagStates(entryTags, filter_option.value.tags);
          })();
          // 国际作品旧版file_name前缀处理
          let patchedVerRaw = { ...verRaw };
          if (typeVal === "international" && verObj.file_name && !latestIndexes.includes(idx) && !verObj.current) {
            if (!verObj.file_name.startsWith("old-versions/") && !isMobilePlatform(verKey, verObj.file_name, verObj.platform)) {
            // 只patch file_name，不影响原数据
              const newVerObj = { ...verObj, file_name: "old-versions/" + verObj.file_name };
              patchedVerRaw = { [verKey]: newVerObj };
            }
          }
          if (yearMatch && typeMatch && platformMatch && softwareMatch && tagMatch) {
            return {
              ...entry,
              ver: [patchedVerRaw],
              currentVer: parseVer(patchedVerRaw),
              currentVerStr: verKey,
              currentVerStrAlt: patchedVerRaw[verKey].ver_alt,
              type: typeVal,
              _isVersionSplit: true,
              _isLatestVersion: verKey && latestIndexes.includes(idx)
            };
          }
          return null;
        }).filter(Boolean);
      });
      return expanded;
    }
  };

  // Count rows after version expansion, matching the redesigned catalog's
  // granularity. The strict rows are built first; only when fewer than the
  // threshold remain do we rescan for typo-tolerant matches.
  let rows = buildRows(strictEntries, false);
  if (shouldUseFuzzyFallback(rows.length, query !== "")) {
    const strictSet = new Set(strictEntries);
    const fuzzyOnlyEntries = games.value.filter((entry) => !strictSet.has(entry) && matchesEntry(entry, true));
    rows = rows.concat(buildRows(fuzzyOnlyEntries, true));
  }
  if (expandAllVersions.value) sortExpandedRows(rows);
  return rows;
});

// Page size comes from the shared global setting (see GlobalSettings).
const { page, pageCount, paged: pagedGames, setPage } = usePagination(filteredGames);

// Language changes.

function pageSetLanguageZh() {
  lan.value =  setLanguageZh();
  setPageTitle(titleZh, "zh");
  if (allDatesLoaded.value) {
    updateLastUpdate();
  }
}

function pageSetLanguageEn() {
  lan.value =  setLanguageEn();
  setPageTitle(titleEn, "en");
  if (allDatesLoaded.value) {
    updateLastUpdate();
  }
}

// Get last update date.

const lastUpdate = ref(null);

const yamlUpdateDate = ref(null);
const allDatesLoaded = ref(false);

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
  return axios.get("https://api.github.com/repos/MarioForeverCommunity/download-site-next/commits?path=public%2Fdata%2Flist-mf.yaml&page=1&per_page=1").then((response) => {
    yamlUpdateDate.value = response.data[0].commit.committer.date;
  });
};

fetchYamlUpdate().then(() => {
  allDatesLoaded.value = true;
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

// Image utilities.
const getGameImage = (game) => {
  return imageResolver.resolve(game);
};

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

// 根据平台与文件名判断tooltip类型；平台优先级与目录筛选一致
function getTooltipType(download) {
  if (!download || !download.currentVer) {
    return 'archive'; // 默认为压缩包
  }
  return getMfPlayNoteType(download.currentVerStr, download.currentVer.file_name, download.currentVer.platform);
}

function getDownloadEntriesForView(game) {
  if (!game) {
    return [];
  }
  // 下载弹框与详情共用「禁用无效链接」「仅保留社区资源站下载链接」两项设置
  return filterDownloadEntries(getDownloadEntries(game, lan.value));
}

async function fetchFileSize(game) {
  const request = ++fileSizeRequest;
  if (!game) {
    selectedFileSize.value = null;
    selectedDataFileSize.value = null;
    return;
  }
  if (!showFileSize.value) {
    selectedFileSize.value = null;
    selectedDataFileSize.value = null;
    fileSizeLoading.value = false;
    return;
  }

  fileSizeLoading.value = true;
  selectedFileSize.value = null;
  selectedDataFileSize.value = null;

  // 获取主文件与数据包大小（失败时静默跳过，各自完成后立即展示）
  const resourceUrl = getResourceURL(game, lan.value);
  const dataResourceUrl = getDataResourceURL(game, lan.value);

  try {
    await Promise.all([
      (async () => {
        if (!resourceUrl) return;
        const size = await getFormattedFileSize(resourceUrl);
        if (request === fileSizeRequest) selectedFileSize.value = size;
      })(),
      (async () => {
        if (!dataResourceUrl) return;
        const dataSize = await getFormattedFileSize(dataResourceUrl);
        if (request === fileSizeRequest) selectedDataFileSize.value = dataSize;
      })()
    ]);
  } finally {
    if (request === fileSizeRequest) fileSizeLoading.value = false;
  }
}

function handleSelectVersion(filteredGame, newVersion) {
  const original = filteredGame._original || filteredGame;
  Object.assign(original, newVersion);
}

function shouldShowResourceLink(game) {
  if (!game) {
    return false;
  }
  const entries = getDownloadEntriesForView(game);
  if (!entries.length) {
    return !!getResourceURL(game, lan.value);
  }
  const hasFileMirror = entries.some((e) => e.url && e.url.indexOf('file.marioforever.net') >= 0);
  return !hasFileMirror && !!getResourceURL(game, lan.value);
}

// 根据直链开关返回资源站链接（开启时转换为直链）
function getResourceDirectUrl(game) {
  const url = getResourceURL(game, lan.value);
  return useDirectLink.value ? toResourceDirectUrl(url) : url;
}

function getDataResourceDirectUrl(game) {
  const url = getDataResourceURL(game, lan.value);
  return useDirectLink.value ? toResourceDirectUrl(url) : url;
}

function hasDataDownload(game) {
  if (!game || !game.currentVer) {
    return false;
  }
  return showDownloadLink(game.currentVer.data_download_url, game.currentVer.data_download_url_invalid)
    || !!getDataResourceURL(game, lan.value);
}

// 当年份或平台筛选变化时，更新不匹配的条目的 currentVer 并重新排序
watch([() => filter_option.value.year, () => filter_option.value.platform], () => {
  const year = filter_option.value.year;
  const platform = filter_option.value.platform;
  const hasYearFilter = !isNaN(parseInt(year));
  const hasPlatformFilter = platform !== "";

  if (hasYearFilter || hasPlatformFilter) {
    for (const entry of games.value) {
      if (!Array.isArray(entry.ver)) continue;
      const currentMatches = entry.currentVer
        ? (hasYearFilter ? parseInt(entry.currentVer.date.toISOString().split('-')[0]) == parseInt(year) : true) &&
          (hasPlatformFilter ? detectPlatform(entry.currentVerStr, entry.currentVer.file_name, entry.currentVer.platform) === platform : true)
        : false;
      if (!currentMatches) {
        // 按日期倒序找到最新匹配版本
        const sorted = [...entry.ver].sort((a, b) => {
          const dateA = a[Object.keys(a)[0]].date;
          const dateB = b[Object.keys(b)[0]].date;
          return dateB - dateA;
        });
        const match = sorted.find((verRaw) => {
          const verKey = Object.keys(verRaw)[0];
          const verObj = verRaw[verKey];
          let ok = true;
          if (hasYearFilter) ok = ok && parseInt(verObj.date.toISOString().split('-')[0]) == parseInt(year);
          if (hasPlatformFilter) ok = ok && detectPlatform(verKey, verObj.file_name, verObj.platform) === platform;
          return ok;
        });
        if (match) {
          const verKey = Object.keys(match)[0];
          entry.currentVer = parseVer(match);
          entry.currentVerStr = verKey;
          entry.currentVerStrAlt = entry.currentVer.ver_alt;
        }
      }
    }
  }

  // 重新排序
  if (sort_option.value.field === "date") {
    games.value.sort((a, b) => sort_option.value.asc ? a.currentVer.date - b.currentVer.date : b.currentVer.date - a.currentVer.date);
  } else if (sort_option.value.field === "game") {
    games.value.sort((a, b) => sort_option.value.asc ? getName(a, lan.value).localeCompare(getName(b, lan.value)) : getName(b, lan.value).localeCompare(getName(a, lan.value)));
  } else if (sort_option.value.field === "author") {
    games.value.sort((a, b) => sort_option.value.asc ? getAuthor(a, lan.value).localeCompare(getAuthor(b, lan.value)) : getAuthor(b, lan.value).localeCompare(getAuthor(a, lan.value)));
  } else {
    applyDefaultSort(games.value);
  }
});
</script>

<template>
  <DownloadHeader
    :pageId="pageId"
    :lan-var="lan"
    @change-lan-zh="pageSetLanguageZh();"
    @change-lan-en="pageSetLanguageEn();"
  />

  <div class="container md-container" ref="mdContainer">
    <h1>{{ lan == "en" ? titleEn : titleZh }}</h1>
    <introZh v-if="lan == 'zh'" />
    <introEn v-if="lan == 'en'" />
    <p v-if="lastUpdate" class="last-update">{{ lan == "en" ? "Last updated: " : "最后更新：" }}{{ lastUpdate }}</p>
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
            <option v-for="year in Array.from({length: new Date().getFullYear()-2013+1}, (_, i) => i + 2013).reverse()" :key="year">{{ year }}</option>
          </select>&nbsp;
        </div>
        <div class="inline-block">
          {{ lan == "en" ? "Region" : "地区" }}
          <select v-model="filter_option.type">
            <option value="">{{ lan == "en" ? "All" : "全部" }}</option>
            <option value="chinese">{{ lan == "en" ? "Chinese" : "国内" }}</option>
            <option value="international">{{ lan == "en" ? "International" : "国外" }}</option>
          </select>&nbsp;
        </div>
        <div class="inline-block">
          {{ lan == "en" ? "Platform" : "平台" }}
          <select v-model="filter_option.platform">
            <option value="">{{ lan == "en" ? "All" : "全部" }}</option>
            <option value="Windows">Windows</option>
            <option value="Linux">Linux</option>
            <option value="macOS">macOS</option>
            <option value="Android">Android</option>
            <option value="iOS">iOS</option>
            <option value="J2ME">J2ME</option>
            <option value="Flash">Flash</option>
          </select>&nbsp;
        </div>
        <div class="inline-block">
          {{ lan == "en" ? "Software" : "制作软件" }}
          <select v-model="filter_option.software">
            <option value="">{{ lan == "en" ? "All" : "全部" }}</option>
            <option value="mmf">Clickteam Fusion</option>
            <option value="godot">Godot Engine</option>
            <option value="gamemaker">GameMaker</option>
            <option value="flash">Flash</option>
            <option value="other">{{ lan == "en" ? "Other" : "其他" }}</option>
          </select>&nbsp;
        </div>
        <div class="inline-block">
          {{ lan == "en" ? "Engine" : "引擎" }}
          <select v-model="filter_option.engine" :aria-label="lan == 'en' ? 'Engine' : '引擎'">
            <option value="">{{ lan == "en" ? "All" : "全部" }}</option>
            <option v-for="option in engineOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>&nbsp;
        </div>
        <div class="inline-block" v-if="availableTags.length > 0">
          <div class="visible-button" @click="openTagModal">
            {{ lan == "en" ? "Tags" : "标签筛选" }}
            <span v-if="activeTagCount > 0" class="tag-count-badge">{{ activeTagCount }}</span>
          </div>
        </div>
        <div class="inline-block">
          <input v-model="expandAllVersions" type="checkbox" id="expandAllVersions">
          <label for="expandAllVersions">{{ lan == "en" ? "Expand all versions" : "展开全部版本" }}</label>
          <Tooltip :in-card="false" @show-tooltip="(obj)=>tooltipMouseEnter(obj)" @hide-tooltip="(obj) => tooltipMouseLeave(obj)">
            <Icon name="info" class="icon button-shift" style="margin-left: .3em;"></Icon>
            <template #popper>
              <span v-if="lan == 'zh'" style="text-align: left; display: block;">
                勾选此项后，所有包含多个版本的作品将在列表中全部展开，每个版本单独显示；取消勾选则将同一作品的所有版本折叠为一条。由于展开后条目数量增多，可能影响排序性能，建议结合筛选功能使用。
              </span>
              <span v-else style="text-align: left; display: block;">
                When checked, all games with multiple versions will be fully expanded in the list, with each version shown as a separate entry. When unchecked, all versions of a game will be collapsed into a single entry. Enabling this may reduce sorting performance due to the increased number of entries, so using filters is recommended.
              </span>
            </template>
          </Tooltip>
        </div>
        <div class="inline-block">
          <input v-model="filter_option.multiImage" type="checkbox" id="multiImage">
          <label for="multiImage">{{ lan == "en" ? "With multi images" : "有多张图片" }}</label>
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
              <Icon
                name="list"
                class="icon button"
                v-if="displayMode === 'card'"
                @click="toggleDisplayMode()"
              />
              <Icon
                name="grid"
                class="icon button"
                v-if="displayMode === 'line'"
                @click="toggleDisplayMode()"
              />
              <template #popper>{{ displayMode === 'line' ? (lan == 'en' ? 'Switch to Card' : '切换到卡片') : (lan == 'en' ? 'Switch to List' : '切换到列表') }}</template>
            </Tooltip>
          </div>
        </div>
        <div v-if="!wideScreen || (wideScreen && displayMode === 'card')" class="sort-container">
          <div class="visible-button" @click="sortByName();">
            {{ lan == "en" ? "Name" : "名称" }}
            <span v-if="displayedSort.field == 'game'">
              <Icon name="sortUp" class="icon button-shift" v-if="displayedSort.asc"></Icon>
              <Icon name="sortDown" class="icon button-shift" v-if="!displayedSort.asc"></Icon>
            </span>
            <span v-if="displayedSort.field != 'game'">
              <Icon name="sort" class="icon button-shift"></Icon>
            </span>
          </div>
          <div class="visible-button" @click="sortByAuthor();">
            {{ lan == "en" ? "Author" : "作者" }}
            <span v-if="displayedSort.field == 'author'">
              <Icon name="sortUp" class="icon button-shift" v-if="displayedSort.asc"></Icon>
              <Icon name="sortDown" class="icon button-shift" v-if="!displayedSort.asc"></Icon>
            </span>
            <span v-if="displayedSort.field != 'author'">
              <Icon name="sort" class="icon button-shift"></Icon>
            </span>
          </div>
          <div class="visible-button" @click="sortByDate();">
            {{ lan == "en" ? "Date" : "日期" }}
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
    :lan="lan"
    category="mf"
    :sort_option="displayedSort"
    :item-count="filteredGames.length"
    @sort-by-name="sortByName();"
    @sort-by-author="sortByAuthor();"
    @sort-by-date="sortByDate();"
  />
  <div v-if="wideScreen && displayMode === 'line'">
    <div v-for="(game, idx) in pagedGames" :key="game.game + '|' + getStrFromList(game.author) + '|' + (game.type || '') + '|' + (game.currentVerStr || '') + '|' + (game.currentVer.date?.toISOString?.() || '') + '|' + idx">
      <GameLine
        :game="game"
        :lan="lan"
        :get-game-image="getGameImage"
        :query="filter_option.name"
        @select-game="(entry) => {selectedDownload = entry;}"
        @select-videos="(entry) => {selectedVideo = entry;}"
        @select-version="(entry) => {handleSelectVersion(game, entry);}"
        @show-tooltip="(obj)=>tooltipMouseEnter(obj)"
        @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
        @show-tieba-dialog="(data) => {tiebaDialog = data;}"
        @show-game-detail="(entry) => {selectedGameDetail = entry;}"
      />
    </div>
  </div>
  <div v-if="(wideScreen && displayMode === 'card') || !wideScreen" class="card-container">
    <div v-for="(game, idx) in pagedGames" :key="game.game + '|' + getStrFromList(game.author) + '|' + (game.type || '') + '|' + (game.currentVerStr || '') + '|' + (game.currentVer.date?.toISOString?.() || '') + '|' + idx">
      <GameCard
        :game="game"
        :lan="lan"
        :get-game-image="getGameImage"
        :query="filter_option.name"
        @select-game="(entry) => {selectedDownload = entry;}"
        @select-videos="(entry) => {selectedVideo = entry;}"
        @select-version="(entry) => {handleSelectVersion(game, entry);}"
        @show-tooltip="(obj)=>tooltipMouseEnter(obj)"
        @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
        @show-tieba-dialog="(data) => {tiebaDialog = data;}"
        @show-game-detail="(entry) => {selectedGameDetail = entry;}"
      />
    </div>
  </div>

  <PageBar
    :page="page"
    :page-count="pageCount"
    :lan="lan"
    @change="setPage"
  />

  <Transition name="modal">
    <div v-if="showCredits" class="modal-bg" @click="showCredits = false;">
      <div class="modal-content" @click.stop="">
        <div v-html="creditsHtml"></div>
      </div>
    </div>
  </Transition>

  <Transition name="modal">
    <div v-if="selectedDownload != null" class="modal-bg" @click="selectedDownload = null;">
      <div class="modal-content" @click.stop="">
        <div class="download-title">
          {{ lan == 'en' ? "Download" : "下载" }} {{ getName(selectedDownload, lan) }} {{ lan == 'en' && selectedDownload.currentVerStrAlt ? selectedDownload.currentVerStrAlt : selectedDownload.currentVerStr }}
          <Tooltip
            v-if="lan == 'zh' && getTooltipType(selectedDownload)"
            :in-card="false"
            @show-tooltip="(obj)=>tooltipMouseEnter(obj)"
            @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
          >
            <Icon name="question" class="icon button-shift" style="vertical-align: middle; cursor: help;" />
            <template #popper>
              <span v-if="getTooltipType(selectedDownload) === 'ios'" style="text-align: left; display: block;">
                本作品为 iOS 版，提供 .ipa 安装文件，需使用 AltStore、SideStore、Sideloadly 等侧载工具，配合 Apple ID 对应用进行签名后安装。<br><br>
                使用免费 Apple ID 签名的应用，有效期通常为 7 天，到期后需重新签名才能继续使用；免费账号还存在同时安装应用数量等限制。通过付费 Apple Developer 账号签名的应用，有效期最长可达 1 年。<br><br>
                每次签名（包括到期后的重新签名）通常需要一台 Windows 或 macOS 电脑。使用 Windows 电脑时，需预先安装官方安装包版本（非 Microsoft Store 版本）的 iTunes 以及官方版本的 iCloud。<br><br>
                首次使用侧载工具时，请按照其官方安装指南完成必要的设备信任、配对及开发者模式设置（iOS 16 及以上版本通常需要启用开发者模式）。
              </span>
              <span v-else-if="isPhoneDevice() && getTooltipType(selectedDownload) === 'apk'" style="text-align: left; display: block;">
                本作品为 Android 版，提供 .apk 文件，可在安卓手机上直接安装运行。<br><br>
                下载 APK 文件后，请在文件管理器中找到该文件并点击打开，按照系统提示完成安装。若系统提示阻止安装，请前往手机「设置」，为当前使用的文件管理器等应用开启「允许安装未知应用」权限。不同 Android 版本及手机品牌的设置路径可能有所差异。<br><br>
                在部分较新系统上，安装非应用商店来源的应用还可能触发额外的安全验证；安装前可暂时断开网络连接（关闭 Wi-Fi 与移动数据），通常能跳过大部分验证步骤，安装完成后再恢复网络；或按照系统提示完成相应操作。
              </span>
              <span v-else-if="isPhoneDevice()" style="text-align: left; display: block;">
                您当前正在使用手机浏览本页面。本作品为电脑平台设计，通常无法在手机上直接运行。<br><br>
                如需游玩，可将文件传输至电脑上运行；也可以尝试在手机上借助 PC 模拟器（如最新版盖世游戏、GameNative）运行电脑版，但部分作品可能出现画面故障或无法运行。<br><br>
                参考教程：<a href="https://www.marioforever.net/thread-3885-1-1.html" target="_blank" rel="noopener noreferrer">https://www.marioforever.net/thread-3885-1-1.html</a>
              </span>
              <template v-else>
                <span v-if="getTooltipType(selectedDownload) === 'installer'" style="text-align: left; display: block;">
                  本作品以安装程序形式提供，需运行安装程序完成安装，建议选择非系统盘作为安装路径。<br>
                  安装完成后，打开桌面快捷方式即可启动游戏。
                </span>
                <span v-else-if="getTooltipType(selectedDownload) === 'exe'" style="text-align: left; display: block;">
                  本作品为可执行文件（.exe），可以直接打开运行。<br>
                  建议将其放在一个独立文件夹中，避免与其他作品的文件混合存放，不要将文件放在桌面。
                </span>
                <span v-else-if="getTooltipType(selectedDownload) === 'apk'" style="text-align: left; display: block;">
                  本作品为 Android 版，提供 .apk 安装文件，为安卓设备专用，电脑无法直接运行。<br>
                  请将文件传输至安卓手机或平板，在文件管理器中找到该文件并点击安装；如确需在电脑上运行，可使用 Android 模拟器。<br>
                </span>
                <span v-else-if="getTooltipType(selectedDownload) === 'macos'" style="text-align: left; display: block;">
                  本作品为 macOS 版，macOS 作品分为 .dmg 磁盘映像或 .app 应用程序两种格式。<br><br>
                  若为 .dmg 文件：双击挂载磁盘映像，然后将游戏图标拖入「应用程序（Applications）」文件夹即可完成安装。<br><br>
                  若为 .app 应用程序（通常以压缩包形式提供）：请先解压，解压后直接双击 .app 即可运行；也可以将其拖入「应用程序（Applications）」文件夹以便管理。<br><br>
                  如果首次启动时 macOS 提示无法打开游戏或无法验证开发者，请按照以下步骤操作：<br><br>
                  1. 尝试打开游戏，在弹出的安全提示中点击「完成」。<br>
                  2. 打开「系统设置 → 隐私与安全性」，向下滚动至「安全性」区域。<br>
                  3. 找到关于该游戏被阻止打开的提示，点击「仍要打开」。<br>
                  4. 根据提示进行确认，必要时输入管理员密码，即可完成首次启动。之后通常无需重复此操作。
                </span>
                <span v-else-if="getTooltipType(selectedDownload) === 'linux'" style="text-align: left; display: block;">
                  本作品为 Linux 版。如下载的是压缩包，请先解压到用户目录（例如主文件夹）下。<br><br>
                  如系统提示文件不可执行，可在终端中进入作品所在目录，执行 chmod +x 文件名 为其赋予执行权限。<br><br>
                  随后双击启动主程序即可；若双击无法启动，请检查文件管理器是否设置为直接运行可执行文件，或在终端中进入作品所在目录执行 ./文件名 启动。
                </span>
                <span v-else-if="getTooltipType(selectedDownload) === 'flash'" style="text-align: left; display: block;">
                  游玩本作需使用 Adobe Flash Player 或 Ruffle。
                </span>
                <span v-else style="text-align: left; display: block;">
                  本作品以压缩包形式提供，需使用解压软件（如 7-Zip）解压。<br>
                  请将所有文件解压至一个单独文件夹，避免与其他作品的文件混合存放，不要将文件放在桌面。<br>
                  解压完成后，打开生成的 .exe 文件即可启动游戏。
                </span>
              </template>
            </template>
          </Tooltip>
        </div>
        <div v-if="selectedDownload.currentVer && selectedDownload.currentVer.repacker" class="italic">
          {{ lan == "en" ? `Repackaged by ${selectedDownload.currentVer.repacker_alt ? selectedDownload.currentVer.repacker_alt : selectedDownload.currentVer.repacker}.` : `该版本由 ${selectedDownload.currentVer.repacker} 重打包。` }}
          <Tooltip
            v-if="lan == 'zh'"
            :in-card="false"
            @show-tooltip="(obj)=>tooltipMouseEnter(obj)"
            @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
          >
            <Icon name="question" class="icon button-shift" style="vertical-align: middle; cursor: help;" />
            <template #popper>
              <span style="text-align: left; display: block;">
                重打包作品即由非原作者打包的 Mario Forever 作品。由于一些老作品的原下载链接已失效，作者提供的压缩包已经失传，而部分吧友的电脑中可能仍有存留，经考虑后，决定开放收录此类作品。<br>
                <br>
                重打包作品收录的原则是：<br>
                1. 只收录原压缩包已失传的作品；<br>
                2. 作品内容（包括游戏本体、自带文档、BGM 等）不得被篡改；<br>
                3. 不影响游戏游玩的文件（BGM 除外）在保证不破坏游戏本体完整性的前提下可以缺失，但不得随意增删文件；<br>
                4. 重打包的作品不应包含游玩过的存档文件。
              </span>
            </template>
          </Tooltip>
        </div>
        <div v-if="fileSizeLoading || selectedFileSize" class="file-size-info">
          <span v-if="selectedFileSize" class="file-size-text">{{ lan == 'en' ? 'File size' : '游戏大小' }}: {{ selectedFileSize }}</span>
          <span v-else-if="fileSizeLoading" class="file-size-loading">{{ lan == 'en' ? 'Fetching file size...' : '获取游戏大小中...' }}</span>
        </div>
        <div class="button-line">
          <a
            class="download"
            v-if="shouldShowResourceLink(selectedDownload)"
            :href="getResourceDirectUrl(selectedDownload)"
            target="_blank"
          >{{ lan == "en" ? "Community File Hub" : "社区资源站" }}</a>
          <template v-for="entry in getDownloadEntriesForView(selectedDownload)" :key="entry.url">
            <a class="download" :href="entry.url" target="_blank">{{ entry.desc }}</a>
            <ClipboardButton
              v-if="entry.code"
              :code="entry.code"
              :link="entry.url"
              :lan="lan"
            ></ClipboardButton>
          </template>
        </div>
        <div v-if="hasDataDownload(selectedDownload)" class="button-line" style="margin-top: 8px;">
          <span class="download-title">{{ lan == 'en' ? `Download ${getName(selectedDownload, lan)} ${selectedDownload.currentVerStrAlt || selectedDownload.currentVerStr || ''} Data` : `下载 ${getName(selectedDownload, lan)} ${selectedDownload.currentVerStr || ''} 数据包` }}</span>
        </div>
        <div v-if="hasDataDownload(selectedDownload) && (fileSizeLoading || selectedDataFileSize)" class="file-size-info">
          <span v-if="selectedDataFileSize" class="file-size-text">{{ lan == 'en' ? 'Data file size' : '数据包大小' }}: {{ selectedDataFileSize }}</span>
          <span v-else-if="fileSizeLoading" class="file-size-loading">{{ lan == 'en' ? 'Fetching data file size...' : '获取数据包大小中...' }}</span>
        </div>
        <div v-if="hasDataDownload(selectedDownload)" class="button-line">
          <template v-if="showDownloadLink(selectedDownload.currentVer.data_download_url, selectedDownload.currentVer.data_download_url_invalid) || getDataResourceURL(selectedDownload, lan)">
            <a
              class="download"
              v-if="getDataResourceURL(selectedDownload, lan)"
              :href="getDataResourceDirectUrl(selectedDownload)"
              target="_blank"
            >{{ lan == "en" ? "Community File Hub" : "社区资源站" }}</a>
            <a
              v-if="showDownloadLink(selectedDownload.currentVer.data_download_url, selectedDownload.currentVer.data_download_url_invalid)"
              class="download"
              :href="selectedDownload.currentVer.data_download_url"
              target="_blank"
            >
              {{ getDownloadInfo(null, selectedDownload.currentVer.data_download_url, lan).desc }}
              <template v-if="selectedDownload.currentVer.data_code">
                ({{ getCodeLabel(selectedDownload.currentVer.data_download_url, lan) }}: {{ selectedDownload.currentVer.data_code }})
              </template>
            </a>
            <ClipboardButton
              v-if="showDownloadLink(selectedDownload.currentVer.data_download_url, selectedDownload.currentVer.data_download_url_invalid) && selectedDownload.currentVer.data_code"
              :code="selectedDownload.currentVer.data_code"
              :link="selectedDownload.currentVer.data_download_url"
              :lan="lan"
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
          {{ lan == 'en' ? "Related videos of " : "相关视频：" }}{{ getName(selectedVideo, lan) }}
          <ul v-if="lan == 'zh'">
            <li v-for="video in selectedVideo.video_zh" :key="Object.keys(video)[0] + (Object.values(video)[0] || '')">
              <a :href="Object.values(video)[0]" target="_blank">{{ Object.keys(video)[0] }} ({{ getVideoDesc(Object.values(video)[0], lan) }})</a>
            </li>
          </ul>
          <ul v-if="lan == 'en'">
            <li v-for="video in selectedVideo.video_en" :key="Object.keys(video)[0] + (Object.values(video)[0] || '')">
              <a :href="Object.values(video)[0]" target="_blank">{{ Object.keys(video)[0] }} ({{ getVideoDesc(Object.values(video)[0], lan) }})</a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="modal">
    <div v-if="tiebaDialog != null" class="modal-bg" @click="tiebaDialog = null;">
      <div class="modal-content" @click.stop="">
        <div>
          {{ lan == 'en' ? 'Choose Link to Visit' : '选择要访问的链接' }}
        </div>
        <div class="button-line">
          <a
            class="download"
            :href="tiebaDialog.originalUrl"
            target="_blank"
            @click="tiebaDialog = null;"
          >
            {{ lan == 'en' ? 'Baidu Tieba (tieba.baidu.com)' : '百度贴吧源站' }}
          </a>
          <a
            class="download"
            :href="tiebaDialog.archiveUrl"
            target="_blank"
            @click="tiebaDialog = null;"
          >
            {{ lan == 'en' ? 'Tieba Archive (archive.marioforever.net)' : '社区备份站' }}
          </a>
        </div>
      </div>
    </div>
  </Transition>

  <FullscreenModal
    :show="selectedGameDetail != null"
    :game="selectedGameDetail"
    :lan="lan"
    :single-mf-version="expandAllVersions"
    category="mf-games"
    @close="selectedGameDetail = null"
  />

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

  <!-- Tag Filter Modal -->
  <Transition name="modal">
    <div v-if="showTagModal" class="tag-modal-overlay" @click="cancelTagModal">
      <div class="tag-modal" @click.stop>
        <div class="tag-modal-header">
          <h3>{{ showTagGuide ? (lan === 'zh' ? '标签说明' : 'Tag Guide') : (lan === 'zh' ? '标签筛选' : 'Tag Filter') }}</h3>
          <button
            type="button"
            class="tag-guide-open"
            :class="{ on: showTagGuide }"
            :aria-label="showTagGuide ? (lan === 'zh' ? '返回标签筛选' : 'Back to tag filter') : (lan === 'zh' ? '查看标签说明' : 'Open tag guide')"
            :title="showTagGuide ? (lan === 'zh' ? '返回标签筛选' : 'Back to tag filter') : (lan === 'zh' ? '查看标签说明' : 'Open tag guide')"
            :aria-pressed="showTagGuide"
            @click.stop="showTagGuide = !showTagGuide"
          >
            <Icon name="info" class="icon" />
          </button>
        </div>

        <template v-if="!showTagGuide">
          <div v-if="Object.keys(tempTagStates).length > 0" class="tag-modal-selected">
            <span class="tag-selected-label">{{ lan === 'zh' ? '已选：' : 'Selected: ' }}</span>
            <template v-for="(state, tag) in tempTagStates" :key="tag">
              <span
                class="tag-pill tag-pill-sm tag-pill-selected"
                :class="{
                  'tag-pill-state-or': state === 'or',
                  'tag-pill-state-and': state === 'and',
                  'tag-pill-state-not': state === 'not',
                }"
                :data-tag-tip="tag"
                :data-tag-label="getTagLabel(tag, lan)"
                :style="{
                  '--tag-bg': getTagColor(tag, false).bg,
                  '--tag-border': getTagColor(tag, false).border,
                  '--tag-text': getTagColor(tag, false).text,
                  '--tag-bg-dark': getTagColor(tag, true).bg,
                  '--tag-border-dark': getTagColor(tag, true).border,
                  '--tag-text-dark': getTagColor(tag, true).text,
                }"
              ><span class="tag-state-indicator">{{ state === 'or' ? '∨' : state === 'and' ? '+' : '−' }}</span>{{ getTagLabel(tag, lan) }}<span class="tag-remove" @click="removeTagState(tag)">&times;</span></span>
            </template>
            <button class="tag-clear-all" @click="tempTagStates = {}">{{ lan === 'zh' ? '清除全部' : 'Clear all' }}</button>
            <span class="tag-match-count">{{ lan === 'zh' ? `${tempTagMatchCount} 个匹配` : `${tempTagMatchCount} match${tempTagMatchCount !== 1 ? 'es' : ''}` }}</span>
          </div>

          <div class="tag-modal-body">
            <div class="tag-modal-search">
              <Icon
                name="search"
                class="tag-modal-search-icon"
              />
              <input
                v-model="tagSearchQuery"
                class="tag-modal-search-input"
                type="search"
                :placeholder="lan === 'zh' ? '搜索标签...' : 'Search tags...'"
                :aria-label="lan === 'zh' ? '搜索标签' : 'Search tags'"
              />
              <button
                v-if="tagSearchQuery"
                type="button"
                class="tag-modal-search-clear"
                :aria-label="lan === 'zh' ? '清除' : 'Clear'"
                @click="tagSearchQuery = ''"
              >&times;</button>
            </div>
            <p v-if="filteredTags.length === 0" class="tag-modal-empty">{{ lan === 'zh' ? '无匹配标签' : 'No matching tags' }}</p>
            <div v-else class="tag-modal-grid">
              <span
                v-for="tag in filteredTags"
                :key="tag"
                class="tag-pill"
                :class="{
                  'tag-pill-state-or': tempTagStates[tag] === 'or',
                  'tag-pill-state-and': tempTagStates[tag] === 'and',
                  'tag-pill-state-not': tempTagStates[tag] === 'not',
                }"
                :data-tag-tip="tag"
                :data-tag-label="getTagLabel(tag, lan)"
                :style="{
                  '--tag-bg': getTagColor(tag, false).bg,
                  '--tag-border': getTagColor(tag, false).border,
                  '--tag-text': getTagColor(tag, false).text,
                  '--tag-bg-dark': getTagColor(tag, true).bg,
                  '--tag-border-dark': getTagColor(tag, true).border,
                  '--tag-text-dark': getTagColor(tag, true).text,
                }"
                @click="cycleTagState(tag)"
              >
                <span v-if="tempTagStates[tag]" class="tag-state-indicator">{{ tempTagStates[tag] === 'or' ? '∨' : tempTagStates[tag] === 'and' ? '+' : '−' }}</span>{{ getTagLabel(tag, lan) }}<span class="tag-game-count">{{ tagGameCount[tag] || 0 }}</span>
              </span>
            </div>
            <p class="tag-modal-help">{{ lan === 'zh' ? '点击标签切换状态：∨ 或（满足任一）→ + 与（全部满足）→ − 非（排除）→ 关闭' : 'Click to cycle: ∨ OR (any) → + AND (all) → − NOT (exclude) → Off' }}</p>
          </div>

          <div class="tag-modal-footer">
            <button class="md-button md-button-secondary" @click="cancelTagModal">{{ lan === 'zh' ? '取消' : 'Cancel' }}</button>
            <button class="md-button" @click="confirmTagModal">{{ lan === 'zh' ? '确认' : 'Confirm' }}</button>
          </div>
        </template>

        <template v-else>
          <div class="tag-modal-body">
            <TagGlossaryList
              :lan="lan"
              :available-tags="availableTags"
            />
          </div>
          <div class="tag-modal-footer">
            <button class="md-button md-button-secondary" @click="showTagGuide = false">{{ lan === 'zh' ? '返回筛选' : 'Back to filters' }}</button>
          </div>
        </template>
      </div>
    </div>
  </Transition>

  <TagTipLayer :locale="lan" large />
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

  .modal-enter-active, .modal-leave-active {
    transition: opacity 0.5s ease;
  }

  .modal-enter-from, .modal-leave-to {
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

  .italic {
    font-style: italic;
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

  body.dark .file-size-loading,
  body.dark .file-size-text {
    color: #aaa;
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

  /* Tag Count Badge */
  .tag-count-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 1.2em;
    padding: 0 0.3em;
    margin-left: 0.3em;
    border-radius: 999px;
    background: #008cff;
    color: #fff;
    font-size: 0.75em;
    font-weight: 600;
    line-height: 1;
  }

  body.dark .tag-count-badge {
    background: #222222;
    color: #bbbbbb;
  }

  /* Tag Modal */
  .modal-enter-active, .modal-leave-active {
    transition: opacity 0.3s ease;
  }

  .modal-enter-from, .modal-leave-to {
    opacity: 0;
  }

  .tag-modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1001;
  }

  .tag-modal {
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
    width: 90vw;
    max-width: 520px;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
  }

  .tag-modal-header {
    display: flex;
    align-items: center;
    gap: 0.45em;
    padding: 1em 1.2em 0.6em;
    border-bottom: 1px solid #eee;
  }

  .tag-modal-header h3 {
    margin: 0;
    font-size: 1.15em;
  }

  .tag-guide-open {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    background: transparent;
    color: #888;
    line-height: 1;
    cursor: pointer;
    transition: color 0.2s ease;
  }

  .tag-guide-open .icon {
    display: block;
    width: 15px;
    height: 15px;
    margin: 0;
    color: inherit;
    transform: none;
  }

  .tag-guide-open:hover,
  .tag-guide-open.on {
    color: #333;
  }

  body.dark .tag-guide-open {
    color: #999;
  }

  body.dark .tag-guide-open:hover,
  body.dark .tag-guide-open.on {
    color: #ddd;
  }

  .tag-modal-selected {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4em;
    padding: 0.6em 1.2em;
    border-bottom: 1px solid #eee;
    background: #f9f9f9;
  }

  .tag-selected-label {
    font-size: 0.85em;
    color: #666;
    margin-right: 0.2em;
  }

  .tag-clear-all {
    background: none;
    border: none;
    color: #999;
    font-size: 0.8em;
    cursor: pointer;
    padding: 0.2em 0.4em;
    text-decoration: underline;
    transition: color 0.2s;
  }

  .tag-clear-all:hover {
    color: #333;
  }

  .tag-match-count {
    font-size: 0.8em;
    color: #888;
    margin-left: 0.4em;
  }

  .tag-modal-body {
    padding: 1em 1.2em;
    overflow-y: auto;
    flex: 1;
  }

  .tag-modal-search {
    position: relative;
    display: flex;
    align-items: center;
    margin-bottom: 0.9em;
  }

  .tag-modal-search-icon {
    position: absolute;
    left: 0.85em;
    width: 0.95em;
    height: 0.95em;
    color: #999;
    pointer-events: none;
  }

  .tag-modal-search-input {
    width: 100%;
    height: 2.5em;
    padding: 0 2.2em 0 2.5em;
    border: 1px solid #e0e0e0;
    border-radius: 10px;
    background: #f7f7f7;
    color: #333;
    font-size: 0.9em;
    text-align: left;
    appearance: none;
    -webkit-appearance: none;
    outline: none;
    transition: background-color 0.2s, border-color 0.2s, box-shadow 0.2s;
  }

  .tag-modal-search-input::placeholder {
    color: #999;
  }

  .tag-modal-search-input::-webkit-search-cancel-button,
  .tag-modal-search-input::-webkit-search-decoration {
    display: none;
    -webkit-appearance: none;
  }

  .tag-modal-search-input:hover {
    border-color: #ccc;
  }

  .tag-modal-search-input:focus {
    border-color: #aaa;
    background: #fff;
    box-shadow: 0 0 0 3px rgba(0, 0, 0, 0.07);
  }

  .tag-modal-search-clear {
    position: absolute;
    right: 0.45em;
    width: 1.7em;
    height: 1.7em;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: #999;
    font-size: 1em;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .tag-modal-search-clear:hover {
    background: #e8e8e8;
    color: #333;
  }

  .tag-modal-empty {
    margin: 0;
    padding: 0.5em 0;
    font-size: 0.85em;
    color: #888;
  }

  .tag-modal-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5em;
  }

  /* Tag Pills */
  .tag-pill {
    display: inline-flex;
    align-items: center;
    padding: 0.3em 0.75em;
    border-radius: 999px;
    border: 1.5px solid var(--tag-border);
    background-color: var(--tag-bg);
    color: var(--tag-text);
    font-size: 0.9em;
    font-weight: 500;
    line-height: 1.4;
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    transition: all 0.2s ease;
  }

  .tag-pill:hover {
    opacity: 0.85;
  }

  .tag-pill-state-or {
    border-width: 2.5px;
    background-color: var(--tag-bg-dark);
    color: var(--tag-text-dark);
    border-color: var(--tag-border);
    font-weight: 600;
  }

  .tag-pill-state-and {
    border-width: 2.5px;
    background-color: var(--tag-bg-dark);
    color: var(--tag-text-dark);
    border-color: var(--tag-border);
    font-weight: 600;
    border-style: dashed;
  }

  .tag-pill-state-not {
    border-width: 2.5px;
    background-color: var(--tag-bg-dark);
    color: var(--tag-text-dark);
    border-color: var(--tag-border);
    font-weight: 600;
    opacity: 0.6;
  }

  .tag-state-indicator {
    font-weight: 700;
    margin-right: 0.15em;
    font-size: 0.9em;
  }

  .tag-pill-state-not .tag-state-indicator {
    color: #d04040;
  }

  .tag-game-count {
    margin-left: 0.3em;
    font-size: 0.8em;
    opacity: 0.7;
    font-weight: 400;
  }

  .tag-pill-sm {
    font-size: 0.8em;
    padding: 0.15em 0.5em;
  }

  .tag-pill-selected {
    cursor: default;
    background-color: var(--tag-bg);
    color: var(--tag-text);
    border-color: var(--tag-border);
  }

  .tag-pill-selected.tag-pill-state-and {
    border-style: dashed;
  }

  .tag-pill-selected.tag-pill-state-not {
    opacity: 0.6;
  }

  .tag-remove {
    margin-left: 0.3em;
    cursor: pointer;
    opacity: 0.6;
    font-weight: normal;
    transition: opacity 0.2s;
  }

  .tag-remove:hover {
    opacity: 1;
  }

  .tag-modal-footer {
    display: flex;
    justify-content: flex-end;
    padding: 0.8em 1.2em;
    border-top: 1px solid #eee;
  }

  .tag-modal-help {
    margin-top: 0.8em;
    font-size: 0.78em;
    color: #888;
    line-height: 1.4;
  }

  .tag-modal-footer .md-button {
    font-size: 0.9em;
    padding: 0.4em 1em;
  }

  .md-button-secondary {
    background-color: #eee;
    color: #555;
    border-color: #ccc;
  }

  .md-button-secondary:hover {
    background-color: #ddd;
    color: #555;
  }

  /* Dark mode for tag modal */
  body.dark .tag-modal {
    background: #2a2a2a;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  }

  body.dark .tag-modal-header {
    border-bottom-color: #444;
  }

  body.dark .tag-modal-selected {
    border-bottom-color: #444;
    background: #333;
  }

  body.dark .tag-selected-label {
    color: #aaa;
  }

  body.dark .tag-clear-all {
    color: #888;
  }

  body.dark .tag-clear-all:hover {
    color: #ccc;
  }

  body.dark .tag-match-count {
    color: #777;
  }

  body.dark .tag-pill {
    border-color: var(--tag-border-dark);
    background-color: var(--tag-bg-dark);
    color: var(--tag-text-dark);
  }

  body.dark .tag-pill-state-or {
    background-color: var(--tag-bg);
    color: var(--tag-text);
    border-color: var(--tag-border-dark);
  }

  body.dark .tag-pill-state-and {
    background-color: var(--tag-bg);
    color: var(--tag-text);
    border-color: var(--tag-border-dark);
  }

  body.dark .tag-pill-state-not {
    background-color: var(--tag-bg);
    color: var(--tag-text);
    border-color: var(--tag-border-dark);
  }

  body.dark .tag-pill-selected {
    border-color: var(--tag-border-dark);
    background-color: var(--tag-bg-dark);
    color: var(--tag-text-dark);
  }

  body.dark .tag-pill-selected.tag-pill-state-and {
    border-style: dashed;
  }

  body.dark .tag-pill-selected.tag-pill-state-not {
    opacity: 0.6;
  }

  body.dark .tag-modal-search-icon {
    color: #888;
  }

  body.dark .tag-modal-search-input {
    border-color: #4a4a4a;
    background: #333;
    color: #eee;
  }

  body.dark .tag-modal-search-input::placeholder {
    color: #888;
  }

  body.dark .tag-modal-search-input:hover {
    border-color: #5a5a5a;
  }

  body.dark .tag-modal-search-input:focus {
    border-color: #777;
    background: #3a3a3a;
    box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.06);
  }

  body.dark .tag-modal-search-clear {
    color: #888;
  }

  body.dark .tag-modal-search-clear:hover {
    background: #444;
    color: #eee;
  }

  body.dark .tag-modal-empty {
    color: #777;
  }

  body.dark .tag-modal-help {
    color: #777;
  }

  body.dark .tag-modal-footer {
    border-top-color: #444;
  }

  body.dark .md-button-secondary {
    background-color: #3a3a3a !important;
    color: #bbb !important;
    border-color: #555 !important;
  }

  body.dark .md-button-secondary:hover {
    background-color: #444 !important;
    color: #bbb !important;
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
