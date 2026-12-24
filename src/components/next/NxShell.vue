<script setup>
// App shell for the redesigned pages.
//
// Layout mirrors a catalog tool rather than a marketing page: a slim warm-grey
// navigation rail (which also carries the footer, so the content column ends
// where the records end), a white content canvas, a topbar holding the page
// title, the two searches and the global actions, and a secondary filter pane
// next to the results.
//
// The legacy design stays one click away, but the hand-off moved into "Global
// settings" — a permanent topbar button advertising a second design was louder
// than the catalog itself.
//
// Every string here comes from the i18n catalogues (src/i18n/locales/*), and the
// language menu is built from the locale registry: adding a language file adds a
// menu entry, it does not touch this component.
import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue";
import { navTop, topBar, siteVersion } from "../../config.js";

import { getTheme, toggleTheme } from "../../util/Theme.js";
import { isPhoneDevice } from "../../util/Misc.js";
import { getLabMergedLevels, getLabSingleColumnCards } from "../../util/Lab.js";
import {
  getLocale,
  dataLangOf,
  localeNeedsConversion,
  localizedField,
  localeInfo,
  normalizeLocale,
  tFor
} from "../../i18n/index.js";
import {
  entryForPage,
  isEntryVisible,
  localeForEntry,
  localizedNavLabel,
  nextNavEntry,
} from "../../util/next/pageLocale.js";
import { shellConfig } from "../../util/next/shellStore.js";
import { getDataPublishedAt } from "../../util/next/releaseInfo.js";
import { formatLocalDateTime } from "../../util/DateUtil.js";
import { readStoredString, writeStoredString } from "../../util/StorageUtil.js";

import ChangelogDrawer from "./ChangelogDrawer.vue";
import NxDocDrawer from "./NxDocDrawer.vue";
import NxSettings from "./NxSettings.vue";
import NxIcon from "./NxIcon.vue";
import NxTooltipLayer from "./NxTooltipLayer.vue";
import TagTipLayer from "../TagTipLayer.vue";
import { lockScroll } from "../../util/next/scrollLock.js";
import { pushBackGuard, abandonBackGuard } from "../../util/backGuard.js";
import { currentPageId, navigateTo, pageIdForHref, pageRevision } from "../../util/next/router.js";

