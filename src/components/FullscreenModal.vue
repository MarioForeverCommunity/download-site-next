<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import axios from 'axios';
import { getName, getAuthorList, processFileNamesWithVolumes, toResourceDirectUrl } from '../util/GameUtil.js';
import { getAssetImagesSync, getShowcaseImagesSync, getModalImageSync, getTitleImageSync, hasLogoImageSync, getGameImageSync, getDescriptionSync } from '../util/ImageUtil.js';
import { disableScroll, enableScroll } from '../util/ScrollLock.js';
import { batchFetchFileSizes } from '../util/OpenListApi.js';
import { getSoftendoGameName, getSoftwareLabel, getTypeLabel, getSoftendoYearRange, isKliktopiaRepackage, getLanguageLabel } from '../util/SoftendoUtil.js';
import { formatSmwpVersion, normalizeSmwpVersions, smwpRuntimesOf } from '../util/SmwpCatalog.js';
import { getAssetFileUrl, getAssetSource } from '../util/AssetUtil.js';
import { getTagLabel, getTagColor } from '../util/TagUtil.js';
import { getUseDirectLink, getShowFileSize, filterDownloadEntries, showSourceLink } from '../util/GlobalSettingsUtil.js';
import { getMfEngine, getMfSoftware, parseVer } from '../util/Misc.js';
import { formatMfEngines } from '../util/MfEngineLabels.js';
import { useBackGuard } from '../util/useBackGuard.js';
import { legacyDetailParam, legacyDetailSlug } from '../util/LegacyDetailLink.js';
import { createDescriptionMarkdown } from '../util/DescriptionMarkdown.js';
import { withRelativeDate } from '../util/RelativeDate.js';

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  game: {
    type: Object,
    default: null
  },
  lan: {
    type: String,
    required: true
  },
  category: {
    type: String,
    default: 'mf-games'
  },
  singleMfVersion: Boolean,
  images: { type: Array, default: null },
  dataPackages: { type: Array, default: null }
});

const emit = defineEmits(['close']);

const md = createDescriptionMarkdown((href) => useDirectLink.value ? toResourceDirectUrl(href) : href);
const showImagePreview = ref(false);
const previewImageUrl = ref('');
const previewImageIndex = ref(0);
const markdownContent = ref('');
const originalTitle = ref(document.title);
const fileSizeMap = ref({});
const fileSizeLoading = ref(false);
let fileSizeRequest = 0;
const useDirectLink = getUseDirectLink();
const showFileSize = getShowFileSize();

// 根据直链开关转换资源站链接（非资源站链接不受影响）
const effectiveResourceUrl = (url) => useDirectLink.value ? toResourceDirectUrl(url) : url;
const filterVisibleDownloads = (entries) => filterDownloadEntries(entries);

const isMwLevel = computed(() => {
  return props.category === 'mw-levels';
});

const isAssets = computed(() => {
  return props.category === 'assets';
});

const isSoftendo = computed(() => {
  return props.category === 'softendo';
});

const isSingleVersion = computed(() => {
  if (!props.game) return true;
  if (!props.game.ver || props.game.ver.length <= 1) return true;
  return false;
});

const assetTypeLabel = computed(() => {
  if (!isAssets.value || !props.game || !props.game.type) return null;
  const types = {
    engine: props.lan === 'en' ? 'Engine' : '引擎',
    addon: props.lan === 'en' ? 'Addon' : '拓展',
    editor: props.lan === 'en' ? 'Editor' : '编辑器',
    effect: props.lan === 'en' ? 'Effect' : '特效',
    sprite: props.lan === 'en' ? 'Sprite' : '素材',
    tool: props.lan === 'en' ? 'Tool' : '工具',
    mwtool: props.lan === 'en' ? 'MW Tool' : 'MW工具'
  };
  return types[props.game.type] || props.game.type;
});

const gameName = computed(() => {
  if (!props.game) return '';
  if (isSoftendo.value) {
    return getSoftendoGameName(props.game, props.lan);
  }
  return getName(props.game, props.lan);
});

// One row per required version: its own runtime download link (direct-link
// setting applied) and the label naming the build the link actually fetches.
const smwpVersionLinks = computed(() => {
  const runtimes = smwpRuntimesOf(props.game);
  return normalizeSmwpVersions(props.game?.smwp_ver).map(version => {
    const runtime = runtimes.find(item => item.version === version);
    const url = runtime?.url
      ? (useDirectLink.value ? toResourceDirectUrl(runtime.url) : runtime.url)
      : null;
    return { version, url, label: formatSmwpVersion(runtime?.downloadVersion || version) };
  });
});

const assetImages = computed(() => isAssets.value ? props.images || getAssetImagesSync(props.game?.image) : []);

const titleImage = computed(() => {
  if (!props.game) return null;
  if (isAssets.value) {
    return assetImages.value[0] || null;
  }
  if (isSoftendo.value) {
    return props.game.screenshot || getGameImageSync(props.game, 'softendo');
  }
  return getModalImageSync(props.game, props.category);
});

const showcaseImages = computed(() => {
  if (!props.game) return [];
  if (isAssets.value) return assetImages.value.map(url => ({ url }));
  if (isSoftendo.value) return [];

  const showcases = getShowcaseImagesSync(props.game, props.category);
  const titleImage = getTitleImageSync(props.game, props.category);
  const hasLogo = hasLogoImageSync(props.game, props.category);

  if (hasLogo && titleImage) {
    const titleInShowcases = showcases.some(img => img.url === titleImage);
    if (!titleInShowcases) {
      return [{ url: titleImage, name: 'title' }, ...showcases];
    }
  }

  return showcases;
});

const sourceUrls = computed(() => {
  if (!props.game) return [];

  if (isMwLevel.value) {
    if (props.game.currentVer && props.game.currentVer.source_url) {
      return [{
        url: props.game.currentVer.source_url,
        versionDisplay: '',
        invalid: props.game.currentVer.source_url_invalid || false
      }];
    }
    return [];
  }

  if (isAssets.value) {
    const source = getAssetSource(props.game, props.lan);
    return source ? [source] : [];
  }

  if (!props.game.ver) return [];

  const sourceMap = new Map();

  for (const verRaw of props.game.ver) {
    const verKey = Object.keys(verRaw)[0];
    const ver = verRaw[verKey];

    const versionKey = (props.lan === 'en' && ver.ver_alt) ? ver.ver_alt : verKey;

    let url = null;
    let isInvalid = false;

    if (props.lan === 'zh') {
      if (ver.source_url) {
        isInvalid = ver.source_url_invalid || false;
        url = ver.source_url;
      }
    } else {
      if (ver.source_url_alt) {
        isInvalid = ver.source_url_invalid_alt || false;
        url = ver.source_url_alt;
      } else if (ver.source_url) {
        isInvalid = ver.source_url_invalid || false;
        url = ver.source_url;
      }
    }

    if (url) {
      if (sourceMap.has(url)) {
        sourceMap.get(url).versions.push(versionKey);
      } else {
        sourceMap.set(url, { url, versions: [versionKey], invalid: isInvalid });
      }
    }
  }

  const processVersion = (version) => {
    if (!version) return '';
    const match = version.match(/^(.+?)\s*\(([^)]*)\)$/);
    if (match) {
      const baseVersion = match[1];
      const contentInParentheses = match[2];
      if (!/fix/i.test(contentInParentheses)) {
        version = baseVersion.trim();
      }
    }
    version = version.replace(/\s*\(?\s*(Windows|Linux|D3D9|WinXP|Win64)\s*\)?\s*/gi, '').trim();
    return version;
  };

  const result = Array.from(sourceMap.values());

  if (result.length === 1) {
    result[0].versionDisplay = '';
  } else {
    result.forEach(item => {
      const processedVersions = item.versions.map(processVersion).filter(v => v);
      const uniqueVersions = [...new Set(processedVersions)];

      if (uniqueVersions.length > 3) {
        item.versionDisplay = `${uniqueVersions[0]} ~ ${uniqueVersions[uniqueVersions.length - 1]}`;
      } else {
        item.versionDisplay = uniqueVersions.join(', ');
      }
    });
  }

  return result;
});

