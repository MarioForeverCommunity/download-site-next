import { parseVer } from "./Misc.js";
import {
  getAuthorList,
  getSourceDesc,
  getSourceLink,
  getSourceLinkValidity,
  hasDownloadableContent,
} from "./GameUtil.js";
import { getSourceIcon } from "../config.js";
import { showSourceLink } from "./GlobalSettingsUtil.js";
import { formatSmwpVersion, normalizeSmwpVersions } from "./SmwpCatalog.js";

function gameVersionSelection(game, ver) {
  const parsed = parseVer(ver);
  return {
    ...game,
    currentVer: parsed,
    currentVerStr: Object.keys(ver)[0],
    currentVerStrAlt: parsed.ver_alt,
  };
}

function gameDisplayAuthors(game, lan) {
  const authors = getAuthorList(game, lan);
  if (game.category === "mw" && Array.isArray(authors)) return "合作作品";
  return authors;
}

function gameRepoUrl(game) {
  if (game.currentVer?.repo) return game.currentVer.repo;
  return game.repo;
}

function gameHomepageUrl(game, lan) {
  if (game.category === "mw") return game.homepage || null;
  if (game.category !== "mf") return null;
  if (lan === "zh") return game.homepage_zh || game.homepage_en || null;
  return game.homepage_en || game.homepage_zh || null;
}

export function gameSmwpVersionText(game, formatted = false) {
  const versions = normalizeSmwpVersions(game.smwp_ver);
  return (formatted ? versions.map(formatSmwpVersion) : versions).join(" / ");
}

function gameSourceIconName(game, lan) {
  return getSourceIcon(getSourceLink(game, lan)) || "link";
}

function gameSourceLinkVisible(game, lan) {
  return showSourceLink(
    getSourceLink(game, lan),
    !getSourceLinkValidity(game, lan),
  );
}

function sourceDescription(game, lan) {
  return getSourceDesc(game, lan);
}

function sourceIsValid(game, lan) {
  return getSourceLinkValidity(game, lan);
}

function gameHasDownloadableContent(game) {
  return hasDownloadableContent(game);
}

export function useGamePresentation(props, emit) {
  const selectVersion = (ver) => {
    emit("selectVersion", gameVersionSelection(props.game, ver));
  };

  const handleGameNameClick = () => {
    emit("showGameDetail", props.game);
  };

  const handleSourceClick = (event) => {
    const sourceUrl = getSourceLink(props.game, props.lan);
    if (!sourceUrl?.includes("tieba.baidu.com/p/")) return;
    const postId = sourceUrl.match(/\/p\/(\d+)/);
    if (!postId) return;
    if (parseInt(postId[1]) > 6856592056) return;
    event.preventDefault();
    emit("showTiebaDialog", {
      originalUrl: sourceUrl,
      archiveUrl: `https://archive.marioforever.net/post/${postId[1]}`,
    });
  };

  return {
    selectVersion,
    handleGameNameClick,
    handleSourceClick,
    sourceIconName: () => gameSourceIconName(props.game, props.lan),
    sourceLinkVisible: () => gameSourceLinkVisible(props.game, props.lan),
    getDisplayAuthorList: () => gameDisplayAuthors(props.game, props.lan),
    getRepoUrl: () => gameRepoUrl(props.game),
    getHomepageUrl: () => gameHomepageUrl(props.game, props.lan),
    getSourceDescription: () => sourceDescription(props.game, props.lan),
    isSourceValid: () => sourceIsValid(props.game, props.lan),
    hasDownloadableContent: () => gameHasDownloadableContent(props.game),
  };
}
