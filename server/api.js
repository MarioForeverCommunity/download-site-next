import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const PORT = Number(process.env.API_PORT || 8787);
const HOST = process.env.API_HOST || "127.0.0.1";
const DATA_DIR = join(import.meta.dir, "..", "public", "api");
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const CATEGORIES = new Set(["mf", "mw", "mwr", "assets", "softendo", "original"]);
const cache = new Map();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": status === 200 ? "public, max-age=60, stale-while-revalidate=300" : "no-store",
      ...headers,
    },
  });
}

function error(message, status = 400, details = undefined) {
  return json({ ok: false, error: message, ...(details ? { details } : {}) }, status);
}

function asList(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function text(value) {
  return asList(value).filter(Boolean).map(String).join(" ");
}

function normalize(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, "");
}

function numberParam(params, name, fallback, min, max) {
  const raw = params.get(name);
  if (raw == null || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return value;
}

function values(params, name) {
  return params.getAll(name).flatMap((item) => item.split(",")).map((item) => normalize(item)).filter(Boolean);
}

function hasAny(record, fields, expected) {
  if (!expected.length) return true;
  const actual = normalize(fields.map((field) => {
    const value = record[field];
    if (field === "versions" || field === "variants") {
      return asList(value).map((item) => [item.version, item.versionAlt, item.year, item.software]).join(" ");
    }
    return value;
  }).join(" "));
  return expected.some((value) => actual.includes(value));
}

function recordText(record) {
  const versions = record.versions || record.variants || [];
  return normalize([
    record.name,
    record.nameAlt,
    record.aliases,
    record.author,
    record.authorAlt,
    record.tags,
    record.type,
    record.software,
    record.smwpVer,
    record.mwrVer,
    versions.map((version) => [version.version, version.versionAlt, version.year, version.software]),
  ].join(" "));
}

function recordDate(record) {
  const versions = record.versions || record.variants || [];
  const dates = [record.date, record.initialYear, ...versions.map((version) => version.date || version.year)]
    .filter(Boolean).map(String).sort();
  return dates[0] || "";
}

function recordId(category, record, index) {
  if (record.id != null) return String(record.id);
  return `${category}:${normalize(record.name || record.version || "record")}:${index + 1}`;
}

function summary(category, record, index) {
  return {
    id: recordId(category, record, index),
    category,
    name: record.name || record.version || null,
    author: record.author || null,
    date: record.date || record.initialYear || null,
    type: record.type || null,
    tags: record.tags || [],
    version: record.mwrVer || record.smwpVer || record.currentVersion || null,
    image: record.images?.cover || record.image || null,
    resource: record.resource || null,
  };
}

async function loadCategory(category) {
  const file = category === "original" ? "original-mf.json" : `${category}.json`;
  const path = join(DATA_DIR, file);
  const info = await stat(path);
  const previous = cache.get(category);
  if (previous && previous.mtimeMs === info.mtimeMs) return previous;
  const records = JSON.parse(await readFile(path, "utf8"));
  const data = { mtimeMs: info.mtimeMs, records, byId: new Map() };
  records.forEach((record, index) => data.byId.set(recordId(category, record, index), { record, index }));
  cache.set(category, data);
  return data;
}

function parseFields(params) {
  const raw = params.get("fields");
  return raw ? new Set(raw.split(",").map((field) => field.trim()).filter(Boolean)) : null;
}

function selectFields(value, fields) {
  if (!fields) return value;
  return Object.fromEntries([...fields].filter((field) => field in value).map((field) => [field, value[field]]));
}

function filterRecords(category, records, params) {
  const query = normalize(params.get("q"));
  const authors = values(params, "author");
  const tags = values(params, "tag");
  const types = values(params, "type");
  const versions = values(params, "version");
  const software = values(params, "software");
  const year = params.get("year");
  return records.filter((record) => {
    if (query && !recordText(record).includes(query)) return false;
    if (!hasAny(record, ["author", "authorAlt"], authors)) return false;
    if (!hasAny(record, ["tags"], tags)) return false;
    if (!hasAny(record, ["type"], types)) return false;
    if (!hasAny(record, ["mwrVer", "smwpVer", "currentVersion", "versions", "variants"], versions)) return false;
    if (!hasAny(record, ["software"], software)) return false;
    if (year && !recordDate(record).startsWith(year)) return false;
    return true;
  });
}

function sortRecords(category, records, sort, direction) {
  const multiplier = direction === "desc" ? -1 : 1;
  const copy = [...records];
  copy.sort((left, right) => {
    const a = sort === "date" ? recordDate(left) : sort === "author" ? text(left.author) : text(left.name || left.version);
    const b = sort === "date" ? recordDate(right) : sort === "author" ? text(right.author) : text(right.name || right.version);
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }) * multiplier;
  });
  return copy;
}

