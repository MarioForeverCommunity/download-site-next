import { readdirSync, statSync, writeFileSync, existsSync, mkdirSync, readFileSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { load } from 'js-yaml';
import { buildAssetImageIndex } from './asset-image-index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const publicDir = join(__dirname, '..', 'public');
const imagesDir = join(publicDir, 'data');
const listsDir = join(publicDir, 'data');
const outputDir = join(publicDir, 'data');
const outputFile = join(outputDir, 'image-index.json');

const imageExtensions = ['.webp', '.png', '.jpg', '.jpeg', '.gif', '.avif', '.svg'];

function sanitizeName(name) {
  if (!name) return '';
  let sanitized = name.replace(/[:/\\]/g, '');
  // 移除 Windows 非法目录字符，使目录名可与实际文件夹匹配（如 "Mario Forever - ?" -> "Mario Forever -"）
  sanitized = sanitized.replace(/[*?"<>|]/g, '');
  sanitized = sanitized.replace(/\.+$/g, '');
  return sanitized.trim();
}

// 目录名 / 图片名会直接拼进 URL，'#' 会被浏览器当作片段起始符导致请求 404，需转义为 %23
function escapeUrlName(name) {
  return name.replace(/#/g, '%23');
}

// 诊断输出需要与磁盘上的真实目录名比较，先把转义还原
function unescapeUrlName(name) {
  return name.replace(/%23/gi, '#');
}

function getImageFiles(dir) {
  if (!existsSync(dir)) {
    return [];
  }

  const entries = readdirSync(dir);

  return entries
    .filter(entry => {
      const fullPath = join(dir, entry);
      const stat = statSync(fullPath);
      return stat.isFile() && imageExtensions.includes(extname(entry).toLowerCase());
    })
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

function readDescriptionFiles(dir) {
  if (!existsSync(dir)) {
    return undefined;
  }

  const descriptions = [];
  const descFiles = ['description.md', 'description.txt', 'description_zh.md', 'description_zh.txt', 'description_en.md', 'description_en.txt'];
  for (const file of descFiles) {
    const filePath = join(dir, file);
    if (existsSync(filePath)) {
      descriptions.push(file);
    }
  }

  return descriptions.length > 0 ? descriptions : undefined;
}

function getSubdirectoriesWithImages(baseDir) {
  if (!existsSync(baseDir)) {
    return {};
  }

  const entries = readdirSync(baseDir);
  const result = {};

  for (const entry of entries) {
    const fullPath = join(baseDir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      const images = getImageFiles(fullPath);
      if (images.length > 0) {
        result[entry] = images;
      }
    }
  }

  return result;
}

function loadYamlList(filename) {
  const filePath = join(listsDir, filename);
  if (!existsSync(filePath)) {
    return [];
  }

  const content = readFileSync(filePath, 'utf8');
  return load(content) || [];
}

function getAuthorKey(entry) {
  const authors = entry.author;
  if (!authors) return '';
  const authorArray = Array.isArray(authors) ? authors : [authors];
  return authorArray.sort().join(',');
}

function buildGameImageMapping(list, subdirs, baseDir) {
  const nameCount = {};
  const mapping = {};

  for (const entry of list) {
    const gameName = entry.game;
    const sanitizedName = sanitizeName(gameName);
    const authorKey = getAuthorKey(entry);

    if (nameCount[sanitizedName] === undefined) {
      nameCount[sanitizedName] = [];
    }

    const occurrenceIndex = nameCount[sanitizedName].length;
    nameCount[sanitizedName].push(authorKey);

    let dirName = sanitizedName;
    if (occurrenceIndex > 0) {
      dirName = `${sanitizedName}_${occurrenceIndex + 1}`;
    }

    const images = subdirs[dirName];
    const descriptions = baseDir ? readDescriptionFiles(join(baseDir, dirName)) : undefined;

    if ((images && images.length > 0) || descriptions) {
      mapping[gameName] = mapping[gameName] || [];
      const entryInfo = {
        dirName: escapeUrlName(dirName),
        occurrenceIndex,
        authorKey,
        images: (images || []).map(escapeUrlName)
      };
      if (descriptions) {
        entryInfo.descriptions = descriptions;
      }
      mapping[gameName].push(entryInfo);
    }
  }

  return mapping;
}

function buildSoftendoImageMapping(list, subdirs, directImages) {
  const mapping = {};

  for (const entry of list) {
    const gameName = entry.game || entry.name;
    const sanitizedName = sanitizeName(gameName);

    // Check for direct image files (gameName.webp, etc.)
    const images = [];
    for (const ext of imageExtensions) {
      const expectedFile = `${sanitizedName}${ext}`;
      if (directImages.includes(expectedFile)) {
        images.push(expectedFile);
      }
    }

    if (images.length > 0) {
      mapping[gameName] = {
        dirName: '',
        images: images.map(escapeUrlName)
      };
    }
  }

  return mapping;
}

// MW 杯关卡的截图是 mwcup-levels/ 下的单张图片（无子目录）。单文件条目以
// file_name 去扩展名命名；多文件条目（file_name 为数组）以所在目录名命名。
// 索引仍按 game 名建，与 ImageUtil.findGameInfo 的查找键一致；同名作品用
// authorKey 区分，结构与 buildGameImageMapping 相同。
function mwCupImageBaseName(entry) {
  const fileName = entry.file_name;
  if (Array.isArray(fileName)) {
    const firstPath = Array.isArray(entry.path) ? entry.path[0] : entry.path;
    return String(firstPath || '').split('/').slice(-2)[0] || '';
  }
  return String(fileName || '').replace(/\.[^.]+$/, '');
}

function buildMwCupImageMapping(list, directImages) {
  const mapping = {};
  const nameCount = {};

  for (const entry of list) {
    const gameName = entry.game;
    const fileNameBase = mwCupImageBaseName(entry);
    if (!gameName || !fileNameBase) continue;

    let imageFile = null;
    for (const ext of imageExtensions) {
      const expectedFile = `${fileNameBase}${ext}`;
      if (directImages.includes(expectedFile)) {
        imageFile = expectedFile;
        break;
      }
    }
    if (!imageFile) continue;

    const authorKey = getAuthorKey(entry);
    if (nameCount[gameName] === undefined) {
      nameCount[gameName] = [];
    }
    const occurrenceIndex = nameCount[gameName].length;
    nameCount[gameName].push(authorKey);

    mapping[gameName] = mapping[gameName] || [];
    mapping[gameName].push({
      dirName: '',
      occurrenceIndex,
      authorKey,
      // 同名同作者的两关仅靠 authorKey 分不开，再用 file_name 去扩展名消歧。
      fileNameBase,
      images: [escapeUrlName(imageFile)]
    });
  }

  return mapping;
}

function generateImageIndex() {
  const mfList = loadYamlList('list-mf.yaml');
  const mwList = loadYamlList('list-mw.yaml');
  const softendoList = loadYamlList('list-softendo.yaml');
  const mwCupList = loadYamlList('list-mwcup.yaml');

  const mfGamesDir = join(imagesDir, 'mf-games');
  const mfSubdirs = getSubdirectoriesWithImages(mfGamesDir);

  const mwLevelsDir = join(imagesDir, 'mw-levels');
  const mwSubdirs = getSubdirectoriesWithImages(mwLevelsDir);

  const softendoDir = join(imagesDir, 'softendo');
  // Softendo uses direct image files, not subdirectories
  const softendoImages = getImageFiles(softendoDir);

  // MWR（Mario Worker Database）与 MW 关卡同一套约定：一个作品一个文件夹，
  // 里面放截图与 description.md。目录名同样由 sanitizeName(作品名) 推导。
  // MWR 由两个文件组成：MWDB 镜像与其它来源。图片索引只关心「作品名 + 作者」，
  // 因此按同一顺序合并即可，与页面的合并顺序保持一致。
  const mwrList = [
    ...loadYamlList('list-mwr-db.yaml'),
    ...loadYamlList('list-mwr-other.yaml'),
  ];
  const mwrLevelsDir = join(imagesDir, 'mwr-levels');
  const mwrSubdirs = getSubdirectoriesWithImages(mwrLevelsDir);

  // MW 杯关卡：mwcup-levels/ 下的单张图片，以 file_name 去扩展名命名。
  const mwCupLevelsDir = join(imagesDir, 'mwcup-levels');
  const mwCupImages = getImageFiles(mwCupLevelsDir);

  const mfMapping = buildGameImageMapping(mfList, mfSubdirs, mfGamesDir);
  const mwMapping = buildGameImageMapping(mwList, mwSubdirs, mwLevelsDir);
  const mwrMapping = buildGameImageMapping(mwrList, mwrSubdirs, mwrLevelsDir);
  const softendoMapping = buildSoftendoImageMapping(softendoList, {}, softendoImages);
  const mwCupMapping = buildMwCupImageMapping(mwCupList, mwCupImages);

  const index = {
    'mf-games': mfMapping,
    'mw-levels': mwMapping,
    'mwr-levels': mwrMapping,
    'softendo': softendoMapping,
    'mwcup-levels': mwCupMapping,
    assets: buildAssetImageIndex(join(imagesDir, 'assets'), loadYamlList('list-assets.yaml'))
  };

  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  writeFileSync(outputFile, JSON.stringify(index, null, 2));
  console.log(`Image index generated: ${outputFile}`);
  console.log(`mf-games subdirs: ${Object.keys(mfSubdirs).length}`);
  console.log(`mw-levels subdirs: ${Object.keys(mwSubdirs).length}`);
  console.log(`softendo images: ${softendoImages.length}`);
  console.log(`mf-games mapped games: ${Object.keys(mfMapping).length}`);
  console.log(`mw-levels mapped games: ${Object.keys(mwMapping).length}`);
  console.log(`mwr-levels subdirs: ${Object.keys(mwrSubdirs).length}`);
  console.log(`mwr-levels mapped games: ${Object.keys(mwrMapping).length}`);
  console.log(`softendo mapped games: ${Object.keys(softendoMapping).length}`);
  console.log(`mwcup-levels images: ${mwCupImages.length}`);
  console.log(`mwcup-levels mapped games: ${Object.keys(mwCupMapping).length}`);

  const mfUsedDirs = new Set();
  for (const infoArray of Object.values(mfMapping)) {
    for (const info of infoArray) {
      mfUsedDirs.add(unescapeUrlName(info.dirName));
    }
  }
  const mfUnusedDirs = Object.keys(mfSubdirs).filter(d => !mfUsedDirs.has(d));
  if (mfUnusedDirs.length > 0) {
    console.log(`\nmf-games unmapped folders (${mfUnusedDirs.length}):`);
    mfUnusedDirs.forEach(d => console.log(`  - ${d}`));
  }

  const mwUsedDirs = new Set();
  for (const infoArray of Object.values(mwMapping)) {
    for (const info of infoArray) {
      mwUsedDirs.add(unescapeUrlName(info.dirName));
    }
  }
  const mwUnusedDirs = Object.keys(mwSubdirs).filter(d => !mwUsedDirs.has(d));
  if (mwUnusedDirs.length > 0) {
    console.log(`\nmw-levels unmapped folders (${mwUnusedDirs.length}):`);
    mwUnusedDirs.forEach(d => console.log(`  - ${d}`));
  }

  const mwrUsedDirs = new Set();
  for (const infoArray of Object.values(mwrMapping)) {
    for (const info of infoArray) {
      mwrUsedDirs.add(unescapeUrlName(info.dirName));
    }
  }
  const mwrUnusedDirs = Object.keys(mwrSubdirs).filter(d => !mwrUsedDirs.has(d));
  if (mwrUnusedDirs.length > 0) {
    console.log(`\nmwr-levels unmapped folders (${mwrUnusedDirs.length}):`);
    mwrUnusedDirs.forEach(d => console.log(`  - ${d}`));
  }

  const softendoUsedImages = new Set();
  for (const info of Object.values(softendoMapping)) {
    for (const img of info.images) {
      softendoUsedImages.add(unescapeUrlName(img));
    }
  }
  const softendoUnusedImages = softendoImages.filter(img => !softendoUsedImages.has(img));
  if (softendoUnusedImages.length > 0) {
    console.log(`\nsoftendo unmapped images (${softendoUnusedImages.length}):`);
    softendoUnusedImages.forEach(img => console.log(`  - ${img}`));
  }

  const mwCupUsedImages = new Set();
  for (const info of Object.values(mwCupMapping)) {
    for (const item of info) {
      for (const img of item.images) {
        mwCupUsedImages.add(unescapeUrlName(img));
      }
    }
  }
  const mwCupUnusedImages = mwCupImages.filter(img => !mwCupUsedImages.has(img));
  if (mwCupUnusedImages.length > 0) {
    console.log(`\nmwcup-levels unmapped images (${mwCupUnusedImages.length}):`);
    mwCupUnusedImages.forEach(img => console.log(`  - ${img}`));
  }
}

generateImageIndex();
