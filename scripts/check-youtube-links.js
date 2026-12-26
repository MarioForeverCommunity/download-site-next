import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { load, YAML11_SCHEMA } from "js-yaml";
import { resolveDataDir } from "./data-paths.js";

const OEMBED_ENDPOINT = "https://www.youtube.com/oembed";
const DEFAULT_CONCURRENCY = 4;
const DEFAULT_TIMEOUT_MS = 15000;
const DEFAULT_RETRIES = 3;
const DEFAULT_RETRY_DELAY_MS = 1500;
const GENERATED_YAML_FILES = new Set(["list-mwcup.yaml"]);
const URL_CANDIDATE_PATTERN = /https?:\/\/[^\s<>"'`]+/gi;
const URL_TRAILING_PUNCTUATION = /[.,;:!?'"`)\]}>，。；：！？）】》」』]+$/u;
const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;
const STANDARD_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const REQUEST_HEADERS = {
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "accept-language": "en-US,en;q=0.9",
};

function trimTrailingPunctuation(value) {
  return value.replace(URL_TRAILING_PUNCTUATION, "");
}

function decodePathSegment(value) {
  try {
    return decodeURIComponent(value);
  } catch (_error) {
    return value;
  }
}

function isDomainOrSubdomain(hostname, domain) {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function unsupportedYoutubeLink(url, reason) {
  return {
    url,
    kind: "unsupported",
    probeKey: null,
    probeUrl: null,
    probeMode: null,
    reason,
  };
}

function videoYoutubeLink(url, videoId) {
  const standardId = STANDARD_VIDEO_ID_PATTERN.test(videoId);
  return {
    url,
    kind: "video",
    probeKey: `video:${videoId}`,
    probeUrl: standardId
      ? `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`
      : url,
    probeMode: standardId ? "oembed" : "video-page",
    reason: "",
  };
}

export function classifyYoutubeUrl(rawUrl) {
  const cleanedUrl = trimTrailingPunctuation(String(rawUrl || "").trim());
  if (!cleanedUrl) return null;

  let parsed;
  try {
    parsed = new URL(cleanedUrl);
  } catch (_error) {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  const shortHost = isDomainOrSubdomain(hostname, "youtu.be");
  const youtubeHost = isDomainOrSubdomain(hostname, "youtube.com")
    || isDomainOrSubdomain(hostname, "youtube-nocookie.com");
  if (!shortHost && !youtubeHost) return null;

  const segments = parsed.pathname.split("/").filter(Boolean).map(decodePathSegment);
  const route = (segments[0] || "").toLowerCase();

  if (shortHost) {
    const videoId = segments[0] || "";
    if (!VIDEO_ID_PATTERN.test(videoId) || segments.length > 1) {
      return unsupportedYoutubeLink(cleanedUrl, "无法识别 youtu.be 视频链接");
    }
    return videoYoutubeLink(cleanedUrl, videoId);
  }

  if (route === "watch") {
    const videoId = parsed.searchParams.get("v") || "";
    if (VIDEO_ID_PATTERN.test(videoId)) return videoYoutubeLink(cleanedUrl, videoId);
    const playlistId = parsed.searchParams.get("list") || "";
    if (!videoId && /^[A-Za-z0-9_-]+$/.test(playlistId)) {
      return {
        url: cleanedUrl,
        kind: "playlist",
        probeKey: `playlist:${playlistId}`,
        probeUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
        probeMode: "page",
        reason: "",
      };
    }
    return unsupportedYoutubeLink(cleanedUrl, "watch 链接缺少有效的 v 参数");
  }

  if (route === "shorts" || route === "embed" || route === "live" || route === "v") {
    const videoId = segments[1] || "";
    if (!VIDEO_ID_PATTERN.test(videoId)) {
      return unsupportedYoutubeLink(cleanedUrl, `无法识别 /${route}/ 视频链接`);
    }
    return videoYoutubeLink(cleanedUrl, videoId);
  }

  if (route === "playlist") {
    const playlistId = parsed.searchParams.get("list") || "";
    if (!/^[A-Za-z0-9_-]+$/.test(playlistId)) {
      return unsupportedYoutubeLink(cleanedUrl, "播放列表链接缺少有效的 list 参数");
    }
    return {
      url: cleanedUrl,
      kind: "playlist",
      probeKey: `playlist:${playlistId}`,
      probeUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
      probeMode: "page",
      reason: "",
    };
  }

  if (route === "post") {
    const postId = segments[1] || "";
    if (!/^[A-Za-z0-9_-]+$/.test(postId)) {
      return unsupportedYoutubeLink(cleanedUrl, "社区帖链接缺少有效的帖子 ID");
    }
    return {
      url: cleanedUrl,
      kind: "post",
      probeKey: `post:${postId}`,
      probeUrl: `https://www.youtube.com/post/${encodeURIComponent(postId)}`,
      probeMode: "page",
      reason: "",
    };
  }

  if (route.startsWith("@") && route.length > 1) {
    const handle = segments[0].slice(1);
    return {
      url: cleanedUrl,
      kind: "channel",
      probeKey: `channel:handle:${handle.toLowerCase()}`,
      probeUrl: `https://www.youtube.com/@${encodeURIComponent(handle)}`,
      probeMode: "page",
      reason: "",
    };
  }

  if ((route === "channel" || route === "c" || route === "user") && segments[1]) {
    const identifier = segments[1];
    const keyValue = route === "channel" ? identifier : identifier.toLowerCase();
    return {
      url: cleanedUrl,
      kind: "channel",
      probeKey: `channel:${route}:${keyValue}`,
      probeUrl: `https://www.youtube.com/${route}/${encodeURIComponent(identifier)}`,
      probeMode: "page",
      reason: "",
    };
  }

  return unsupportedYoutubeLink(cleanedUrl, `不支持的 YouTube 路径：${parsed.pathname}`);
}

export function extractYoutubeLinks(text) {
  const links = [];
  for (const match of String(text).matchAll(URL_CANDIDATE_PATTERN)) {
    const url = trimTrailingPunctuation(match[0]);
    const classification = classifyYoutubeUrl(url);
    if (!classification) continue;
    const start = match.index;
    links.push({
      ...classification,
      start,
      end: start + url.length,
      marked: start > 0 && text[start - 1] === "~",
    });
  }
  return links;
}

export function markInvalidYoutubeLinks(text, invalidKeys) {
  const links = extractYoutubeLinks(text);
  const additions = links.filter((link) => (
    !link.marked && link.probeKey && invalidKeys.has(link.probeKey)
  ));
  if (additions.length === 0) return text;

  const parts = [];
  let cursor = 0;
  for (const link of additions) {
    parts.push(text.slice(cursor, link.start), "~");
    cursor = link.start;
  }
  parts.push(text.slice(cursor));
  return parts.join("");
}

function visitStrings(value, visitor) {
  if (typeof value === "string") {
    visitor(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) visitStrings(item, visitor);
    return;
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    for (const item of Object.values(value)) visitStrings(item, visitor);
  }
}

function inspectParsedDocument(document) {
  const supportedKeys = new Set();
  const unsupportedUrls = new Set();
  visitStrings(document, (value) => {
    for (const link of extractYoutubeLinks(value)) {
      if (link.probeKey) supportedKeys.add(link.probeKey);
      else unsupportedUrls.add(link.url);
    }
  });
  return { supportedKeys, unsupportedUrls };
}

async function collectYamlFiles(directory) {
  const files = [];
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectYamlFiles(path));
    } else if (entry.isFile() && /\.ya?ml$/i.test(entry.name)) {
      files.push(path);
    }
  }
  return files;
}

function displayRelative(dataDir, path) {
  return relative(dataDir, path).split(sep).join("/");
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let cursor = 0; cursor < index; cursor += 1) {
    if (text.charCodeAt(cursor) === 10) line += 1;
  }
  return line;
}