const props = defineProps({
  pageId: {
    type: String,
    required: true
  },
  // Interface locale the page publishes. Empty means "whatever the visitor
  // chose"; the shell then resolves it against the page's own capability.
  locale: {
    type: String,
    default: ""
  },
  title: {
    type: String,
    default: ""
  },
  // Catalog pages supply a search model; doc pages leave it out and the topbar
  // shows only the page title and the global actions.
  search: {
    type: Object,
    default: null
  },
  // Catalog write-up shown in a side drawer from a topbar button: the pages own
  // their markdown, the shell only presents it.
  doc: {
    type: Object,
    default: null
  },
  docTitle: {
    type: String,
    default: ""
  },
  docUpdated: {
    type: String,
    default: ""
  },
  // Softendo entries have no authors (the catalog's "series" column borrows the
  // author slot), so that page hides the second search box.
  showAuthorSearch: {
    type: Boolean,
    default: true
  },
  showRandom: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(["changeLocale", "random"]);

// The build timestamp was lost when the footer moved into the rail; restore it
// alongside the version so the rail carries the same provenance as before.
const buildTimeText = (() => {
  try {
    return formatLocalDateTime(BUILD_TIME);
  } catch (_e) {
    return "";
  }
})();
const dataUpdated = ref("");

// Short commit hash of the build, linked to that exact commit on GitHub. The
// full hash is injected at build time; the link needs the full one while the
// label reads as the familiar seven characters.
const commitHash = typeof COMMIT_HASH === "string" ? COMMIT_HASH : "";
const commitShort = commitHash ? commitHash.slice(0, 7) : "";
const commitUrl = commitHash
  ? `https://github.com/MarioForeverCommunity/download-site-next/commit/${commitHash}`
  : null;

const pageEntry = computed(() => entryForPage(props.pageId));
const labMergedLevels = getLabMergedLevels();
const labSingleColumnCards = getLabSingleColumnCards();

// The locale the whole shell renders in. The page resolves it against the
// documents it actually has and publishes it; only if a page has not published
// one yet do we fall back to the config.js flags.
const displayLocale = computed(() => normalizeLocale(props.locale)
  || localeForEntry(getLocale(), pageEntry.value));

// Content language: which of the site's written languages the records and
// markdown are in (`zh` / `en`). Several legacy branches key off this rather than
// off the interface language — the legal notice, the brand logo, the status link.
const contentLang = computed(() => dataLangOf(displayLocale.value));

const t = (key, params) => tFor(displayLocale.value, key, params);

// Traditional Chinese interface (the locale that reads Simplified data through
// the converter). `show_zh_hant` keys off it, not off `zh` as a whole: an entry
// aimed at the mainland audience only has to disappear from the 繁體 rail.
const isTraditionalUi = computed(() => localeNeedsConversion(displayLocale.value));

// Only the Simplified Chinese interface counts as "Chinese" for the pieces that
// are deliberately localised to a single audience. Traditional Chinese reads the
// same Simplified data but presents the international variant.
const isSimplifiedUi = computed(() => contentLang.value === "zh" && !isTraditionalUi.value);

// The rail's brand mark follows the interface, not the written content language:
// Traditional Chinese uses the international logo like English / Polski.
const brandLogoSrc = computed(() => (isSimplifiedUi.value
  ? "./images/logo_new.png"
  : "./images/logo2_hd.png"));

// `show_new` / `show_zh_hant` / `show_zh` / `show_en` are resolved in one place
// (util/next/pageLocale.js); only the language used for the check differs.
//
// The rail's own catalog links follow English/Polish on a Traditional Chinese
// interface: the English-only engines page is shown, and the Chinese-only
// level/assets catalogs are not. External site links keep the Chinese/English
// visibility rules (and their `show_zh_hant` switches), so the 繁體 rail can
// carry both sets without contradiction.
const navContentLang = computed(() => (isTraditionalUi.value ? "en" : contentLang.value));

const entryVisible = (item, language = contentLang.value) => isEntryVisible(item, {
  contentLang: language,
  traditionalUi: isTraditionalUi.value,
});

const navEntries = computed(() => navTop
  .filter((item) => !(labMergedLevels.value && item.id === "mwr-levels"))
  .filter((item) => entryVisible(item, navContentLang.value))
  .map(nextNavEntry));
const externalLinks = computed(() => topBar.filter((item) => entryVisible(item)));

// Labels of config.js entries: `option` / `option_alt` (rail) and `name` /
// `name_alt` (external links) are resolved with the locale's own field chain, so
// a locale can add `option_ru` later without touching this file.
function label(item, key) {
  return localizedNavLabel(item, key, displayLocale.value) || localizedField(item, key, displayLocale.value) || item[key] || "";
}

// Redesigned-only names follow the field this locale already reads for the same
// label (`name_zh_hant_new`, `option_zh_new`, `option_alt_new`, …), then fall
// back to exact locale → content language → English → bare `<base>_new`, so a new
// locale needs no code change. Values are authored, not machine-converted.
function newField(item, base, code) {
  const info = localeInfo(code);
  // Config suffixes are snake_case (`zh_hant`), locale codes are `zh-Hant`.
  const suffix = (value) => value.toLowerCase().replace(/-/g, "_");
  // English and Polish read the English label through `_alt`, so their redesigned
  // wording lives in `option_alt_new` / `name_alt_new` rather than `_en_new`.
  const fields = info.fields || ["_en", "_alt", ""];
  const used = fields.find((value) => item[base + value]) || "";
  return (used && item[`${base}${used}_new`])
    || item[`${base}_${suffix(info.code)}_new`]
    || item[`${base}_${suffix(info.data)}_new`]
    || item[`${base}_en_new`]
    || item[`${base}_new`]
    || "";
}

// The Chinese rail can carry a fuller name for a catalog than the legacy
// header's short `option` ("Mario Forever 作品目录" vs "MF 作品目录"), and the
// English / Polish rails have their own `option_alt_new`. Traditional Chinese
// reads the same Simplified data, so it must not pick up `option_zh_new` through
// the content-language fallback; it keeps its own authored label.
function optionLabel(item) {
  const translated = localizedNavLabel(item, "option", displayLocale.value);
  const redesigned = isTraditionalUi.value ? "" : newField(item, "option", displayLocale.value);
  return translated || redesigned || label(item, "option");
}

// Rail-only wording. `name_*_new` describes the same destination more fully, so
// it takes precedence over the shared `name` in the redesigned UI. The legacy
// design ignores these fields entirely.
const externalLabels = {
  ja: {
    "https://www.marioforever.net/": "中国のMario Foreverコミュニティ",
    "https://discord.com/invite/pfnbfwRhUH": "Mario Forever CaféのDiscordサーバー",
    "https://discord.gg/VwgV6GmwXv": "Cloud LoungeのDiscordサーバー",
    "https://file.marioforever.net/": "Mario Foreverコミュニティファイルハブ",
  },
  ko: {
    "https://www.marioforever.net/": "중국 Mario Forever 커뮤니티",
    "https://discord.com/invite/pfnbfwRhUH": "Mario Forever Café Discord 서버",
    "https://discord.gg/VwgV6GmwXv": "Cloud Lounge Discord 서버",
    "https://file.marioforever.net/": "Mario Forever 커뮤니티 파일 허브",
  },
  pl: {
    "https://www.marioforever.net/": "Chińskie forum Mario Forever",
    "https://discord.com/invite/pfnbfwRhUH": "Serwer Discord Mario Forever Café",
    "https://discord.gg/VwgV6GmwXv": "Serwer Discord Cloud Lounge",
  },
};

function newLabel(item) {
  return externalLabels[displayLocale.value]?.[item.link]
    || newField(item, "name", displayLocale.value) || label(item, "name");
}

const CATALOG_PAGE_IDS = new Set([
  "mf-games",
  "mw-levels",
  "mwr-levels",
  "assets",
  "softendo",
]);

const NAV_ICONS = {
  index: "home",
  "mf-games": "list",
  "mw-levels": "hammer",
  "mwr-levels": "shapes",
  assets: "layers",
  engines: "gears",
  "mario-worker": "cube",
  softendo: "grid",
};

const theme = getTheme();

// ── menus ────────────────────────────────────────────────────
const openMenu = ref(null); // 'lang' | 'settings' | 'rail-links' | null
const showChangelog = ref(false);
const settingsOpen = ref(false);
const docOpen = ref(false);
const rootRef = ref(null);
const railLinksTrigger = ref(null);
const railLinksMenuStyle = ref({});
// Real phones expand the rail into a full-window panel; other narrow devices
// keep the original drawer.
const railOpen = ref(false);
const railModeChanging = ref(false);
let railModeChangeFrame = null;

// The lab switch takes effect immediately. Re-mount the current catalog in the
// SPA instead of reloading the document; an MWR page redirects into the merged
// MW catalog, replacing its history entry just like the old startup redirect.
watch(labMergedLevels, (enabled) => {
  if (currentPageId.value === "mwr-levels" && enabled) {
    if (settingsOpen.value) {
      abandonBackGuard();
      settingsOpen.value = false;
    }
    navigateTo("mwr-levels", { replace: true });
    return;
  }
  if (currentPageId.value === "mw-levels") pageRevision.value += 1;
});

// ── desktop rail collapse ────────────────────────────────────
// On desktop the rail can switch to a compact icon-only navigation strip. The
// brand mark and icon-bearing destinations stay available; phone and compact
// drawers ignore this presentation choice. The choice is remembered so it
// survives page switches and reloads.
const RAIL_COLLAPSED_KEY = "railCollapsed";

function readRailCollapsed() {
  return readStoredString(RAIL_COLLAPSED_KEY) === "1";
}

const railCollapsed = ref(readRailCollapsed());

watch(railCollapsed, (value) => {
  writeStoredString(RAIL_COLLAPSED_KEY, value ? "1" : "0");
});

// The catalog's results bar sticks directly beneath the topbar. On a phone the
// topbar wraps to two rows (title + actions, then the two searches) and doc
// pages have no searches at all, so its height cannot be a constant; it is
// measured here and published as a custom property that NxCatalog's bar reads
// as its sticky offset.
const topbarRef = ref(null);
let topbarObserver = null;

function syncTopbarHeight() {
  if (!rootRef.value || !topbarRef.value) return;
  const height = topbarRef.value.getBoundingClientRect().height;
  rootRef.value.style.setProperty("--nx-topbar-h", `${height}px`);
}

// The rail becomes a full-window panel on phones or a drawer on other narrow
// screens. While it is open the page
// behind must not scroll, exactly like the other overlays.
// The Android back button closes the rail drawer instead of leaving the page.
let releaseBack = null;

watch(railOpen, (open) => {
  lockScroll(open);
  if (open) {
    releaseBack = pushBackGuard(() => { railOpen.value = false; });
  } else if (releaseBack) {
    releaseBack();
    releaseBack = null;
  }
  // Scrim taps, nav clicks and the gesture itself all close the drawer; drop the
  // drag bookkeeping so the next opening starts from rest.
  if (!open) resetRailDrag();
});

// ── phone rail: swipe it open or closed ──────────────────────
// A left swipe on the open panel (or its scrim) pulls it away. A right swipe on
// the page pulls it in; the browser's left-edge history gesture keeps its own
// narrow start zone. The rail follows the finger and the scrim fades with it;
// release either snaps back or completes the slide. Vertical intent is left to
// the browser so the page and rail can still scroll.
const RAIL_OPEN_EDGE_GUARD = 32;
const RAIL_AXIS_LOCK_DISTANCE = 10;
const RAIL_AXIS_LOCK_MARGIN = 4;
// Links and buttons can be swipe origins too; the capture-phase handler below
// swallows their click only after a horizontal drag has actually begun.
const RAIL_OPEN_IGNORE_SELECTOR = "input:not([type='search']), textarea, select, [contenteditable='true'], .nx-gallery, .nx-entry-media";
const railRef = ref(null);
const railDragX = ref(0);
const railDragging = ref(false);
const railWidth = ref(0);
let railDrag = null;
// Releasing a drag produces a click. It is the tail of the gesture, not a
// choice, so it must not follow a link or dismiss a panel that is snapping back.
let railClickBlockedUntil = 0;

// Both values ride on the root as custom properties: the rail reads the drag
// offset through its transform, the scrim reads the matching opacity. Keeping
// them off the rail's own inline style means the scrim still fades out with the
// `nx-fade` transition once the drawer is dismissed.
const railDragStyle = computed(() => {
  if (!railDragging.value) return {};
  const width = railWidth.value || 1;
  return {
    "--nx-rail-drag": `${railDragX.value}px`,
    "--nx-rail-scrim-opacity": String(Math.max(0, Math.min(1, 1 + railDragX.value / width)))
  };
});

function railHorizontalIntent(dx, dy) {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  return Math.max(absX, absY) >= RAIL_AXIS_LOCK_DISTANCE
    && absX > absY + RAIL_AXIS_LOCK_MARGIN;
}

function preventRailTouchScroll(event) {
  const drag = railDrag;
  if (!drag || !event.cancelable) return;
  const touch = event.touches && event.touches[0];
  if (!touch) return;
  const dx = touch.clientX - drag.startX;
  const dy = touch.clientY - drag.startY;
  if (drag.active || railHorizontalIntent(dx, dy)) event.preventDefault();
}

function resetRailDrag() {
  document.removeEventListener("touchmove", preventRailTouchScroll);
  railDrag = null;
  railDragging.value = false;
  railDragX.value = 0;
}

function canStartRailOpen(event) {
  if (event.clientX <= RAIL_OPEN_EDGE_GUARD) return false;
  const target = event.target;
  if (!target || !target.closest || target.closest(RAIL_OPEN_IGNORE_SELECTOR)) return false;

  // A documentation table can have its own horizontal scroll. Let that gesture
  // reach the scroller rather than turning it into a navigation gesture.
  for (let node = target; node && node !== rootRef.value; node = node.parentElement) {
    if (node.scrollWidth <= node.clientWidth + 1) continue;
    const overflowX = window.getComputedStyle(node).overflowX;
    if (overflowX === "auto" || overflowX === "scroll") return false;
  }
  return true;
}

function onRailPointerDown(event) {
  if (!isDrawer.value || !railOpen.value) return;
  if (!event.isPrimary) return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  railDrag = {
    direction: "close",
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    lastX: event.clientX,
    lastAt: event.timeStamp,
    velocity: 0,
    width: railRef.value ? railRef.value.getBoundingClientRect().width : 0,
    active: false
  };
  // Installed at touch-down, so the first horizontal touchmove can already be
  // prevented before the browser starts a vertical pan.
  document.addEventListener("touchmove", preventRailTouchScroll, { passive: false });
}

function onMainPointerDown(event) {
  // A new touch means any earlier gesture is over. A drag can otherwise be left
  // behind when the browser swallows the sequence — a long press opens the
  // context menu or a selection handle, and no pointerup follows — which froze
  // the swipe-to-open gesture until the page was reloaded.
  if (railDrag) resetRailDrag();
  if (!isDrawer.value || railOpen.value) return;
  // The filter overlay owns the interaction while it is open; its scrim and pane
  // live inside the main area, so a right swipe there must not open the rail.
  if (document.querySelector(".nx-filter-scrim")) return;
  // Keep a focused search field in text-entry mode: horizontal gestures there
  // should not pull the navigation over the keyboard or interrupt editing.
  const activeElement = document.activeElement;
  if (activeElement && activeElement.matches(".nx-topbar input[type='search']")) return;
  if (!event.isPrimary) return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (openMenu.value || settingsOpen.value || docOpen.value || showChangelog.value) return;
  if (!canStartRailOpen(event)) return;
  const width = railRef.value ? railRef.value.getBoundingClientRect().width : 0;
  if (!width) return;
  railDrag = {
    direction: "open",
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    lastX: event.clientX,
    lastAt: event.timeStamp,
    velocity: 0,
    width,
    active: false
  };
  document.addEventListener("touchmove", preventRailTouchScroll, { passive: false });
}

function onRailPointerMove(event) {
  const drag = railDrag;
  if (!drag || event.pointerId !== drag.id) return;
  // Keep the active touch stream owned by the shell once a horizontal gesture
  // has committed; otherwise a browser can cancel pointer delivery mid-drag
  // when the finger crosses the native horizontal-pan threshold.
  if (drag.active && event.cancelable) event.preventDefault();
  if (!isDrawer.value) {
    resetRailDrag();
    return;
  }
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;
  const opening = drag.direction === "open";
  if (!drag.active) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < RAIL_AXIS_LOCK_DISTANCE) return;
    // Lock the axis once: vertical or near-diagonal motion belongs to the
    // browser's scroll, and must never turn into a drawer swipe mid-gesture.
    if (!railHorizontalIntent(dx, dy)) {
      resetRailDrag();
      return;
    }
    if (opening ? dx <= 0 : dx >= 0) {
      resetRailDrag();
      return;
    }
    drag.active = true;
    railWidth.value = drag.width;
    if (opening) {
      // Begin exactly off-canvas, then let the drawer and scrim follow the finger.
      railDragX.value = -drag.width;
      railDragging.value = true;
      railOpen.value = true;
    } else {
      railDragging.value = true;
    }
  }
  // Opening moves from -width toward zero; closing moves from zero toward
  // -width. Clamp both at their resting positions so neither gesture can drag
  // the panel past either end.
  railDragX.value = Math.max(-drag.width, Math.min(0, opening ? -drag.width + dx : dx));
  const elapsed = event.timeStamp - drag.lastAt;
  if (elapsed > 0) drag.velocity = (event.clientX - drag.lastX) / elapsed;
  drag.lastX = event.clientX;
  drag.lastAt = event.timeStamp;
  if (event.cancelable) event.preventDefault();
}

