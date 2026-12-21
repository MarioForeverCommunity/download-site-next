import { spawnSync } from "node:child_process";
import { createReadStream, createWriteStream, existsSync, lstatSync, readdirSync } from "node:fs";
import { createGzip, createBrotliCompress, constants as zlibConstants } from "node:zlib";
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build as viteBuild } from "vite";
import { generateCatalogArtifacts } from "./catalog-artifacts.js";
import { compressDataFiles } from "./compress-data.js";
import { resolveDataDir } from "./data-paths.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REQUIRED_DATA_FILES = [
  "list-assets.yaml",
  "list-mf.yaml",
  "list-mw.yaml",
  "list-mwcup.yaml",
  "list-mwr-db.yaml",
  "list-mwr-other.yaml",
  "list-original-mf.yaml",
  "list-softendo.yaml",
  "smwp-versions.yaml",
];
const REQUIRED_API_ENDPOINTS = [
  "assets.json",
  "mf.json",
  "mw.json",
  "mwr.json",
  "original-mf.json",
  "softendo.json",
];

function readGitSha(cwd) {
  const result = spawnSync("git", ["rev-parse", "HEAD"], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return result.status === 0 ? result.stdout.trim() : "";
}

function shortSha(value) {
  return value === "local" ? value : value.slice(0, 12);
}

function isIgnoredDataFile(sourcePath) {
  const name = basename(sourcePath);
  return name === ".DS_Store"
    || name === "image-index.json"
    || name.endsWith(".gz")
    || name.endsWith(".br");
}

async function countFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  let count = 0;
  for (const entry of entries) {
    const entryPath = join(directory, entry.name);
    count += entry.isDirectory() ? await countFiles(entryPath) : 1;
  }
  return count;
}

function validateDataTree(dataDir) {
  for (const required of REQUIRED_DATA_FILES) {
    const filePath = join(dataDir, required);
    if (!existsSync(filePath) || !lstatSync(filePath).isFile()) {
      throw new Error(`Required data file is missing or not a regular file: ${filePath}`);
    }
  }

  const pending = [dataDir];
  while (pending.length > 0) {
    const directory = pending.pop();
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const entryPath = join(directory, entry.name);
      const details = lstatSync(entryPath);
      if (details.isSymbolicLink()) {
        throw new Error(`Symbolic links are not allowed in data: ${relative(dataDir, entryPath)}`);
      }
      if (details.isDirectory()) pending.push(entryPath);
      else if (!details.isFile()) throw new Error(`Unsupported data entry: ${relative(dataDir, entryPath)}`);
    }
  }
}

async function compressJson(filePath) {
  const details = await stat(filePath);
  if (details.size < 5120) return;
  await Promise.all([
    pipeline(
      createReadStream(filePath),
      createGzip({ level: 9 }),
      createWriteStream(`${filePath}.gz`),
    ),
    pipeline(
      createReadStream(filePath),
      createBrotliCompress({
        params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 11 },
      }),
      createWriteStream(`${filePath}.br`),
    ),
  ]);
}

async function bundleServer(outDir) {
  const serverDir = join(outDir, "server");
  const outfile = join(serverDir, "api.js");
  await mkdir(serverDir, { recursive: true });
  const result = spawnSync(
    process.platform === "win32" ? "bun.exe" : "bun",
    ["build", "server/api.js", "--target=bun", "--outfile", outfile],
    { cwd: ROOT, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`Failed to bundle server API:\n${result.stderr || result.stdout}`);
  }
  return serverDir;
}