// 发布页链接：只受「禁用无效链接」控制，「仅保留社区资源站下载链接」不作用于它
const visibleSourceUrls = computed(() => sourceUrls.value.filter((source) => showSourceLink(source.url, source.invalid)));

const repoUrl = computed(() => {
  if (!props.game) return null;
  if (props.game.currentVer && props.game.currentVer.repo) {
    return props.game.currentVer.repo;
  }
  return props.game.repo || null;
});

const authorHomepage = computed(() => {
  if (!props.game) return null;

  if (isMwLevel.value) {
    return props.game.homepage || null;
  }

  const homepageZh = props.game.homepage_zh;
  const homepageEn = props.game.homepage_en;

  if (props.lan === 'zh') {
    if (homepageZh) return homepageZh;
    if (homepageEn) return homepageEn;
    return null;
  } else {
    if (homepageEn) return homepageEn;
    if (homepageZh) return homepageZh;
    return null;
  }
});

const authors = computed(() => {
  if (!props.game) return [];
  const authorList = getAuthorList(props.game, props.lan);
  if (typeof authorList === 'string') {
    return [authorList];
  }
  return authorList || [];
});

function formatDetailDate(date) {
  if (!date) return null;
  const year = date.getFullYear();
  const day = date.getDate();
  if (props.lan === 'zh') {
    const month = date.getMonth() + 1;
    return withRelativeDate(`${year} 年 ${month} 月 ${day} 日`, date, 'zh-Hans');
  }
  const month = date.toLocaleString('en-US', { month: 'long' });
  return withRelativeDate(`${month} ${day}, ${year}`, date, 'en');
}

const releaseDate = computed(() => {
  if (!props.game) return null;

  // Softendo: 显示年份范围（排除 Kliktopia 版本）
  if (isSoftendo.value) {
    const yearRange = getSoftendoYearRange(props.game);
    if (yearRange.display === '?') return null;
    return yearRange.display;
  }

  if (isMwLevel.value || isAssets.value) {
    return formatDetailDate(props.game.date || props.game.currentVer?.date);
  }

  if (!props.game.ver) return null;

  let earliestDate = null;
  for (const verRaw of props.game.ver) {
    const verKey = Object.keys(verRaw)[0];
    const ver = verRaw[verKey];
    if (ver.date) {
      if (!earliestDate || ver.date < earliestDate) {
        earliestDate = ver.date;
      }
    }
  }

  return formatDetailDate(earliestDate);
});

const latestUpdate = computed(() => {
  if (!props.game || !props.game.ver || props.game.ver.length <= 1) return null;

  let latestDate = null;
  let latestVer = null;
  for (const verRaw of props.game.ver) {
    const verKey = Object.keys(verRaw)[0];
    const ver = verRaw[verKey];
    const versionKey = (props.lan === 'en' && ver.ver_alt) ? ver.ver_alt : verKey;
    if (ver.date) {
      if (!latestDate || ver.date > latestDate) {
        latestDate = ver.date;
        latestVer = versionKey;
      }
    }
  }

  if (!latestDate) return null;

  const processUpdateVersion = (version) => {
    if (!version) return '';
    version = version.replace(/\s*\(?\s*(Windows|Linux|D3D9|WinXP|Win64)\s*\)?\s*/gi, '').trim();
    const match = version.match(/^(.+?)\s*\((Windows|Linux|D3D9|WinXP|Win64)\s*\)$/i);
    if (match) {
      version = match[1].trim();
    }
    return version;
  };

  const processedVer = isAssets.value ? '' : processUpdateVersion(latestVer);

  const dateText = formatDetailDate(latestDate);
  return processedVer ? `${dateText} (${processedVer})` : dateText;
});

const gameTags = computed(() => {
  if (!props.game) return [];
  // Softendo: 使用 genre 作为标签
  if (isSoftendo.value && props.game.genre) {
    return Array.isArray(props.game.genre) ? props.game.genre : [props.game.genre];
  }
  // MfGames: 使用 tag 字段
  if (!props.game.tag) return [];
  return Array.isArray(props.game.tag) ? props.game.tag : [props.game.tag];
});

