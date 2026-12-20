import { spawnSync } from "node:child_process";
import { resolveDataDir } from "./data-paths.js";

function runGit(cwd, args, options = {}) {
  return spawnSync("git", ["-C", cwd, ...args], {
    encoding: "utf8",
    stdio: options.inherit ? "inherit" : ["ignore", "pipe", "pipe"],
  });
}

function output(result) {
  return (result.stdout || "").trim();
}

const action = process.argv[2] || "status";
const dataDir = resolveDataDir();
const rootResult = runGit(dataDir, ["rev-parse", "--show-toplevel"]);

if (rootResult.error) {
  console.error(`无法运行 Git：${rootResult.error.message}`);
  process.exit(1);
}

if (rootResult.status !== 0) {
  console.log(`Data directory: ${dataDir}`);
  console.log("Data directory is not a Git working tree; local files are used as-is.");
  process.exit(0);
}

const repo = output(rootResult);
const status = runGit(repo, ["status", "--short", "--branch"]);
const dirtyResult = runGit(repo, ["status", "--porcelain"]);
const shaResult = runGit(repo, ["rev-parse", "--short", "HEAD"]);
const upstreamResult = runGit(repo, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]);
const counts = runGit(repo, ["rev-list", "--left-right", "--count", "HEAD...@{u}"]);
const dirty = output(dirtyResult);
const sha = shaResult.status === 0 ? output(shaResult) : "unknown";
const upstream = upstreamResult.status === 0 ? output(upstreamResult) : "";
const [ahead, behind] = counts.status === 0 ? output(counts).split(/\s+/) : ["unknown", "unknown"];

if (action === "status") {
  console.log(`Data repository: ${repo}`);
  console.log(`Data directory: ${dataDir}`);
  console.log(`Revision: ${sha}`);
  console.log(`Upstream: ${upstream || "(none)"}`);
  console.log(`Ahead: ${ahead || "0"}, behind: ${behind || "0"}`);
  console.log(status.status === 0 ? status.stdout.trim() : "(unavailable)");
  console.log(dirty ? "Working tree contains changes; local development will use them." : "Working tree is clean.");
  process.exit(0);
}

if (action === "pull") {
  if (dirty) {
    console.error("Refusing to pull: the data working tree contains local changes.");
    process.exit(1);
  }
  const result = runGit(repo, ["pull", "--ff-only"], { inherit: true });
  process.exit(result.status ?? 1);
}

console.error(`Unknown action: ${action}`);
process.exit(1);
