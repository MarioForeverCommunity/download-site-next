import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE_ROOT = resolve(
  process.env.MFD_DEV_CACHE_DIR || join(ROOT, "node_modules", ".cache", "mfdownload-data"),
);
const ACTIVE_API_FILE = join(CACHE_ROOT, "active-api.txt");
const bun = process.env.BUN_BINARY || (process.platform === "win32" ? "bun.exe" : "bun");

function optionValue(argv, name) {
  const withEquals = argv.find((argument) => argument.startsWith(`${name}=`));
  if (withEquals) return withEquals.slice(name.length + 1);
  const index = argv.indexOf(name);
  if (index === -1) return undefined;
  const value = argv[index + 1];
  return value && !value.startsWith("-") ? value : true;
}

function parseArgs(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(
      "用法：bun scripts/dev-all.js [--host <地址>] [--port <端口>] [--strictPort] [--open]\n"
      + "API 服务监听地址通过 API_HOST / API_PORT 设置。",
    );
    return null;
  }
  const host = optionValue(argv, "--host");
  const portValue = optionValue(argv, "--port");
  const port = portValue === undefined ? undefined : Number(portValue);
  if (portValue !== undefined && (!Number.isInteger(port) || port < 1 || port > 65535)) {
    throw new Error(`无效的 Vite 端口：${portValue}`);
  }
  return {
    host: host === true ? true : host,
    port,
    strictPort: argv.includes("--strictPort"),
    open: argv.includes("--open"),
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!options) return;
  const apiHost = process.env.API_HOST || "127.0.0.1";
  const apiPort = process.env.API_PORT || "8787";
  let viteServer = null;
  let apiServer = null;
  let closing = false;

  const stop = async (code = 0) => {
    if (closing) return;
    closing = true;
    process.exitCode = code;
    if (apiServer && apiServer.exitCode === null) {
      apiServer.kill();
      await new Promise((resolveExit) => {
        const timer = setTimeout(() => {
          if (apiServer.exitCode === null) apiServer.kill("SIGKILL");
          resolveExit();
        }, 3000);
        apiServer.once("exit", () => {
          clearTimeout(timer);
          resolveExit();
        });
      });
    }
    if (viteServer) await viteServer.close().catch(() => {});
  };

  process.once("SIGINT", () => void stop(0));
  process.once("SIGTERM", () => void stop(0));

  try {
    await rm(ACTIVE_API_FILE, { force: true });
    viteServer = await createServer({
      server: {
        host: options.host,
        port: options.port,
        strictPort: options.strictPort,
        open: options.open,
      },
    });
    if (closing) {
      await viteServer.close().catch(() => {});
      return;
    }
    apiServer = spawn(bun, ["server/api.js"], {
      cwd: ROOT,
      env: { ...process.env, MFD_API_POINTER: ACTIVE_API_FILE },
      stdio: "inherit",
    });
    apiServer.once("error", (error) => {
      console.error("Failed to start the runtime API server:", error);
      void stop(1);
    });
    apiServer.once("exit", (code) => {
      if (!closing) {
        console.error(`Runtime API server exited${code === null ? "" : ` with code ${code}`}.`);
        void stop(code ?? 1);
      }
    });
    await viteServer.listen();
    if (closing) return;
    viteServer.printUrls();
    console.log(`Runtime API server: http://${apiHost}:${apiPort} (follows active development cache)`);
  } catch (error) {
    console.error("Failed to start development servers:", error);
    await stop(1);
  }
}

await main();