function shouldCompleteRailDrag(drag, offset) {
  const opening = drag.direction === "open";
  const distance = opening ? offset + drag.width : -offset;
  // A quick flick completes the gesture even when it has not travelled far; a
  // slow drag has to cross a quarter of the panel's width.
  const flicked = (opening ? drag.velocity > 0.5 : drag.velocity < -0.5) && distance > 24;
  return flicked || distance > drag.width / 4;
}

function endRailDrag(event) {
  const drag = railDrag;
  if (!drag || (event && event.pointerId !== drag.id)) return;
  const dragged = drag.active;
  const offset = railDragX.value;
  resetRailDrag();
  if (!dragged) return;
  railClickBlockedUntil = performance.now() + 350;
  const completed = shouldCompleteRailDrag(drag, offset);
  if (drag.direction === "open") railOpen.value = completed;
  else if (completed) railOpen.value = false;
}

function onRailPointerCancel(event) {
  const drag = railDrag;
  if (!drag || (event && event.pointerId !== drag.id)) return;
  const offset = railDragX.value;
  resetRailDrag();
  if (!drag.active) return;
  railClickBlockedUntil = performance.now() + 350;
  // If the browser interrupts an opening gesture after its commit threshold,
  // honour the distance already travelled; a cancelled close still snaps back.
  if (drag.direction === "open") railOpen.value = shouldCompleteRailDrag(drag, offset);
}

