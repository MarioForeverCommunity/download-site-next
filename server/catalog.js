import { getMfEngine, detectPlatform } from "../src/util/Misc.js";
import { normalizedIncludes, fuzzyMatch, searchWithFuzzyFallback } from "../src/util/SearchUtil.js";

export const facets = { tags: "tag", types: "type", versions: "version", platforms: "platform", software: "software", engines: "engine", years: "year", authors: "author", languages: "language", genres: "genre" };
const list = (...values) => [...new Set(values.flat(Infinity).filter(value => value != null && value !== "").map(String))];

function downloadable(entry) {
  if (!entry) return false;
  if (Array.isArray(entry)) return entry.some(downloadable);
  return Boolean(entry.zh || entry.en || (entry.url && !entry.invalid) || (entry.urlAlt && !entry.invalidAlt));
}

export function prepare(record, category, index) {
  if (category === "mf") {
    record = {
      ...record,
      engine: getMfEngine(record),
      versions: (record.versions || []).map(build => ({ ...build, engine: getMfEngine(record, build) })),
    };
  }
  const builds = record.versions || record.variants || [];
  const name = record.name || record.version || "";
  const slug = name.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
  const id = record.id ?? `${category}:${slug}:${index + 1}`;
  const dates = list(record.date, record.initialYear, builds.map(build => build.date || build.year)).sort();
  const titles = list(name, record.nameAlt, record.aliases);
  const creators = list(record.author, record.authorAlt);
  const values = {
    author: list(record.author), tag: list(record.tags), type: list(record.type, record.levelTypes),
    year: list(dates.map(date => date.slice(0, 4))),
    software: list(record.software, builds.map(build => build.software)),
    engine: category === "mf" ? list(builds.length ? builds.flatMap(build => build.engine) : record.engine) : [],
    platform: category === "mf" ? list(builds.map(build => build.platform || detectPlatform(build.version, build.resource?.fileName))) : [],
    language: list(record.language), genre: list(record.genre),
    version: list(record.version, record.mwrVer, record.smwpVer, record.smwpVersions, builds.flatMap(build => [build.version, build.versionAlt])),
  };
  const image = record.images?.cover || record.image || null;
  const flags = {
    has_date: Boolean(dates.length), has_image: Boolean(image || record.images?.all?.length),
    has_description: [record.description, record.inlineDescription, record.inlineDescriptionAlt].some(value =>
      Boolean(typeof value === "string" ? value.trim() : value?.default || value?.zh || value?.en)),
    has_download: [record, ...builds].some(build => [build.resource, build.download, build.installer, build.portable, build.selfextract].some(downloadable)),
    has_software: Boolean(values.software.length), has_bgm: record.hasBgm,
    bundled: record.hasBundledSmwp ?? record.hasBundledMwr,
  };
  return { record, category, id, name, dates, values, flags, image, titles, creators };
}

// MF 的「不活跃」自动标签（与前端 useMfList.js 规则一致）：最新版本日期早于 24 个月前。
const INACTIVE_MONTHS = 24;
const INACTIVE_TAG = "Inactive";
function isInactiveMf(row, now) {
  if (!row || row.category !== "mf") return false;
  const versions = Array.isArray(row.record?.versions) ? row.record.versions : [];
  let latest = null;
  for (const version of versions) {
    const date = typeof version?.date === "string" ? version.date : "";
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) continue;
    if (!latest || date > latest) latest = date;
  }
  if (!latest) return false;
  const cutoff = new Date(now.getFullYear(), now.getMonth() - INACTIVE_MONTHS, now.getDate());
  return latest < localDateString(cutoff);
}

// 动态计算记录的有效标签（在静态标签基础上补充前端同款自动标签）。
export function effectiveTags(row, now = new Date()) {
  const tags = row.values.tag || [];
  if (!isInactiveMf(row, now)) return tags;
  if (tags.some(tag => String(tag).toLowerCase() === INACTIVE_TAG.toLowerCase())) return tags;
  return [...tags, INACTIVE_TAG];
}

export function project(row, summary, fields, now = new Date()) {
  const { record, category, id, name, dates, image } = row;
  const tags = effectiveTags(row, now);
  const result = summary ? {
    category, id: String(id), name, image, author: record.author ?? null, date: dates.at(-1) ?? null,
    type: record.type ?? record.levelTypes ?? null, tags,
    version: record.mwrVer ?? record.smwpVer ?? record.currentVersion ?? record.version ?? null,
    resource: record.resource ?? null,
    ...(category === "mf" && { engine: record.engine }),
    ...(category === "mw" && Array.isArray(record.smwpVersions) && { smwpVersions: record.smwpVersions }),
  } : {
    ...record,
    category,
    id,
    name,
    ...(category === "mf" ? { tags } : {}),
  };
  return fields.length ? Object.fromEntries(fields.filter(field => Object.hasOwn(result, field)).map(field => [field, result[field]])) : result;
}

export class InvalidQuery extends Error {}
export function check(valid, message) {
  if (!valid) throw new InvalidQuery(message);
}

export function split(params, key) {
  const parts = params.getAll(key).flatMap(value => value.split(",")).map(value => value.trim());
  check(parts.every(Boolean), `Empty ${key}`);
  return parts;
}

export function boolean(params, key) {
  if (!params.has(key)) return null;
  const value = params.get(key).toLowerCase();
  check(["1", "true", "0", "false"].includes(value), `Invalid ${key}`);
  return ["1", "true"].includes(value);
}

