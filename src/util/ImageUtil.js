import axios from 'axios';
import { resolveAssetImages } from './AssetImages.js';

let imageIndex = null;
let indexLoading = false;
let indexPromise = null;

const pathCache = new Map();
const showcaseCache = new Map();

const REGEX = {
  titleVersion: /^title_(.+)\.[^.]+$/i,
  titleImage: /^title_.+\.[^.]+$/i,
  titleSimple: /^title\.[a-z]+$/i,
  logoImage: /^logo\.[a-z]+$/i,
  showcase: /^showcase_.+\.[^.]+$/i
};

function getAuthorKey(game) {
  const authors = game.author;
  if (!authors) return '';
  const authorArray = Array.isArray(authors) ? authors : [authors];
  return [...authorArray].sort().join(',');
}

async function loadImageIndex() {
  if (imageIndex) {
    return imageIndex;
  }

  if (indexLoading && indexPromise) {
    return indexPromise;
  }

  indexLoading = true;
  indexPromise = axios.get('/data/image-index.json')
    .then(response => {
      imageIndex = response.data;
      indexLoading = false;
      return imageIndex;
    })
    .catch(() => {
      imageIndex = { 'mf-games': {}, 'mw-levels': {} };
      indexLoading = false;
      return imageIndex;
    });

  return indexPromise;
}

function parseTitleVersion(filename) {
  const match = filename.match(REGEX.titleVersion);
  return match ? match[1] : null;
}

function findTitleImageForVersion(images, currentVerStr) {
  if (!images || images.length === 0 || !currentVerStr) return null;

  const titleImages = images.filter(img => REGEX.titleImage.test(img));
  if (titleImages.length === 0) return null;

  for (const img of titleImages) {
    const titleVer = parseTitleVersion(img);
    if (titleVer && currentVerStr.includes(titleVer)) {
      return img;
    }
  }

  return null;
}

function findTitleImage(images) {
  if (!images || images.length === 0) return null;

  const titleImage = images.find(img => REGEX.titleSimple.test(img.toLowerCase()));
  return titleImage || null;
}

function findLogoImage(images) {
  if (!images || images.length === 0) return null;

  const logoImage = images.find(img => REGEX.logoImage.test(img.toLowerCase()));
  return logoImage || null;
}

function getFirstImageByAlpha(images) {
  if (!images || images.length === 0) return null;
  return images[0];
}

function getCacheKey(gameName, authorKey, category, currentVerStr) {
  return `${category}:${gameName}:${authorKey}:${currentVerStr || ''}`;
}

function getShowcaseCacheKey(gameName, authorKey, category) {
  return `${category}:${gameName}:${authorKey}`;
}

function findGameInfo(game, category) {
  const gameName = game.game;
  if (!gameName) return null;

  const gameMapping = imageIndex?.[category];
  if (!gameMapping) return null;

  const gameInfoOrArray = gameMapping[gameName];
  if (!gameInfoOrArray) return null;

  // Handle softendo's simple mapping structure (object with dirName and images)
  if (category === 'softendo' && !Array.isArray(gameInfoOrArray)) {
    return gameInfoOrArray;
  }

  if (Array.isArray(gameInfoOrArray)) {
    // MW 杯关卡的图片按 file_name 去扩展名命名：同名同作者的两关（如两轮各
    // 有一张 No Marks Level）只有它能分开。多文件条目（file_name 为数组）的
    // 图片按所在目录名命名，不参与此项消歧。其它目录的条目没有这个字段。
    const rawFileName = game.file_name;
    const fileNameBase = typeof rawFileName === 'string' && rawFileName
      ? rawFileName.replace(/\.[^.]+$/, '')
      : '';
    if (fileNameBase) {
      const byFileName = gameInfoOrArray.find(info => info.fileNameBase === fileNameBase);
      if (byFileName) return byFileName;
    }
    const authorKey = getAuthorKey(game);
    return gameInfoOrArray.find(info => info.authorKey === authorKey) || null;
  }

  return gameInfoOrArray;
}

