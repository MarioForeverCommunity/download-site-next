import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MF_LANGUAGE,
  getDeclaredMfLanguages,
  getMfLanguageLabel,
  hasAnyExplicitMfLanguage,
  normalizeMfLanguageCode,
  normalizeMfLanguageInfo,
  normalizeMfLanguages,
} from "../src/util/Misc.js";
import { matchTriStates } from "../src/util/TagUtil.js";
import { prepare, query } from "../server/catalog.js";
import { buildMfRecords } from "../src/util/next/records.js";
import {
  MF_LANGUAGE_LOCALE_CODES,
  MF_LANGUAGE_NAMES,
} from "../src/i18n/mfLanguageNames.js";
import { getLanguageLabel as getSoftendoLanguageLabel } from "../src/util/SoftendoUtil.js";

test("MF language fields normalize multi-language data without adding English", () => {
  assert.equal(DEFAULT_MF_LANGUAGE, "en");
  assert.deepEqual(normalizeMfLanguageInfo(undefined), {
    languages: ["en"],
    specified: false,
  });
  assert.deepEqual(normalizeMfLanguageInfo([]), {
    languages: ["en"],
    specified: false,
  });
  assert.deepEqual(normalizeMfLanguageInfo(["fr"]), {
    languages: ["fr"],
    specified: true,
  });
  assert.deepEqual(normalizeMfLanguageInfo(["FR", "en-US", "fr-FR", "zh_Hant", "zh-CN"]), {
    languages: ["fr", "en", "zh"],
    specified: true,
  });
  assert.equal(normalizeMfLanguageCode("ru-Cyrl"), "ru");
  assert.equal(normalizeMfLanguageCode("not a locale"), null);
  assert.deepEqual(normalizeMfLanguages(["pl", "pl"]), ["pl"]);
});

test("MF language facet visibility depends on explicit source fields", () => {
  assert.equal(hasAnyExplicitMfLanguage([{}, { language: [] }, { language: null }]), false);
  assert.equal(hasAnyExplicitMfLanguage([{}, { language: ["fr"] }]), true);
  assert.equal(hasAnyExplicitMfLanguage([{ language: ["en"] }]), true);
  assert.equal(
    hasAnyExplicitMfLanguage([{ language: ["en"], languageSpecified: false }]),
    false,
  );
  assert.deepEqual(getDeclaredMfLanguages([
    { language: ["en"], languageSpecified: false },
    { language: ["fr"], languageSpecified: true },
  ]), ["fr"]);
  assert.deepEqual(getDeclaredMfLanguages([
    { language: ["en"], languageSpecified: false },
    { language: ["fr", "zh"], languageSpecified: true },
    { language: ["zh"], languageSpecified: true },
  ]), ["fr", "zh"]);
});

test("MF language filters support OR, AND, NOT and preserve non-English declarations", () => {
  const languages = normalizeMfLanguages(["fr", "ru"]);
  assert.deepEqual(languages, ["fr", "ru"]);
  const matches = (states) => matchTriStates(states, (code) => languages.includes(code));
  assert.equal(matches({ ru: "or" }), true);
  assert.equal(matches({ fr: "and", zh: "and" }), false);
  assert.equal(matches({ en: "not" }), true);
  assert.equal(matches({ ru: "not" }), false);
});

test("MF language labels support short locale codes across interface languages", () => {
  const expected = {
    "zh-Hans": ["英语", "波兰语", "中文", "法语", "俄语"],
    "zh-Hant": ["英文", "波蘭文", "中文", "法文", "俄文"],
    en: ["English", "Polish", "Chinese", "French", "Russian"],
    pl: ["Angielski", "Polski", "Chiński", "Francuski", "Rosyjski"],
    ja: ["英語", "ポーランド語", "中国語", "フランス語", "ロシア語"],
    ko: ["영어", "폴란드어", "중국어", "프랑스어", "러시아어"],
  };
  for (const [locale, labels] of Object.entries(expected)) {
    assert.deepEqual(
      ["en", "pl", "zh", "fr", "ru"].map((code) => getMfLanguageLabel(code, locale)),
      labels,
    );
  }
  assert.equal(getMfLanguageLabel(["zh", "en"], "en"), "Chinese, English");
  assert.equal(getMfLanguageLabel("en", "zh"), "英语");
  assert.equal(getMfLanguageLabel("zz", "en"), "zz");
  assert.equal(getSoftendoLanguageLabel(["en", "pl"], "en"), "English, Polish");
});

