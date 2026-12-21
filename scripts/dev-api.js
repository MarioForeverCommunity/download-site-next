import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generateCatalogArtifacts } from "./catalog-artifacts.js";
import { resolveDataDir } from "./data-paths.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE_ROOT = join(ROOT, "node_modules", ".cache", "mfdownload-data");
const imageIndexPath = join(CACHE_ROOT, "image-index.json");
const apiDir = join(CACHE_ROOT, "api");

async function main() {
  const dataDir = resolveDataDir();
  await rm(apiDir, { recursive: true, force: true });
  await rm(imageIndexPath, { force: true });
  await generateCatalogArtifacts({ dataDir, apiDir, imageIndexPath });

  const host = process.env.API_HOST || "127.0.0.1";
  const port = process.env.API_PORT || "8787";
  const bun = process.env.BUN_BINARY || (process.platform === "win32" ? "bun.exe" : "bun");
  console.log(`Runtime API data: ${relative(ROOT, apiDir)}`);
  console.log(`Runtime API server: http://${host}:${port}`);

  const child = spawn(bun, ["server/api.js"], {
    cwd: ROOT,
    env: { ...process.env, MFD_API_DIR: apiDir },
    stdio: "inherit",
  });
  child.once("error", (error) => {
    console.error("Failed to start the runtime API server:", error);
    process.exitCode = 1;
  });
  const forwardSignal = (signal) => {
    if (child.exitCode === null && !child.killed) child.kill(signal);
  };
  process.once("SIGINT", () => forwardSignal("SIGINT"));
  process.once("SIGTERM", () => forwardSignal("SIGTERM"));
  child.once("exit", (code) => {
    process.exitCode = code ?? 1;
  });
}

try {
  await main();
} catch (error) {
  console.error("Failed to prepare runtime API data:", error);
  process.exitCode = 1;
}