function range(value) {
  const parts = value.split(":");
  const [from, to] = parts;
  check(parts.length === 2 && (from || to) && (!to || from <= to), "Expected FROM:TO in ascending order");
  for (const date of parts.filter(Boolean)) {
    check(/^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date), "Expected YYYY-MM-DD");
  }
  return date => (!from || (date.length === 4 ? `${date}-12-31` : date) >= from) && (!to || date <= to);
}

// 最近 1–30 个自然日（含当天）：动态按请求时的服务器本地日期计算，不写入静态 API。
const RECENT_WINDOW_DAYS = 30;
function localDateString(date) {
  const pad = value => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function recentBounds(days = RECENT_WINDOW_DAYS, now = new Date()) {
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const from = new Date(to);
  from.setDate(from.getDate() - (days - 1));
  return { from: localDateString(from), to: localDateString(to) };
}
// recent/new 参数：1–30 指定天数；true = 30 天；0/false = 反向排除最近 30 天。
function recentOption(params, key) {
  if (!params.has(key)) return null;
  const raw = String(params.get(key) ?? "").trim().toLowerCase();
  if (raw === "true") return { days: RECENT_WINDOW_DAYS, invert: false };
  if (raw === "false" || raw === "0") return { days: RECENT_WINDOW_DAYS, invert: true };
  if (/^\d+$/.test(raw)) {
    const days = Number(raw);
    if (days >= 1 && days <= RECENT_WINDOW_DAYS) return { days, invert: false };
  }
  check(false, `${key} must be 1–${RECENT_WINDOW_DAYS}, 0, true or false`);
}
function earliestFullDate(row) {
  let earliest = null;
  for (const date of row.dates) {
    const day = String(date);
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) continue;
    if (!earliest || day < earliest) earliest = day;
  }
  return earliest;
}

export function query(params, ids, now = new Date()) {
  const tests = [];
  const allowed = new Set("catalog category q title author creator fuzzy id ids date_from date_to date_in date_not sort order offset limit count summary random fields filesize".split(" "));
  if (ids.length) tests.push(row => ids.includes(String(row.id)));
  for (const field of Object.values(facets).filter(field => field !== "author")) {
    for (const suffix of ["", "_all", "_not"]) {
      const key = field + suffix;
      allowed.add(key);
      const expected = split(params, key).map(value => value.toLowerCase());
      if (!expected.length) continue;
      if (field === "year") check(expected.every(value => /^\d{4}$/.test(value)), "Expected YYYY");
      tests.push(row => {
        const values = field === "tag" ? effectiveTags(row, now) : row.values[field];
        const matches = value => values.some(item => item.toLowerCase() === value);
        if (suffix === "_all") return expected.every(matches);
        return expected.some(matches) !== (suffix === "_not");
      });
    }
  }
  for (const key of ["has_date", "has_image", "has_description", "has_download", "has_software", "has_bgm", "bundled"]) {
    allowed.add(key);
    const expected = boolean(params, key);
    if (expected !== null) tests.push(row => row.flags[key] === expected);
  }
  allowed.add("recent");
  allowed.add("new");
  const recentOpt = recentOption(params, "recent");
  const newOpt = recentOption(params, "new");
  if (recentOpt) {
    const { from, to } = recentBounds(recentOpt.days);
    tests.push(row => {
      const hasRecentDate = row.dates.some(date => {
        const day = String(date);
        return /^\d{4}-\d\d-\d\d$/.test(day) && day >= from && day <= to;
      });
      return recentOpt.invert ? !hasRecentDate : hasRecentDate;
    });
  }
  if (newOpt) {
    const { from, to } = recentBounds(newOpt.days);
    tests.push(row => {
      const recentMatch = row.dates.some(date => {
        const day = String(date);
        return /^\d{4}-\d\d-\d\d$/.test(day) && day >= from && day <= to;
      });
      // MF 按“最早版本发布于指定天数内”判定新作；MW、MWR 等其他目录视为 recent 的别名。
      let matches = recentMatch;
      if (row.category === "mf") {
        const earliest = earliestFullDate(row);
        matches = Boolean(earliest) && earliest >= from && earliest <= to;
      }
      return newOpt.invert ? !matches : matches;
    });
  }
  for (const key of params.keys()) check(allowed.has(key), `Unknown parameter: ${key}`);
  const include = split(params, "date_in").map(range);
  const exclude = split(params, "date_not").map(range);
  if (params.has("date_from") || params.has("date_to")) include.push(range(`${params.get("date_from") || ""}:${params.get("date_to") || ""}`));
  if (include.length) tests.push(row => include.some(matches => row.dates.some(matches)));
  if (exclude.length) tests.push(row => !exclude.some(matches => row.dates.some(matches)));
  const fuzzy = boolean(params, "fuzzy") ?? false;
  const searches = [
    [params.getAll("q"), row => [row.titles, row.creators, ...Object.values(row.values), ...effectiveTags(row, now)].flat()],
    [split(params, "title"), row => row.titles],
    [[...split(params, "author"), ...split(params, "creator")], row => row.creators],
  ].filter(([terms]) => terms.length);
  return rows => {
    let selected = rows.filter(row => tests.every(test => test(row)));
    for (const [terms, targets] of searches) {
      selected = searchWithFuzzyFallback(selected, (row, approximate) => targets(row).some(target =>
        terms.some(term => (approximate ? fuzzyMatch : normalizedIncludes)(target, term))), { enabled: fuzzy }).items;
    }
    return selected;
  };
}
