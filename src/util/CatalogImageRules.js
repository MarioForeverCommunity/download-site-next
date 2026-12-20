export const IMAGE_EXTENSIONS = Object.freeze([
  ".webp", ".png", ".jpg", ".jpeg", ".gif", ".avif", ".svg",
]);

export const DESCRIPTION_FILENAMES = Object.freeze([
  "description.md",
  "description.txt",
  "description_zh.md",
  "description_zh.txt",
  "description_en.md",
  "description_en.txt",
]);

const IMAGE_PATTERNS = Object.freeze({
  titleVersion: /^title_(.+)\.[^.]+$/i,
  titleImage: /^title_.+\.[^.]+$/i,
  titleSimple: /^title\.[a-z]+$/i,
  logoImage: /^logo\.[a-z]+$/i,
  showcase: /^showcase_.+\.[^.]+$/i,
});

export function getAuthorKey(entry) {
  const authors = entry?.author;
  if (!authors) return "";
  const values = Array.isArray(authors) ? authors : [authors];
  return [...values].sort().join(",");
}

export function sanitizeName(name) {
  if (!name) return "";
  return String(name)
    .replace(/[:/\\]/g, "")
    .replace(/[*?"<>|]/g, "")
    .replace(/\.+$/g, "")
    .trim();
}

export function escapeUrlName(name) {
  return String(name).replace(/#/g, "%23");
}

export function unescapeUrlName(name) {
  return String(name).replace(/%23/gi, "#");
}

export function naturalSort(left, right) {
  const regex = /(\d+)|(\D+)/g;
  const leftParts = String(left).match(regex) || [];
  const rightParts = String(right).match(regex) || [];
  for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index++) {
    const leftPart = leftParts[index] || "";
    const rightPart = rightParts[index] || "";
    const leftNumber = parseInt(leftPart, 10);
    const rightNumber = parseInt(rightPart, 10);
    if (!Number.isNaN(leftNumber) && !Number.isNaN(rightNumber)) {
      if (leftNumber !== rightNumber) return leftNumber - rightNumber;
    } else {
      const comparison = leftPart.localeCompare(rightPart);
      if (comparison !== 0) return comparison;
    }
  }
  return 0;
}

export function findTitleImageForVersion(images, currentVerStr) {
  if (!images?.length || !currentVerStr) return null;
  for (const image of images) {
    if (!IMAGE_PATTERNS.titleImage.test(image)) continue;
    const match = image.match(IMAGE_PATTERNS.titleVersion);
    if (match?.[1] && currentVerStr.includes(match[1])) return image;
  }
  return null;
}

function findTitleImage(images) {
  return images?.find((image) => IMAGE_PATTERNS.titleSimple.test(image.toLowerCase())) || null;
}

function findLogoImage(images) {
  return images?.find((image) => IMAGE_PATTERNS.logoImage.test(image.toLowerCase())) || null;
}

export function findGameInfo(imageIndex, category, entry) {
  const gameName = entry?.game || entry?.name;
  if (!gameName) return null;
  const value = imageIndex?.[category]?.[gameName];
  if (!value) return null;
  if (category === "softendo" && !Array.isArray(value)) return value;
  if (!Array.isArray(value)) return value;

  const rawFileName = entry.file_name;
  const fileNameBase = typeof rawFileName === "string" && rawFileName
    ? rawFileName.replace(/\.[^.]+$/, "")
    : "";
  if (fileNameBase) {
    const byFileName = value.find((info) => info.fileNameBase === fileNameBase);
    if (byFileName) return byFileName;
  }
  const authorKey = getAuthorKey(entry);
  return value.find((info) => info.authorKey === authorKey) || null;
}

export function resolveImageMetadata(
  imageIndex,
  category,
  entry,
  { titleForAll = true } = {},
) {
  const info = findGameInfo(imageIndex, category, entry);
  const images = info?.images || [];
  const title = findTitleImage(images);
  const logo = findLogoImage(images);
  const showcase = images
    .filter((image) => IMAGE_PATTERNS.showcase.test(image))
    .sort(naturalSort);
  const versionTitle = category === "mf-games"
    ? findTitleImageForVersion(images, entry?.currentVerStr || "")
    : null;
  const cover = versionTitle
    || ((titleForAll || category === "mf-games") ? title : null)
    || images[0]
    || null;
  return {
    dir: info?.dirName || "",
    images,
    title,
    cover,
    versionTitle,
    logo,
    showcase,
  };
}

export function mwCupImageBaseName(entry) {
  const fileName = entry.file_name;
  if (Array.isArray(fileName)) {
    const firstPath = Array.isArray(entry.path) ? entry.path[0] : entry.path;
    return String(firstPath || "").split("/").slice(-2)[0] || "";
  }
  return String(fileName || "").replace(/\.[^.]+$/, "");
}

export function resolveAssetImages(image, directories) {
  if (!image) return [];
  const paths = image.endsWith("/")
    ? (directories?.[image] || []).map((file) => image + file)
    : [image];
  return paths.map((path) => `/data/assets/${path.split("/").map(encodeURIComponent).join("/")}`);
}
