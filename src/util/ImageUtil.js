import axios from 'axios';
import {
  getAuthorKey,
  findGameInfo as findGameInfoInIndex,
  resolveAssetImages,
  resolveImageMetadata,
} from './CatalogImageRules.js';
import { createCachedResource } from './ReadList.js';

let imageIndex = null;
let indexFallback = false;

const pathCache = new Map();
const showcaseCache = new Map();

const imageIndexResource = createCachedResource(async () => {
  const response = await axios.get('/data/image-index.json');
  imageIndex = response.data;
  indexFallback = false;
  pathCache.clear();
  showcaseCache.clear();
  return imageIndex;
});

async function loadImageIndex() {
  if (imageIndex && !indexFallback) {
    return imageIndex;
  }
  try {
    return await imageIndexResource.load();
  } catch (_e) {
    imageIndex = { 'mf-games': {}, 'mw-levels': {} };
    indexFallback = true;
    return imageIndex;
  }
}

function getCacheKey(gameName, authorKey, category, currentVerStr) {
  return `${category}:${gameName}:${authorKey}:${currentVerStr || ''}`;
}

function getShowcaseCacheKey(gameName, authorKey, category) {
  return `${category}:${gameName}:${authorKey}`;
}

function findGameInfo(game, category) {
  return findGameInfoInIndex(imageIndex, category, game);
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

  const metadata = resolveImageMetadata(imageIndex, category, game, { titleForAll: false });
  if (metadata.showcase.length === 0) {
    showcaseCache.set(cacheKey, []);
    return [];
  }

  const result = metadata.showcase.map(img => ({
    url: `/data/${category}/${metadata.dir}/${img}`,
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

  const metadata = resolveImageMetadata(imageIndex, category, game, { titleForAll: false });
  const imagePath = metadata.cover;
  if (!imagePath) return null;

  // For softendo, dirName is empty string, so path is /data/softendo/imagePath
  const result = metadata.dir
    ? `/data/${category}/${metadata.dir}/${imagePath}`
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

export function getShowcaseImagesSync(game, category = 'mf-games') {
  if (!imageIndex) {
    return [];
  }
  return getShowcaseImagesInternal(game, category);
}

function getModalImagePath(game, category) {
  if (!game) return null;

  const metadata = resolveImageMetadata(imageIndex, category, game, { titleForAll: false });
  const imagePath = metadata.logo || metadata.title || metadata.images[0] || null;

  if (!imagePath) return null;

  return `/data/${category}/${metadata.dir}/${imagePath}`;
}

export function getModalImageSync(game, category = 'mf-games') {
  if (!imageIndex) {
    return null;
  }
  return getModalImagePath(game, category);
}

function getTitleImagePath(game, category) {
  if (!game) return null;

  const metadata = resolveImageMetadata(imageIndex, category, game, { titleForAll: false });
  const titlePath = metadata.title;
  if (!titlePath) return null;

  return `/data/${category}/${metadata.dir}/${titlePath}`;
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

  const metadata = resolveImageMetadata(imageIndex, category, game);
  const logoPath = metadata.logo;
  if (!logoPath) return null;

  return `/data/${category}/${metadata.dir}/${logoPath}`;
}

export function getLogoImageSync(game, category = 'mf-games') {
  if (!imageIndex) {
    return null;
  }
  return getLogoImagePath(game, category);
}

function hasLogoImage(game, category) {
  if (!game) return false;
  return Boolean(resolveImageMetadata(imageIndex, category, game, { titleForAll: false }).logo);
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