export async function buildRelease(options = {}) {
  const dataDir = resolve(options.dataDir || resolveDataDir());
  validateDataTree(dataDir);
  const outDir = resolve(ROOT, options.outDir || process.env.MFD_BUILD_OUT_DIR || "dist");
  const siteSha = options.siteSha || process.env.MFD_SITE_SHA || readGitSha(ROOT) || "local";
  const dataSha = options.dataSha || process.env.MFD_DATA_SHA || readGitSha(dataDir) || "local";
  const releaseId = options.releaseId
    || process.env.MFD_RELEASE_ID
    || `${shortSha(siteSha)}-${shortSha(dataSha)}`;
  const createdAt = options.createdAt || process.env.MFD_RELEASE_CREATED_AT || new Date().toISOString();
  const dataPublishedAt = options.dataPublishedAt || process.env.MFD_DATA_PUBLISHED_AT || createdAt;
  const dataTreeSha = options.dataTreeSha || process.env.MFD_DATA_TREE_SHA || dataSha;
  const siteOrigin = options.siteOrigin || process.env.MFD_SITE_ORIGIN || undefined;
  const reuseSiteFrom = options.reuseSiteFrom || process.env.MFD_REUSE_SITE_FROM || "";
  let reuseSiteDir = "";
  if (reuseSiteFrom) {
    reuseSiteDir = resolve(reuseSiteFrom);
    if (
      outDir === reuseSiteDir
      || outDir.startsWith(`${reuseSiteDir}${sep}`)
      || reuseSiteDir.startsWith(`${outDir}${sep}`)
    ) {
      throw new Error("The reused release and the output directory must not overlap.");
    }
    const previousManifest = JSON.parse(await readFile(join(reuseSiteDir, "manifest.json"), "utf8"));
    if (previousManifest.siteSha !== siteSha) {
      throw new Error(
        `Cannot reuse site assets: release siteSha ${previousManifest.siteSha} does not match ${siteSha}.`,
      );
    }
    for (const required of ["index.html", "server/api.js"]) {
      if (!existsSync(join(reuseSiteDir, required))) {
        throw new Error(`Cannot reuse site assets: ${required} is missing from ${reuseSiteDir}.`);
      }
    }
  }

  console.log(`Building release ${releaseId}`);
  console.log(`  site ${siteSha}`);
  console.log(`  data ${dataSha} (${dataDir})`);
  if (reuseSiteDir) {
    console.log(`  reusing frontend and server bundle from ${reuseSiteDir}`);
  }

  await rm(outDir, { recursive: true, force: true });
  if (reuseSiteDir) {
    await mkdir(outDir, { recursive: true });
    const reusableEntries = (await readdir(reuseSiteDir))
      .filter((name) => name !== "data" && name !== "api" && name !== "manifest.json");
    await Promise.all(
      reusableEntries.map((name) => cp(
        join(reuseSiteDir, name),
        join(outDir, name),
        { recursive: true, force: true },
      )),
    );
  } else {
    await viteBuild({
      root: ROOT,
      mode: "production",
      build: { outDir, emptyOutDir: true },
    });
  }

  const distData = join(outDir, "data");
  const distApi = join(outDir, "api");
  await rm(distData, { recursive: true, force: true });
  await rm(distApi, { recursive: true, force: true });
  await cp(dataDir, distData, {
    recursive: true,
    force: true,
    filter: (sourcePath) => !isIgnoredDataFile(sourcePath),
  });

  const imageIndexPath = join(distData, "image-index.json");
  await generateCatalogArtifacts({
    dataDir: distData,
    apiDir: distApi,
    imageIndexPath,
    ...(siteOrigin ? { siteOrigin } : {}),
  });
  await compressDataFiles({ dataDir: distData });
  const generatedJsonFiles = [
    imageIndexPath,
    ...(await readdir(distApi))
      .filter((name) => name.endsWith(".json"))
      .map((name) => join(distApi, name)),
  ];
  await Promise.all(generatedJsonFiles.map(compressJson));
  if (!reuseSiteDir) await bundleServer(outDir);

  const apiIndex = JSON.parse(await readFile(join(distApi, "index.json"), "utf8"));
  const imageIndex = JSON.parse(await readFile(imageIndexPath, "utf8"));
  for (const endpoint of REQUIRED_API_ENDPOINTS) {
    if (!apiIndex.endpoints.some((item) => item.file === endpoint && item.count > 0)) {
      throw new Error(`Generated API endpoint is missing or empty: ${endpoint}`);
    }
  }
  const manifest = {
    schemaVersion: 1,
    generatorVersion: JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")).version,
    releaseId,
    siteSha,
    dataSha,
    dataTreeSha,
    dataPublishedAt,
    createdAt,
    counts: {
      dataFiles: await countFiles(distData),
      apiEndpoints: apiIndex.endpoints.length,
      imageCatalogs: Object.keys(imageIndex).length,
    },
  };
  await writeFile(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  if (!existsSync(join(outDir, "index.html")) || !existsSync(join(outDir, "server/api.js"))) {
    throw new Error("Release output is incomplete");
  }
  console.log(`Release written to ${relative(ROOT, outDir) || outDir}`);
  return manifest;
}

const isMain = process.argv[1]
  && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  buildRelease().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