function result(state, reason = "", retryable = false) {
  return { state, reason, retryable };
}

async function fetchWithTimeout(fetchImpl, url, options, timeoutMs) {
  return fetchImpl(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
}

async function discardResponseBody(response) {
  try {
    await response.arrayBuffer();
  } catch (_error) {
    // The status code is sufficient when the body cannot be read.
  }
}

function retryableHttpStatus(status) {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

function fetchFailure(error, timeoutMs) {
  const reason = error?.name === "AbortError" || error?.name === "TimeoutError"
    ? `请求超时（${timeoutMs} ms）`
    : `网络请求失败：${error?.message || error}`;
  return result("unknown", reason, true);
}

function classifyWatchPage(html) {
  const statusMatch = html.match(/"playabilityStatus":\s*\{\s*"status":"([^"]+)"/);
  const hasVideoDetails = /"videoDetails":\s*\{\s*"videoId":"[^"]+"/.test(html);
  if (!statusMatch) {
    return hasVideoDetails
      ? result("valid")
      : result("unknown", "视频页面缺少可播放状态信息", true);
  }
  const status = statusMatch[1];
  if (status === "LOGIN_REQUIRED") {
    const statusBlock = html.slice(statusMatch.index, statusMatch.index + 1000);
    if (/"reason":"[^"]*private/i.test(statusBlock) || /"subreason":"[^"]*private/i.test(statusBlock)) {
      return result("invalid", "视频为私密视频");
    }
  }
  if (hasVideoDetails) return result("valid");
  if (status === "OK") return result("valid");
  if (status === "ERROR" || status === "UNPLAYABLE") {
    return result("invalid", `视频页面状态：${status}`);
  }
  if (/not a bot|confirm your age/i.test(html.slice(statusMatch.index, statusMatch.index + 1000))) {
    return result("unknown", "YouTube 要求登录或人机验证，无法确认链接状态", true);
  }
  return result("unknown", `视频页面状态：${status}`, status === "LOGIN_REQUIRED");
}

