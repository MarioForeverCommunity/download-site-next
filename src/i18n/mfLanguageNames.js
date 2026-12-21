// Common MF language codes, with an explicit name in every interface locale.
// Extend this table alongside the accepted enum in
// `mfdownload-data/scripts/mf-list-schema.yaml` when a new language is needed.
export const MF_LANGUAGE_LOCALE_CODES = ["zh-Hans", "zh-Hant", "en", "pl", "ja", "ko"];

export const MF_LANGUAGE_NAMES = {
  en: { "zh-Hans": "英语", "zh-Hant": "英文", en: "English", pl: "Angielski", ja: "英語", ko: "영어" },
  pl: { "zh-Hans": "波兰语", "zh-Hant": "波蘭文", en: "Polish", pl: "Polski", ja: "ポーランド語", ko: "폴란드어" },
  de: { "zh-Hans": "德语", "zh-Hant": "德文", en: "German", pl: "Niemiecki", ja: "ドイツ語", ko: "독일어" },
  it: { "zh-Hans": "意大利语", "zh-Hant": "義大利文", en: "Italian", pl: "Włoski", ja: "イタリア語", ko: "이탈리아어" },
  fr: { "zh-Hans": "法语", "zh-Hant": "法文", en: "French", pl: "Francuski", ja: "フランス語", ko: "프랑스어" },
  es: { "zh-Hans": "西班牙语", "zh-Hant": "西班牙文", en: "Spanish", pl: "Hiszpański", ja: "スペイン語", ko: "스페인어" },
  pt: { "zh-Hans": "葡萄牙语", "zh-Hant": "葡萄牙文", en: "Portuguese", pl: "Portugalski", ja: "ポルトガル語", ko: "포르투갈어" },
  cs: { "zh-Hans": "捷克语", "zh-Hant": "捷克文", en: "Czech", pl: "Czeski", ja: "チェコ語", ko: "체코어" },
  ru: { "zh-Hans": "俄语", "zh-Hant": "俄文", en: "Russian", pl: "Rosyjski", ja: "ロシア語", ko: "러시아어" },
  ar: { "zh-Hans": "阿拉伯语", "zh-Hant": "阿拉伯文", en: "Arabic", pl: "Arabski", ja: "アラビア語", ko: "아랍어" },
  ro: { "zh-Hans": "罗马尼亚语", "zh-Hant": "羅馬尼亞文", en: "Romanian", pl: "Rumuński", ja: "ルーマニア語", ko: "루마니아어" },
  vi: { "zh-Hans": "越南语", "zh-Hant": "越南文", en: "Vietnamese", pl: "Wietnamski", ja: "ベトナム語", ko: "베트남어" },
  tr: { "zh-Hans": "土耳其语", "zh-Hant": "土耳其文", en: "Turkish", pl: "Turecki", ja: "トルコ語", ko: "튀르키예어" },
  zh: { "zh-Hans": "中文", "zh-Hant": "中文", en: "Chinese", pl: "Chiński", ja: "中国語", ko: "중국어" },
  hu: { "zh-Hans": "匈牙利语", "zh-Hant": "匈牙利文", en: "Hungarian", pl: "Węgierski", ja: "ハンガリー語", ko: "헝가리어" },
  he: { "zh-Hans": "希伯来语", "zh-Hant": "希伯來文", en: "Hebrew", pl: "Hebrajski", ja: "ヘブライ語", ko: "히브리어" },
  ja: { "zh-Hans": "日语", "zh-Hant": "日文", en: "Japanese", pl: "Japoński", ja: "日本語", ko: "일본어" },
  ko: { "zh-Hans": "韩语", "zh-Hant": "韓文", en: "Korean", pl: "Koreański", ja: "韓国語", ko: "한국어" },
};
