import { encodeResourceUrl } from "./ResourceUrl.js";

const BASE_URL = "https://file.marioforever.net/smwp/";
export const SMWP_MW44_URL = encodeResourceUrl("https://file.marioforever.net/Mario Worker/原版 Mario Worker 下载");

const compareVersions = new Intl.Collator("en", { numeric: true }).compare;
const baseVersion = version => version.match(/^v\d+\.\d+\.\d+/i)?.[0].toLowerCase();

export function buildSmwpCatalog(data) {
  const releases = [[data.release || [], false], [data.pre_release || [], true]]
    .flatMap(([entries, prerelease]) => entries.map(entry => {
      const [[version, fields]] = Object.entries(entry);
      const { date: rawDate, zip_name: file, lts } = Object.assign({}, ...fields);
      const date = rawDate instanceof Date ? rawDate.toISOString().slice(0, 10) : rawDate;
      return { version, file, date, lts, prerelease, url: encodeResourceUrl(BASE_URL + file) };
    }))
    .sort((a, b) => compareVersions(b.version, a.version));

  const exact = new Map(releases.map(release => [release.version.toLowerCase(), release]));
  const preferred = new Map();
  for (const release of releases) {
    const base = baseVersion(release.version);
    if (!base) continue;
    const current = preferred.get(base);
    if (!current || (current.prerelease && !release.prerelease)) preferred.set(base, release);
  }

  function resolve(version) {
    const key = version?.trim().toLowerCase();
    if (!key) return null;
    return (key === baseVersion(key) ? preferred.get(key) : exact.get(key)) || null;
  }

  // Stable sort keeps the descending version order for same-day releases.
  const releasesByDate = [...releases].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return { releasesByDate, resolve, stable: releases.find(release => !release.prerelease) };
}

export function getSmwpDownloadLinks(version, catalog) {
  if (version === "MW 4.4") return { smwp_url: SMWP_MW44_URL };
  const release = catalog?.resolve(version);
  if (!release) return {};
  return {
    smwp_url: release.url,
    smwp_data_url: getSmwpDataPackageUrl(release.version) || undefined,
    smwp_download_version: release.version,
  };
}

export function smwpDownloadTitle(entry) {
  const version = entry.smwp_download_version || entry.smwp_ver;
  return version.startsWith("MW ") ? version.replace("MW ", "Mario Worker ") : `Super Mario Worker Project ${version}`;
}

export function getSmwpDataPackageUrl(version) {
  const parts = version?.match(/^v(\d+)\.(\d+)/);
  if (!parts) return null;
  const [, major, minor] = parts.map(Number);
  if (major > 1 || (major === 1 && minor >= 5)) {
    return `${BASE_URL}Data.7z`;
  }
  if (major === 1 && minor === 4) {
    return `${BASE_URL}Data.zip`;
  }
  return null;
}
