import { serve, env } from "bun";
import { existsSync } from "node:fs";
import { realpath, stat, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { prepare, query, project, facets, InvalidQuery, check, split, boolean, effectiveTags } from "./catalog.js";
import { FILE_HUB_HOST, extractFileHubPath } from "../src/util/DownloadRules.js";

const catalogs = ["mf", "mw", "mwr", "assets", "softendo", "original"];
const endpoints = ["search", "record", "random", ...Object.keys(facets)];
const cache = new Map();
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const legacyApiDir = join(import.meta.dir, "../public/api");
const bundledApiDir = join(import.meta.dir, "../api");
const defaultApiDir = existsSync(legacyApiDir) ? legacyApiDir : bundledApiDir;
const catalogApiDir = resolve(env.MFD_API_DIR || env.API_DIR || defaultApiDir);
const catalogApiPointer = env.MFD_API_POINTER ? resolve(env.MFD_API_POINTER) : "";

// 文件大小查询：生产站（download.marioforever.net）由同源后端转发到本机 OpenList，
// 5244 端口不暴露公网，浏览器无法直连。地址可用 OPENLIST_URL 覆盖。
const openlistUrl = env.OPENLIST_URL || "http://127.0.0.1:5244";
const OPENLIST_TIMEOUT_MS = 5000;
const FILE_SIZE_CACHE_MS = 5 * 60 * 1000;
const FILE_SIZE_MISS_CACHE_MS = 60 * 1000;
const FILE_SIZE_CONCURRENCY = 8;
const FILE_SIZE_BUDGET_MS = 2000;
const fileSizeCache = new Map();
const fileSizePending = new Map();
let openlistDownUntil = 0;

async function fetchFileSize(path) {
  const cached = fileSizeCache.get(path);
  if (cached && cached.expiresAt > Date.now()) return cached.size;
  if (Date.now() < openlistDownUntil) return null;
  const pending = fileSizePending.get(path);
  if (pending) return pending;

  const request = (async () => {
    try {
      const response = await fetch(`${openlistUrl}/api/fs/get`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, password: "" }),
        signal: AbortSignal.timeout(OPENLIST_TIMEOUT_MS),
      });
      if (!response.ok) {
        if (response.status >= 500) openlistDownUntil = Date.now() + 30000;
        return null;
      }
      const payload = await response.json();
      const size = payload?.code === 200 ? payload.data?.size : null;
      if (typeof size === "number" && size > 0) {
        fileSizeCache.set(path, { size, expiresAt: Date.now() + FILE_SIZE_CACHE_MS });
        return size;
      }
      // 资源站明确查不到时短暂缓存 null，避免同一缺失文件被反复请求
      if (payload?.code !== 200) fileSizeCache.set(path, { size: null, expiresAt: Date.now() + FILE_SIZE_MISS_CACHE_MS });
      return null;
    } catch (error) {
      openlistDownUntil = Date.now() + 30000;
      console.warn("OpenList filesize lookup failed:", error?.message || error);
      return null;
    } finally {
      fileSizePending.delete(path);
    }
  })();

  fileSizePending.set(path, request);
  return request;
}

// 资源站链接对象的键集合（mf / mw / assets / softendo / original 的 {fileName,zh,en}、
// mw 的 {zh}、mwr 的 {fileName,url} 等）。其余对象即使带同名键也不当作文件链接。
const FILE_LINK_KEYS = new Set(["fileName", "zh", "en", "url", "kind", "nsmf", "toolbar"]);
// 识别资源站文件链接对象；返回 { path }（path 可为 null，表示无文件的占位对象）。
// zh 与 en 指向资源站上的同一个文件（只是目录命名不同），优先取 zh，只请求一个。
function fileLink(node) {
  if (!node || typeof node !== "object" || Array.isArray(node)) return null;
  const keys = Object.keys(node);
  if (!keys.length || !keys.every(key => FILE_LINK_KEYS.has(key))) return null;
  const url = [node.zh, node.en, node.url].find(value => typeof value === "string" && value.includes(FILE_HUB_HOST));
  if (!url) {
    // 无 URL 的占位链接（如 dataResource: { fileName: null, zh: null, en: null }、
    // smwpData: { zh: null }）也补 size: null；wiki: { zh: null, en: null } 不算文件链接
    const placeholder = Object.hasOwn(node, "fileName") || Object.hasOwn(node, "url") || (keys.length === 1 && keys[0] === "zh");
    return placeholder ? { path: null } : null;
  }
  const path = extractFileHubPath(url);
  return path ? { path } : null;
}

