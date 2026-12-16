import { encodeResourceUrl } from "./ResourceUrl.js";

const BASE_URL = "https://file.marioforever.net/smwp/";
export const SMWP_MW44_URL = encodeResourceUrl("https://file.marioforever.net/Mario Worker/原版 Mario Worker 下载/Mario Worker 4.4 (2011).zip");

const compareVersions = new Intl.Collator("en", { numeric: true }).compare;
const baseVersion = version => version.match(/^v\d+\.\d+\.\d+/i)?.[0].toLowerCase();

export function normalizeSmwpVersions(value) {
  const values = Array.isArray(value) ? value : (value == null ? [] : [value]);
  return [...new Set(values
    .map(item => (item == null ? "" : String(item).trim()))
    .filter(Boolean))];
}

export function usesMw44Folder(value) {
  return normalizeSmwpVersions(value)
    .some(version => version === "MW 4.4" || version === "MW 4.0");
}

export function formatSmwpVersion(value) {
  const version = String(value || "").trim();
  if (!version) return "";
  return /^MW\s+/i.test(version) ? version : `SMWP ${version}`;
}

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

function resolveSmwpDownload(version, catalog) {
  if (version === "MW 4.4") return { smwp_url: SMWP_MW44_URL };
  const release = catalog?.resolve(version);
  if (!release) return {};
  return {
    smwp_url: release.url,
    smwp_data_url: getSmwpDataPackageUrl(release.version) || undefined,
    smwp_download_version: release.version,
  };
}

export function getSmwpDownloadLinks(value, catalog) {
  const smwpRuntimes = [];
  const seenLinks = new Set();
  for (const version of normalizeSmwpVersions(value)) {
    const links = resolveSmwpDownload(version, catalog);
    if (!links.smwp_url) continue;
    const linkKey = `${links.smwp_url}|${links.smwp_data_url || ""}`;
    if (seenLinks.has(linkKey)) continue;
    seenLinks.add(linkKey);
    smwpRuntimes.push({
      version,
      downloadVersion: links.smwp_download_version || null,
      url: links.smwp_url,
      dataUrl: links.smwp_data_url || null,
    });
  }
  if (!smwpRuntimes.length) return { smwpRuntimes: [] };

  const primary = smwpRuntimes[0];
  const dataRuntime = smwpRuntimes.find(runtime => runtime.dataUrl);
  return {
    smwp_url: primary.url,
    ...(dataRuntime ? { smwp_data_url: dataRuntime.dataUrl } : {}),
    ...(primary.downloadVersion ? { smwp_download_version: primary.downloadVersion } : {}),
    smwpRuntimes,
  };
}

export function groupSmwpDataDownloads(runtimes, formatVersion = formatSmwpVersion) {
  const groups = new Map();
  for (const runtime of runtimes || []) {
    if (!runtime?.dataUrl) continue;
    let group = groups.get(runtime.dataUrl);
    if (!group) {
      group = { url: runtime.dataUrl, versions: [] };
      groups.set(runtime.dataUrl, group);
    }
    const label = formatVersion(runtime.downloadVersion || runtime.displayVersion || runtime.version);
    if (label && !group.versions.includes(label)) group.versions.push(label);
  }
  return [...groups.values()];
}

// Every consumer of a legacy MW entry reads the same shape: the per-version
// runtime list when present, otherwise one runtime rebuilt from the scalar
// smwp_url / smwp_data_url fields.
export function smwpRuntimesOf(entry) {
  if (!entry) return [];
  if (Array.isArray(entry.smwpRuntimes) && entry.smwpRuntimes.length) return entry.smwpRuntimes;
  if (!entry.smwp_url && !entry.smwp_data_url) return [];
  return [{
    version: normalizeSmwpVersions(entry.smwp_ver)[0] || "",
    downloadVersion: entry.smwp_download_version || null,
    url: entry.smwp_url || null,
    dataUrl: entry.smwp_data_url || null,
  }];
}

export function smwpDownloadTitle(entry) {
  const runtimeVersions = Array.isArray(entry.smwpRuntimes)
    ? entry.smwpRuntimes
      .filter(runtime => runtime.url)
      .map(runtime => runtime.downloadVersion || runtime.version)
      .filter(Boolean)
    : [];
  const versions = runtimeVersions.length
    ? runtimeVersions
    : normalizeSmwpVersions(entry.smwp_download_version || entry.smwp_ver);
  return versions
    .map(version => (version.startsWith("MW ")
      ? version.replace("MW ", "Mario Worker ")
      : `Super Mario Worker Project ${version}`))
    .join(" / ");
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
