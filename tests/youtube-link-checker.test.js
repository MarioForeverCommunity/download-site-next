import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  checkYoutubeLinks,
  classifyYoutubeUrl,
  extractYoutubeLinks,
  markInvalidYoutubeLinks,
  probeYoutubeLink,
} from "../scripts/check-youtube-links.js";

const VIDEO_ID = "abcdefghijk";
const BAD_VIDEO_ID = "bbbbbbbbbbb";
const RETRY_VIDEO_ID = "ccccccccccc";

test("YouTube URL classification covers videos, playlists, posts and channels", () => {
  const videoUrls = [
    `https://www.youtube.com/watch?v=${VIDEO_ID}&t=30s`,
    `https://youtu.be/${VIDEO_ID}?si=test`,
    `https://www.youtube.com/shorts/${VIDEO_ID}`,
    `https://www.youtube.com/embed/${VIDEO_ID}`,
    `https://www.youtube.com/live/${VIDEO_ID}`,
    `https://www.youtube-nocookie.com/embed/${VIDEO_ID}`,
    `https://music.youtube.com/watch?v=${VIDEO_ID}`,
  ];
  for (const url of videoUrls) {
    const link = classifyYoutubeUrl(url);
    assert.equal(link.kind, "video");
    assert.equal(link.probeKey, `video:${VIDEO_ID}`);
    assert.equal(link.probeUrl, `https://www.youtube.com/watch?v=${VIDEO_ID}`);
    assert.equal(link.probeMode, "oembed");
  }

  assert.deepEqual(classifyYoutubeUrl("https://www.youtube.com/playlist?list=PL123_abc"), {
    url: "https://www.youtube.com/playlist?list=PL123_abc",
    kind: "playlist",
    probeKey: "playlist:PL123_abc",
    probeUrl: "https://www.youtube.com/playlist?list=PL123_abc",
    probeMode: "page",
    reason: "",
  });
  assert.equal(
    classifyYoutubeUrl("https://www.youtube.com/post/UgkxExample_123").probeKey,
    "post:UgkxExample_123",
  );
  assert.equal(
    classifyYoutubeUrl("https://www.youtube.com/@SomeCreator/featured").probeUrl,
    "https://www.youtube.com/@SomeCreator",
  );
  assert.equal(
    classifyYoutubeUrl("https://www.youtube.com/channel/UC123abc").probeUrl,
    "https://www.youtube.com/channel/UC123abc",
  );
  assert.equal(classifyYoutubeUrl("https://example.com/youtube.com/watch?v=abcdefghijk"), null);
  assert.equal(classifyYoutubeUrl("https://www.youtube.com/watch?v=short").kind, "unsupported");
  const extendedVideo = classifyYoutubeUrl("https://www.youtube.com/watch?v=abcdefghijkl");
  assert.equal(extendedVideo.kind, "video");
  assert.equal(extendedVideo.probeMode, "video-page");
  assert.equal(extendedVideo.probeUrl, "https://www.youtube.com/watch?v=abcdefghijkl");
});

test("link extraction preserves positions, quotes and existing invalid markers", () => {
  const text = [
    `plain: https://youtu.be/${VIDEO_ID}`,
    `marked: "~https://www.youtube.com/watch?v=${VIDEO_ID}"`,
    `markdown: [video](https://www.youtube.com/shorts/${VIDEO_ID})`,
  ].join("\n");
  const links = extractYoutubeLinks(text);
  assert.equal(links.length, 3);
  assert.equal(links[0].marked, false);
  assert.equal(links[1].marked, true);
  assert.equal(links[2].url, `https://www.youtube.com/shorts/${VIDEO_ID}`);
  assert.equal(text.slice(links[0].start, links[0].end), `https://youtu.be/${VIDEO_ID}`);
});

test("marking invalid links adds tildes in place without touching other links", () => {
  const invalidKeys = new Set([`video:${BAD_VIDEO_ID}`]);
  const text = [
    `plain: https://youtu.be/${BAD_VIDEO_ID}`,
    `marked: ~https://www.youtube.com/watch?v=${BAD_VIDEO_ID}`,
    `quoted: "https://www.youtube.com/watch?v=${BAD_VIDEO_ID}&t=10"`,
    `valid: https://www.youtube.com/watch?v=${VIDEO_ID}`,
  ].join("\r\n");
  const expected = [
    `plain: ~https://youtu.be/${BAD_VIDEO_ID}`,
    `marked: ~https://www.youtube.com/watch?v=${BAD_VIDEO_ID}`,
    `quoted: "~https://www.youtube.com/watch?v=${BAD_VIDEO_ID}&t=10"`,
    `valid: https://www.youtube.com/watch?v=${VIDEO_ID}`,
  ].join("\r\n");
  assert.equal(markInvalidYoutubeLinks(text, invalidKeys), expected);
});

