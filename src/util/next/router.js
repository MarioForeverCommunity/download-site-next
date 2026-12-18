// Client-side navigation for the redesigned pages.
//
// The seven entries are separate HTML files, so a plain <a> between them
// reloads the whole document: fonts, the design decision, and every shared chunk
// are fetched and re-parsed each time. The legacy design keeps that behaviour —
// this module is only ever loaded by the new design's boot path.
//
// How it works: the boot path mounts a shell that owns a single dynamic
// component. Intercepting an in-app navigation resolves the target entry to its
// page component, updates the URL with history.pushState, and swaps the
// component — no document reload, and the browser back/forward buttons keep
// working through popstate.
//
// Scope: same-origin links to the known entry files only. Anything external,
// anything with a modifier key, and anything carrying `target`/`download` falls
// through to the browser.
import { ref, shallowRef, markRaw, nextTick } from "vue";
import { syncLocaleFromUrl } from "../../i18n/index.js";
import { getLabMergedLevels } from "../Lab.js";

// pageId -> { href, load }
// `href` is the public URL of the entry file; `load` imports the redesigned page
// component lazily so only the pages actually visited are downloaded.
const ROUTES = {
  index: { href: "./", load: () => import("../../pages/next/index/MfIndexNext.vue") },
  "mf-games": { href: "./mf-games.html", load: () => import("../../pages/next/mf-games/MfGamesNext.vue") },
  "mw-levels": { href: "./mw-levels.html", load: () => import("../../pages/next/mw-levels/MwLevelsNext.vue") },
  "mwr-levels": { href: "./mwr-levels.html", load: () => import("../../pages/next/mwr-levels/MwrLevelsNext.vue") },
  assets: { href: "./assets.html", load: () => import("../../pages/next/assets/AssetsNext.vue") },
  engines: { href: "./engines.html", load: () => import("../../pages/next/engines/EnginesNext.vue") },
  "mario-worker": { href: "./mario-worker.html", load: () => import("../../pages/next/mario-worker/MwIndexNext.vue") },
  softendo: { href: "./softendo.html", load: () => import("../../pages/next/softendo/SoftendoNext.vue") },
  about: { href: "./about.html", load: () => import("../../pages/next/about/AboutNext.vue") }
};

export const currentPageId = ref("");
export const pageRevision = ref(0);

const currentComponent = shallowRef(null);

let booting = true;
let defaultPageId = "index";

function labRedirectPageId(pageId) {
  return getLabMergedLevels().value && pageId === "mwr-levels"
    ? "mw-levels"
    : pageId;
}

// Normalise a URL path to the entry file it names. "" and "/" are the index.
function pageIdFromPath(pathname) {
  const file = String(pathname || "").split("/").pop() || "";
  if (!file || file === "index.html") return "index";
  const match = Object.entries(ROUTES).find(([, route]) => {
    const routeFile = route.href.replace("./", "");
    return routeFile === file;
  });
  return match ? match[0] : null;
}

export function pageIdForCurrentUrl() {
  return labRedirectPageId(pageIdFromPath(window.location.pathname) || defaultPageId);
}

/**
 * The page id a link points at, or `null` when the link leaves the SPA.
 *
 * @param {string} href - raw href (resolved against the current document)
 */
export function pageIdForHref(href) {
  let url;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  return labRedirectPageId(pageIdFromPath(url.pathname));
}

/**
 * @param {string} pageId - id from ROUTES
 * @param {object} [options]
 * @param {boolean} [options.replace] - replace the history entry instead of pushing
 * @param {object} [options.query] - query parameters to carry to the target entry
 */