// A long press is answered by the browser (context menu, selection handle), which
// can take the pointer away without a pointerup; drop the gesture instead of
// leaving the drawer half-dragged and the next swipe ignored.
function onRailGestureInterrupted() {
  resetRailDrag();
}

function onVisibilityChange() {
  if (document.visibilityState === "hidden") resetRailDrag();
}

// Rows and cards are clickable role=button containers. A swipe that began on
// one must consume the click in the capture phase, before its own @click opens
// the detail drawer; the document bubble handler is too late for that.
function onMainClickCapture(event) {
  if (performance.now() >= railClickBlockedUntil) return;
  railClickBlockedUntil = 0;
  event.preventDefault();
  event.stopPropagation();
}

function toggleMenu(name) {
  openMenu.value = openMenu.value === name ? null : name;
}

function closeMenus() {
  openMenu.value = null;
}

function toggleRailLinks() {
  if (openMenu.value === "rail-links") {
    closeMenus();
    return;
  }
  const rect = railLinksTrigger.value?.getBoundingClientRect();
  if (!rect) return;
  const menuHeight = Math.min(window.innerHeight - 24, externalLinks.value.length * 36 + 10);
  const desiredTop = rect.top + rect.height / 2 - menuHeight / 2 + 12;
  const top = Math.max(12, Math.min(desiredTop, window.innerHeight - menuHeight - 12));
  railLinksMenuStyle.value = {
    left: `${Math.round(rect.right + 8)}px`,
    top: `${Math.round(top)}px`,
  };
  openMenu.value = "rail-links";
}

