import { serve, env } from "bun";
import { stat, readFile } from "node:fs/promises";
import { join } from "node:path";
import { prepare, query, project, facets, InvalidQuery, check, split, boolean } from "./catalog.js";

const catalogs = ["mf", "mw", "mwr", "assets", "softendo", "original"];
const endpoints = ["search", "record", "random", ...Object.keys(facets)];
const cache = new Map();
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

async function load(category) {
  const file = category === "original" ? "original-mf" : category;
  const path = join(import.meta.dir, "../public/api", `${file}.json`);
  const { mtimeMs } = await stat(path);
  const cached = cache.get(category);
  if (cached?.mtimeMs === mtimeMs) return cached.pending;
  const pending = readFile(path, "utf8").then(raw => JSON.parse(raw).map((record, index) => prepare(record, category, index)));
  cache.set(category, { mtimeMs, pending });
  try {
    return await pending;
  } catch (error) {
    if (cache.get(category)?.pending === pending) cache.delete(category);
    throw error;
  }
}

function reply(body, status = 200, random = false) {
  return new Response(status === 204 ? null : JSON.stringify({ ok: status < 400, ...body }), { status, headers: {
    "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS", "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": random || status !== 200 ? "no-store" : "public, max-age=60",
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
  if (path === "/api/v2") return reply({ version: 2, catalogs, endpoints });
  if (["/api/health", "/api/v2/health"].includes(path)) return reply({ version: 2, service: "download-site-runtime-api" });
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
  const filter = query(params, ids);
  const sort = params.get("sort") ?? "name";
  const order = params.get("order") ?? "asc";
  check(["name", "author", "date", "id", "random"].includes(sort) && ["asc", "desc"].includes(order), "Invalid sort or order");
  const summary = boolean(params, "summary");
  const random = boolean(params, "random") || endpoint === "random" || sort === "random";
  const fields = split(params, "fields");
  const offset = integer(params, "offset", 0, 0, Number.MAX_SAFE_INTEGER);
  const pageSize = integer(params, "limit", 20, 1, 100);
  check(random || !params.has("count"), "count requires random results");
  const limit = random ? integer(params, "count", pageSize, 1, 100) : pageSize;
  const rows = filter((await Promise.all(categories.map(load))).flat());
  if (endpoint === "record") {
    if (!rows.length) return reply({ error: "Record not found" }, 404);
    return reply({ catalog, result: project(rows[0], summary, fields) });
  }
  if (Object.hasOwn(facets, endpoint)) {
    const counts = new Map();
    for (const row of rows) {
      for (const value of row.values[facets[endpoint]]) counts.set(value, (counts.get(value) || 0) + 1);
    }
    const results = Array.from(counts, ([value, count]) => ({ value, count })).sort((left, right) => right.count - left.count);
    return reply({ catalog, total: rows.length, results });
  }
  orderRows(rows, sort, order === "desc", random);
  const results = rows.slice(offset, offset + limit).map(row => {
    const result = project(row, summary, fields);
    if (catalog === "all" && !summary && (!fields.length || fields.includes("catalog"))) result.catalog = row.category;
    return result;
  });
  return reply({ catalog, total: rows.length, offset, limit, results }, 200, random);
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
