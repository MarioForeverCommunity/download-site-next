import { watch } from "vue";
import { getAuthorList, getName } from "./GameUtil.js";
import { getSoftendoGameName } from "./SoftendoUtil.js";

export function legacyDetailParam(category) {
  return category === "assets" ? "asset" : "game";
}

export function legacyDetailSlug(entry, category, lan) {
  if (!entry) return null;
  const authors = getAuthorList(entry);
  const name = category === "softendo"
    ? getSoftendoGameName(entry)
    : `${getName(entry, lan)}-${Array.isArray(authors) ? authors.join("-") : authors}`;
  return String(name).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-").replace(/^-+|-+$/g, "");
}

export function useLegacyDetailLink(getEntries, category, getLanguage, open) {
  watch(getEntries, (entries) => {
    const param = legacyDetailParam(category);
    const url = new URL(window.location.href);
    const slug = url.searchParams.get(param);
    if (!slug) return;
    const entry = entries.find(item => legacyDetailSlug(item, category, getLanguage()) === slug);
    if (!entry) return;

    // Claim the URL before opening so duplicate cards for one item only open once.
    // FullscreenModal writes it back when the detail mounts.
    url.searchParams.delete(param);
    window.history.replaceState(window.history.state, "", url);
    open(entry);
  }, { immediate: true });
}
