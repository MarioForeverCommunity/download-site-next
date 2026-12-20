export const INACTIVE_TAG = "Inactive";
export const DEMO_TAG = "Demo";

const INACTIVE_MONTHS = 24;
const DEMO_PATTERN = /(^|[^a-z])(demo|preview|trial)([^a-z]|$)|试玩|試玩|预览|預覽/i;

function asDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function versionRows(versions) {
  if (!Array.isArray(versions)) return [];
  return versions.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    // API v2 rows expose `{ version, versionAlt, date, ... }`, while YAML uses
    // single-key dictionaries such as `{ "v1.0": { date, ... } }`.
    if (Object.hasOwn(raw, "version")) {
      return [{ key: raw.version, value: raw }];
    }
    const key = Object.keys(raw)[0];
    return key == null || !raw[key] ? [] : [{ key, value: raw[key] }];
  });
}

function latestVersion(versions) {
  let latest = null;
  let latestTime = -Infinity;
  for (const version of versionRows(versions)) {
    const value = version.value;
    if (value.current === true) return { ...version, time: asDate(value.date)?.getTime() ?? -Infinity };
    const time = asDate(value.date)?.getTime() ?? -Infinity;
    if (!latest || time > latestTime) {
      latest = { ...version, time };
      latestTime = time;
    }
  }
  return latest;
}

export function looksLikeDemoMf(entry, versions = entry?.ver) {
  if (DEMO_PATTERN.test(entry?.game || "") || DEMO_PATTERN.test(entry?.game_alt || "")) {
    return true;
  }
  const latest = latestVersion(versions);
  if (!latest) return false;
  const { key, value } = latest;
  if (DEMO_PATTERN.test(key) || DEMO_PATTERN.test(value.ver_alt || value.versionAlt || "")) {
    return true;
  }
  const rawFiles = value.file_name ?? value.resource?.fileName;
  const files = Array.isArray(rawFiles) ? rawFiles : (rawFiles ? [rawFiles] : []);
  return files.some((name) => DEMO_PATTERN.test(String(name || "")));
}

export function isInactiveMfVersions(versions, { now = new Date() } = {}) {
  let latest = -Infinity;
  for (const { value } of versionRows(versions)) {
    const time = asDate(value.date)?.getTime() ?? -Infinity;
    if (time > latest) latest = time;
  }
  if (latest === -Infinity) return false;
  const cutoff = new Date(now.getFullYear(), now.getMonth() - INACTIVE_MONTHS, now.getDate());
  return latest < cutoff.getTime();
}

function isInactiveMfEntry(entry, { now = new Date() } = {}) {
  const versions = Array.isArray(entry?.ver) ? entry.ver : [];
  if (versions.length > 0) return isInactiveMfVersions(versions, { now });
  const date = asDate(entry?.date);
  if (!date) return false;
  const cutoff = new Date(now.getFullYear(), now.getMonth() - INACTIVE_MONTHS, now.getDate());
  return date.getTime() < cutoff.getTime();
}

function addTag(entry, tag) {
  const tags = entry.tag == null
    ? []
    : (Array.isArray(entry.tag) ? entry.tag.slice() : [entry.tag]);
  if (!tags.some((value) => String(value).toLowerCase() === tag.toLowerCase())) {
    tags.push(tag);
  }
  entry.tag = tags;
}

export function withMfAutoTags(entry, { now = new Date() } = {}) {
  if (isInactiveMfEntry(entry, { now })) addTag(entry, INACTIVE_TAG);
  if (looksLikeDemoMf(entry)) addTag(entry, DEMO_TAG);
  return entry;
}
