import { dataLangOf } from "../i18n/index.js";
import { encodeResourceUrl } from "./ResourceUrl.js";

export function mfRatingScore(rating = "") {
  return [...rating].filter((mark) => mark === "★").length + (rating.includes("☆") ? 0.5 : 0);
}

const BASE_URLS = {
  zh: {
    installer: "https://file.marioforever.net/Mario Forever/Mario Forever 全版本下载/安装版/",
    portable: "https://file.marioforever.net/Mario Forever/Mario Forever 全版本下载/绿色版/",
    nsmfInstaller: "https://file.marioforever.net/Mario Forever/New Super Mario Forever 下载/安装版/",
  },
  en: {
    installer: "https://file.marioforever.net/mario-forever/games/original-mf/installer/",
    portable: "https://file.marioforever.net/mario-forever/games/original-mf/portable/",
    nsmfInstaller: "https://file.marioforever.net/mario-forever/games/softendo/installer/",
  },
};

export function getOriginalMfDownloadUrl(version, type, locale) {
  if (!version[type]) return null;
  const urls = BASE_URLS[dataLangOf(locale)];
  const base = type === "installer" && version.nsmf ? urls.nsmfInstaller : urls[type];
  return encodeResourceUrl(base + version[type]);
}