async function handle(request) {
  if (request.method === "OPTIONS") return json(null, 204);
  if (request.method !== "GET" && request.method !== "HEAD") return error("Only GET is supported", 405);
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "");
  if (path === "/api/health") return json({ ok: true, service: "download-site-runtime-api" });
  if (path === "/api/v2/health") return json({ ok: true, service: "download-site-runtime-api", version: 2 });

  let endpoint = "search";
  let catalog = url.searchParams.get("catalog");
  if (path === "/api/query") {
    endpoint = "search";
  } else if (path === "/api/v2/search") {
    endpoint = "search";
  } else {
    const match = path.match(/^\/api\/v2\/([^/]+)\/(search|random|tags|years|authors|record)$/);
    if (!match) return error("Not found", 404);
    catalog = match[1];
    endpoint = match[2];
  }
  if (endpoint === "random") url.searchParams.set("random", "1");
  if (endpoint === "record") url.searchParams.set("limit", "1");

  const categories = catalog === "all" ? [...CATEGORIES] : [catalog];
  if (!categories.length || categories.some((item) => !CATEGORIES.has(item))) {
    return error(`catalog must be one of: all, ${[...CATEGORIES].join(", ")}`);
  }
  let limit;
  let offset;
  let count;
  try {
    limit = numberParam(url.searchParams, "limit", DEFAULT_LIMIT, 1, MAX_LIMIT);
    offset = numberParam(url.searchParams, "offset", 0, 0, Number.MAX_SAFE_INTEGER);
    count = numberParam(url.searchParams, "count", DEFAULT_LIMIT, 1, MAX_LIMIT);
  } catch (caught) {
    return error(caught.message);
  }
  const loaded = await Promise.all(categories.map(loadCategory));
  const requestedId = url.searchParams.get("id");
  if (requestedId) {
    const found = loaded.map((item) => item.byId.get(requestedId)).find(Boolean);
    if (!found) return error("Record not found", 404);
    return json({ ok: true, catalog, result: selectFields(found.record, parseFields(url.searchParams)) });
  }
  const combined = loaded.flatMap((item) => item.records);
  const filtered = filterRecords(catalog, combined, url.searchParams);
  const sorted = sortRecords(catalog, filtered, url.searchParams.get("sort") || "name", url.searchParams.get("order") || "asc");
  const random = url.searchParams.get("random") === "1";
  if (random) sorted.sort(() => Math.random() - 0.5);
  const fields = parseFields(url.searchParams);
  const resultLimit = random ? count : limit;
  const results = sorted.slice(offset, offset + resultLimit).map((record) => {
    const index = combined.indexOf(record);
    const value = url.searchParams.get("summary") === "1" ? summary(catalog, record, index) : record;
    return selectFields(value, fields);
  });
  if (["tags", "years", "authors"].includes(endpoint)) {
    const counter = new Map();
    for (const record of sorted) {
      const valuesToCount = endpoint === "tags" ? asList(record.tags) : endpoint === "authors" ? asList(record.author) : [recordDate(record).slice(0, 4)];
      for (const value of valuesToCount.filter(Boolean)) counter.set(String(value), (counter.get(String(value)) || 0) + 1);
    }
    return json({ ok: true, catalog, results: [...counter].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count })) });
  }
  return json({ ok: true, catalog, total: sorted.length, offset, limit: resultLimit, results }, 200,
    { "Cache-Control": random ? "no-store" : "public, max-age=60, stale-while-revalidate=300" });
}

Bun.serve({ port: PORT, hostname: HOST, fetch: handle });
console.log(`Runtime API listening on http://${HOST}:${PORT}`);