export async function navigateTo(pageId, options = {}) {
  const requestedPageId = pageId;
  pageId = labRedirectPageId(pageId);
  const route = ROUTES[pageId];
  if (!route) return false;
  const redirected = requestedPageId !== pageId;

  // The i18n module resolves its locale once at import time. A link or history
  // entry may carry a different `?lang=`; apply it (and strip the implicit
  // parameter) before the target page's setup resolves the locale again, so
  // soft navigation honours the URL and keeps the address bar clean.
  syncLocaleFromUrl();

  const module = await route.load();
  currentComponent.value = markRaw(module.default);
  currentPageId.value = pageId;

  // A back-guard sentinel is the entry we may be sitting on: an overlay closed
  // itself for this navigation and deliberately left the entry in place (see
  // backGuard.abandonBackGuard). Replacing it with the new page keeps history
  // free of a second copy of the page being left, so "back" behaves like a
  // normal tab switch instead of needing two presses.
  const overSentinel = !!(window.history.state && window.history.state.nxOverlay);

  const target = new URL(route.href, window.location.href);
  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value == null || value === "") target.searchParams.delete(key);
      else target.searchParams.set(key, String(value));
    }
  }

  if (options.replace || overSentinel) {
    // Boot and popstate both land on the entry the address bar already names,
    // so its query string must survive the normalisation: dropping it erased a
    // shared `?id=` deep link before the page could read it. A real navigation
    // to another entry still starts with a clean URL, and an explicit `query`
    // always wins over the current one.
    if (!options.query && (pageIdFromPath(window.location.pathname) === pageId || redirected)) {
      target.search = window.location.search;
    }
    window.history.replaceState({ nxPageId: pageId }, "", target.href);
  } else if (!booting) {
    window.history.pushState({ nxPageId: pageId }, "", target.href);
  }

  // A new page starts at the top, the way a reload would.
  if (!booting && !options.keepScroll) window.scrollTo({ top: 0 });
  booting = false;
  return true;
}

/**
 * Absolute URL of an entry page, optionally carrying query parameters.
 *
 * Unlike `navigateTo`, this only builds the address: callers can point at
 * another entry (a share link to a record's catalog) without leaving the page
 * they are on.
 *
 * @param {string} pageId - id from ROUTES
 * @param {object} [query] - query parameters to set; null / "" removes one
 */
export function buildPageUrl(pageId, query) {
  const route = ROUTES[pageId];
  if (!route || typeof window === "undefined") return "";
  const url = new URL(route.href, window.location.href);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value == null || value === "") url.searchParams.delete(key);
      else url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

// Should this click be handled by the router at all?
function handleableLink(event, anchor) {
  if (!anchor || !anchor.getAttribute) return false;
  if (event.defaultPrevented) return false;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;

  const raw = anchor.getAttribute("href") || "";
  if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:")) return false;

  let url;
  try {
    url = new URL(raw, window.location.href);
  } catch {
    return false;
  }
  if (url.origin !== window.location.origin) return false;
  return pageIdFromPath(url.pathname) !== null;
}

export function getNavigationLink(event) {
  const anchor = event.target.closest ? event.target.closest("a[href]") : null;
  if (!handleableLink(event, anchor)) return null;
  const url = new URL(anchor.getAttribute("href"), window.location.href);
  if (url.hash && url.pathname === window.location.pathname) return null;
  return { anchor, pageId: labRedirectPageId(pageIdFromPath(url.pathname)) };
}

async function onClick(event) {
  const link = getNavigationLink(event);
  if (!link) return;
  const { anchor, pageId } = link;

  // Always take over the click. Clicking the tab you are already on must not
  // fall through to the browser: that performs a real document load, which is
  // exactly what this router exists to avoid.
  event.preventDefault();
  if (pageId === currentPageId.value) {
    if (anchor.matches('.nx-rail-item[aria-current="page"]')) {
      const currentUrl = new URL(window.location.href);
      currentUrl.search = "";
      window.history.replaceState(window.history.state, "", currentUrl.href);
      pageRevision.value += 1;
    }
    await nextTick();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  navigateTo(pageId);
}

function onPopState() {
  const requestedPageId = pageIdFromPath(window.location.pathname);
  const pageId = labRedirectPageId(requestedPageId);
  if (!pageId) return;
  if (requestedPageId !== pageId) {
    navigateTo(requestedPageId, { replace: true, keepScroll: true });
    return;
  }
  if (pageId === currentPageId.value) return;
  navigateTo(pageId, { replace: true, keepScroll: false });
}

/**
 * Boot the redesigned UI: mount the shell for the current entry and wire the
 * router up. Returns the page component that should render first.
 *
 * @param {object} options
 * @param {string} options.pageId - the page this entry normally shows
 */
export async function startRouter({ pageId }) {
  defaultPageId = pageId;
  booting = true;
  document.addEventListener("click", onClick);
  window.addEventListener("popstate", onPopState);
  await navigateTo(pageId, { replace: true });
  booting = false;
  return currentComponent;
}

export { currentComponent };