const downloadEntries = computed(() => {
  if (!props.game) return [];

  // Softendo: 显示所有版本的 installer 和 portable
  if (isSoftendo.value) {
    const entries = [];
    if (!props.game.ver) return entries;

    for (const verRaw of props.game.ver) {
      const verKey = Object.keys(verRaw)[0];
      const ver = verRaw[verKey];

      // Installer (安装版)
      const installerUrl = effectiveResourceUrl(ver.installer_url);
      if (installerUrl) {
        const toolbarDetected = ver.toolbar || installerUrl.toLowerCase().includes('toolbar');
        let installerLabel = props.lan === 'zh' ? `安装版 (${verKey})` : `Installer (${verKey})`;
        if (toolbarDetected) {
          installerLabel += props.lan === 'zh' ? ' (含广告插件)' : ' (with toolbar)';
        }
        entries.push({
          version: installerLabel,
          url: installerUrl,
          isRepackaged: false,
          repacker: null,
          isData: false,
          hasToolbar: toolbarDetected
        });
      }

      // Portable (绿色版)
      const portableUrls = ver.portable_urls;
      if (portableUrls && portableUrls.length > 0) {
        for (const p of portableUrls) {
          // flash/mff 类型显示格式标签 (如 "绿色版 EXE")
          let portableName;
          if (props.game.type === 'flash' || props.game.type === 'mff') {
            // Only append a format hint when the label carries one; a bare
            // "Portable" word would just repeat the button's own name.
            const labelIsPortable = !p.label || /^portable$/i.test(String(p.label).trim());
            portableName = props.lan === 'zh'
              ? (labelIsPortable ? '绿色版' : `绿色版 (${p.label})`)
              : (labelIsPortable ? 'Portable' : `Portable (${p.label})`);
          } else {
            portableName = props.lan === 'zh' ? '绿色版' : 'Portable';
          }
          const rawLabel = (p.label || '').toLowerCase();
          const ext = p.url ? p.url.split('.').pop().toLowerCase().split('?')[0] : '';
          // 从 label 前缀或 URL 扩展名判断文件类型
          const labelMatch = (keyword) => rawLabel === keyword || rawLabel.startsWith(keyword + ' ') || rawLabel.startsWith(keyword + '-');
          const extMatch = (keyword) => ext === keyword;
          // Kliktopia repackage 版本使用独立的 turquoise 颜色
          const portableFileType = isKliktopiaRepackage(verKey)
            ? 'kliktopia'
            : (labelMatch('exe') || extMatch('exe')) ? 'exe'
              : (labelMatch('swf') || extMatch('swf')) ? 'swf'
                : (labelMatch('zip') || labelMatch('7z') || labelMatch('rar') || extMatch('zip') || extMatch('7z') || extMatch('rar')) ? 'archive'
                  : null;
          entries.push({
            version: props.lan === 'zh' ? `${portableName} (${verKey})` : `${portableName} (${verKey})`,
            url: effectiveResourceUrl(p.url),
            isRepackaged: false,
            repacker: null,
            isData: false,
            isSoftendoPortable: true,
            portableFileType
          });
        }
      }

      // Self-extracting (自解压)，URL 与 portable 相同，仅链接颜色区分
      const selfextractUrls = ver.selfextract_urls;
      if (selfextractUrls && selfextractUrls.length > 0) {
        for (const s of selfextractUrls) {
          const selfextractName = props.lan === 'zh' ? '自解压' : 'Self-extracting';
          entries.push({
            version: `${selfextractName} (${verKey})`,
            url: effectiveResourceUrl(s.url),
            isRepackaged: false,
            repacker: null,
            isData: false,
            isSoftendoSelfextract: true
          });
        }
      }
    }

    return filterVisibleDownloads(entries);
  }

  if (isMwLevel.value) {
    const resourceUrls = props.game.file_urls || [];
    const fileNames = props.game.file_name;
    const isArray = Array.isArray(fileNames);
    const displayNames = isArray ? processFileNamesWithVolumes(fileNames) : null;

    const entries = [];
    for (let idx = 0; idx < resourceUrls.length; idx++) {
      const resourceItem = resourceUrls[idx];
      const item = resourceItem ? { ...resourceItem, url: effectiveResourceUrl(resourceItem.url) } : null;
      if (!item) continue;

      const url = item.url || '';
      const isRepackaged = url.includes('重打包作品') || url.includes('repackaged-fangames');

      let version;
      if (isArray && displayNames && displayNames[idx]) {
        version = props.lan === 'zh' ? `下载 ${displayNames[idx]}` : `Download ${displayNames[idx]}`;
      } else {
        version = props.lan === 'zh' ? '下载作品' : 'Download';
      }

      entries.push({
        version,
        url: url,
        isRepackaged: isRepackaged,
        repacker: null,
        isData: false
      });
    }
    return filterVisibleDownloads(entries);
  }

  if (isAssets.value) {
    const entries = [];
    const { type, path, path_alt: pathAlt } = props.game;

    if (props.game.ver && props.game.ver.length > 0) {
      for (const verRaw of props.game.ver) {
        const verKey = Object.keys(verRaw)[0];
        const ver = verRaw[verKey];

        if (ver.file_url) {
          entries.push({ version: verKey, url: effectiveResourceUrl(ver.file_url) });
        }
        if (ver.file_name) {
          const fileNames = Array.isArray(ver.file_name)
            ? ver.file_name.filter(fn => fn != null)
            : [ver.file_name];

          for (const fileName of fileNames) {
            const url = effectiveResourceUrl(getAssetFileUrl(type, fileName, path, props.lan, pathAlt));

            if (url) {
              const variantDisplayName = (props.lan === 'en' && ver.variant_alt) ? ver.variant_alt : verKey;
              let versionText = '下载';
              if (verKey && ver.ver && verKey !== ver.ver) {
                versionText = `${variantDisplayName} ${ver.ver}`;
              } else if (verKey) {
                versionText = variantDisplayName;
              } else if (ver.ver) {
                versionText = ver.ver;
              }
              entries.push({
                version: versionText,
                url: url,
                isRepackaged: false,
                repacker: null,
                isData: false
              });
            }
          }
        }
      }
    } else if (props.game.currentVer && props.game.currentVer.file_name) {
      const fileNames = Array.isArray(props.game.currentVer.file_name)
        ? props.game.currentVer.file_name.filter(fn => fn != null)
        : [props.game.currentVer.file_name];

      for (const fileName of fileNames) {
        const url = effectiveResourceUrl(getAssetFileUrl(type, fileName, path, props.lan, pathAlt));

        if (url) {
          const versionText = props.game.currentVer?.ver || (props.lan === 'zh' ? '下载' : 'Download');
          entries.push({
            version: versionText,
            url: url,
            isRepackaged: false,
            repacker: null,
            isData: false
          });
        }
      }
    }

    return filterVisibleDownloads(entries);
  }

  if (!props.game.ver) return [];

  const entries = [];
  const fileUrlKey = props.lan === 'zh' ? 'file_url_zh' : 'file_url_en';
  const dataUrlKey = props.lan === 'zh' ? 'data_file_url_zh' : 'data_file_url_en';

  // 解析当前（最新）版本集合：逻辑与 generate-api.js 保持一致
  // - 有显式 current: true 时，取所有标记为 current 的版本（支持多 current）
  // - 无显式 current: true 时，回退为日期最新的版本（多个并列取第一个）；
  //   但若该最新日期版本已显式 current: false，则不再自动标记
  const verMeta = props.game.ver.map(verRaw => {
    const vk = Object.keys(verRaw)[0];
    const v = verRaw[vk];
    const rawTime = v.date ? (v.date instanceof Date ? v.date.getTime() : new Date(v.date).getTime()) : -Infinity;
    return { verKey: vk, ver: v, dateTime: Number.isNaN(rawTime) ? -Infinity : rawTime, current: v.current === undefined ? null : !!v.current };
  });
  const currentKeys = new Set();
  if (verMeta.some(m => m.current === true)) {
    for (const m of verMeta) {
      if (m.current === true) currentKeys.add(m.verKey);
    }
  } else if (verMeta.length > 0) {
    let latest = null;
    let maxTime = -Infinity;
    for (const m of verMeta) {
      if (m.dateTime > maxTime) {
        maxTime = m.dateTime;
        latest = m;
      }
    }
    if (latest && latest.current !== false) {
      currentKeys.add(latest.verKey);
    }
  }

  // 最新版本始终排到最前：多个最新版本（current: true）按 YAML 顺序排前，其余版本保持 YAML 顺序
  const orderedVers = [
    ...verMeta.filter(m => currentKeys.has(m.verKey)),
    ...verMeta.filter(m => !currentKeys.has(m.verKey))
  ];

  for (const { verKey, ver } of orderedVers) {
    const versionKey = (props.lan === 'en' && ver.ver_alt) ? ver.ver_alt : verKey;
    const isCurrentVer = currentKeys.has(verKey) && !isSingleVersion.value;
    const currentVerSuffix = isCurrentVer ? (props.lan === 'zh' ? ' (最新)' : ' (latest)') : '';

    if (ver[fileUrlKey]) {
      const url = effectiveResourceUrl(ver[fileUrlKey]);
      const isRepackaged = url.includes('重打包作品') || url.includes('repackaged-fangames');

      let repacker = null;
      if (isRepackaged && ver.repacker) {
        if (props.lan === 'en' && ver.repacker_alt) {
          repacker = ver.repacker_alt;
        } else {
          repacker = ver.repacker;
        }
      }

      entries.push({
        version: (versionKey + currentVerSuffix) || (props.lan === 'zh' ? '下载' : 'Download'),
        url: url,
        isRepackaged: isRepackaged,
        repacker: repacker,
        isData: false
      });
    }

    if (ver[dataUrlKey]) {
      entries.push({
        version: props.lan === 'zh' ? `数据包 (${versionKey}${currentVerSuffix})` : `Data (${versionKey}${currentVerSuffix})`,
        url: effectiveResourceUrl(ver[dataUrlKey]),
        isRepackaged: false,
        repacker: null,
        isData: true
      });
    }
  }

  return filterVisibleDownloads(entries);
});