function withQueryParameter(url, name, value) {
  const parsed = new URL(url);
  parsed.searchParams.set(name, value);
  return parsed.toString();
}

async function probeWatchPage(link, options) {
  const { fetchImpl, timeoutMs, runWatchPageRequest = (task) => task() } = options;
  let response;
  try {
    response = await runWatchPageRequest(() => (
      fetchWithTimeout(
        fetchImpl,
        withQueryParameter(link.probeUrl, "hl", "en"),
        { method: "GET", redirect: "follow", headers: REQUEST_HEADERS },
        timeoutMs,
      )
    ));
  } catch (error) {
    return fetchFailure(error, timeoutMs);
  }

  let html;
  try {
    html = await response.text();
  } catch (error) {
    return fetchFailure(error, timeoutMs);
  }
  if (response.status === 200) return classifyWatchPage(html);
  if (response.status === 404 || response.status === 410) {
    return result("invalid", `视频页面 HTTP ${response.status}`);
  }
  return result(
    "unknown",
    `视频页面 HTTP ${response.status}`,
    retryableHttpStatus(response.status),
  );
}

async function probeOembed(link, options) {
  const { fetchImpl, timeoutMs } = options;
  const endpoint = `${OEMBED_ENDPOINT}?format=json&url=${encodeURIComponent(link.probeUrl)}`;
  let response;
  try {
    response = await fetchWithTimeout(
      fetchImpl,
      endpoint,
      { method: "GET", redirect: "follow", headers: REQUEST_HEADERS },
      timeoutMs,
    );
  } catch (error) {
    return fetchFailure(error, timeoutMs);
  }

  if (response.status === 200) {
    try {
      const payload = await response.json();
      if (payload && typeof payload === "object") return result("valid");
      return result("unknown", "oEmbed 返回了空响应", true);
    } catch (error) {
      if (error?.name === "AbortError" || error?.name === "TimeoutError") {
        return fetchFailure(error, timeoutMs);
      }
      return result("unknown", "oEmbed 返回了无法解析的内容", true);
    }
  }
  await discardResponseBody(response);

  if (response.status === 401 || response.status === 403) {
    return probeWatchPage(link, options);
  }
  if (response.status === 400 || response.status === 404 || response.status === 410) {
    return result("invalid", `oEmbed HTTP ${response.status}`);
  }
  return result(
    "unknown",
    `oEmbed HTTP ${response.status}`,
    retryableHttpStatus(response.status),
  );
}

