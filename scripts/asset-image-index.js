import { readdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const imageExtensions = new Set(['.webp', '.png', '.jpg', '.jpeg', '.gif', '.avif', '.svg']);

export function buildAssetImageIndex(assetsDir, entries) {
  const index = {};
  for (const { image } of entries) {
    if (!image?.endsWith('/') || Object.hasOwn(index, image)) continue;
    const segments = image.slice(0, -1).split('/');
    if (segments.some(segment => !segment || segment === '.' || segment === '..' || /[\\:]/.test(segment))) continue;

    let files;
    try {
      files = readdirSync(join(assetsDir, ...segments), { withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') continue;
      throw error;
    }
    index[image] = files
      .filter(file => file.isFile() && imageExtensions.has(extname(file.name).toLowerCase()))
      .map(file => file.name)
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }) || (a < b ? -1 : Number(a > b)));
  }
  return index;
}
