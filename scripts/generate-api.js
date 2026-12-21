// generate-api.js
//
// 为 download.marioforever.net 生成静态 JSON API。
// 读取可配置数据目录中的 YAML、image-index.json 与各作品资源目录，
// 预聚合成可直接 fetch 的静态 JSON（参数 / 资源站链接 / 图片 / description）。
// 输出目录由调用方指定。URL 构建逻辑与 src/util 下的 GameUtil.js / SoftendoUtil.js / AssetUtil.js 保持一致。
//
// 运行：bun scripts/generate-api.js

import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { load, YAML11_SCHEMA } from 'js-yaml';
import { encodeResourceUrl } from '../src/util/ResourceUrl.js';
import { detectPlatform, getMfEngine, getMfSoftware, isMobilePlatform, normalizeMfLanguages } from '../src/util/Misc.js';
import { getAssetFileUrl } from '../src/util/AssetUtil.js';
import { buildSmwpCatalog, getSmwpDownloadLinks, normalizeSmwpVersions } from '../src/util/SmwpCatalog.js';
import { buildAssetImageIndex } from './asset-image-index.js';
import { DEMO_TAG, looksLikeDemoMf } from '../src/util/MfTagRules.js';
import {
  buildMfFileUrl,
  buildMwLevelFileUrl,
  buildMwLevelFileUrlEn,
  buildMwrLevelFileUrl,
  buildOriginalMfDownloadUrl,
  buildSoftendoInstallerUrl,
  buildSoftendoPortableUrl,
  isKliktopiaRepackage,
  softendoPortableItems,
} from '../src/util/DownloadRules.js';
import {
  IMAGE_EXTENSIONS,
  findGameInfo,
  resolveAssetImages,
  resolveImageMetadata,
  sanitizeName,
} from '../src/util/CatalogImageRules.js';
import { projectRoot, resolveDataDir } from './data-paths.js';

const defaultCacheDir = join(projectRoot, 'node_modules', '.cache', 'mfdownload-data');

let dataDir = '';
let apiDir = '';
let imageIndexPath = null;
let siteOrigin = 'https://download.marioforever.net';

// ---------------------------------------------------------------------------
// 基础工具
// ---------------------------------------------------------------------------

function loadYaml(filename) {
  const filePath = join(dataDir, filename);
  if (!existsSync(filePath)) return [];
  // 使用 YAML11_SCHEMA 以正确解析 !!timestamp 日期为 Date
  return load(readFileSync(filePath, 'utf8'), { schema: YAML11_SCHEMA }) || [];
}

