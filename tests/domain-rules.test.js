import test from "node:test";
import assert from "node:assert/strict";
import {
  INACTIVE_TAG,
  DEMO_TAG,
  isInactiveMfVersions,
  looksLikeDemoMf,
  withMfAutoTags,
} from "../src/util/MfTagRules.js";
import {
  buildMfFileUrl,
  buildMwLevelFileUrl,
  buildMwLevelFileUrlEn,
  buildMwrLevelFileUrl,
  buildOriginalMfDownloadUrl,
  buildSoftendoInstallerUrl,
  buildSoftendoPortableUrl,
  softendoPortableItems,
} from "../src/util/DownloadRules.js";
import {
  findGameInfo,
  findTitleImageForVersion,
  naturalSort,
  resolveImageMetadata,
  sanitizeName,
} from "../src/util/CatalogImageRules.js";

test("MF auto tags match frontend and API v2 semantics", () => {
  const entry = {
    game: "Demo Example",
    tag: ["Action"],
    ver: [
      { "v1.0": { date: "2024-12-19" } },
      { "v2.0": { date: "2025-06-01", file_name: ["demo-preview.zip"] } },
    ],
  };
  assert.equal(looksLikeDemoMf(entry), true);
  withMfAutoTags(entry, { now: new Date(2026, 11, 20) });
  assert.deepEqual(entry.tag, ["Action", DEMO_TAG]);
  const inactiveEntry = {
    game: "Old Game",
    tag: "Action",
    ver: [{ "v1.0": { date: "2024-12-19" } }],
  };
  withMfAutoTags(inactiveEntry, { now: new Date(2026, 11, 20) });
  assert.deepEqual(inactiveEntry.tag, ["Action", INACTIVE_TAG]);
  assert.equal(
    isInactiveMfVersions([{ version: "v2.0", date: "2025-06-01" }], { now: new Date(2026, 11, 20) }),
    false,
  );
});

test("download URL rules cover catalog-specific paths", () => {
  const mfEntry = { type: "chinese", first_author: "Author" };
  const mfVer = { date: new Date("2020-01-01T00:00:00Z"), repacker: null };
  assert.equal(
    buildMfFileUrl("game.zip", mfVer, mfEntry, "en"),
    "https://file.marioforever.net/mario-forever/games/chinese-fangames/2020/game.zip",
  );
  assert.equal(
    buildMwLevelFileUrl({ author: "Author", smwp_ver: "MW 4.4" }, "level.smwp"),
    "https://file.marioforever.net/Mario Worker/Mario Worker 4.4 作品/Author/level.smwp",
  );
  assert.equal(
    buildMwLevelFileUrlEn({ author: "Author" }, "level.smwl"),
    "https://file.marioforever.net/mario-worker/levels/Author/level.smwl",
  );
  assert.equal(
    buildMwrLevelFileUrl("Author Name", "level file.zip"),
    "https://file.marioforever.net/mario-worker/levels/Author%20Name/level%20file.zip",
  );
  assert.equal(
    buildOriginalMfDownloadUrl({ installer: "mf.exe", nsmf: true }, "installer", "zh"),
    "https://file.marioforever.net/Mario Forever/New Super Mario Forever 下载/安装版/mf.exe",
  );
});

test("repackaged MF downloads use the repackage base URL and work author folder without old-version paths", () => {
  const chineseEntry = { type: "chinese", first_author: "gurcd" };
  const chineseVer = {
    date: new Date("2017-06-26T00:00:00Z"),
    repacker: "戴维宁定理YST",
  };
  assert.equal(
    buildMfFileUrl("old-versions/game.zip", chineseVer, chineseEntry, "zh"),
    "https://file.marioforever.net/Mario Forever/重打包作品/gurcd/game.zip",
  );
  assert.equal(
    buildMfFileUrl("game.zip", chineseVer, chineseEntry, "en"),
    "https://file.marioforever.net/mario-forever/games/repackaged-fangames/gurcd/game.zip",
  );

  const internationalEntry = { type: "international", first_author: "Can't Sleep" };
  const internationalVer = {
    date: new Date("2018-12-01T00:00:00Z"),
    repacker: "JUE13",
  };
  assert.equal(
    buildMfFileUrl("old-versions/demo.zip", internationalVer, internationalEntry, "zh"),
    "https://file.marioforever.net/Mario Forever/重打包作品/Can't Sleep/demo.zip",
  );
  assert.equal(
    buildMfFileUrl("old-versions/demo.zip", internationalVer, internationalEntry, "en"),
    "https://file.marioforever.net/mario-forever/games/repackaged-fangames/Can't Sleep/demo.zip",
  );
});

test("Softendo workers and portable branches share one rule set", () => {
  assert.equal(
    buildSoftendoInstallerUrl("mario", "game.exe", "en", false, "Game"),
    "https://file.marioforever.net/mario-forever/games/softendo/installer/game.exe",
  );
  const items = softendoPortableItems("flash", { exe: ["a.exe", "b.exe"], swf: "a.swf" }, false, "v1", "Game");
  assert.deepEqual(items, [
    { kind: "exe", fileName: "a.exe" },
    { kind: "exe", fileName: "b.exe" },
    { kind: "swf", fileName: "a.swf" },
  ]);
  assert.equal(
    buildSoftendoPortableUrl("flash", "swf", "a.swf", "zh", false, "v1", "Game"),
    "https://file.marioforever.net/Mario Forever/Softendo 其他游戏下载/flash/swf/other/a.swf",
  );
});

test("catalog image metadata uses version titles and author disambiguation", () => {
  const index = {
    "mf-games": {
      Game: [
        { authorKey: "B", dirName: "Game_2", images: ["showcase_10.webp", "showcase_2.webp"] },
        { authorKey: "A", dirName: "Game", images: ["title.webp", "title_v2.webp", "logo.webp", "showcase_2.webp"] },
      ],
    },
  };
  const entry = { game: "Game", author: "A", currentVerStr: "v2.1" };
  const info = findGameInfo(index, "mf-games", entry);
  assert.equal(info.dirName, "Game");
  assert.equal(findTitleImageForVersion(info.images, "v2.1"), "title_v2.webp");
  const metadata = resolveImageMetadata(index, "mf-games", entry);
  assert.equal(metadata.cover, "title_v2.webp");
  assert.deepEqual(metadata.showcase, ["showcase_2.webp"]);
  assert.deepEqual(["showcase_10", "showcase_2", "showcase_1"].sort(naturalSort), [
    "showcase_1", "showcase_2", "showcase_10",
  ]);
  assert.equal(sanitizeName("A:B? C..."), "AB C");
});
