import { mkdir, readFile, realpath, rm, stat } from "node:fs/promises";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { generateImageIndex } from "./generate-image-index.js";
import { generateApi } from "./generate-api.js";
import { resolveDataDir } from "./data-paths.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE_ROOT = join(ROOT, "node_modules", ".cache", "mfdownload-data");

const MIME_TYPES = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".yaml": "application/yaml; charset=utf-8",
  ".yml": "application/yaml; charset=utf-8",
};

function resolveInside(root, relativePath) {
  const target = resolve(root, relativePath);
  const base = resolve(root);
  return target === base || target.startsWith(`${base}${sep}`) ? target : null;
}

function isIgnoredWatchPath(dataDir, filePath) {
  const rel = relative(resolve(dataDir), resolve(filePath));
  if (!rel || isAbsolute(rel) || rel === ".." || rel.startsWith(`..${sep}`)) return true;
  const name = basename(rel);
  return name.startsWith(".") || name === "image-index.json" || name.endsWith(".gz") || name.endsWith(".br");
}

async function serveFile(request, response, next, filePath, allowedRoot) {
  if (!["GET", "HEAD"].includes(request.method || "")) {
    next();
    return;
  }

  try {
    const [realFilePath, realRoot] = await Promise.all([
      realpath(filePath),
      realpath(allowedRoot),
    ]);
    if (realFilePath !== realRoot && !realFilePath.startsWith(`${realRoot}${sep}`)) {
      response.statusCode = 403;
      response.setHeader("Cache-Control", "no-store");
      response.end("Forbidden");
      return;
    }
    const details = await stat(filePath);
    if (!details.isFile()) {
      response.statusCode = 404;
      response.setHeader("Cache-Control", "no-store");
      response.end("Not found");
      return;
    }
    response.statusCode = 200;
    response.setHeader("Content-Type", MIME_TYPES[extname(filePath).toLowerCase()] || "application/octet-stream");
    response.setHeader("Content-Length", details.size);
    response.setHeader("Cache-Control", "no-store");
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    response.end(await readFile(filePath));
  } catch {
    response.statusCode = 404;
    response.setHeader("Cache-Control", "no-store");
    response.end("Not found");
  }
}

export default function dataDevPlugin() {
  let activeCacheDir = "";
  let dataDir = "";
  let realDataDir = "";

  return {
    name: "mf-download-data-source",
    apply: "serve",
    async configureServer(server) {
      dataDir = resolveDataDir();
      realDataDir = await realpath(dataDir);
      await mkdir(CACHE_ROOT, { recursive: true });
      let generation = 0;

      const regenerate = async (reason) => {
        const candidate = join(CACHE_ROOT, `generation-${Date.now()}-${++generation}`);
        const apiDir = join(candidate, "api");
        const imageIndexPath = join(candidate, "image-index.json");
        await mkdir(apiDir, { recursive: true });
        try {
          await generateImageIndex({ dataDir, outputFile: imageIndexPath });
          await generateApi({ dataDir, apiDir, imageIndexPath });
          const previous = activeCacheDir;
          activeCacheDir = candidate;
          if (previous && previous !== candidate) {
            setTimeout(() => rm(previous, { recursive: true, force: true }), 1000);
          }
          console.log(`[mf-data] Generated indexes (${reason}): ${relative(ROOT, dataDir)}`);
        } catch (error) {
          await rm(candidate, { recursive: true, force: true });
          throw error;
        }
      };

      await regenerate("startup");

      let timer;
      let running = false;
      let rerun = false;
      const runGeneration = async (reason) => {
        if (running) {
          rerun = true;
          return;
        }
        running = true;
        try {
          do {
            rerun = false;
            await regenerate(reason);
            server.ws.send({ type: "full-reload" });
          } while (rerun);
        } catch (error) {
          console.error("[mf-data] Failed to regenerate indexes:", error);
          server.ws.send({
            type: "error",
            err: {
              message: String(error?.message || error),
              stack: String(error?.stack || ""),
              plugin: "mf-download-data-source",
            },
          });
        } finally {
          running = false;
        }
      };

      const scheduleGeneration = (filePath) => {
        if (!filePath || isIgnoredWatchPath(dataDir, filePath)) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          void runGeneration(`changed ${relative(dataDir, filePath)}`);
        }, 400);
      };

      server.watcher.add(dataDir);
      server.watcher.on("all", (_event, filePath) => scheduleGeneration(filePath));

      server.middlewares.use((request, response, next) => {
        if (!request.url) {
          next();
          return;
        }
        let pathname;
        try {
          pathname = decodeURIComponent(request.url.split("?")[0]);
        } catch {
          response.statusCode = 400;
          response.end("Bad request");
          return;
        }
        if (pathname.split("/").includes("..")) {
          response.statusCode = 400;
          response.end("Bad request");
          return;
        }

        if (pathname === "/data/image-index.json") {
          void serveFile(request, response, next, join(activeCacheDir, "image-index.json"), activeCacheDir);
          return;
        }
        if (pathname.startsWith("/data/")) {
          const filePath = resolveInside(dataDir, pathname.slice("/data/".length));
          if (!filePath) {
            response.statusCode = 400;
            response.end("Bad request");
            return;
          }
          void serveFile(request, response, next, filePath, realDataDir);
          return;
        }
        if (/^\/api\/[^/]+\.json$/.test(pathname)) {
          const filePath = resolveInside(join(activeCacheDir, "api"), pathname.slice("/api/".length));
          if (!filePath) {
            response.statusCode = 400;
            response.end("Bad request");
            return;
          }
          void serveFile(request, response, next, filePath, join(activeCacheDir, "api"));
          return;
        }
        next();
      });
    },
  };
}