async function probePage(link, options) {
  const { fetchImpl, timeoutMs } = options;
  let response;
  try {
    response = await fetchWithTimeout(
      fetchImpl,
      link.probeUrl,
      { method: "GET", redirect: "follow", headers: REQUEST_HEADERS },
      timeoutMs,
    );
  } catch (error) {
    return fetchFailure(error, timeoutMs);
  }
  await discardResponseBody(response);

  if (response.status === 200) return result("valid");
  if (response.status === 404 || response.status === 410) {
    return result("invalid", `页面 HTTP ${response.status}`);
  }
  return result(
    "unknown",
    `页面 HTTP ${response.status}`,
    retryableHttpStatus(response.status),
  );
}

export async function probeYoutubeLink(link, options = {}) {
  const probeOptions = {
    fetchImpl: options.fetchImpl || globalThis.fetch,
    timeoutMs: options.timeoutMs || DEFAULT_TIMEOUT_MS,
    runWatchPageRequest: options.runWatchPageRequest,
  };
  if (link.kind === "unsupported") {
    return result("unsupported", link.reason || "不支持的 YouTube 链接");
  }
  if (link.probeMode === "oembed") return probeOembed(link, probeOptions);
  if (link.probeMode === "video-page") return probeWatchPage(link, probeOptions);
  if (link.probeMode === "page") return probePage(link, probeOptions);
  return result("unsupported", `未知的探测方式：${link.probeMode}`);
}

function sleep(durationMs) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, durationMs));
}

function createSerialGate() {
  let tail = Promise.resolve();
  return (task) => {
    const run = tail.then(task, task);
    tail = run.catch(() => {});
    return run;
  };
}

async function probeWithRetry(link, options) {
  const retries = Math.max(0, options.retries ?? DEFAULT_RETRIES);
  const retryDelayMs = Math.max(0, options.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS);
  let check = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    check = await options.probe(link);
    if (!check.retryable || attempt === retries) break;
    if (retryDelayMs > 0) await sleep(retryDelayMs * (2 ** attempt));
  }
  return { ...check, retryable: false };
}

async function runWithConcurrency(items, concurrency, worker) {
  let nextIndex = 0;
  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  const runners = Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      await worker(items[index], index);
    }
  });
  await Promise.all(runners);
}

