import { spawn } from "node:child_process";
import { lstatSync, readdirSync, watch } from "node:fs";
import { mkdir, readdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { generateImageIndex } from "./generate-image-index.js";
import { resolveDataDir } from "./data-paths.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE_ROOT = resolve(
  process.env.MFD_DEV_CACHE_DIR || join(ROOT, "node_modules", ".cache", "mfdownload-data"),
);
const ACTIVE_API_FILE = join(CACHE_ROOT, "active-api.txt");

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

function readWatchState(filePath) {
  try {
    const details = lstatSync(filePath, { bigint: true });
    return {
      kind: details.isDirectory() ? "dir" : details.isFile() ? "file" : details.isSymbolicLink() ? "symlink" : "other",
      size: details.size,
      mtimeNs: details.mtimeNs,
      ctimeNs: details.ctimeNs,
    };
  } catch {
    return null;
  }
}

function sameWatchState(left, right) {
  if (!left || !right) return left === right;
  return left.kind === right.kind
    && left.size === right.size
    && left.mtimeNs === right.mtimeNs
    && left.ctimeNs === right.ctimeNs;
}

function snapshotDataTree(root) {
  const states = new Map();
  const pending = [root];
  while (pending.length > 0) {
    const directory = pending.pop();
    let entries;
    try {
      entries = readdirSync(directory, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const entryPath = resolve(directory, entry.name);
      const state = readWatchState(entryPath);
      if (!state) continue;
      states.set(entryPath, state);
      if (state.kind === "dir") pending.push(entryPath);
    }
  }
  return states;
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
      await rm(ACTIVE_API_FILE, { force: true });
      const removeCacheDir = async (path) => {
        if (!path) return;
        try {
          await rm(path, {
            recursive: true,
            force: true,
            maxRetries: 5,
            retryDelay: 200,
          });
        } catch (error) {
          console.warn(`[mf-data] Failed to clean cache ${path}:`, error);
        }
      };
      const staleGenerations = await readdir(CACHE_ROOT, { withFileTypes: true });
      await Promise.all(
        staleGenerations
          .filter((entry) => entry.isDirectory() && entry.name.startsWith("generation-"))
          .map((entry) => removeCacheDir(join(CACHE_ROOT, entry.name))),
      );
      let generation = 0;
      let dataRevision = 0;
      let apiJob = null;
      const ownedCacheDirs = new Set();

      const cancelApiJob = async () => {
        const job = apiJob;
        apiJob = null;
        if (!job || job.child.exitCode !== null) return;
        await new Promise((resolveExit) => {
          const done = () => {
            clearTimeout(timer);
            resolveExit();
          };
          job.child.once("close", done);
          job.child.kill();
          const timer = setTimeout(done, 2000);
        });
      };

      const startApiJob = (candidate, imageIndexPath, reason, revision) => {
        const stagingDir = join(candidate, "api-staging");
        const child = spawn(
          process.execPath,
          [
            join(ROOT, "scripts", "generate-api.js"),
            "--data-dir", dataDir,
            "--image-index", imageIndexPath,
            "--api-dir", stagingDir,
          ],
          {
            cwd: ROOT,
            stdio: ["ignore", "ignore", "pipe"],
            windowsHide: true,
          },
        );
        const job = { child, candidate, stagingDir, revision };
        apiJob = job;
        let spawnError = null;
        let stderr = "";
        child.once("error", (error) => {
          spawnError = error;
        });
        child.stderr?.on("data", (chunk) => {
          if (stderr.length < 8192) stderr += chunk.toString();
        });
        child.once("close", async (code) => {
          if (apiJob === job) apiJob = null;
          const isCurrent = candidate === activeCacheDir && revision === dataRevision;
          if (spawnError || code !== 0 || !isCurrent) {
            await rm(stagingDir, { recursive: true, force: true }).catch(() => {});
            if (isCurrent && (spawnError || code !== 0)) {
              const detail = spawnError?.message || stderr.trim() || `exit code ${code}`;
              console.warn(`[mf-data] Static API generation failed (${reason}): ${detail}`);
            }
            return;
          }
          try {
            await rename(stagingDir, join(candidate, "api"));
            if (candidate !== activeCacheDir || revision !== dataRevision) return;
            const pointerTemp = join(CACHE_ROOT, `.active-api-next-${process.pid}-${Date.now()}`);
            try {
              await writeFile(pointerTemp, `${join(candidate, "api")}\n`, "utf8");
              await rename(pointerTemp, ACTIVE_API_FILE);
            } catch (error) {
              await rm(pointerTemp, { force: true }).catch(() => {});
              throw error;
            }
            console.log(`[mf-data] Static API ready (${reason})`);
            for (const oldDir of [...ownedCacheDirs]) {
              if (oldDir === candidate) continue;
              ownedCacheDirs.delete(oldDir);
              setTimeout(() => void removeCacheDir(oldDir), 1000);
            }
          } catch (error) {
            await rm(stagingDir, { recursive: true, force: true }).catch(() => {});
            console.warn(`[mf-data] Failed to publish static API (${reason}):`, error);
          }
        });
      };

      const regenerate = async (reason) => {
        const revision = dataRevision;
        await cancelApiJob();
        const candidate = join(CACHE_ROOT, `generation-${Date.now()}-${++generation}`);
        const imageIndexPath = join(candidate, "image-index.json");
        try {
          await generateImageIndex({ dataDir, outputFile: imageIndexPath });
          activeCacheDir = candidate;
          ownedCacheDirs.add(candidate);
          console.log(`[mf-data] Generated image index (${reason}): ${relative(ROOT, dataDir)}`);
          startApiJob(candidate, imageIndexPath, reason, revision);
        } catch (error) {
          await rm(candidate, { recursive: true, force: true });
          throw error;
        }
      };

      let timer;
      let running = false;
      let rerun = false;
      let startupComplete = false;
      let pendingReason = "";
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

      const scheduleGeneration = (reason) => {
        dataRevision += 1;
        if (!startupComplete) {
          pendingReason = reason;
          return;
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
          void runGeneration(reason);
        }, 400);
      };

      const knownStates = new Map();
      const queuedWatchPaths = [];
      let watcherReady = false;
      const handleWatchPath = (filename) => {
        if (!filename) {
          scheduleGeneration("changed data directory");
          return;
        }
        const filePath = resolve(dataDir, filename.toString());
        if (isIgnoredWatchPath(dataDir, filePath)) return;
        const current = readWatchState(filePath);
        const previous = knownStates.get(filePath);
        if (sameWatchState(current, previous)) return;
        if (current) knownStates.set(filePath, current);
        else {
          knownStates.delete(filePath);
          if (previous?.kind === "dir") {
            const prefix = `${filePath}${sep}`;
            for (const knownPath of knownStates.keys()) {
              if (knownPath.startsWith(prefix)) knownStates.delete(knownPath);
            }
          }
        }
        scheduleGeneration(`changed ${relative(dataDir, filePath)}`);
      };
      const dataWatcher = watch(dataDir, { recursive: true }, (_event, filename) => {
        if (!watcherReady) {
          queuedWatchPaths.push(filename);
          return;
        }
        handleWatchPath(filename);
      });
      dataWatcher.on("error", (error) => {
        console.error("[mf-data] Data directory watcher failed:", error);
      });
      dataWatcher.unref();
      for (const [filePath, state] of snapshotDataTree(dataDir)) {
        knownStates.set(filePath, state);
      }
      watcherReady = true;
      for (const filename of queuedWatchPaths) handleWatchPath(filename);
      server.httpServer?.once("close", () => {
        dataWatcher.close();
        void (async () => {
          const pointerTarget = (await readFile(ACTIVE_API_FILE, "utf8").catch(() => "")).trim();
          const owned = [...ownedCacheDirs];
          await cancelApiJob();
          await Promise.all(owned.map(removeCacheDir));
          if (pointerTarget && owned.some((dir) => pointerTarget === join(dir, "api"))) {
            await rm(ACTIVE_API_FILE, { force: true }).catch(() => {});
          }
        })();
      });

      await regenerate("startup");
      startupComplete = true;
      if (pendingReason) scheduleGeneration(pendingReason);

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