test("video probes distinguish unavailable, disabled embedding and uncertain responses", async () => {
  const link = classifyYoutubeUrl(`https://www.youtube.com/watch?v=${VIDEO_ID}`);

  const valid = await probeYoutubeLink(link, {
    fetchImpl: async () => new Response('{"title":"ok"}', { status: 200 }),
  });
  assert.equal(valid.state, "valid");

  const invalid = await probeYoutubeLink(link, {
    fetchImpl: async () => new Response("Bad Request", { status: 400 }),
  });
  assert.equal(invalid.state, "invalid");

  let fallbackCalls = 0;
  const embeddingDisabled = await probeYoutubeLink(link, {
    fetchImpl: async (url) => {
      fallbackCalls += 1;
      if (url.includes("/oembed?")) return new Response("Unauthorized", { status: 401 });
      return new Response('"playabilityStatus":{"status":"OK"}', { status: 200 });
    },
  });
  assert.equal(embeddingDisabled.state, "valid");
  assert.equal(fallbackCalls, 2);

  const privateVideo = await probeYoutubeLink(link, {
    fetchImpl: async (url) => {
      if (url.includes("/oembed?")) return new Response("Unauthorized", { status: 401 });
      return new Response(
        '"playabilityStatus":{"status":"LOGIN_REQUIRED","reason":"This video is private"}',
        { status: 200 },
      );
    },
  });
  assert.equal(privateVideo.state, "invalid");

  const botCheckWithMetadata = await probeYoutubeLink(link, {
    fetchImpl: async (url) => {
      if (url.includes("/oembed?")) return new Response("Unauthorized", { status: 401 });
      return new Response(
        '"playabilityStatus":{"status":"LOGIN_REQUIRED","reason":"Sign in to confirm you’re not a bot"}'
        + '"videoDetails":{"videoId":"abcdefghijk","title":"Existing video"}',
        { status: 200 },
      );
    },
  });
  assert.equal(botCheckWithMetadata.state, "valid");

  const rateLimited = await probeYoutubeLink(link, {
    fetchImpl: async () => new Response("Too Many Requests", { status: 429 }),
  });
  assert.deepEqual(rateLimited, {
    state: "unknown",
    reason: "oEmbed HTTP 429",
    retryable: true,
  });
});

test("page probes use definitive HTTP statuses for posts and channels", async () => {
  const post = classifyYoutubeUrl("https://www.youtube.com/post/UgkxMissing");
  const missingPost = await probeYoutubeLink(post, {
    fetchImpl: async () => new Response("Not Found", { status: 404 }),
  });
  assert.equal(missingPost.state, "invalid");

  const channel = classifyYoutubeUrl("https://www.youtube.com/@Creator/featured");
  const existingChannel = await probeYoutubeLink(channel, {
    fetchImpl: async () => new Response("<html></html>", { status: 200 }),
  });
  assert.equal(existingChannel.state, "valid");
});