function collectFileLinks(node, links) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectFileLinks(item, links);
    return;
  }
  const link = fileLink(node);
  if (link) {
    if (link.path) links.push(link.path);
    return;
  }
  for (const value of Object.values(node)) collectFileLinks(value, links);
}

async function resolveFileSizes(paths) {
  const sizes = new Map();
  const queue = [...new Set(paths)];
  let index = 0;
  const workers = Array.from({ length: Math.min(FILE_SIZE_CONCURRENCY, queue.length) }, async () => {
    while (index < queue.length) {
      const path = queue[index++];
      sizes.set(path, await fetchFileSize(path));
    }
  });
  let timer;
  await Promise.race([
    Promise.all(workers),
    new Promise(resolve => { timer = setTimeout(resolve, FILE_SIZE_BUDGET_MS); }),
  ]);
  clearTimeout(timer);
  return sizes;
}

function cloneWithFileSizes(node, sizes) {
  if (Array.isArray(node)) {
    let changed = false;
    const next = node.map(item => {
      const cloned = cloneWithFileSizes(item, sizes);
      if (cloned !== item) changed = true;
      return cloned;
    });
    return changed ? next : node;
  }
  if (!node || typeof node !== "object") return node;
  const link = fileLink(node);
  if (link) return { ...node, size: link.path ? sizes.get(link.path) ?? null : null };
  let changed = false;
  const copy = {};
  for (const [key, value] of Object.entries(node)) {
    const cloned = cloneWithFileSizes(value, sizes);
    if (cloned !== value) changed = true;
    copy[key] = cloned;
  }
  return changed ? copy : node;
}

// 给查询结果中的资源站链接对象补上 size（字节；不可用时为 null）。
// 返回新对象，不改动 load() 缓存中的原始记录。
async function withFileSizes(value) {
  const paths = [];
  collectFileLinks(value, paths);
  if (!paths.length) return cloneWithFileSizes(value, new Map());
  const sizes = await resolveFileSizes(paths);
  return cloneWithFileSizes(value, sizes);
}

async function load(category) {
  const file = category === "original" ? "original-mf" : category;
  let apiDir = catalogApiDir;
  if (catalogApiPointer) {
    const pointer = (await readFile(catalogApiPointer, "utf8")).trim();
    if (!pointer) throw new Error("API cache pointer is empty");
    apiDir = resolve(pointer);
  }
  const path = join(apiDir, `${file}.json`);
  const resolvedPath = await realpath(path);
  const { mtimeMs, size } = await stat(resolvedPath);
  const versionKey = `${resolvedPath}:${mtimeMs}:${size}`;
  const cached = cache.get(category);
  if (cached?.versionKey === versionKey) return cached.pending;
  const pending = readFile(resolvedPath, "utf8").then(raw => JSON.parse(raw).map((record, index) => prepare(record, category, index)));
  cache.set(category, { versionKey, pending });
  try {
    return await pending;
  } catch (error) {
    if (cache.get(category)?.pending === pending) cache.delete(category);
    throw error;
  }
}

function reply(body, status = 200, noStore = false) {
  return new Response(status === 204 ? null : JSON.stringify({ ok: status < 400, ...body }), { status, headers: {
    "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS", "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": noStore || status !== 200 ? "no-store" : "public, max-age=60",
  } });
}

function integer(params, key, fallback, min, max) {
  if (!params.has(key)) return fallback;
  const raw = params.get(key);
  check(/^\d+$/.test(raw) && +raw >= min && +raw <= max, `${key} must be ${min}–${max}`);
  return Number(raw);
}

function orderRows(rows, key, descending, random) {
  if (random) {
    for (let end = rows.length - 1; end > 0; end--) {
      const pick = Math.floor(Math.random() * (end + 1));
      [rows[end], rows[pick]] = [rows[pick], rows[end]];
    }
    return;
  }
  const value = row => {
    if (key === "date") return row.dates.at(descending ? -1 : 0);
    if (key === "author") return row.values.author[0];
    return row[key];
  };
  rows.sort((left, right) => {
    const first = value(left);
    const second = value(right);
    if (first == null || second == null) return Number(first == null) - Number(second == null);
    return collator.compare(first, second) * (descending ? -1 : 1);
  });
}

