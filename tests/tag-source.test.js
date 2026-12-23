import test from "node:test";
import assert from "node:assert/strict";
import {
  TAG_METADATA,
} from "../src/util/tagMetadata.js";
import {
  getTagColor,
  getTagDescription,
  getTagLabel,
  packChipRows,
  resolveTag,
} from "../src/util/TagUtil.js";
import { getSourceIcon } from "../src/config.js";
import zhHans from "../src/i18n/locales/zh-hans.js";
import zhHant from "../src/i18n/locales/zh-hant.js";
import en from "../src/i18n/locales/en.js";
import pl from "../src/i18n/locales/pl.js";
import ja from "../src/i18n/locales/ja.js";
import ko from "../src/i18n/locales/ko.js";

test("resolveTag translates labels across all interface locales", () => {
  assert.deepEqual(
    ["zh-Hans", "zh-Hant", "en", "pl", "ja", "ko"].map(
      (locale) => resolveTag("Single Level", locale).label,
    ),
    ["单关", "單一關卡", "Single Level", "Pojedynczy poziom", "単一レベル", "단일 레벨"],
  );
  assert.deepEqual(
    ["zh-Hans", "zh-Hant", "en", "pl", "ja", "ko"].map(
      (locale) => resolveTag("Subscriber Special", locale).label,
    ),
    ["订阅纪念", "訂閱紀念", "Subscriber Special", "Specjalne dla subskrybentów", "登録者記念", "구독자 기념"],
  );
});

test("resolveTag preserves colours, descriptions, and fallbacks", () => {
  assert.deepEqual(resolveTag("Horror", "en").color, getTagColor("Horror", false));
  assert.deepEqual(resolveTag("Horror", "en", true).color, getTagColor("Horror", true));
  assert.equal(resolveTag("Horror", "zh-Hans").description, getTagDescription("Horror", "zh-Hans"));
  assert.equal(resolveTag("Unknown Custom", "pl").label, "Unknown Custom");
  assert.equal(resolveTag("Unknown Custom", "pl").description, "");
  assert.equal(getTagLabel("Single Level", "zh"), "单关");
  assert.equal(getTagLabel("Single Level", "en"), "Single Level");
});

test("legacy and redesigned Chinese use the same unified labels", () => {
  const locales = ["zh-Hans", "zh-Hant", "en", "pl", "ja", "ko"];
  assert.equal(Object.keys(TAG_METADATA).length, 75);
  for (const [key, entry] of Object.entries(TAG_METADATA)) {
    assert.ok(entry.slug, `${key} needs a slug`);
    for (const locale of locales) {
      assert.equal(typeof entry.labels?.[locale], "string", `${key} is missing ${locale}`);
    }
  }
  assert.equal(resolveTag("Overworld", "zh-Hans").label, "地上");
  assert.equal(getTagLabel("Overworld", "zh"), "地上");
  assert.equal(resolveTag("Starland", "zh-Hans").label, "星空");
  assert.equal(getTagLabel("Starland", "zh"), "星空");
  assert.equal(resolveTag("Nightland", "zh-Hans").label, "夜晚");
  assert.equal(getTagLabel("Nightland", "zh"), "夜晚");
});

test("locale catalogues keep UI copy but no tag label tables", () => {
  for (const messages of [zhHans, zhHant, en, pl, ja, ko].map((locale) => locale.messages)) {
    assert.equal(Object.hasOwn(messages, "tag"), false);
    assert.equal(typeof messages.tagGuide?.title, "string");
    assert.equal(typeof messages.tagGuide?.close, "string");
  }
});

test("source icons come from sourceName metadata and retain aliases", () => {
  assert.equal(getSourceIcon("https://youtu.be/video"), "youtube");
  assert.equal(getSourceIcon("https://www.youtube.com/watch?v=1"), "youtube");
  assert.equal(getSourceIcon("https://b23.tv/video"), "bilibili");
  assert.equal(getSourceIcon("https://space.bilibili.com/1"), "bilibili");
  assert.equal(getSourceIcon("https://x.com/user"), "x");
  assert.equal(getSourceIcon("https://mobile.twitter.com/user"), "x");
  assert.equal(getSourceIcon("https://example.com/post"), null);
  assert.equal(getSourceIcon(""), null);
});

test("packChipRows packs greedily and keeps item order", () => {
  const items = ["a", "b", "c", "d", "e"];
  // budget = 100 - 2 = 98; gap = 4
  // a(40) + b(40): 40 + 4 + 40 = 84 <= 98; + c(30) = 118 > 98 -> new row
  // c(30) + d(30): 64 <= 98; + e(50) = 118 > 98 -> new row
  const rows = packChipRows(items, [40, 40, 30, 30, 50], 100);
  assert.deepEqual(rows, [["a", "b"], ["c", "d"], ["e"]]);
});

test("packChipRows keeps an oversized item on its own row", () => {
  assert.deepEqual(packChipRows(["wide", "a"], [150, 20], 100), [["wide"], ["a"]]);
});

test("packChipRows handles empty input and exact fit", () => {
  assert.deepEqual(packChipRows([], [], 100), []);
  // budget = 98: 48 + 4 + 46 = 98 fits exactly
  assert.deepEqual(packChipRows(["x", "y"], [48, 46], 100), [["x", "y"]]);
});
