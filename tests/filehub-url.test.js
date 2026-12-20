import test from "node:test";
import assert from "node:assert/strict";
import {
  extractFileHubPath,
  hasInvalidUrlMarker,
  isFileHubLink,
  unwrapInvalidUrl,
} from "../src/util/DownloadRules.js";

test("file hub host checks ignore invalid markers but require the exact host", () => {
  assert.equal(isFileHubLink("https://file.marioforever.net/a.zip"), true);
  assert.equal(isFileHubLink("~https://file.marioforever.net/a.zip"), true);
  assert.equal(isFileHubLink("https://FILE.MARIOFOREVER.NET/a.zip"), true);
  assert.equal(isFileHubLink("https://file.marioforever.net.example/a.zip"), false);
  assert.equal(isFileHubLink("https://example.com/file.marioforever.net/a.zip"), false);
  assert.equal(isFileHubLink("not a url"), false);
  assert.equal(isFileHubLink(""), false);
});

test("file hub paths are decoded and /d/ direct links are unwrapped", () => {
  assert.equal(extractFileHubPath("https://file.marioforever.net/a/b.zip"), "/a/b.zip");
  assert.equal(extractFileHubPath("https://file.marioforever.net/d/a/b.zip"), "a/b.zip");
  assert.equal(
    extractFileHubPath("https://file.marioforever.net/%E4%B8%AD%E6%96%87/file%20name.zip"),
    "/中文/file name.zip",
  );
  assert.equal(extractFileHubPath("~https://file.marioforever.net/d/a.zip"), "a.zip");
  assert.equal(extractFileHubPath("https://example.com/a.zip"), null);
  assert.equal(extractFileHubPath("https://file.marioforever.net/%E0%A4%A"), null);
});

test("invalid marker helpers preserve explicit flags and tilde prefixes", () => {
  assert.deepEqual(unwrapInvalidUrl("~https://example.com"), {
    url: "https://example.com",
    invalid: true,
  });
  assert.deepEqual(unwrapInvalidUrl("https://example.com"), {
    url: "https://example.com",
    invalid: false,
  });
  assert.equal(hasInvalidUrlMarker("~https://example.com", false), true);
  assert.equal(hasInvalidUrlMarker("https://example.com", true), true);
  assert.equal(hasInvalidUrlMarker("https://example.com", false), false);
});