function loadJson(filename) {
  const filePath = filename === 'image-index.json' && imageIndexPath
    ? imageIndexPath
    : join(dataDir, filename);
  if (!existsSync(filePath)) return null;
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

function toArray(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function normDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().split('T')[0];
}

// ---------------------------------------------------------------------------
// 图片解析（基于 image-index.json）
// ---------------------------------------------------------------------------

function imagePath(category, dirName, img) {
  const parts = [category, dirName, img].filter(Boolean);
  const path = parts.map(part => encodeURIComponent(part.replace(/%23/gi, '#'))).join('/');
  return `${siteOrigin}/data/${path}`;
}

function resolveImages(imageIndex, category, entry) {
  const metadata = resolveImageMetadata(imageIndex, category, entry);
  const { dir: dirName, images, title, cover, versionTitle, logo, showcase } = metadata;
  const full = images.map(img => imagePath(category, dirName, img));

  return {
    dir: dirName,
    all: full,
    title: title ? imagePath(category, dirName, title) : null,
    cover: cover ? imagePath(category, dirName, cover) : null,
    versionTitle: versionTitle ? imagePath(category, dirName, versionTitle) : null,
    logo: logo ? imagePath(category, dirName, logo) : null,
    showcase: showcase.map(img => imagePath(category, dirName, img))
  };
}

// ---------------------------------------------------------------------------
// description 读取（复用 DescriptionUtil 的定位逻辑：description.md / _zh / _en）
// ---------------------------------------------------------------------------

function readDescriptionFiles(category, dirName) {
  if (!dirName) return { default: null, zh: null, en: null, files: [] };
  // image-index.json 里的目录名已做 URL 转义（# -> %23），读取磁盘文件时还原
  const baseDir = join(dataDir, category, dirName.replace(/%23/gi, '#'));
  // MWR descriptions are plain text (.txt); the other catalogs use Markdown.
  const ext = category === 'mwr-levels' ? 'txt' : 'md';
  const names = [`description.${ext}`, `description_zh.${ext}`, `description_en.${ext}`];
  const result = { default: null, zh: null, en: null, files: [] };
  for (const name of names) {
    const filePath = join(baseDir, name);
    if (existsSync(filePath)) {
      result.files.push(imagePath(category, dirName, name));
      const content = readFileSync(filePath, 'utf8');
      if (name === `description.${ext}`) result.default = content;
      else if (name === `description_zh.${ext}`) result.zh = content;
      else if (name === `description_en.${ext}`) result.en = content;
    }
  }
  return result;
}

function mfResourceLinks(fileName, ver, entry, isDataFile = false, verKey = '') {
  const explicit = isDataFile ? ver.data_file_url : ver.file_url;
  if (explicit) {
    const url = encodeResourceUrl(explicit, true);
    return { zh: url, en: url };
  }
  return {
    zh: encodeResourceUrl(buildMfFileUrl(fileName, ver, entry, 'zh', isDataFile, verKey)),
    en: encodeResourceUrl(buildMfFileUrl(fileName, ver, entry, 'en', isDataFile, verKey))
  };
}

// ---------------------------------------------------------------------------
// MF 作品
// ---------------------------------------------------------------------------

function buildMf() {
  const list = loadYaml('list-mf.yaml');
  const imageIndex = loadJson('image-index.json');

  return list.map(entry => {
    const out = { category: 'mf' };
    out.name = entry.game || '';
    out.nameAlt = entry.game_alt || null;
    out.aliases = toArray(entry.alias);
    out.author = entry.author == null ? [] : toArray(entry.author);
    out.authorAlt = entry.author_alt == null ? null : toArray(entry.author_alt);
    out.type = entry.type || '';
    out.software = getMfSoftware(entry);
    out.engine = getMfEngine(entry);
    out.tags = toArray(entry.tag);
    // 游戏语种（短 locale，如 en / fr / zh）；缺少字段时按英语处理，
    // 显式只写非英语语言时不会补入英语。
    out.language = normalizeMfLanguages(entry.language);
    out.wiki = { zh: entry.wiki_zh_url || null, en: entry.wiki_en_url || null };
    out.homepage = {
      zh: entry.homepage_zh || null,
      en: entry.homepage_en || null,
      repo: entry.repo || null
    };
    // MF 使用 description_zh / description_en 双语字段
    out.inlineDescription = {
      zh: entry.description_zh || null,
      en: entry.description_en || null
    };

    // first_author：与前端 useMfList 一致（同时写入 entry.first_author 供 URL 构建使用）
    let firstAuthor;
    if (entry.type === 'international' && entry.author_alias) {
      firstAuthor = entry.author_alias;
    } else if (typeof entry.author === 'object') {
      firstAuthor = toArray(entry.author)[0];
    } else {
      firstAuthor = entry.author;
    }
    entry.first_author = firstAuthor;
    out.firstAuthor = firstAuthor ?? null;

    // 归一化版本数组
    let versions;
    if (typeof entry.ver === 'object' && entry.ver !== null && !Array.isArray(entry.ver)) {
      versions = [entry.ver];
    } else if (Array.isArray(entry.ver)) {
      versions = entry.ver;
    } else {
      versions = [{
        [entry.ver || '']: {
          code: entry.code,
          code_alt: entry.code_alt,
          date: entry.date,
          download_url: entry.download_url,
          download_url_alt: entry.download_url_alt,
          file_name: entry.file_name,
          file_url: entry.file_url,
          source_url: entry.source_url,
          source_url_alt: entry.source_url_alt,
          ver_alt: entry.ver_alt,
          data_download_url: entry.data_download_url,
          data_file_name: entry.data_file_name,
          data_file_url: entry.data_file_url,
          repacker: entry.repacker,
          current: entry.current
        }
      }];
    }

    // 自动 Demo 标签写入静态 API；已有同名标签时不再重复添加。
    if (looksLikeDemoMf(entry, versions)
      && !out.tags.some(tag => String(tag).toLowerCase() === DEMO_TAG.toLowerCase())) {
      out.tags = [...out.tags, DEMO_TAG];
    }

    // 解析版本元数据（用于 current 判定与旧版本归档）
    const verMeta = versions.map(verRaw => {
      const verKey = Object.keys(verRaw)[0];
      const ver = verRaw[verKey] || {};
      const rawTime = ver.date ? new Date(ver.date).getTime() : -Infinity;
      return {
        verKey,
        ver,
        dateTime: Number.isNaN(rawTime) ? -Infinity : rawTime,
        // 显式 current 标记：未指定为 null
        current: ver.current === undefined ? null : !!ver.current
      };
    });

    // 解析当前（最新）版本集合：
    // - 有显式 current: true 时，取所有标记为 current 的版本（支持多 current）
    // - 无显式 current: true 时，回退为日期最新的版本（多个并列取第一个）；
    //   但若该最新日期版本已显式 current: false，则不再自动标记（次新版本也不视为 current）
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

    // 国际作品（非手机游戏）旧版本归档处理：
    // 以解析后的 current === false 为判断标准，标记旧版本为归档（重打包版本与手机游戏平台除外）。
    // 注意：仅记录归档标记，不改动 file_name 字段本身，URL 构建时再前缀 old-versions/
    const archivedKeys = new Map(); // verKey -> { file_name, data_file_name }
    if (entry.type === 'international') {
      for (const m of verMeta) {
        const isCurrent = currentKeys.has(m.verKey);
        const isMobile = isMobilePlatform(m.verKey, m.ver.file_name, m.ver.platform);
        const decide = (field) => {
          const f = m.ver[field];
          if (!f || m.ver.repacker) return false;
          if (f.startsWith('old-versions/')) return false;
          if (isMobile) return false;
          return !isCurrent;
        };
        archivedKeys.set(m.verKey, {
          file_name: decide('file_name'),
          data_file_name: decide('data_file_name')
        });
      }
    }

    const verList = versions.map(verRaw => {
      const verKey = Object.keys(verRaw)[0];
      const ver = verRaw[verKey] || {};
      const srcInvalid = typeof ver.source_url === 'string' && ver.source_url[0] === '~';
      const srcUrl = srcInvalid ? ver.source_url.substring(1) : ver.source_url;
      const srcInvalidAlt = typeof ver.source_url_alt === 'string' && ver.source_url_alt[0] === '~';
      const srcUrlAlt = srcInvalidAlt ? ver.source_url_alt.substring(1) : ver.source_url_alt;
      const dlInvalid = typeof ver.download_url === 'string' && ver.download_url[0] === '~';
      const dlUrl = dlInvalid ? ver.download_url.substring(1) : ver.download_url;
      const dlInvalidAlt = typeof ver.download_url_alt === 'string' && ver.download_url_alt[0] === '~';
      const dlUrlAlt = dlInvalidAlt ? ver.download_url_alt.substring(1) : ver.download_url_alt;
      const dataDlInvalid = typeof ver.data_download_url === 'string' && ver.data_download_url[0] === '~';
      const dataDlUrl = dataDlInvalid ? ver.data_download_url.substring(1) : ver.data_download_url;

      const arch = archivedKeys.get(verKey) || { file_name: false, data_file_name: false };
      // 归档版本的链接文件名前缀 old-versions/（仅用于构建 URL，fileName 字段保留原始文件名）
      const resFileName = arch.file_name && ver.file_name ? 'old-versions/' + ver.file_name : ver.file_name;
      const dataFileName = arch.data_file_name && ver.data_file_name ? 'old-versions/' + ver.data_file_name : ver.data_file_name;

      return {
        version: verKey,
        versionAlt: ver.ver_alt || null,
        date: normDate(ver.date),
        // current 已在解析阶段确定（currentKeys）
        current: currentKeys.has(verKey),
        software: getMfSoftware(entry, ver),
        engine: getMfEngine(entry, ver),
        platform: detectPlatform(verKey, ver.file_name, ver.platform),
        source: {
          url: srcUrl || null,
          urlAlt: srcUrlAlt || null,
          invalid: !!srcInvalid,
          invalidAlt: !!srcInvalidAlt
        },
        download: {
          url: dlUrl || null,
          urlAlt: dlUrlAlt || null,
          code: ver.code || null,
          codeAlt: ver.code_alt || null,
          invalid: !!dlInvalid,
          invalidAlt: !!dlInvalidAlt
        },
        dataDownload: {
          url: dataDlUrl || null,
          code: ver.data_code || null,
          invalid: !!dataDlInvalid
        },
        resource: {
          fileName: ver.file_name || null,
          ...mfResourceLinks(resFileName, ver, entry, false, verKey)
        },
        dataResource: {
          fileName: ver.data_file_name || null,
          ...mfResourceLinks(dataFileName, ver, entry, true, verKey)
        },
        repacker: ver.repacker || null
      };
    });

    // current 已在解析阶段确定（currentKeys），此处生成 current 版本列表
    const currentList = verList.filter(v => v.current);

    out.versions = verList;
    // 所有 current 版本的版本名（轻量数组，避免与 versions 中的完整对象重复）
    out.currentVersion = currentList.map(v => v.version).filter(Boolean);
    out.currentVersionAlt = entry.ver_alt || null;

    out.images = resolveImages(imageIndex, 'mf-games', {
      ...entry,
      // 封面按「当前展示版本」选图，与前端 getGameImagePath 的 currentVerStr 一致
      currentVerStr: currentList[0]?.version || Object.keys(versions[0] || {})[0] || ''
    });
    out.description = readDescriptionFiles('mf-games', out.images.dir);
    return out;
  });
}

function buildMw() {
  const list = loadYaml('list-mw.yaml');
  const smwpCatalog = buildSmwpCatalog(loadYaml('smwp-versions.yaml'));
  const imageIndex = loadJson('image-index.json');

  return list.map(entry => {
    const out = { category: 'mw' };
    out.name = entry.game || '';
    out.aliases = toArray(entry.alias);
    out.author = entry.author == null ? [] : toArray(entry.author);
    out.authorAlt = entry.author_alt == null ? null : toArray(entry.author_alt);
    const smwpVersions = normalizeSmwpVersions(entry.smwp_ver);
    out.smwpVer = smwpVersions[0] || null;
    out.smwpVersions = smwpVersions;
    // 关卡文件类型（mfl / smwl / mfs / smws / smwp），来自 YAML 的 Type 字段。
    out.levelTypes = entry.Type == null ? [] : toArray(entry.Type);
    out.date = normDate(entry.date);
    out.hasBgm = !!entry.has_bgm;
    out.hasBundledSmwp = !!entry.has_bundled_smwp;
    out.inlineDescription = entry.description || null;
    out.wiki = entry.wiki_zh_url || null;
    out.homepage = entry.homepage || null;

    const srcInvalid = typeof entry.source_url === 'string' && entry.source_url[0] === '~';
    const srcUrl = srcInvalid ? entry.source_url.substring(1) : entry.source_url;
    const dlInvalid = typeof entry.download_url === 'string' && entry.download_url[0] === '~';
    const dlUrl = dlInvalid ? entry.download_url.substring(1) : entry.download_url;

    out.source = { url: srcUrl || null, invalid: !!srcInvalid };
    out.download = { url: dlUrl || null, code: entry.code || null, invalid: !!dlInvalid };

    // 主文件 / 数据文件（字段名与 mf.json 保持一致：resource / dataResource）
    // MW 作品在资源站也有英文路径（/mario-worker/levels/<作者>/），与前端
    // records.js 的 getMwLevelFileUrlEn 镜像。
    const buildFiles = (fileName, explicitUrl) => {
      if (explicitUrl) {
        const url = encodeResourceUrl(explicitUrl, true);
        return [{ fileName: null, zh: url, en: url }];
      }
      if (!fileName) return [];
      const names = Array.isArray(fileName) ? fileName : [fileName];
      const result = [];
      for (const fn of names) {
        if (fn == null) continue;
        result.push({
          fileName: fn,
          zh: encodeResourceUrl(buildMwLevelFileUrl(entry, fn)),
          en: encodeResourceUrl(buildMwLevelFileUrlEn(entry, fn))
        });
      }
      return result;
    };
    out.resource = buildFiles(entry.file_name, entry.file_url);
    out.dataResource = buildFiles(entry.data_file_name, entry.data_file_url);

    // 数据包外链（网盘等）：MW 的数据包既可能托管在资源站（data_file_name /
    // data_file_url，见 dataResource），也可能只是一个外部网盘链接
    // （data_download_url + data_code 提取码）。两者独立，可同时存在。
    // 镜像 src/util/useMwList.js 的 currentVer.data_download_url / data_code。
    const dataDlInvalid = typeof entry.data_download_url === 'string' && entry.data_download_url[0] === '~';
    const dataDlUrl = dataDlInvalid ? entry.data_download_url.substring(1) : entry.data_download_url;
    out.dataDownload = {
      url: dataDlUrl || null,
      code: entry.data_code || null,
      invalid: !!dataDlInvalid
    };

    // SMWP 与数据包链接
    if (smwpVersions.length && !entry.has_bundled_smwp) {
      const links = getSmwpDownloadLinks(smwpVersions, smwpCatalog);
      out.smwp = { zh: links.smwp_url || null };
      out.smwpData = { zh: links.smwp_data_url || null };
      out.smwpDownloads = links.smwpRuntimes.map(runtime => ({
        version: runtime.version,
        downloadVersion: runtime.downloadVersion || null,
        url: runtime.url,
        dataUrl: runtime.dataUrl || null
      }));
    } else {
      out.smwp = null;
      out.smwpData = null;
      out.smwpDownloads = [];
    }

    out.images = resolveImages(imageIndex, 'mw-levels', entry);
    out.description = readDescriptionFiles('mw-levels', out.images.dir);
    return out;
  });
}

// ---------------------------------------------------------------------------
// MWR levels（Mario Worker Database 镜像，字段镜像 src/util/next/records.js
// buildMwrRecords）。下载链接指向源站 download.php（对方的下载计数入口），
// 若该包实际只含网盘外链则 download_url 已是网盘地址。
// ---------------------------------------------------------------------------

function buildMwr() {
  // 两个 YAML 合并为一个 mwr 端点：MWDB 镜像（有 id）与其它来源（无 id）。
  const list = [...loadYaml('list-mwr-db.yaml'), ...loadYaml('list-mwr-other.yaml')];
  const imageIndex = loadJson('image-index.json');

  return list.map(entry => {
    const out = { category: 'mwr' };
    out.id = entry.id == null ? null : entry.id;
    out.name = entry.game || '';
    out.author = entry.author || null;
    // 英文作者名（可选），与 MF / MW / Assets 端点的 authorAlt 同名同形。
    out.authorAlt = entry.author_alt == null ? null : toArray(entry.author_alt);
    out.date = normDate(entry.date);
    out.tags = toArray(entry.tags);
    out.type = entry.type || null;
    out.mwrVer = entry.mwr_ver || null;
    out.hasBgm = !!entry.has_bgm;
    out.hasBundledMwr = !!entry.has_bundled_mwr;
    out.source = { url: entry.source_url || null, invalid: false };

    // 下载地址可能是源站 download.php（保留了对方的下载计数），也可能是
    // 该包实际只含一个网盘链接时的那条外链。托管方由前端 config.js 按 URL 判定，
    // 与其它目录一致；文件大小留给客户端按需查询（社区资源站提供 OpenList API）。
    const dlInvalid = typeof entry.download_url === 'string' && entry.download_url[0] === '~';
    const dlUrl = dlInvalid ? entry.download_url.substring(1) : entry.download_url;
    const mwrFileNames = (Array.isArray(entry.file_name) ? entry.file_name : (entry.file_name ? [entry.file_name] : []))
      .filter(Boolean)
      .map(name => String(name).split('/').pop());

    const resource = mwrFileNames.length
      ? mwrFileNames.map(fileName => ({
        fileName,
        url: buildMwrLevelFileUrl(entry.author, fileName)
      }))
      : [];

    out.download = {
      url: dlUrl || null,
      // 与 MW 端点一致：file_name 可能是多个文件（分卷等）
      fileName: entry.file_name || null,
      fileNames: mwrFileNames,
      // 网盘提取码（与前端 download.code 一致），无则 null
      code: entry.code || null,
      invalid: !!dlInvalid
    };
    out.resource = resource;

    // 截图与简介走与 MW 关卡相同的「作品名文件夹」约定（data/mwr-levels/<game>/）
    out.images = resolveImages(imageIndex, 'mwr-levels', entry);
    out.description = readDescriptionFiles('mwr-levels', out.images.dir);

    return out;
  });
}

// ---------------------------------------------------------------------------
// Assets
// ---------------------------------------------------------------------------

function buildAssets() {
  const list = loadYaml('list-assets.yaml');
  const imageDirectories = buildAssetImageIndex(join(dataDir, 'assets'), list);
  const imageFiles = existsSync(join(dataDir, 'assets'))
    ? readdirSync(join(dataDir, 'assets')).filter(f => IMAGE_EXTENSIONS.includes(extOf(f)))
    : [];

  return list.map(entry => {
    const out = { category: 'assets' };
    out.name = entry.name || '';
    out.nameAlt = entry.name_alt || null;
    out.aliases = toArray(entry.alias);
    out.author = entry.author == null ? [] : toArray(entry.author);
    out.authorAlt = entry.author_alt == null ? null : toArray(entry.author_alt);
    out.type = entry.type || '';
    out.path = entry.path || '';
    out.pathAlt = entry.path_alt || null;
    out.inlineDescription = entry.description || null;
    out.inlineDescriptionAlt = entry.description_alt || null;
    out.repo = entry.repo || null;

    const buildVer = (variantKey, v) => {
      // 变体继承：条目级的 download_url / code / source_url 会被每个变体继承
      // （镜像 src/util/useAssetsList.js normalizeAssetEntry）。变体自己写了同名字段时
      // 以变体为准，未写则回退到条目级，避免多版本资源在 API 中丢失网盘与发布链接。
      const pick = (field) => (v?.[field] !== undefined ? v[field] : entry[field]);
      const date = normDate(v?.date);
      const rawDl = pick('download_url');
      const rawDlAlt = pick('download_url_alt');
      const rawSrc = pick('source_url');
      const rawSrcAlt = pick('source_url_alt');
      const rawCode = pick('code');
      const rawCodeAlt = pick('code_alt');
      const dlInvalid = typeof rawDl === 'string' && rawDl[0] === '~';
      const dlUrl = dlInvalid ? rawDl.substring(1) : rawDl;
      const dlInvalidAlt = typeof rawDlAlt === 'string' && rawDlAlt[0] === '~';
      const dlUrlAlt = dlInvalidAlt ? rawDlAlt.substring(1) : rawDlAlt;
      const srcInvalid = typeof rawSrc === 'string' && rawSrc[0] === '~';
      const srcUrl = srcInvalid ? rawSrc.substring(1) : rawSrc;
      const srcInvalidAlt = typeof rawSrcAlt === 'string' && rawSrcAlt[0] === '~';
      const srcUrlAlt = srcInvalidAlt ? rawSrcAlt.substring(1) : rawSrcAlt;
      // 仅 file_name 为资源站下载文件；image 为配图，不作为下载文件
      const rawFileName = v?.file_name;
      const fileNames = Array.isArray(rawFileName) ? rawFileName.filter(f => f != null) : (rawFileName ? [rawFileName] : []);
      // 结构参考 mf.json 的 resource：每项含 fileName 与 zh/en 链接
      const resource = fileNames.map(fn => {
        return {
          fileName: fn,
          zh: getAssetFileUrl(entry.type, fn, entry.path, 'zh', entry.path_alt),
          en: getAssetFileUrl(entry.type, fn, entry.path, 'en', entry.path_alt)
        };
      }).filter(item => entry.type !== 'editor' || item.zh || item.en);
      return {
        variant: variantKey || null,
        variantAlt: v?.variant_alt || null,
        version: v?.ver || null,
        date,
        source: {
          url: srcUrl || null,
          urlAlt: srcUrlAlt || null,
          invalid: !!srcInvalid,
          invalidAlt: !!srcInvalidAlt
        },
        download: {
          url: dlUrl || null,
          urlAlt: dlUrlAlt || null,
          code: rawCode || null,
          codeAlt: rawCodeAlt || null,
          invalid: !!dlInvalid,
          invalidAlt: !!dlInvalidAlt
        },
        resource
      };
    };

    let variants;
    if (entry.variants) {
      variants = entry.variants.map(v => buildVer(Object.keys(v)[0], v[Object.keys(v)[0]]));
      out.currentVariant = variants[0]?.variant || null;
    } else {
      variants = [buildVer(null, { ...entry, ver: entry.ver })];
      out.currentVariant = null;
    }
    out.variants = variants;
    out.currentVersion = variants[0]?.version || null;

    // 图片：entry.image 或 name 匹配 data/assets 下的文件
    const imgName = entry.image || null;
    if (imgName) {
      const images = resolveAssetImages(imgName, imageDirectories)
        .map(path => `${siteOrigin}${path}`);
      out.image = images[0] || null;
      if (imgName.endsWith('/')) out.images = images;
    } else {
      const baseName = sanitizeName(entry.name);
      const match = imageFiles.find(f => sanitizeName(f) === baseName);
      out.image = match ? imagePath('assets', '', match) : null;
    }
    return out;
  });
}

function extOf(filename) {
  const i = filename.lastIndexOf('.');
  return i === -1 ? '' : filename.slice(i).toLowerCase();
}

function portableUrlFor(type, kind, fileName, lan, nsmf, verKey, gameName) {
  const raw = buildSoftendoPortableUrl(type, kind, fileName, lan, nsmf, verKey, gameName);
  return raw ? encodeResourceUrl(raw) : null;
}

function installerUrl(type, fileName, lan, nsmf, gameName) {
  const raw = buildSoftendoInstallerUrl(type, fileName, lan, nsmf, gameName);
  return raw ? encodeResourceUrl(raw) : null;
}

/**
 * 根据 type 和所有版本的 portable 判断默认的 software 值
 * 镜像 src/util/SoftendoUtil.js getSoftwareDefault：
 * - 仅对 mff / flash 分类生效
 * - 所有版本中同时存在 exe 和 zip（允许分布在不同版本）时，flash 返回 ["flash", "mmf"]
 * - mff 分类一律不再添加 mmf software，返回 "flash"
 * - 否则返回 "flash"
 */
function softendoSoftwareDefault(type, entry) {
  if (type !== 'mff' && type !== 'flash') {
    return null;
  }

  // 收集所有 portable 数据
  const portables = [];

  if (entry.portable) {
    portables.push(entry.portable);
  }

  if (entry.ver && Array.isArray(entry.ver)) {
    for (const verRaw of entry.ver) {
      const verObj = verRaw[Object.keys(verRaw)[0]];
      if (verObj.portable) {
        portables.push(verObj.portable);
      }
    }
  }

  // 检查所有版本中是否存在 exe 和 zip（允许分布在不同版本）
  let hasAnyExe = false;
  let hasAnyZip = false;

  for (const portable of portables) {
    if (portable && typeof portable === 'object') {
      if (portable.exe && (typeof portable.exe === 'string' || (Array.isArray(portable.exe) && portable.exe.length > 0))) {
        hasAnyExe = true;
      }
      if (portable.zip && (typeof portable.zip === 'string' || (Array.isArray(portable.zip) && portable.zip.length > 0))) {
        hasAnyZip = true;
      }
    }
  }

  if (hasAnyExe || hasAnyZip) {
    // mff 分类一律不再添加 mmf software，仅 flash 分类保留 mmf
    if (type === 'mff') {
      return 'flash';
    }
    return ['flash', 'mmf'];
  }

  return 'flash';
}

/**
 * 归一化 software 字段，镜像 src/util/SoftendoUtil.js normalizeSoftendoList：
 * - 优先使用显式指定的 software（支持字符串或数组）
 * - 否则对 mff / flash 分类按 portable 自动匹配默认值
 */
function softendoSoftware(type, entry) {
  if (entry.software) {
    return entry.software;
  }
  if (type === 'mff' || type === 'flash') {
    return softendoSoftwareDefault(type, entry);
  }
  return '';
}

function buildSoftendo() {
  const list = loadYaml('list-softendo.yaml');
  const imageIndex = loadJson('image-index.json');

  return list.map(entry => {
    const out = { category: 'softendo' };
    out.name = entry.game || entry.name || '';
    out.aliases = toArray(entry.alias);
    out.type = entry.type || '';
    out.software = softendoSoftware(entry.type, entry);
    out.genre = toArray(entry.genre);
    // 游戏语种（en / pl …），对应站点列表页的语言筛选与国旗标识
    out.language = toArray(entry.language);
    out.initialYear = entry.initial_year || null;
    out.isNsmf = !!entry.nsmf;

    // 归一化版本数组（镜像 normalizeSoftendoList）
    // installer / portable / selfextract 均对齐其他文件的结构：
    // 数组形式，每项含 fileName 与 zh/en 链接
    const buildVer = (verKey, v) => {
      const installerFile = v?.installer;
      const installer = installerFile
        ? [{
          fileName: installerFile,
          zh: installerUrl(entry.type, installerFile, 'zh', out.isNsmf, out.name),
          en: installerUrl(entry.type, installerFile, 'en', out.isNsmf, out.name)
        }]
        : [];

      const buildPortable = (field) => softendoPortableItems(entry.type, field, out.isNsmf, verKey, out.name).map(item => ({
        fileName: item.fileName,
        // kind 表示文件形态：portable / exe / swf / zip 等
        kind: item.kind,
        zh: portableUrlFor(entry.type, item.kind, item.fileName, 'zh', out.isNsmf, verKey, out.name),
        en: portableUrlFor(entry.type, item.kind, item.fileName, 'en', out.isNsmf, verKey, out.name)
      }));

      return {
        version: verKey,
        year: v?.year || null,
        installer,
        portable: buildPortable(v?.portable),
        selfextract: buildPortable(v?.selfextract)
      };
    };

    if (entry.ver && Array.isArray(entry.ver)) {
      out.versions = entry.ver.map(verRaw => buildVer(Object.keys(verRaw)[0], verRaw[Object.keys(verRaw)[0]]));
      out.currentVersion = out.versions[0]?.version || null;
    } else {
      const year = entry.year || '';
      const v = { ...entry };
      out.versions = [buildVer(String(year), v)];
      out.currentVersion = null;
    }

    // 年份范围
    // 镜像 src/util/SoftendoUtil.js getSoftendoYearRange：跳过 Kliktopia 重打包版本，
    // 那是社区重新打包的产物，其年份不代表游戏本身的发布年份；
    // 计入会让这些游戏的年份区间被拉长（如 2008 - 2021）。
    const years = [];
    if (entry.ver && Array.isArray(entry.ver)) {
      // 多版本：取每个版本的 year
      for (const verRaw of entry.ver) {
        const verKey = Object.keys(verRaw)[0];
        if (isKliktopiaRepackage(verKey)) continue;
        const verObj = verRaw[verKey];
        if (verObj?.year) years.push(verObj.year);
      }
    } else if (entry.year) {
      // 单版本：取 entry.year
      years.push(entry.year);
    }
    const sortedYears = [...new Set(years)].sort((a, b) => a - b);
    out.years = sortedYears;

    // initialYear：显式指定则用之，否则取所有版本中最旧的年份
    if (out.initialYear == null && sortedYears.length > 0) {
      out.initialYear = sortedYears[0];
    }

    // softendo 每条仅一张图（文件名与游戏名相同，为标题界面或 logo，无 showcase），
    // 采用与 assets 相同的单图格式：image 字段
    const softendoInfo = findGameInfo(imageIndex, 'softendo', entry);
    const softendoImages = softendoInfo?.images || [];
    const softendoDir = softendoInfo?.dirName || '';
    out.image = softendoImages.length > 0
      ? imagePath('softendo', softendoDir, softendoImages[0])
      : null;
    return out;
  });
}

/**
 * 将星级字符串转换为 1~10 的数字评分
 * ★ 记 2 分，☆（半星）记 1 分
 * @param {string} rating - 如 "★★★★☆"
 * @returns {number|null} 1~10 的分数
 */
function ratingToScore(rating) {
  if (!rating || typeof rating !== 'string') return null;
  let score = 0;
  for (const ch of rating) {
    if (ch === '★') score += 2;
    else if (ch === '☆') score += 1;
  }
  return score > 0 ? score : null;
}

function buildOriginalMf() {
  const list = loadYaml('list-original-mf.yaml');

  return list.map(entry => {
    const isNsmf = entry.nsmf === true;
    const hasToolbar = entry.toolbar === true;

    const linksFor = (kind, fileName) => {
      if (!fileName) return null;
      const result = {};
      for (const lan of ['zh', 'en']) {
        const raw = buildOriginalMfDownloadUrl({
          [kind]: fileName,
          nsmf: isNsmf,
        }, kind, lan);
        result[lan] = encodeResourceUrl(raw);
      }
      return result;
    };

    return {
      version: entry.ver || '',
      date: normDate(entry.date),
      rating: entry.rating || null,
      // 数字评分：★=2，☆=1，满分 10
      ratingScore: ratingToScore(entry.rating),
      installer: {
        fileName: entry.installer || null,
        // 安装程序是否捆绑 Mario Forever Toolbar（广告插件）
        toolbar: hasToolbar,
        // 是否使用 NSMF（New Super Mario Forever）链接格式
        nsmf: isNsmf,
        ...(linksFor('installer', entry.installer) || { zh: null, en: null })
      },
      portable: {
        fileName: entry.portable || null,
        ...(linksFor('portable', entry.portable) || { zh: null, en: null })
      }
    };
  });
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------

export function generateApi(options = {}) {
  dataDir = resolveDataDir({ dataDir: options.dataDir });
  apiDir = resolve(options.apiDir || join(defaultCacheDir, 'api'));
  imageIndexPath = resolve(options.imageIndexPath || join(defaultCacheDir, 'image-index.json'));
  if (!existsSync(imageIndexPath)) {
    throw new Error(
      `缺少图片索引：${imageIndexPath}。请先运行 bun scripts/generate-image-index.js，` +
      '或通过 --image-index 指定已有索引。'
    );
  }
  siteOrigin = String(
    options.siteOrigin || process.env.MFD_SITE_ORIGIN || 'https://download.marioforever.net'
  ).replace(/\/+$/, '');

  if (!existsSync(apiDir)) mkdirSync(apiDir, { recursive: true });

  const mf = buildMf();
  const mw = buildMw();
  const mwr = buildMwr();
  const assets = buildAssets();
  const softendo = buildSoftendo();
  const originalMf = buildOriginalMf();

  const generatedAt = new Date().toISOString();
  const files = {
    'mf.json': mf,
    'mw.json': mw,
    'mwr.json': mwr,
    'assets.json': assets,
    'softendo.json': softendo,
    'original-mf.json': originalMf
  };

  for (const [file, data] of Object.entries(files)) {
    writeFileSync(join(apiDir, file), JSON.stringify(data, null, 2));
  }

  // 清单文件：端点发现 + 统计
  const manifest = {
    name: 'download.marioforever.net static API',
    generatedAt,
    endpoints: Object.keys(files).map(file => ({
      id: file.replace('.json', ''),
      path: `/api/${file}`,
      file,
      count: files[file].length,
      category: file.replace('.json', '')
    })),
    notes: [
      '静态 JSON API，随站点构建生成。',
      'resource: 社区资源站(file.marioforever.net)链接。',
      '图片与 description.files 均为已编码的绝对 URL。'
    ]
  };
  writeFileSync(join(apiDir, 'index.json'), JSON.stringify(manifest, null, 2));

  console.log('Static API generated:');
  for (const [file, data] of Object.entries(files)) {
    console.log(`  /api/${file}  ${data.length} entries`);
  }
  console.log(`  /api/index.json  (manifest)`);

  return { dataDir, apiDir, imageIndexPath, siteOrigin, files, manifest };
}

const valueFlags = new Map([
  ['--data-dir', 'dataDir'],
  ['--api-dir', 'apiDir'],
  ['--image-index', 'imageIndexPath'],
  ['--site-origin', 'siteOrigin'],
]);

function parseCliOptions(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      return { help: true };
    }
    const separator = argument.indexOf('=');
    const flag = separator === -1 ? argument : argument.slice(0, separator);
    const inlineValue = separator === -1 ? undefined : argument.slice(separator + 1);
    const optionName = valueFlags.get(flag);
    if (!optionName) {
      throw new Error(`未知参数：${argument}`);
    }
    const value = inlineValue ?? argv[index += 1];
    if (!value || value.startsWith('-')) {
      throw new Error(`参数 ${flag} 缺少值`);
    }
    options[optionName] = value;
  }
  return options;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseCliOptions(process.argv.slice(2));
    if (options.help) {
      console.log(
        '用法：bun scripts/generate-api.js [--data-dir <目录>] [--image-index <文件>] ' +
        '[--api-dir <目录>] [--site-origin <URL>]'
      );
      console.log(`默认图片索引：${join(defaultCacheDir, 'image-index.json')}`);
      console.log(`默认 API 目录：${join(defaultCacheDir, 'api')}`);
    } else {
      generateApi(options);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