const dataDownloadEntries = computed(() => {
  if (isAssets.value && props.dataPackages) {
    return filterVisibleDownloads(props.dataPackages.map(({ name, url, invalid }) => ({ name, url: effectiveResourceUrl(url), invalid })));
  }
  if (!props.game || !props.game.currentVer) return [];

  if (!isMwLevel.value) return [];

  const resourceUrls = props.game.currentVer.data_file_urls || [];
  const dataFileNames = props.game.currentVer.data_file_name;
  const isArray = Array.isArray(dataFileNames);
  const displayNames = isArray ? processFileNamesWithVolumes(dataFileNames) : null;

  const entries = [];
  for (let idx = 0; idx < resourceUrls.length; idx++) {
    const resourceItem = resourceUrls[idx];
    const item = resourceItem ? { ...resourceItem, url: effectiveResourceUrl(resourceItem.url) } : null;
    if (!item) continue;

    let name;
    if (isArray && displayNames && displayNames[idx]) {
      name = props.lan === 'zh' ? `下载 ${displayNames[idx]}` : `Download ${displayNames[idx]}`;
    } else {
      name = props.lan === 'zh' ? '下载数据包' : 'Download Data';
    }

    entries.push({ name, url: item.url, invalid: item.invalid });
  }
  return filterVisibleDownloads(entries);
});

const videos = computed(() => {
  if (!props.game) return [];

  if (isMwLevel.value) {
    if (props.game.video) {
      return props.game.video.map(v => {
        const key = Object.keys(v)[0];
        return { title: key, url: v[key] };
      });
    }
    return [];
  }

  if (props.lan === 'zh') {
    if (props.game.video_zh) {
      return props.game.video_zh.map(v => {
        const key = Object.keys(v)[0];
        return { title: key, url: v[key] };
      });
    }
  } else {
    if (props.game.video_en) {
      return props.game.video_en.map(v => {
        const key = Object.keys(v)[0];
        return { title: key, url: v[key] };
      });
    }
  }

  return [];
});

const wikiUrl = computed(() => {
  if (!props.game) return null;

  if (isMwLevel.value) {
    return props.game.wiki_zh_url || null;
  }

  if (props.lan === 'zh') {
    return props.game.wiki_zh_url || null;
  } else {
    return props.game.wiki_en_url || null;
  }
});

const renderedDescription = computed(() => {
  // 读取直链开关以建立响应式依赖，使渲染结果随开关变化
  useDirectLink.value;
  return md.render(markdownContent.value);
});

const mfMetadataVersions = computed(() => {
  const game = props.game;
  if (!game) return [];
  // Catalog filters can trim the row's version list to matching builds.
  const versions = (game._original ?? game).ver;
  if (props.singleMfVersion || !Array.isArray(versions) || versions.length <= 1) {
    return [game.currentVer];
  }
  return versions.map(parseVer);
});

const softwareLabel = computed(() => {
  if (!props.game) return null;
  const software = [...new Set(mfMetadataVersions.value.flatMap((version) => getMfSoftware(props.game, version)))];
  const labels = {
    mmf: { zh: 'Clickteam Fusion', en: 'Clickteam Fusion' },
    godot: { zh: 'Godot Engine', en: 'Godot Engine' },
    gamemaker: { zh: 'GameMaker', en: 'GameMaker' },
    flash: { zh: 'Flash', en: 'Flash' },
    klik: { zh: 'Klik & Play / The Games Factory', en: 'Klik & Play / The Games Factory' },
    other: { zh: '其他', en: 'Other' }
  };
  return software.map((value) => (
    labels[value] ? labels[value][props.lan] : value
  )).join(" / ");
});

const engineLabel = computed(() => formatMfEngines(
  [...new Set(mfMetadataVersions.value.flatMap((version) => getMfEngine(props.game, version)))],
  props.lan === 'en' ? 'en' : 'zh-Hans',
));

const shortDesc = computed(() => {
  if (!props.game) return null;

  const descKey = props.lan === 'zh' ? 'description_zh' : 'description_en';
  if (props.game[descKey]) {
    return props.game[descKey];
  }
  if (props.lan === 'en' && props.game.description_alt) {
    return props.game.description_alt;
  }
  if (props.game.description) {
    return props.game.description;
  }
  return null;
});

const loadMarkdownDescription = async () => {
  if (!props.game) {
    markdownContent.value = '';
    return;
  }

  const descUrl = getDescriptionSync(props.game, props.category, props.lan);
  if (!descUrl) {
    markdownContent.value = '';
    return;
  }

  try {
    const response = await axios.get(descUrl);
    if (response.status === 200 && typeof response.data === 'string' && !response.data.trim().startsWith('<!DOCTYPE html>')) {
      markdownContent.value = response.data;
    } else {
      markdownContent.value = '';
    }
  } catch {
    markdownContent.value = '';
  }
};

const fetchFileSizes = async () => {
  const request = ++fileSizeRequest;
  fileSizeMap.value = {};
  fileSizeLoading.value = false;
  if (!showFileSize.value) return;
  const urls = downloadEntries.value.map(entry => entry.url);
  const dataUrls = dataDownloadEntries.value.map(entry => entry.url);
  const allUrls = [...urls, ...dataUrls];
  fileSizeLoading.value = true;
  try {
    await batchFetchFileSizes(allUrls, (url, size) => {
      if (request !== fileSizeRequest) return;
      fileSizeMap.value = { ...fileSizeMap.value, [url]: size };
    });
  } finally {
    if (request === fileSizeRequest) fileSizeLoading.value = false;
  }
};