async function route(request) {
  if (request.method === "OPTIONS") return reply({}, 204);
  if (!["GET", "HEAD"].includes(request.method)) return reply({ error: "GET only" }, 405);
  const { pathname, searchParams: params } = new URL(request.url);
  const path = pathname.replace(/\/$/, "");
  if (path === "/api/v2") return reply({ version: 2, catalogs, endpoints: [...endpoints, "filesize"] });
  if (["/api/health", "/api/v2/health"].includes(path)) return reply({ version: 2, service: "download-site-runtime-api" });
  if (path === "/api/v2/filesize") {
    const filePath = params.get("path");
    check(typeof filePath === "string" && filePath.startsWith("/") && filePath.length <= 1024 && !filePath.includes("\0") && !filePath.split("/").includes(".."), "Invalid path");
    const size = await fetchFileSize(filePath);
    return reply({ path: filePath, size }, 200, size == null);
  }
  const match = path === "/api/query" ? [path, null, "search"] : path.match(/^\/api\/v2\/(?:([^/]+)\/)?([^/]+)$/);
  if (!match || !endpoints.includes(match[2])) return reply({ error: "Not found" }, 404);
  const [, scope, endpoint] = match;
  const requested = [...split(params, "catalog"), ...split(params, "category")];
  if (scope && scope !== "all") {
    check(!requested.length || requested.every(value => value === scope), "Conflicting catalog");
    requested.push(scope);
  }
  check(requested.every(value => value === "all" || catalogs.includes(value)), "Invalid catalog");
  const categories = !requested.length || requested.includes("all") ? catalogs : [...new Set(requested)];
  const catalog = categories.length === catalogs.length ? "all" : categories.join(",");
  const ids = [...split(params, "id"), ...split(params, "ids")];
  check(endpoint !== "record" || ids.length === 1, "record requires one id");
  const now = new Date();
  const filter = query(params, ids, now);
  const sort = params.get("sort") ?? "name";
  const order = params.get("order") ?? "asc";
  check(["name", "author", "date", "id", "random"].includes(sort) && ["asc", "desc"].includes(order), "Invalid sort or order");
  const summary = boolean(params, "summary");
  const includeSizes = boolean(params, "filesize") ?? true;
  const random = boolean(params, "random") || endpoint === "random" || sort === "random";
  const fields = split(params, "fields");
  const offset = integer(params, "offset", 0, 0, Number.MAX_SAFE_INTEGER);
  const pageSize = integer(params, "limit", 10, 1, 100);
  check(random || !params.has("count"), "count requires random results");
  const limit = random ? integer(params, "count", 10, 1, 100) : pageSize;
  const rows = filter((await Promise.all(categories.map(load))).flat());
  if (endpoint === "record") {
    if (!rows.length) return reply({ error: "Record not found" }, 404);
    const result = project(rows[0], summary, fields, now);
    return reply({ catalog, result: includeSizes ? await withFileSizes(result) : result });
  }
  if (Object.hasOwn(facets, endpoint)) {
    const counts = new Map();
    for (const row of rows) {
      const values = facets[endpoint] === "tag" ? effectiveTags(row, now) : row.values[facets[endpoint]];
      for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
    }
    const results = Array.from(counts, ([value, count]) => ({ value, count })).sort((left, right) => right.count - left.count);
    return reply({ catalog, total: rows.length, results });
  }
  orderRows(rows, sort, order === "desc", random);
  const results = rows.slice(offset, offset + limit).map(row => {
    const result = project(row, summary, fields, now);
    if (catalog === "all" && !summary && (!fields.length || fields.includes("catalog"))) result.catalog = row.category;
    return result;
  });
  return reply({ catalog, total: rows.length, offset, limit, results: includeSizes ? await withFileSizes(results) : results }, 200, random);
}

export async function handle(request) {
  try {
    return await route(request);
  } catch (error) {
    if (error instanceof InvalidQuery) return reply({ error: error.message }, 400);
    console.error(error);
    return reply({ error: "Catalog unavailable" }, 503);
  }
}

if (import.meta.main) serve({ port: Number(env.API_PORT || 8787), hostname: env.API_HOST || "127.0.0.1", fetch: handle });