test("every supported MF language has six explicit localized names", () => {
  assert.deepEqual(Object.keys(MF_LANGUAGE_NAMES), [
    "en", "pl", "de", "it", "fr", "es", "pt", "cs", "ru",
    "ar", "ro", "vi", "tr", "zh", "hu", "he", "ja", "ko",
  ]);
  for (const [code, names] of Object.entries(MF_LANGUAGE_NAMES)) {
    assert.deepEqual(Object.keys(names), MF_LANGUAGE_LOCALE_CODES, `${code} locale keys`);
    for (const locale of MF_LANGUAGE_LOCALE_CODES) {
      assert.equal(typeof names[locale], "string", `${code} ${locale} type`);
      assert.ok(names[locale].trim(), `${code} ${locale} value`);
    }
  }
  assert.deepEqual(MF_LANGUAGE_NAMES.en, {
    "zh-Hans": "英语",
    "zh-Hant": "英文",
    en: "English",
    pl: "Angielski",
    ja: "英語",
    ko: "영어",
  });
  assert.deepEqual(MF_LANGUAGE_NAMES.ko, {
    "zh-Hans": "韩语",
    "zh-Hant": "韓文",
    en: "Korean",
    pl: "Koreański",
    ja: "韓国語",
    ko: "한국어",
  });
  // Korean uses ISO 639-1 `ko`; `kr` is Kanuri and is not in the schema enum.
  assert.equal(Object.hasOwn(MF_LANGUAGE_NAMES, "kr"), false);
});

test("runtime API normalizes MF language values and applies the English default", () => {
  const implicit = prepare({ name: "Implicit English" }, "mf", 0);
  assert.deepEqual(implicit.record.language, ["en"]);
  assert.deepEqual(implicit.values.language, ["en"]);

  const frenchOnly = prepare({ name: "French Only", language: ["fr"] }, "mf", 0);
  assert.deepEqual(frenchOnly.record.language, ["fr"]);
  assert.deepEqual(frenchOnly.values.language, ["fr"]);
});

test("runtime API language filters support MF OR, AND and NOT queries", () => {
  const rows = [
    prepare({ id: "implicit", name: "Implicit English" }, "mf", 0),
    prepare({ id: "french", name: "French Only", language: ["fr"] }, "mf", 1),
    prepare({ id: "both", name: "French and Russian", language: ["fr", "ru"] }, "mf", 2),
  ];
  const matchIds = (search) => {
    const select = query(new URLSearchParams(search), rows.map((row) => String(row.id)));
    return select(rows).map((row) => row.id);
  };
  assert.deepEqual(matchIds("language=fr"), ["french", "both"]);
  assert.deepEqual(matchIds("language_all=fr,ru"), ["both"]);
  assert.deepEqual(matchIds("language_not=en"), ["french", "both"]);
});

test("MF catalog records preserve the effective list and explicit-field flag", () => {
  const base = {
    game: "Example",
    author: "Author",
    ver: [{ v1: { date: new Date("2025-01-01T00:00:00Z"), file_name: "example.zip" } }],
  };
  const records = buildMfRecords([
    { ...base, language: ["en"], languageSpecified: false },
    { ...base, game: "French Only", language: ["fr-FR"] },
    { ...base, game: "Chinese and English", language: ["zh-Hant", "en"] },
  ], "en");
  assert.deepEqual(
    records.map(({ language, languageSpecified }) => ({ language, languageSpecified })),
    [
      { language: ["en"], languageSpecified: false },
      { language: ["fr"], languageSpecified: true },
      { language: ["zh", "en"], languageSpecified: true },
    ],
  );
  assert.deepEqual(
    records.map(({ languageLabel }) => languageLabel),
    ["English", "French", "Chinese, English"],
  );
});