function naturalSort(a, b) {
  const regex = /(\d+)|(\D+)/g;
  const aParts = a.match(regex) || [];
  const bParts = b.match(regex) || [];

  for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
    const aPart = aParts[i] || '';
    const bPart = bParts[i] || '';

    const aNum = parseInt(aPart, 10);
    const bNum = parseInt(bPart, 10);

    if (!isNaN(aNum) && !isNaN(bNum)) {
      if (aNum !== bNum) return aNum - bNum;
    } else {
      const cmp = aPart.localeCompare(bPart);
      if (cmp !== 0) return cmp;
    }
  }

  return 0;
}

function getShowcaseImagesInternal(game, category) {
  if (!game) return [];

  const gameName = game.game;
  if (!gameName) return [];

  const authorKey = getAuthorKey(game);
  const cacheKey = getShowcaseCacheKey(gameName, authorKey, category);
  if (showcaseCache.has(cacheKey)) {
    return showcaseCache.get(cacheKey);
  }

  const gameInfo = findGameInfo(game, category);
  if (!gameInfo || !gameInfo.images || gameInfo.images.length === 0) return [];

  const images = gameInfo.images;
  const dirName = gameInfo.dirName;

  const showcaseImages = images.filter(img => REGEX.showcase.test(img));

  if (showcaseImages.length === 0) {
    showcaseCache.set(cacheKey, []);
    return [];
  }

  showcaseImages.sort(naturalSort);

  const result = showcaseImages.map(img => ({
    url: `/data/${category}/${dirName}/${img}`,
    name: img
  }));

  showcaseCache.set(cacheKey, result);
  return result;
}

function getGameImagePath(game, category) {
  if (!game) return null;

  const gameName = game.game;
  if (!gameName) return null;

  const authorKey = getAuthorKey(game);
  const currentVerStr = game.currentVerStr;
  const cacheKey = getCacheKey(gameName, authorKey, category, currentVerStr);

  if (pathCache.has(cacheKey)) {
    return pathCache.get(cacheKey);
  }

  // Check if currentVer has a specific image field (for version-level images)
  if (game.currentVer && game.currentVer.image) {
    const result = `/data/${category}/${game.currentVer.image}`;
    pathCache.set(cacheKey, result);
    return result;
  }

  const gameInfo = findGameInfo(game, category);
  if (!gameInfo || !gameInfo.images || gameInfo.images.length === 0) return null;

  const images = gameInfo.images;
  const dirName = gameInfo.dirName;

  let imagePath = null;

  if (category === 'mf-games' && currentVerStr) {
    imagePath = findTitleImageForVersion(images, currentVerStr);
  }

  if (!imagePath) {
    imagePath = category === 'mf-games'
      ? findTitleImage(images) || getFirstImageByAlpha(images)
      : getFirstImageByAlpha(images);
  }

  if (!imagePath) return null;

  // For softendo, dirName is empty string, so path is /data/softendo/imagePath
  const result = dirName
    ? `/data/${category}/${dirName}/${imagePath}`
    : `/data/${category}/${imagePath}`;

  pathCache.set(cacheKey, result);
  return result;
}

export async function getGameImage(game, category = 'mf-games') {
  await loadImageIndex();
  return getGameImagePath(game, category);
}

export function getGameImageSync(game, category = 'mf-games') {
  if (!imageIndex) {
    return null;
  }
  return getGameImagePath(game, category);
}

export async function getShowcaseImages(game, category = 'mf-games') {
  await loadImageIndex();
  return getShowcaseImagesInternal(game, category);
}

export function getShowcaseImagesSync(game, category = 'mf-games') {
  if (!imageIndex) {
    return [];
  }
  return getShowcaseImagesInternal(game, category);
}