test("checking updates YAML files, handles duplicates, and skips marked links", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "mf-youtube-links-"));
  const mainPath = join(dataDir, "list-mf.yaml");
  const extraPath = join(dataDir, "nested", "extra.yml");
  const originalMain = [
    `valid: https://www.youtube.com/watch?v=${VIDEO_ID}`,
    `bad: https://youtu.be/${BAD_VIDEO_ID}`,
    `marked: ~https://www.youtube.com/watch?v=${BAD_VIDEO_ID}`,
    `quoted: "https://www.youtube.com/shorts/${BAD_VIDEO_ID}?feature=share"`,
    `post: https://www.youtube.com/post/UgkxMissing`,
    "",
  ].join("\n");
  const originalExtra = [
    `again: https://www.youtube.com/watch?v=${BAD_VIDEO_ID}`,
    `unknown: https://www.youtube.com/watch?v=${RETRY_VIDEO_ID}`,
    "",
  ].join("\n");
  const calls = [];

  try {
    await mkdir(join(dataDir, "nested"));
    await writeFile(mainPath, originalMain, "utf8");
    await writeFile(extraPath, originalExtra, "utf8");

    const fetchImpl = async (url) => {
      calls.push(url);
      if (url.includes("/post/")) return new Response("Not Found", { status: 404 });
      const videoId = new URL(url).searchParams.get("url")?.match(/v=([A-Za-z0-9_-]+)/)?.[1];
      if (videoId === VIDEO_ID) return new Response('{"title":"ok"}', { status: 200 });
      if (videoId === BAD_VIDEO_ID) return new Response("Bad Request", { status: 400 });
      return new Response("Service Unavailable", { status: 503 });
    };

    const dryRun = await checkYoutubeLinks({
      dataDir,
      dryRun: true,
      fetchImpl,
      retries: 0,
      log: null,
    });
    assert.equal(dryRun.filesScanned, 2);
    assert.equal(dryRun.markedSkipped, 1);
    assert.equal(dryRun.probeCount, 4);
    assert.equal(dryRun.validCount, 1);
    assert.equal(dryRun.invalidCount, 2);
    assert.equal(dryRun.unknownCount, 1);
    assert.equal(dryRun.changes.length, 4);
    assert.deepEqual(dryRun.writtenFiles, []);
    assert.equal(await readFile(mainPath, "utf8"), originalMain);
    assert.equal(calls.filter((url) => url.includes("/oembed?")).length, 3);

    const applied = await checkYoutubeLinks({
      dataDir,
      fetchImpl,
      retries: 0,
      log: null,
    });
    assert.deepEqual(applied.writtenFiles, ["list-mf.yaml", "nested/extra.yml"]);
    const updatedMain = await readFile(mainPath, "utf8");
    const updatedExtra = await readFile(extraPath, "utf8");
    assert.match(updatedMain, new RegExp(`bad: ~https://youtu\\.be/${BAD_VIDEO_ID}`));
    assert.match(updatedMain, new RegExp(`marked: ~https://www\\.youtube\\.com/watch\\?v=${BAD_VIDEO_ID}`));
    assert.match(updatedMain, new RegExp(`quoted: "~https://www\\.youtube\\.com/shorts/${BAD_VIDEO_ID}`));
    assert.match(updatedMain, new RegExp(`valid: https://www\\.youtube\\.com/watch\\?v=${VIDEO_ID}`));
    assert.match(updatedExtra, new RegExp(`again: ~https://www\\.youtube\\.com/watch\\?v=${BAD_VIDEO_ID}`));
    assert.match(updatedExtra, new RegExp(`unknown: https://www\\.youtube\\.com/watch\\?v=${RETRY_VIDEO_ID}`));
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("links that already have a tilde are not probed", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "mf-youtube-marked-"));
  const filePath = join(dataDir, "list-mf.yaml");
  const original = `old: ~https://www.youtube.com/watch?v=${BAD_VIDEO_ID}\n`;
  let calls = 0;

  try {
    await writeFile(filePath, original, "utf8");
    const summary = await checkYoutubeLinks({
      dataDir,
      fetchImpl: async () => {
        calls += 1;
        throw new Error("marked links must not be fetched");
      },
      log: null,
    });
    assert.equal(calls, 0);
    assert.equal(summary.markedSkipped, 1);
    assert.equal(summary.probeCount, 0);
    assert.equal(await readFile(filePath, "utf8"), original);
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("watch-page fallbacks run serially to avoid YouTube bot throttling", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "mf-youtube-serial-"));
  const ids = ["aaaaaaaaaaa", "bbbbbbbbbbb", "ccccccccccc"];
  let activeWatchRequests = 0;
  let maxActiveWatchRequests = 0;

  try {
    await writeFile(
      join(dataDir, "list-mf.yaml"),
      ids.map((id) => `- https://www.youtube.com/watch?v=${id}`).join("\n"),
      "utf8",
    );
    const summary = await checkYoutubeLinks({
      dataDir,
      concurrency: 3,
      retries: 0,
      log: null,
      fetchImpl: async (url) => {
        if (url.includes("/oembed?")) return new Response("Unauthorized", { status: 401 });
        activeWatchRequests += 1;
        maxActiveWatchRequests = Math.max(maxActiveWatchRequests, activeWatchRequests);
        await new Promise((resolvePromise) => setTimeout(resolvePromise, 15));
        activeWatchRequests -= 1;
        return new Response(
          '"playabilityStatus":{"status":"LOGIN_REQUIRED","reason":"Sign in to confirm you’re not a bot"}',
          { status: 200 },
        );
      },
    });
    assert.equal(summary.unknownCount, 3);
    assert.equal(maxActiveWatchRequests, 1);
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("generated MW Cup YAML is never rewritten by the checker", async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "mf-youtube-generated-"));
  const generatedPath = join(dataDir, "list-mwcup.yaml");
  const original = `source_url: https://www.youtube.com/watch?v=${BAD_VIDEO_ID}\n`;

  try {
    await writeFile(join(dataDir, "list-mf.yaml"), "[]\n", "utf8");
    await writeFile(generatedPath, original, "utf8");
    const summary = await checkYoutubeLinks({
      dataDir,
      retries: 0,
      log: null,
      fetchImpl: async () => new Response("Not Found", { status: 404 }),
    });
    assert.equal(summary.changes.length, 0);
    assert.equal(summary.blockedGenerated.length, 1);
    assert.equal(summary.writtenFiles.length, 0);
    assert.equal(await readFile(generatedPath, "utf8"), original);
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});
