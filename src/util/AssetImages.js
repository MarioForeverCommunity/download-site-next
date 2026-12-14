export function resolveAssetImages(image, directories) {
  if (!image) return [];
  const paths = image.endsWith('/')
    ? (directories?.[image] || []).map(file => image + file)
    : [image];
  return paths.map(path => `/data/assets/${path.split('/').map(encodeURIComponent).join('/')}`);
}