function onDocClick(event) {
  // Clicking anywhere outside the topbar's menus closes them; clicking outside
  // the (fixed) rail also collapses it on mobile. Every menu trigger must be
  // excluded, otherwise the click that opens a menu immediately closes it.
  //
  // The click released by a drag is the tail of that gesture: a panel that
  // snapped back must stay open instead of being dismissed by its own swipe.
  if (performance.now() < railClickBlockedUntil) {
    railClickBlockedUntil = 0;
    return;
  }
  const target = event.target;
  const insideMenu = target.closest && target.closest(".nx-menu, .nx-menu-trigger, .nx-rail-toggle, .nx-rail-links-trigger, .nx-rail-links-menu");
  if (!insideMenu && openMenu.value) closeMenus();
  if (railOpen.value) {
    const insideRail = target.closest && target.closest(".nx-rail");
    const isToggle = target.closest && target.closest(".nx-rail-toggle");
    if (!insideRail && !isToggle) railOpen.value = false;
  }
}

function onKeydown(event) {
  if (event.key !== "Escape") return;
  if (openMenu.value) closeMenus();
  else if (railOpen.value) railOpen.value = false;
}

// On a phone the rail is a drawer, so choosing anything in it must close the
// drawer: the visitor has made their choice and the page behind is what they
// want to see. Without this the panel stayed open over the page they had just
// navigated to. Links that open in a new tab are left alone — the current page
// is not going anywhere.
//
// A same-document link (the catalog tabs, the brand link) has to drop the back
// guard without unwinding it: the router replaces the sentinel entry with the
// new page, and calling `history.back()` here raced that navigation — when the
// target module was already cached the new entry landed first, the back press
// popped it, and the browser bounced to the page being left.
//
// Re-selecting the tab that is already open is not a navigation — the router
// only scrolls to the top — so that path keeps the normal unwind and leaves no
// stray entry in history.
//
// Blank space inside the panel is not a choice at all: tapping it must leave the
// drawer open (the scrim outside remains the tap-to-close target). Only a link
// or a button counts, which also closes the drawer behind the changelog it opens.
function onRailClick(event) {
  // The click that follows a drag belongs to that gesture: swallow it so a
  // swipe that started on a link neither navigates nor dismisses the panel. It
  // is consumed here, so a tap that comes later still works.
  if (performance.now() < railClickBlockedUntil) {
    railClickBlockedUntil = 0;
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (!railOpen.value) return;
  const tapped = event.target.closest ? event.target.closest("a[href], button") : null;
  if (!tapped) return;
  const anchor = tapped.closest("a[href]");
  if (anchor && anchor.target === "_blank") return;
  if (anchor) {
    const targetId = pageIdForHref(anchor.getAttribute("href"));
    if (targetId && targetId !== props.pageId) {
      abandonBackGuard();
      releaseBack = null;
    }
  }
  railOpen.value = false;
}

// Language choices come from what the page actually has: its markdown files (or,
// for a fully translated page such as About, its registered locale list). A page
// with only one available language has nothing to switch to, so the menu hides.
// Dropping in a new `<page>-<locale>.md` is all it takes to add an option.
//
// Sort by canonical locale code, not by the native display name: `de`, `en`,
// `pl`, `zh-Hans`, `zh-Hant` stay in code order no matter how those names are
// written or how the browser's locale collation behaves.
const byLocaleCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const languageChoices = computed(() => (shellConfig.locales.length > 1
  ? [...shellConfig.locales].sort(byLocaleCode).map((code) => localeInfo(code)).filter(Boolean)
  : []));

const showLanguageMenu = computed(() => languageChoices.value.length > 1);

function chooseLanguage(value) {
  closeMenus();
  if (value === displayLocale.value) return;
  emit("changeLocale", value);
}

const languageLabel = computed(() => localeInfo(displayLocale.value).name);

// The page title sits in the topbar of the main area, per review.
//
// On a phone the full English (and some Traditional Chinese) titles are long
// enough to wrap the topbar, which pushed the language/theme/settings buttons
// onto a second line — and a dropdown anchored to a button that is no longer at
// the right edge spilled off-screen. Phones therefore use the sidebar's page
// name (`option_zh_hant` / `option_alt` / …), the same compact label the
// navigation already shows. Simplified titles are already short, and desktop
// always gets the full title.
const isPhone = ref(false);
const isCompactDrawer = ref(false);
const isDrawer = computed(() => isPhone.value || isCompactDrawer.value);
// 861–1024px keeps the narrow-desktop title compromise: the rail and search
// inputs share the topbar there, so catalog pages drop to their short labels.
const isCompactDesktop = ref(false);
const isIconRail = computed(() => railCollapsed.value
  && !isDrawer.value
  && typeof window !== "undefined"
  && window.innerWidth > 860);

function updateViewport() {
  const width = window.innerWidth;
  const narrow = width <= 860;
  const phone = narrow && isPhoneDevice();
  const compactDrawer = narrow && !phone;
  isCompactDesktop.value = !narrow && width <= 1024;
  if (isDrawer.value !== narrow) {
    // Suppress the rail's own width transition for one painted frame. The root
    // grid animates directly to the new track size instead of interpolating the
    // rail from 244px to 208px after the layout switch.
    railModeChanging.value = true;
    if (railModeChangeFrame !== null) cancelAnimationFrame(railModeChangeFrame);
    railModeChangeFrame = requestAnimationFrame(() => {
      railModeChangeFrame = requestAnimationFrame(() => {
        railModeChanging.value = false;
        railModeChangeFrame = null;
      });
    });
  }
  // Leaving either drawer layout closes it so its scroll lock and Android back
  // guard cannot outlive the overlay.
  if (!narrow && railOpen.value) railOpen.value = false;
  if (narrow && openMenu.value === "rail-links") closeMenus();
  isPhone.value = phone;
  isCompactDrawer.value = compactDrawer;
}

// Only the full-screen phone panel uses each page's complete title. The
// 244px compact drawer and every desktop rail keep the compact option wording.
function navItemLabel(item) {
  return isPhone.value ? (label(item, "title") || optionLabel(item)) : optionLabel(item);
}

const pageTitle = computed(() => {
  const entry = pageEntry.value;
  // Narrow viewports (≤860px, regardless of User-Agent) + a non-Simplified
  // interface (English, Polish, Japanese, Korean, Traditional Chinese): use the
  // sidebar's compact label. This has to win over a `title` prop too — some
  // pages pass their full title explicitly, and that is what wrapped the
  // topbar and pushed the action buttons off the right edge.
  if (isDrawer.value && (contentLang.value !== "zh" || isTraditionalUi.value) && entry) {
    return optionLabel(entry);
  }
  // Narrow desktop (861–1024px): catalog pages use the compact sidebar label
  // across all locales because the rail and search inputs share one topbar row.
  // Wide desktops and non-catalog pages keep their full titles.
  if (isCompactDesktop.value && entry && CATALOG_PAGE_IDS.has(entry.id)) {
    return optionLabel(entry);
  }
  // Softendo and mwr-levels have Chinese titles long enough to crowd the narrow
  // topbar (the others are already short), so they use the sidebar name there too.
  if (isDrawer.value && entry && (entry.id === "softendo" || entry.id === "mwr-levels")) {
    return optionLabel(entry);
  }
  if (props.title) return props.title;
  return entry ? label(entry, "title") : "";
});

// The two searches are independent: one matches titles/aliases/filenames, the
// other matches authors only.
const titleQuery = computed({
  get: () => (props.search ? props.search.query.value : ""),
  set: (value) => { if (props.search) props.search.setQuery(value); },
});

const authorQuery = computed({
  get: () => (props.search ? props.search.authorQuery.value : ""),
  set: (value) => { if (props.search) props.search.setAuthorQuery(value); },
});

// ── back to top ──────────────────────────────────────────────
// Long catalogs and write-ups mean a lot of scrolling. The shell owns the
// button, so every redesigned page gets it without duplicating the listener.
const showBackToTop = ref(false);

function updateBackToTop() {
  showBackToTop.value = window.scrollY > 300;
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

onMounted(() => {
  getDataPublishedAt().then((value) => {
    dataUpdated.value = value || "";
  });
  document.addEventListener("click", onDocClick);
  document.addEventListener("keydown", onKeydown);
  // The rail drag is tracked on the document: once the pointer leaves the panel
  // mid-swipe the gesture has to keep following it.
  document.addEventListener("pointermove", onRailPointerMove);
  document.addEventListener("pointerup", endRailDrag);
  document.addEventListener("pointercancel", onRailPointerCancel);
  // Interruptions that never deliver a pointerup: a long press opening the
  // context menu, a selection, or the app going to the background.
  document.addEventListener("contextmenu", onRailGestureInterrupted);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("blur", onRailGestureInterrupted);
  updateViewport();
  window.addEventListener("resize", updateViewport);
  window.addEventListener("scroll", updateBackToTop, { passive: true });
  updateBackToTop();
  // The topbar's height changes with the page (searches appear on catalogs) and
  // with its own wrapping, so observe it rather than recomputing on resize only.
  if (typeof ResizeObserver !== "undefined" && topbarRef.value) {
    topbarObserver = new ResizeObserver(syncTopbarHeight);
    topbarObserver.observe(topbarRef.value);
  }
  syncTopbarHeight();
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onDocClick);
  document.removeEventListener("keydown", onKeydown);
  document.removeEventListener("pointermove", onRailPointerMove);
  document.removeEventListener("pointerup", endRailDrag);
  document.removeEventListener("pointercancel", onRailPointerCancel);
  document.removeEventListener("contextmenu", onRailGestureInterrupted);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  window.removeEventListener("blur", onRailGestureInterrupted);
  window.removeEventListener("resize", updateViewport);
  window.removeEventListener("scroll", updateBackToTop);
  if (topbarObserver) topbarObserver.disconnect();
  resetRailDrag();
  if (railModeChangeFrame !== null) cancelAnimationFrame(railModeChangeFrame);
});

watch(showChangelog, (open) => {
  document.body.classList.toggle("nx-locked", open);
});
</script>

<template>
  <div
    ref="rootRef"
    class="nx-root"
    :class="{ 'rail-open': railOpen, 'rail-collapsed': railCollapsed, 'rail-mode-changing': railModeChanging, 'rail-dragging': railDragging, 'compact-drawer': isCompactDrawer, 'lab-single-column-cards': labSingleColumnCards }"
    :style="railDragStyle"
  >
    <!-- Scrim for the narrow-screen rail drawer: dims the page behind it and
         shows through the strip uncovered by a drag. A drag from here pulls the
         rail with it; only the full-window phone panel needs its own close
         button because it covers the whole window. -->
    <Transition name="nx-fade">
      <button
        v-if="railOpen"
        type="button"
        class="nx-scrim nx-rail-scrim"
        :aria-label="t('shell.menu')"
        @pointerdown="onRailPointerDown"
      />
    </Transition>

    <!-- left navigation rail; phones fill the window from the topbar button or
         a right swipe and close with their own button or a left swipe, while
         other narrow screens get the original 244px drawer -->
    <aside
      ref="railRef"
      class="nx-rail"
      @click="onRailClick"
      @pointerdown="onRailPointerDown"
    >
      <!-- The compact desktop rail keeps icon-bearing destinations available
           while their text labels are tucked away. -->
      <div class="nx-rail-inner">
        <div class="nx-rail-heading">
          <a
            class="nx-rail-brand"
            href="./"
          >
            <img
              :src="brandLogoSrc"
              alt="Mario Forever"
            />
            <span class="nx-rail-brand-text">{{ t("app.brandText") }}</span>
          </a>
          <button
            type="button"
            class="nx-icon-btn nx-close nx-rail-close"
            :aria-label="t('common.close')"
            :data-nx-tip="t('common.close')"
            @click.stop="railOpen = false"
          >
            <NxIcon
              name="close"
              :size="15"
            />
          </button>
        </div>

        <nav class="nx-rail-group">
          <div class="nx-rail-title">{{ t("shell.catalogs") }}</div>
          <a
            v-for="item in navEntries"
            :key="item.id"
            class="nx-rail-item"
            :class="{ on: item.id === pageId }"
            :href="item.link"
            :aria-current="item.id === pageId ? 'page' : undefined"
            :aria-label="navItemLabel(item)"
            :data-nx-tip="isIconRail ? optionLabel(item) : undefined"
          >
            <span class="nx-rail-icon"><NxIcon :name="NAV_ICONS[item.id] || 'list'" :size="isIconRail ? 18 : 14" /></span>
            <span>{{ navItemLabel(item) }}</span>
          </a>
          <button
            v-if="isIconRail && externalLinks.length"
            ref="railLinksTrigger"
            type="button"
            class="nx-rail-item nx-rail-links-trigger"
            :class="{ on: openMenu === 'rail-links' }"
            :aria-label="t('shell.elsewhere')"
            :data-nx-tip="t('shell.elsewhere')"
            :aria-expanded="openMenu === 'rail-links'"
            aria-haspopup="true"
            aria-controls="nx-rail-links-menu"
            @click.stop="toggleRailLinks"
          >
            <span class="nx-rail-icon"><NxIcon name="link" :size="18" /></span>
            <span>{{ t("shell.elsewhere") }}</span>
          </button>
        </nav>

        <nav class="nx-rail-group nx-rail-external">
          <div class="nx-rail-title">{{ t("shell.elsewhere") }}</div>
          <a
            v-for="item in externalLinks"
            :key="item.link"
            class="nx-rail-item"
            :href="item.link"
            target="_blank"
            rel="noopener"
          >
            <span>{{ newLabel(item) }}</span>
          </a>
        </nav>

        <!-- Site-level entries use the same row style as the catalog and
           external groups above. -->
        <nav class="nx-rail-group nx-rail-meta">
          <a
            class="nx-rail-item"
            :class="{ on: pageId === 'about' }"
            href="./about.html"
            :aria-current="pageId === 'about' ? 'page' : undefined"
            :aria-label="t('shell.aboutSite')"
            :data-nx-tip="isIconRail ? t('shell.aboutSite') : undefined"
          >
            <span class="nx-rail-icon"><NxIcon name="mail" :size="isIconRail ? 18 : 14" /></span>
            <span>{{ t("shell.aboutSite") }}</span>
          </a>
          <button
            type="button"
            class="nx-rail-item"
            :class="{ on: showChangelog }"
            :aria-label="t('shell.changelog')"
            :data-nx-tip="isIconRail ? t('shell.changelog') : undefined"
            :aria-expanded="showChangelog"
            @click="showChangelog = true"
          >
            <span class="nx-rail-icon"><NxIcon name="history" :size="isIconRail ? 18 : 14" /></span>
            <span>{{ t("shell.changelog") }}</span>
          </button>
          <a
            class="nx-rail-item"
            href="https://github.com/MarioForeverCommunity/download-site-next"
            target="_blank"
            rel="noopener"
            :aria-label="t('shell.sourceCode')"
            :data-nx-tip="isIconRail ? t('shell.sourceCode') : undefined"
          >
            <span class="nx-rail-icon"><NxIcon name="github" :size="isIconRail ? 18 : 14" /></span>
            <span>{{ t("shell.sourceCode") }}</span>
          </a>
        </nav>

        <div class="nx-rail-foot">
          <!-- Every interface except Simplified Chinese shows this notice here;
             Traditional Chinese reads Simplified data but presents the
             international wording, so it needs the footer line back. -->
          <p
            v-if="!isSimplifiedUi"
            class="nx-rail-legal"
          >
            {{ t("app.legal") }}
          </p>
          <div class="nx-rail-foot-stamps">
            <span class="nx-rail-foot-meta">
              {{ siteVersion }}<template v-if="commitUrl">
                (<a
                  class="nx-rail-commit"
                  :href="commitUrl"
                  target="_blank"
                  rel="noopener"
                  :data-nx-tip="t('shell.viewCommit')"
                >{{ commitShort }}</a>)
              </template>
            </span>
            <span class="nx-rail-foot-meta">{{ t("shell.lastBuilt") }} {{ buildTimeText }}</span>
            <span
              v-if="dataUpdated"
              class="nx-rail-foot-meta"
            >{{ t("shell.dataUpdated") }} {{ dataUpdated }}</span>
          </div>
          <!-- The status page is a Simplified-Chinese service, so every other rail
             (Traditional Chinese included) omits the entry rather than linking
             to a page in a script the reader does not use. It stays a quiet text
             link on the bottom row instead of a rail row with an icon. -->
          <a
            v-if="isSimplifiedUi"
            class="nx-rail-foot-link"
            href="https://status.marioforever.net/"
            target="_blank"
            rel="noopener"
          >{{ t("shell.siteStatus") }}</a>
        </div>
      </div>
    </aside>

    <Teleport to="body">
      <Transition name="nx-fade">
        <nav
          v-if="openMenu === 'rail-links'"
          id="nx-rail-links-menu"
          class="nx-rail-links-menu"
          :style="railLinksMenuStyle"
          :aria-label="t('shell.elsewhere')"
        >
          <a
            v-for="item in externalLinks"
            :key="item.link"
            class="nx-rail-links-item"
            :href="item.link"
            target="_blank"
            rel="noopener"
            @click="closeMenus"
          >{{ newLabel(item) }}</a>
        </nav>
      </Transition>
    </Teleport>

    <div
      class="nx-main"
      @pointerdown="onMainPointerDown"
      @click.capture="onMainClickCapture"
    >
      <!-- topbar: page title | two searches | actions -->
      <header
        ref="topbarRef"
        class="nx-topbar"
      >
        <!-- Desktop-only: toggles the full rail and its icon-only form. The
             phone menu button below takes over once the rail becomes a drawer. -->
        <button
          type="button"
          class="nx-icon-btn nx-rail-collapse"
          :aria-expanded="!railCollapsed"
          :aria-label="railCollapsed ? t('shell.expandRail') : t('shell.collapseRail')"
          :data-nx-tip="railCollapsed ? t('shell.expandRail') : t('shell.collapseRail')"
          @click="railCollapsed = !railCollapsed"
        >
          <NxIcon
            name="menu"
            :size="16"
          />
        </button>

        <button
          type="button"
          class="nx-icon-btn nx-rail-toggle"
          :aria-label="t('shell.menu')"
          :aria-expanded="railOpen"
          @click.stop="railOpen = !railOpen"
        >
          <NxIcon name="menu" :size="16" />
        </button>

        <h1 class="nx-topbar-title">{{ pageTitle }}</h1>

        <div
          v-if="search"
          class="nx-searches"
        >
          <div class="nx-search">
            <span class="nx-search-icon"><NxIcon name="search" :size="14" /></span>
            <input
              :value="titleQuery"
              type="search"
              :placeholder="t('shell.search')"
              :aria-label="t('shell.search')"
              @input="titleQuery = $event.target.value"
            />
            <button
              v-if="titleQuery"
              class="nx-search-clear"
              type="button"
              :aria-label="t('common.clear')"
              @click="titleQuery = ''"
            >×</button>
          </div>

          <div
            v-if="showAuthorSearch"
            class="nx-search"
          >
            <span class="nx-search-icon"><NxIcon name="user" :size="14" /></span>
            <input
              :value="authorQuery"
              type="search"
              :placeholder="t('shell.searchAuthor')"
              :aria-label="t('shell.searchAuthor')"
              @input="authorQuery = $event.target.value"
            />
            <button
              v-if="authorQuery"
              class="nx-search-clear"
              type="button"
              :aria-label="t('common.clear')"
              @click="authorQuery = ''"
            >×</button>
          </div>
        </div>

        <span class="nx-topbar-spacer" />

        <!-- order per review: about → language → theme → settings -->
        <div class="nx-actions">
          <button
            v-if="doc"
            type="button"
            class="nx-icon-btn"
            :class="{ 'is-on': docOpen }"
            :aria-expanded="docOpen"
            :aria-label="t('shell.aboutDoc')"
            :data-nx-tip="t('shell.aboutDoc')"
            @click="docOpen = true"
          >
            <NxIcon
              name="readme"
              :size="15"
            />
          </button>

          <div
            v-if="showLanguageMenu"
            class="nx-lang"
          >
            <button
              type="button"
              class="nx-lang-btn nx-menu-trigger"
              :aria-expanded="openMenu === 'lang'"
              :aria-label="t('shell.language')"
              @click="toggleMenu('lang')"
            >
              <NxIcon name="language" :size="14" />
              <span class="nx-lang-label">{{ languageLabel }}</span>
              <NxIcon
                class="nx-lang-caret"
                name="chevronDown"
                :size="11"
              />
            </button>
            <Transition name="nx-fade">
              <div
                v-if="openMenu === 'lang'"
                class="nx-menu"
              >
                <button
                  v-for="item in languageChoices"
                  :key="item.code"
                  type="button"
                  :class="{ on: item.code === displayLocale }"
                  :lang="item.htmlLang"
                  @click="chooseLanguage(item.code)"
                >
                  <NxIcon
                    name="check"
                    :size="13"
                    :style="{ opacity: item.code === displayLocale ? 1 : 0 }"
                  />
                  {{ item.name }}
                </button>
              </div>
            </Transition>
          </div>

          <button
            type="button"
            class="nx-icon-btn"
            :aria-label="theme === 'dark' ? t('shell.lightMode') : t('shell.darkMode')"
            :data-nx-tip="theme === 'dark' ? t('shell.lightMode') : t('shell.darkMode')"
            @click="toggleTheme()"
          >
            <NxIcon
              :name="theme === 'dark' ? 'sun' : 'moon'"
              :size="15"
            />
          </button>

          <button
            type="button"
            class="nx-icon-btn"
            :class="{ 'is-on': settingsOpen }"
            :aria-expanded="settingsOpen"
            :aria-label="t('shell.settings')"
            :data-nx-tip="t('shell.settings')"
            @click="settingsOpen = true"
          >
            <NxIcon
              name="settingsDots"
              :size="16"
            />
          </button>
        </div>
      </header>

      <!-- The page body. The SPA root owns the transition around it (see
           boot/NxApp.vue); the shell itself — rail, topbar, drawers — is
           mounted once and must never animate on a page change. -->
      <slot />
    </div>

    <ChangelogDrawer
      :show="showChangelog"
      :locale="displayLocale"
      @close="showChangelog = false"
    />

    <NxDocDrawer
      :show="docOpen"
      :locale="displayLocale"
      :title="docTitle || pageTitle"
      :doc="doc"
      :updated="docUpdated"
      @close="docOpen = false"
    />

    <NxSettings
      :show="settingsOpen"
      :locale="displayLocale"
      @close="settingsOpen = false"
    />

    <NxTooltipLayer />
    <TagTipLayer :locale="displayLocale" />

    <Transition name="nx-fade">
      <button
        v-if="showBackToTop"
        type="button"
        class="nx-to-top"
        :aria-label="t('shell.backToTop')"
        :data-nx-tip="t('shell.backToTop')"
        @click="scrollToTop"
      >
        <NxIcon
          name="arrowUp"
          :size="16"
        />
      </button>
    </Transition>
  </div>
</template>