watch(() => [props.game, props.lan], () => {
  loadMarkdownDescription();
  if (props.show) {
    updateTitle();
    fetchFileSizes();
  }
}, { immediate: true });

watch(useDirectLink, () => {
  if (props.show) {
    fetchFileSizes();
  }
});

watch(showFileSize, () => {
  if (props.show) {
    fetchFileSizes();
  }
});

const updateUrl = () => {
  const slug = legacyDetailSlug(props.game, props.category, props.lan);
  if (!slug) return;
  const url = new URL(window.location.href);
  const paramKey = legacyDetailParam(props.category);
  url.searchParams.set(paramKey, slug);
  window.history.replaceState(window.history.state, '', url.toString());
};

const clearUrl = () => {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('game') && !url.searchParams.has('asset')) return;
  url.searchParams.delete('game');
  url.searchParams.delete('asset');
  window.history.replaceState(window.history.state, '', url.toString());
};

const updateTitle = () => {
  if (!props.game) return;
  document.title = `${gameName.value} - ${originalTitle.value}`;
};

const restoreTitle = () => {
  document.title = originalTitle.value;
};

const openImagePreview = (url, index) => {
  previewImageUrl.value = url;
  previewImageIndex.value = index;
  showImagePreview.value = true;
};

const handleSoftendoDownloadClick = (event, entry) => {
  if (entry.hasToolbar) {
    const messageZh = '该安装程序包含 Mario Forever Toolbar（广告插件），请在安装过程中取消勾选"Install the Mario Forever Toolbar"选项；建议优先下载绿色版。';
    const messageEn = 'Warning: This installer includes the "Mario Forever Toolbar". Please make sure to uncheck the "Install the Mario Forever Toolbar" option to avoid installing it.';
    if (!confirm(props.lan === 'zh' ? messageZh : messageEn)) {
      event.preventDefault();
    }
  }
};

const closeImagePreview = () => {
  showImagePreview.value = false;
  previewImageUrl.value = '';
  previewImageIndex.value = 0;
};

// Android 返回键逐层关闭：先关截图预览，再关详情窗口
useBackGuard(() => showImagePreview.value, closeImagePreview);
// Clean the base history entry before the guard creates the overlay entry.
// This also covers a detail opened from an existing ?game= or ?asset= link.
watch(() => props.show, (open) => {
  if (open) clearUrl();
}, { immediate: true });
useBackGuard(() => props.show, () => emit('close'));

watch(() => props.show, (open, wasOpen) => {
  if (!open && !wasOpen) return;
  document.documentElement.classList.toggle('modal-open', open);
  document.body.classList.toggle('modal-open', open);
  if (open) {
    disableScroll();
    updateUrl();
    updateTitle();
    fetchFileSizes();
  } else {
    enableScroll();
    clearUrl();
    restoreTitle();
    fileSizeRequest++;
    fileSizeMap.value = {};
    fileSizeLoading.value = false;
  }
}, { immediate: true });

const prevImage = () => {
  const total = showcaseImages.value.length;
  if (total < 2) return;
  // 首尾相接：第一张再往前回到最后一张
  previewImageIndex.value = (previewImageIndex.value - 1 + total) % total;
  previewImageUrl.value = showcaseImages.value[previewImageIndex.value].url;
};

const nextImage = () => {
  const total = showcaseImages.value.length;
  if (total < 2) return;
  // 首尾相接：最后一张再往后回到第一张
  previewImageIndex.value = (previewImageIndex.value + 1) % total;
  previewImageUrl.value = showcaseImages.value[previewImageIndex.value].url;
};

// 预览层打开时，左右方向键与界面上的箭头按钮一致：切换上一张 / 下一张
// 长按方向键时每 150ms 才走一步——系统的按键重复每秒几十次，会让图片一闪而过
const KEY_REPEAT_MS = 150;
let lastKeyStepAt = 0;

function onPreviewKeydown(event) {
  if (!showImagePreview.value) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  const target = event.target;
  if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"]')) return;
  const now = performance.now();
  if (event.repeat && now - lastKeyStepAt < KEY_REPEAT_MS) return;
  lastKeyStepAt = now;
  event.preventDefault();
  if (event.key === 'ArrowLeft') {
    prevImage();
  } else {
    nextImage();
  }
}

onMounted(() => {
  window.addEventListener('keydown', onPreviewKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onPreviewKeydown);
});
</script>