export async function checkYoutubeLinks(options = {}) {
  const dataDir = resolveDataDir({ dataDir: options.dataDir });
  const dryRun = Boolean(options.dryRun);
  const log = options.log === undefined ? console.log : options.log;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
  const concurrency = options.concurrency || DEFAULT_CONCURRENCY;
  const runWatchPageRequest = createSerialGate();
  const probe = options.probe || ((link) => probeYoutubeLink(link, {
    fetchImpl,
    timeoutMs,
    runWatchPageRequest,
  }));

  const yamlFiles = await collectYamlFiles(dataDir);
  const files = [];
  for (const path of yamlFiles) {
    const text = await readFile(path, "utf8");
    let document;
    try {
      document = load(text, { schema: YAML11_SCHEMA });
    } catch (error) {
      throw new Error(
        `${displayRelative(dataDir, path)} 不是有效的 YAML：${error.message}`,
        { cause: error },
      );
    }
    const { supportedKeys, unsupportedUrls } = inspectParsedDocument(document);
    const allLinks = extractYoutubeLinks(text);
    files.push({
      path,
      relativePath: displayRelative(dataDir, path),
      text,
      links: allLinks.filter((link) => link.probeKey && supportedKeys.has(link.probeKey)),
      unsupported: allLinks.filter((link) => (
        link.kind === "unsupported" && unsupportedUrls.has(link.url)
      )),
    });
  }

  const probes = new Map();
  let markedSkipped = 0;
  for (const file of files) {
    for (const link of file.links) {
      if (link.marked) {
        markedSkipped += 1;
      } else if (!probes.has(link.probeKey)) {
        probes.set(link.probeKey, link);
      }
    }
  }

  const probeEntries = [...probes.entries()];
  const checks = new Map();
  let completed = 0;
  const progressStep = Math.max(1, Math.ceil(probeEntries.length / 10));
  if (log && probeEntries.length > 0) {
    log(`开始探测 ${probeEntries.length} 个唯一 YouTube 链接（并发 ${concurrency}）……`);
  }
  await runWithConcurrency(probeEntries, concurrency, async ([probeKey, link]) => {
    checks.set(probeKey, await probeWithRetry(link, {
      probe,
      retries: options.retries,
      retryDelayMs: options.retryDelayMs,
    }));
    completed += 1;
    if (log && (completed === probeEntries.length || completed % progressStep === 0)) {
      log(`探测进度：${completed}/${probeEntries.length}`);
    }
  });

  const invalidKeys = new Set();
  const validKeys = [];
  const unknown = [];
  for (const [probeKey, link] of probeEntries) {
    const check = checks.get(probeKey);
    if (check.state === "invalid") {
      invalidKeys.add(probeKey);
    } else if (check.state === "valid") {
      validKeys.push(probeKey);
    } else {
      unknown.push({
        probeKey,
        url: link.url,
        reason: check.reason,
      });
    }
  }

  const changes = [];
  const writtenFiles = [];
  const unsupported = [];
  const blockedGenerated = [];
  for (const file of files) {
    const generatedFile = GENERATED_YAML_FILES.has(file.relativePath);
    for (const link of file.unsupported) {
      unsupported.push({
        relativePath: file.relativePath,
        line: lineNumberAt(file.text, link.start),
        url: link.url,
        reason: link.reason,
      });
    }
    for (const link of file.links) {
      if (!link.marked && invalidKeys.has(link.probeKey)) {
        const change = {
          probeKey: link.probeKey,
          relativePath: file.relativePath,
          line: lineNumberAt(file.text, link.start),
          url: link.url,
        };
        if (generatedFile) blockedGenerated.push(change);
        else changes.push(change);
      }
    }
    const updatedText = generatedFile
      ? file.text
      : markInvalidYoutubeLinks(file.text, invalidKeys);
    if (!dryRun && updatedText !== file.text) {
      await writeFile(file.path, updatedText, "utf8");
      writtenFiles.push(file.relativePath);
    }
  }

  return {
    dataDir,
    dryRun,
    filesScanned: files.length,
    totalOccurrences: files.reduce((count, file) => count + file.links.length, 0),
    markedSkipped,
    probeCount: probeEntries.length,
    validCount: validKeys.length,
    invalidCount: invalidKeys.size,
    unknownCount: unknown.length,
    unsupportedCount: unsupported.length,
    changes,
    invalid: probeEntries
      .filter(([probeKey]) => invalidKeys.has(probeKey))
      .map(([probeKey, link]) => ({
        probeKey,
        url: link.url,
        reason: checks.get(probeKey).reason,
      })),
    unknown,
    unsupported,
    blockedGenerated,
    writtenFiles,
  };
}