function getModalImagePath(game, category) {
  if (!game) return null;

  const gameInfo = findGameInfo(game, category);
  if (!gameInfo || !gameInfo.images || gameInfo.images.length === 0) return null;

  const images = gameInfo.images;
  const dirName = gameInfo.dirName;

  let imagePath = findLogoImage(images);

  if (!imagePath) {
    imagePath = findTitleImage(images);
  }

  if (!imagePath) {
    imagePath = getFirstImageByAlpha(images);
  }

  if (!imagePath) return null;

  return `/data/${category}/${dirName}/${imagePath}`;
}

export function getModalImageSync(game, category = 'mf-games') {
  if (!imageIndex) {
    return null;
  }
  return getModalImagePath(game, category);
}

function getTitleImagePath(game, category) {
  if (!game) return null;

  const gameInfo = findGameInfo(game, category);
  if (!gameInfo || !gameInfo.images || gameInfo.images.length === 0) return null;

  const images = gameInfo.images;
  const dirName = gameInfo.dirName;

  const titlePath = findTitleImage(images);
  if (!titlePath) return null;

  return `/data/${category}/${dirName}/${titlePath}`;
}

export function getTitleImageSync(game, category = 'mf-games') {
  if (!imageIndex) {
    return null;
  }
  return getTitleImagePath(game, category);
}

// The logo (logo.*) is a banner, not a screenshot: it is shown apart from the
// gallery, under the detail drawer's description heading.
function getLogoImagePath(game, category) {
  if (!game) return null;

  const gameInfo = findGameInfo(game, category);
  if (!gameInfo || !gameInfo.images || gameInfo.images.length === 0) return null;

  const images = gameInfo.images;
  const dirName = gameInfo.dirName;

  const logoPath = findLogoImage(images);
  if (!logoPath) return null;

  return `/data/${category}/${dirName}/${logoPath}`;
}

export function getLogoImageSync(game, category = 'mf-games') {
  if (!imageIndex) {
    return null;
  }
  return getLogoImagePath(game, category);
}

function hasLogoImage(game, category) {
  if (!game) return false;

  const gameInfo = findGameInfo(game, category);
  if (!gameInfo || !gameInfo.images || gameInfo.images.length === 0) return false;

  const images = gameInfo.images;
  return !!findLogoImage(images);
}

export function hasLogoImageSync(game, category = 'mf-games') {
  if (!imageIndex) {
    return false;
  }
  return hasLogoImage(game, category);
}

export function getDescriptionSync(game, category, lan) {
  if (!game || !imageIndex) return null;
  if (category !== 'mf-games' && category !== 'mw-levels' && category !== 'mwr-levels') return null;

  const gameInfo = findGameInfo(game, category);
  if (!gameInfo || !gameInfo.descriptions || gameInfo.descriptions.length === 0) return null;

  const descriptions = gameInfo.descriptions;
  const dirName = gameInfo.dirName;

  // Try generic description first (.md preferred over .txt)
  const genericFiles = ['description.md', 'description.txt'];
  for (const file of genericFiles) {
    if (descriptions.includes(file)) {
      return `/data/${category}/${dirName}/${file}`;
    }
  }

  // Try language-specific (.md preferred over .txt)
  const langFiles = lan === 'zh'
    ? ['description_zh.md', 'description_zh.txt']
    : ['description_en.md', 'description_en.txt'];
  for (const file of langFiles) {
    if (descriptions.includes(file)) {
      return `/data/${category}/${dirName}/${file}`;
    }
  }

  return null;
}

export function createGameImageResolver(category) {
  let loaded = false;

  return {
    async init() {
      if (!loaded) {
        await loadImageIndex();
        loaded = true;
      }
    },

    resolve(game) {
      if (!loaded || !imageIndex) {
        return null;
      }
      return getGameImagePath(game, category);
    },

    isLoaded() {
      return loaded;
    }
  };
}

export { loadImageIndex };

export function getAssetImagesSync(image) {
  return resolveAssetImages(image, imageIndex?.assets);
}