<template>
  <Transition name="modal">
    <div v-if="show" class="fullscreen-modal-bg" @click="emit('close')">
      <div class="fullscreen-modal-content" @click.stop>
        <button class="close-button" @click="emit('close')">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line
              x1="18"
              y1="6"
              x2="6"
              y2="18"
            ></line>
            <line
              x1="6"
              y1="6"
              x2="18"
              y2="18"
            ></line>
          </svg>
        </button>
        <div class="modal-body">
          <h1 class="game-title">
            <span v-if="assetTypeLabel" class="asset-type-label">[{{ assetTypeLabel }}]</span>
            <span v-if="isSoftendo && game.type" class="asset-type-label">[{{ getTypeLabel(game.type) }}]</span>
            {{ gameName }}
          </h1>

          <div v-if="!isMwLevel && !isAssets && !isSoftendo" class="software-info">
            <span class="software-label">{{ lan === 'zh' ? '制作软件' : 'Made with' }}: </span>
            <span class="software-value">{{ softwareLabel }}</span>
            <span class="software-label"> &middot; {{ lan === 'zh' ? '引擎' : 'Engine' }}: </span>
            <span class="software-value">{{ engineLabel }}</span>
          </div>

          <div v-if="isSoftendo" class="software-info">
            <span class="software-label">{{ lan === 'zh' ? '制作软件' : 'Made with' }}: </span>
            <span class="software-value">{{ [getSoftwareLabel(game.software)].flat().join(" / ") }}</span>
            <span v-if="game.language" class="language-text">
              <span class="software-label"> &middot; {{ lan === 'zh' ? '语言' : 'Language' }}: </span>
              <span class="software-value">{{ getLanguageLabel(game.language, lan) }}</span>
            </span>
          </div>

          <div v-if="isMwLevel && smwpVersionLinks.length" class="smwp-version">
            <span class="smwp-label">{{ lan === 'zh' ? 'MW 版本:' : 'MW Version:' }}</span>
            <span class="smwp-value">
              <template
                v-for="(item, index) in smwpVersionLinks"
                :key="item.version"
              >
                <template v-if="index > 0"> / </template>
                <a
                  v-if="item.url"
                  :href="item.url"
                  target="_blank"
                >{{ item.label }}</a>
                <template v-else>
                  {{ item.label }}{{ game.has_bundled_smwp ? (lan === 'zh' ? ' (作品自带)' : ' (bundled)') : '' }}
                </template>
              </template>
            </span>
          </div>

          <div v-if="!isMwLevel" class="title-image-container">
            <img
              v-if="titleImage"
              :src="titleImage"
              :alt="gameName"
              class="title-image"
            />
            <p v-else class="no-logo">&lt;{{ lan === 'zh' ? '暂无 logo' : 'No logo' }}&gt;</p>
          </div>

          <hr class="section-divider" />

          <div v-if="!isSoftendo" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? '发布链接' : 'Original source' }}</h3>
            <ul v-if="visibleSourceUrls.length > 0" class="source-list">
              <li v-for="(source, index) in visibleSourceUrls" :key="index">
                <span v-if="source.versionDisplay" class="version-label">({{ source.versionDisplay }})</span>
                <span v-if="source.invalid" class="source-link invalid">{{ source.url }}</span>
                <a
                  v-else
                  :href="source.url"
                  target="_blank"
                  class="source-link"
                >{{ source.url }}</a>
                <span v-if="source.invalid" class="invalid-label">({{ lan === 'zh' ? '已失效' : 'Invalid' }})</span>
              </li>
            </ul>
            <p v-else class="no-data">{{ lan === 'zh' ? '暂无发布链接' : 'No source links available' }}</p>
          </div>

          <div v-if="authorHomepage" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? '作者主页' : "Author's homepage" }}</h3>
            <ul class="homepage-list">
              <li>
                <a :href="authorHomepage" target="_blank" class="homepage-link">{{ authorHomepage }}</a>
              </li>
            </ul>
          </div>

          <div v-if="repoUrl" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? '开源链接' : 'Repository' }}</h3>
            <ul class="repo-list">
              <li>
                <a :href="repoUrl" target="_blank" class="repo-link">{{ repoUrl }}</a>
              </li>
            </ul>
          </div>

          <div v-if="!isSoftendo" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? `作者` : `Author${authors.length > 1 ? 's' : ''}` }}</h3>
            <ul v-if="authors.length > 0" class="author-list">
              <li v-for="(author, index) in authors" :key="index">{{ author }}</li>
            </ul>
            <p v-else class="no-data">{{ lan === 'zh' ? '暂无作者信息' : 'No author information' }}</p>
          </div>

          <div v-if="!isAssets || isSingleVersion" class="content-section">
            <h3 class="section-title">{{ isSoftendo ? (lan === 'zh' ? '年份' : 'Release years') : (lan === 'zh' ? '发布时间' : 'Release date') }}</h3>
            <ul v-if="releaseDate" class="date-list">
              <li>{{ releaseDate }}</li>
            </ul>
            <p v-else class="no-data">{{ lan === 'zh' ? '暂无发布时间' : 'No release date' }}</p>
          </div>

          <div v-if="latestUpdate" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? '更新时间' : 'Latest update' }}</h3>
            <ul class="date-list">
              <li>{{ latestUpdate }}</li>
            </ul>
          </div>

          <div v-if="gameTags.length > 0" class="content-section">
            <h3 class="section-title">{{ isSoftendo ? (lan === 'zh' ? '标签' : 'Genres') : (lan === 'zh' ? '标签' : 'Tags') }}</h3>
            <div class="tag-list">
              <span
                v-for="(tagItem, index) in gameTags"
                :key="index"
                class="tag-pill"
                :data-tag-tip="tagItem"
                :data-tag-label="getTagLabel(tagItem, lan)"
                :style="{
                  '--tag-bg': getTagColor(tagItem, false).bg,
                  '--tag-border': getTagColor(tagItem, false).border,
                  '--tag-text': getTagColor(tagItem, false).text,
                  '--tag-bg-dark': getTagColor(tagItem, true).bg,
                  '--tag-border-dark': getTagColor(tagItem, true).border,
                  '--tag-text-dark': getTagColor(tagItem, true).text,
                }"
              >{{ getTagLabel(tagItem, lan) }}</span>
            </div>
          </div>

          <div v-if="wikiUrl" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? 'Wiki 链接' : 'Wiki link' }}</h3>
            <ul class="wiki-list">
              <li>
                <a :href="wikiUrl" target="_blank" class="wiki-link">{{ wikiUrl }}</a>
              </li>
            </ul>
          </div>

          <div v-if="!isSoftendo && (!isAssets || showcaseImages.length > 1)" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? '图集' : 'Showcases' }}</h3>
            <div v-if="showcaseImages.length > 0" class="showcase-grid">
              <img
                v-for="(img, index) in showcaseImages"
                :key="index"
                :src="img.url"
                :alt="`Showcase ${index + 1}`"
                class="showcase-thumbnail"
                @click="openImagePreview(img.url, index)"
              />
            </div>
            <p v-else class="no-data">{{ lan === 'zh' ? '暂无图片' : 'No showcase images' }}</p>
          </div>

          <div v-if="videos.length > 0" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? '视频' : 'Videos' }}</h3>
            <ul class="video-list">
              <li v-for="(video, index) in videos" :key="index">
                <span v-if="video.title" class="video-title">{{ video.title }}:</span>
                <a :href="video.url" target="_blank" class="video-link">{{ video.url }}</a>
              </li>
            </ul>
          </div>

          <div class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? '下载' : 'Downloads' }}</h3>
            <div v-if="fileSizeLoading" class="file-size-loading-info">
              {{ lan === 'zh' ? '获取文件大小中...' : 'Fetching file size...' }}
            </div>
            <ul v-if="downloadEntries.length || dataDownloadEntries.length" class="download-list">
              <li v-for="(entry, index) in downloadEntries" :key="`file-${index}`" class="download-item">
                <span class="floppy-icon">{{ entry.isData ? '🗂️' : (entry.isRepackaged ? '📦' : '📥') }}</span>
                <a
                  :href="entry.url"
                  target="_blank"
                  class="download-link"
                  :class="[
                    entry.hasToolbar ? 'has-toolbar' : '',
                    entry.portableFileType ? 'portable-' + entry.portableFileType : '',
                    entry.isSoftendoSelfextract ? 'selfextract' : ''
                  ]"
                  @click="handleSoftendoDownloadClick($event, entry)"
                >{{ entry.version }}</a>
                <span v-if="fileSizeMap[entry.url]" class="file-size-label">
                  ({{ fileSizeMap[entry.url] }})
                </span>
                <span v-else-if="fileSizeLoading && entry.url && entry.url.includes('file.marioforever.net')" class="file-size-loading-label">
                  ({{ lan === 'zh' ? '获取中...' : 'Fetching...' }})
                </span>
                <span v-if="entry.isRepackaged" class="repackaged-label">
                  <template v-if="entry.repacker">
                    {{ lan === 'zh' ? `(由 ${entry.repacker} 重打包)` : `(Repackaged by ${entry.repacker})` }}
                  </template>
                  <template v-else>
                    {{ lan === 'zh' ? '(重打包)' : '(Repackaged)' }}
                  </template>
                </span>
              </li>
              <li v-for="(entry, index) in dataDownloadEntries" :key="`data-${index}`" class="download-item">
                <span class="floppy-icon">🗂️</span>
                <a :href="entry.url" target="_blank" class="download-link">
                  {{ entry.name }}
                </a>
                <span v-if="fileSizeMap[entry.url]" class="file-size-label">
                  ({{ fileSizeMap[entry.url] }})
                </span>
                <span v-else-if="fileSizeLoading && entry.url && entry.url.includes('file.marioforever.net')" class="file-size-loading-label">
                  ({{ lan === 'zh' ? '获取中...' : 'Fetching...' }})
                </span>
              </li>
            </ul>
            <p v-else class="no-data">{{ lan === 'zh' ? '暂无下载链接' : 'No download links' }}</p>
          </div>

          <div v-if="shortDesc" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? '简介' : 'ShortDesc' }}</h3>
            <p class="short-desc">{{ shortDesc }}</p>
          </div>

          <div v-if="renderedDescription" class="content-section">
            <h3 class="section-title">{{ lan === 'zh' ? '说明' : 'Description' }}</h3>
            <div class="description-content" v-html="renderedDescription"></div>
          </div>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="modal">
    <div v-if="showImagePreview" class="image-preview-bg" @click="closeImagePreview">
      <div class="image-preview-content" @click.stop>
        <button class="preview-close-button" @click="closeImagePreview">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line
              x1="18"
              y1="6"
              x2="6"
              y2="18"
            ></line>
            <line
              x1="6"
              y1="6"
              x2="18"
              y2="18"
            ></line>
          </svg>
        </button>
        <button
          v-if="showcaseImages.length > 1"
          class="nav-button prev-button"
          @click.stop="prevImage"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
        <img :src="previewImageUrl" :alt="lan === 'zh' ? '预览图片' : 'Preview image'" class="preview-image" />
        <button
          v-if="showcaseImages.length > 1"
          class="nav-button next-button"
          @click.stop="nextImage"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>
        <div class="preview-caption">
          {{ lan === 'zh' ? `图片 ${previewImageIndex + 1}/${showcaseImages.length}` : `Showcase ${previewImageIndex + 1}/${showcaseImages.length}` }}
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
  .fullscreen-modal-bg {
    position: fixed;
    z-index: 1001;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    overflow: auto;
    background-color: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .fullscreen-modal-content {
    background-color: #fff;
    width: 90vw;
    height: 90vh;
    border-radius: .5em;
    box-shadow: 0 0 20px rgba(0, 0, 0, 0.3);
    position: relative;
    display: flex;
    flex-direction: column;
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
  }

  .close-button {
    position: absolute;
    top: 0.5em;
    right: 0.5em;
    color: #666;
    background-color: rgba(0, 0, 0, 0.15);
    border: none;
    border-radius: 50%;
    cursor: pointer;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    z-index: 10;
  }

  .close-button:hover {
    color: #000;
    background-color: rgba(0, 0, 0, 0.3);
  }

  .close-button svg {
    width: 20px;
    height: 20px;
  }

  .modal-body {
    padding: 2em;
    overflow-y: auto;
    flex: 1;
    font-size: 0.95em;
  }

  .game-title {
    text-align: center;
    font-size: 2em;
    color: #333;
  }

  .smwp-version {
    text-align: center;
  }

  .smwp-label {
    color: #666;
    margin-right: 0.3em;
  }

  .smwp-value {
    color: #666;
  }

  .smwp-value a {
    text-decoration: none;
  }

  .smwp-value a:hover {
    text-decoration: underline;
  }

  .software-info {
    text-align: center;
    margin-bottom: 1em;
  }

  .software-label {
    color: #666;
  }

  .software-value {
    color: #666;
  }

  .title-image-container {
    display: flex;
    justify-content: center;
  }

  .title-image {
    width: 100%;
    max-width: 480px;
    max-height: 300px;
    object-fit: contain;
  }

  .no-logo {
    color: #999;
    margin: 0;
  }

  .section-divider {
    border: none;
    border-top: 2px solid #ddd;
    margin: 1.5em 0;
  }

  .content-section {
    margin-bottom: 1em;
  }

  .section-title {
    font-size: 1.2em;
    color: #333;
    margin-bottom: 0.5em;
    border-left: 3px solid #008cff;
    padding-left: 0.5em;
  }

  .source-list,
  .author-list,
  .date-list,
  .video-list,
  .wiki-list,
  .homepage-list,
  .repo-list {
    list-style: disc;
    padding-left: 1.5em;
    margin: 0;
  }

  .download-list {
    list-style: none;
    padding-left: 0.5em;
    margin: 0;
  }

  .no-data {
    padding: 0.2em 0 0.2em 0.6em;
    line-height: 1.3;
  }

  .tag-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5em;
    padding-left: 0.6em;
  }

  .tag-list-inline {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0.3em;
    vertical-align: middle;
  }

  .tag-pill {
    display: inline-block;
    padding: 0.2em 0.7em;
    border-radius: 999px;
    border: 1.5px solid var(--tag-border);
    background-color: var(--tag-bg);
    color: var(--tag-text);
    font-size: 0.85em;
    font-weight: 500;
    line-height: 1.4;
    white-space: nowrap;
  }

  .tag-pill-sm {
    font-size: 0.78em;
    padding: 0.1em 0.5em;
  }

  .source-list li,
  .author-list li,
  .date-list li,
  .download-list li,
  .video-list li,
  .wiki-list li,
  .homepage-list li,
  .repo-list li {
    padding: 0.2em 0;
    line-height: 1.3;
  }

  .video-title {
    margin-right: 0.5em;
  }

  .version-label {
    margin-right: 0.5em;
  }

  .source-link,
  .download-link,
  .video-link,
  .wiki-link,
  .homepage-link,
  .repo-link {
    text-decoration: none;
    word-break: break-all;
  }

  .source-link:hover,
  .video-link:hover,
  .wiki-link:hover,
  .download-link:hover,
  .homepage-link:hover,
  .repo-link:hover {
    text-decoration: underline;
  }

  .download-link.has-toolbar {
    color: #e67e22;
  }

  .download-link.has-toolbar:hover {
    color: #f39c12;
  }

  body.dark .download-link.has-toolbar {
    color: #f39c12;
  }

  body.dark .download-link.has-toolbar:hover {
    color: #e67e22;
  }

  .download-link.portable-exe {
    color: #00D84F;
  }

  .download-link.portable-exe:hover {
    color: #33FF7A;
  }

  body.dark .download-link.portable-exe {
    color: #00D84F;
  }

  body.dark .download-link.portable-exe:hover {
    color: #33FF7A;
  }

  .download-link.portable-swf {
    color: #FF5B5B;
  }

  .download-link.portable-swf:hover {
    color: #FF8A8A;
  }

  body.dark .download-link.portable-swf {
    color: #FF5B5B;
  }

  body.dark .download-link.portable-swf:hover {
    color: #FF8A8A;
  }

  .download-link.portable-archive {
    color: #BD4DE2;
  }

  .download-link.portable-archive:hover {
    color: #D47AEE;
  }

  body.dark .download-link.portable-archive {
    color: #BD4DE2;
  }

  body.dark .download-link.portable-archive:hover {
    color: #D47AEE;
  }

  /* Kliktopia repackage 版本的 portable 使用 turquoise (松绿色) */
  .download-link.portable-kliktopia {
    color: #2ba8a0;
  }

  .download-link.portable-kliktopia:hover {
    color: #40E0D0;
  }

  body.dark .download-link.portable-kliktopia {
    color: #40E0D0;
  }

  body.dark .download-link.portable-kliktopia:hover {
    color: #7FF0E5;
  }

  .download-link.selfextract {
    color: #d81b60;
  }

  .download-link.selfextract:hover {
    color: #ff64b1;
  }

  body.dark .download-link.selfextract {
    color: #ff64b1;
  }

  body.dark .download-link.selfextract:hover {
    color: #ff9bcf;
  }

  .source-link.invalid {
    color: #999;
    font-style: italic;
  }

  .source-link.invalid:hover {
    text-decoration: none;
  }

  .invalid-label {
    color: #999;
    font-style: italic;
    margin-left: 0.25em;
  }

  .download-item {
    display: flex;
    align-items: center;
    gap: 0.25em;
  }

  .floppy-icon {
    font-size: 16px;
    flex-shrink: 0;
    line-height: 1;
  }

  .repackaged-label {
    color: #666;
    font-size: 0.9em;
  }

  .file-size-label {
    color: #888;
    font-size: 0.85em;
    margin-left: 0.25em;
  }

  .file-size-loading-label {
    color: #aaa;
    font-size: 0.85em;
    margin-left: 0.25em;
  }

  .file-size-loading-info {
    color: #888;
    font-size: 0.85em;
    margin-bottom: 0.5em;
  }

  .short-desc {
    padding: 0.2em 0 0.2em 0.6em;
    line-height: 1.3;
  }

  .showcase-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    padding-left: 0.6em;
    gap: 1em;
  }

  .showcase-thumbnail {
    width: 100%;
    height: 150px;
    object-fit: cover;
    cursor: pointer;
    border-radius: 0.25em;
    transition: transform 0.2s;
  }

  .showcase-thumbnail:hover {
    transform: scale(1.05);
  }

  .description-content {
    background-color: #d3d3d3;
    border: 2px solid #a9a9a9;
    padding: 1em;
    border-radius: 0.25em;
    line-height: 1.6;
  }

  .description-content :deep(h1),
  .description-content :deep(h2),
  .description-content :deep(h3) {
    margin-top: 0.5em;
    margin-bottom: 0.5em;
  }

  .description-content :deep(a:hover) {
    text-decoration: underline;
  }

  .description-content :deep(a) {
    word-break: break-all;
    overflow-wrap: break-word;
  }

  .description-content :deep(code) {
    background-color: rgba(0, 0, 0, 0.1);
    padding: 0.2em 0.4em;
    border-radius: 0.2em;
    font-family: monospace;
  }

  .description-content :deep(blockquote) {
    border-left: 4px solid #aaa;
    padding: 0.5em 1em;
    margin: 1em 0;
    background-color: #ddd;
  }

  .description-content :deep(pre) {
    background-color: rgba(0, 0, 0, 0.1);
    padding: 1em;
    border-radius: 0.25em;
    overflow-x: auto;
  }

  .description-content :deep(pre code) {
    background-color: transparent;
    padding: 0;
  }

  .no-data {
    color: #999;
  }

  .modal-enter-active, .modal-leave-active {
    transition: opacity 0.3s ease;
  }

  .modal-enter-from, .modal-leave-to {
    opacity: 0;
  }

  .image-preview-bg {
    position: fixed;
    z-index: 10000;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .image-preview-content {
    position: relative;
    max-width: 90vw;
    max-height: 90vh;
    background-color: #fff;
    padding: 5px;
    border-radius: 4px;
  }

  .preview-image {
    max-width: 100%;
    max-height: calc(90vh - 40px);
    object-fit: contain;
    display: block;
  }

  .preview-caption {
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
    text-align: center;
    padding: 8px 0 4px;
    color: #333;
    font-size: 0.9em;
  }

  .preview-close-button {
    position: absolute;
    top: 0.5em;
    right: 0.5em;
    background-color: rgba(0, 0, 0, 0.5);
    color: #fff;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background-color 0.2s;
    z-index: 10;
  }

  .preview-close-button:hover {
    background-color: rgba(0, 0, 0, 0.7);
  }

  .preview-close-button svg {
    width: 20px;
    height: 20px;
  }

  .nav-button {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    background-color: rgba(0, 0, 0, 0.5);
    color: #fff;
    border: none;
    width: 40px;
    height: 60px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    z-index: 10;
  }

  .nav-button:hover {
    background-color: rgba(0, 0, 0, 0.7);
  }

  .nav-button svg {
    width: 20px;
    height: 20px;
  }

  .prev-button {
    left: 5px;
    border-radius: 0 4px 4px 0;
  }

  .next-button {
    right: 5px;
    border-radius: 4px 0 0 4px;
  }

  body.dark .image-preview-content {
    background-color: #2a2a2a;
  }

  body.dark .preview-caption {
    color: #ccc;
  }

  body.dark .fullscreen-modal-content {
    background-color: #2a2a2a;
  }

  body.dark .close-button {
    color: #aaa;
    background-color: rgba(255, 255, 255, 0.1);
  }

  body.dark .close-button:hover {
    color: #fff;
    background-color: rgba(255, 255, 255, 0.2);
  }

  body.dark .game-title {
    color: #eee;
  }

  body.dark .smwp-label {
    color: #aaa;
  }

  body.dark .smwp-value {
    color: #aaa;
  }

  body.dark .software-label {
    color: #aaa;
  }

  body.dark .software-value {
    color: #ccc;
  }

  body.dark .section-title {
    color: #eee;
  }

  body.dark .tag-pill {
    border-color: var(--tag-border-dark);
    background-color: var(--tag-bg-dark);
    color: var(--tag-text-dark);
  }

  body.dark .section-divider {
    border-color: #444;
  }

  body.dark .source-link,
  body.dark .download-link,
  body.dark .video-link,
  body.dark .wiki-link,
  body.dark .homepage-link,
  body.dark .repo-link {
    color: #4da3ff;
  }

  body.dark .source-link.invalid,
  body.dark .invalid-label,
  body.dark .no-data,
  body.dark .no-logo {
    color: #777;
  }

  body.dark .repackaged-label {
    color: #aaa;
  }

  body.dark .file-size-label {
    color: #999;
  }

  body.dark .file-size-loading-label {
    color: #888;
  }

  body.dark .file-size-loading-info {
    color: #aaa;
  }

  body.dark .description-content {
    background-color: #3a3a3a;
    border-color: #555;
    color: #ddd;
  }

  body.dark .description-content :deep(code) {
    background-color: rgba(255, 255, 255, 0.1);
  }

  body.dark .description-content :deep(pre) {
    background-color: rgba(255, 255, 255, 0.05);
  }

  body.dark .description-content :deep(blockquote) {
    border-left-color: #666;
    background-color: #333;
  }
</style>