function parseCliOptions(argv) {
  const options = {
    dryRun: false,
    dataDir: undefined,
    concurrency: DEFAULT_CONCURRENCY,
    timeoutMs: DEFAULT_TIMEOUT_MS,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help" || argument === "-h") {
      options.help = true;
      continue;
    }
    if (argument === "--dry-run" || argument === "-n") {
      options.dryRun = true;
      continue;
    }
    const [flag, inlineValue] = argument.includes("=")
      ? [argument.slice(0, argument.indexOf("=")), argument.slice(argument.indexOf("=") + 1)]
      : [argument, undefined];
    if (flag === "--data-dir" || flag === "--concurrency" || flag === "--timeout") {
      const value = inlineValue ?? argv[index += 1];
      if (!value || value.startsWith("-")) throw new Error(`参数 ${flag} 缺少值`);
      if (flag === "--data-dir") {
        options.dataDir = value;
      } else {
        const number = Number(value);
        if (!Number.isInteger(number) || number < 1) {
          throw new Error(`参数 ${flag} 必须是正整数：${value}`);
        }
        if (flag === "--concurrency") options.concurrency = number;
        else options.timeoutMs = number;
      }
      continue;
    }
    throw new Error(`未知参数：${argument}`);
  }
  return options;
}

function printHelp() {
  console.log("用法：bun scripts/check-youtube-links.js [选项]");
  console.log("");
  console.log("探测数据目录中所有 .yaml / .yml 文件里的 YouTube 链接；");
  console.log("确认失效且未带波浪号的链接会在原位置前添加 ~，已带 ~ 的链接不会探测。");
  console.log("");
  console.log("选项：");
  console.log("  -n, --dry-run           只报告结果，不修改文件");
  console.log("      --data-dir <目录>   指定数据目录（默认 ../mfdownload-data/data）");
  console.log(`      --concurrency <n>   并发探测数（默认 ${DEFAULT_CONCURRENCY}）`);
  console.log(`      --timeout <毫秒>    单个请求超时（默认 ${DEFAULT_TIMEOUT_MS}）`);
  console.log("  -h, --help              显示本帮助");
  console.log("");
  console.log("也可通过 MFD_DATA_DIR 或 DATA_DIR 指定数据目录。");
}

function printSummary(summary) {
  for (const change of summary.changes) {
    const action = summary.dryRun ? "将标记" : "已标记";
    console.log(`${action}：${change.relativePath}:${change.line} ${change.url}`);
  }
  for (const item of summary.unknown) {
    console.warn(`无法确认：${item.url}（${item.reason}）`);
  }
  for (const item of summary.unsupported) {
    console.warn(`未探测（${item.reason}）：${item.relativePath}:${item.line} ${item.url}`);
  }
  for (const item of summary.blockedGenerated) {
    console.warn(`未修改生成文件（请修正输入源或生成脚本）：${item.relativePath}:${item.line} ${item.url}`);
  }

  console.log("");
  console.log(`扫描文件：${summary.filesScanned}`);
  console.log(`YouTube 链接出现次数：${summary.totalOccurrences}`);
  console.log(`已带波浪号而跳过：${summary.markedSkipped}`);
  console.log(`唯一链接探测：${summary.probeCount}`);
  console.log(`有效：${summary.validCount}，失效：${summary.invalidCount}，无法确认：${summary.unknownCount}`);
  if (summary.dryRun) {
    console.log(`模拟完成：将标记 ${summary.changes.length} 处链接，未修改文件。`);
  } else {
    console.log(`已标记 ${summary.changes.length} 处链接，修改 ${summary.writtenFiles.length} 个文件。`);
  }
}

async function main() {
  const options = parseCliOptions(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  const summary = await checkYoutubeLinks(options);
  printSummary(summary);
  if (
    summary.unknownCount > 0
    || summary.unsupportedCount > 0
    || summary.blockedGenerated.length > 0
  ) {
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`探测失败：${error.message}`);
    process.exitCode = 1;
  });
}
