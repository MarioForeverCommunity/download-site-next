<script setup>
// Record detail drawer.
//
// Keeps the catalog visible behind it so records can be compared without losing
// place, and keeps the deep link cheap to maintain. The gallery restores what the
// first iteration dropped: the title image plus the full showcase slider, with
// pagination rendered in normal flow beneath the track instead of overlapping it.
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from "vue";
import axios from "axios";
import { createDescriptionMarkdown } from "../../util/DescriptionMarkdown.js";
import NxIcon from "./NxIcon.vue";
import NxNewBadge from "./NxNewBadge.vue";
import NxMfRating from "./NxMfRating.vue";
import NxGallery from "./NxGallery.vue";
import NxImagePlaceholder from "./NxImagePlaceholder.vue";
import { withRelativeDate } from "../../util/DateUtil.js";
import { formatIsoDate, softwareLabel, softendoSoftwareLabel, sourceServiceName, tiebaArchiveUrl, mwEditorVersionDisplay, mwVersionDisplayText } from "../../util/next/records.js";
import { formatMfEngines } from "../../util/MfEngineLabels.js";
import { getMwCupTagPillColor, getTagPillColor } from "../../util/TagUtil.js";
import { getSourceIcon } from "../../util/SourceUtil.js";
import { getFullTypeLabel } from "../../util/SoftendoUtil.js";
import { getAuthorFolderURL, getMwrAuthorFolderUrl } from "../../util/GameUtil.js";
import { getDescriptionSync } from "../../util/ImageUtil.js";
import { batchFetchFileSizes } from "../../util/OpenListApi.js";
import { getDataSaver, getShowFileSize, downloadOptions, isImageRevealed, revealImage, showDownloadLink } from "../../util/GlobalSettingsUtil.js";
import { getLabMergedLevels } from "../../util/Lab.js";
import { groupSmwpDataDownloads, smwpRuntimesOf } from "../../util/SmwpCatalog.js";
import { lockScroll, releaseScroll } from "../../util/next/scrollLock.js";
import { pushBackGuard } from "../../util/backGuard.js";
import { buildPageUrl } from "../../util/next/router.js";
import { dataLangOf, localeNeedsConversion, localizeText, prefersAltLinks, useI18n } from "../../i18n/index.js";
import { prepareConversion } from "../../i18n/convert.js";

const props = defineProps({
  hideNewBadge: Boolean,
  embeddedOnly: { type: Boolean, default: false },
  record: {
    type: Object,
    default: null
  },
  // Interface locale (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  },
  // A deep link that names one build (`<record id>::<verKey>`) opens the record
  // with that version already selected in the picker.
  versionKey: {
    type: String,
    default: null
  }
});

const emit = defineEmits(["close", "searchAuthor"]);

const { t, te } = useI18n(() => props.locale);

// Content language of the data behind this record (`zh` / `en`): the File Hub
// folder paths, the description files and the release-post ordering all follow
// the written language, not the interface language.
const contentLang = computed(() => dataLangOf(props.locale));
const labMergedLevels = getLabMergedLevels();

// MW 杯关卡沿用普通 MW 关卡的详情结构（运行环境、版本信息、来源等），
// 只有数据来源和下载路径不同。
const isMwFamily = (record) => !!record && (record.kind === "mw" || record.kind === "mwcup");

// Lightbox state. The picture it shows is `gallery[galleryIndex]`, the same
// index the carousel above binds, so paging in one pages the other.
const lightbox = ref(false);
const galleryIndex = ref(0);
// Data saver: the screenshots slot stays a click-to-load placeholder until the
// visitor asks for the pictures; the reveal is remembered per gallery.
const dataSaver = getDataSaver();
// Direction the last page change took, handed to the carousel so it can follow the
// lightbox: a swipe slides it, the arrows and keys leave it instant.
const galleryStep = ref(0);
// Bumped together with `galleryStep` when a swipe slide starts, so the carousel
// moves at that moment instead of after the lightbox commits the new index.
const galleryStepId = ref(0);
const zoomed = ref(false);
const zoomedWidth = ref(0);
// Width the picture had before zooming in — the shrink animation ends there.
const zoomBaseWidth = ref(0);
// Pan and pinch scale of the zoomed picture (transform `translate(pan) scale()`).
const panX = ref(0);
const panY = ref(0);
const pinchScale = ref(1);
// True only while the zoomed picture is bigger than the window in some
// direction: a picture that already fits whole is centred and stays put.
const pannable = ref(false);
const lightboxImgEl = ref(null);
const lightboxStageEl = ref(null);
// Set while the shrink animation runs: the picture is still laid out zoomed, so
// clicks and drags must wait until the fit size has been committed.
let zoomLock = false;
let zoomTimer = null;
let zoomAnimation = null;
// Invalidates any nextTick geometry work when a newer gesture or image takes over.
let zoomOperationId = 0;
// A pinch is settled after the fingers lift: the picture glides into the place
// the placement rules give it. The glide writes the same pan refs the gesture
// does — no second transform source — so a touch that lands mid-glide simply
// takes over from wherever the picture has got to.
let settleFrame = 0;
// Active wheel zoom: the target transform, the layout box it was measured on
// (constant while the committed width is), and the frame easing toward it.
let wheelZoom = null;
// Pointers on the picture: one drags, two pinch. Declared up here because
// resetZoom() runs from an immediate watcher below.
const pointers = new Map();
let pinch = null;
let zoomDrag = null;
// Momentum after a pan: a flick keeps the enlarged picture gliding and slowing down,
// the way a native photo viewer does, instead of stopping dead the instant the finger
// lifts. It is cancelled by the next touch and by every other pan animation.
let panInertiaFrame = 0;
const PAN_INERTIA_DECAY = 0.92; // velocity kept per 16 ms
const PAN_INERTIA_MIN = 0.02;   // px/ms below which the glide is over
// Swipe-to-dismiss: a fitted picture cannot be panned, so on a phone a vertical
// drag moves it away instead and lets go of the lightbox. `dismissOffset` is the
// distance it has followed the finger.
const dismissOffset = ref(0);
let dismissDrag = null;
let dismissFrame = 0;
// Set the moment a vertical swipe decides to close the lightbox: the overlay is on
// its way out, so every further touch — the sideways swipe that used to slip in
// during the fade especially — is ignored instead of starting a new gesture.
let dismissClosing = false;
// Swipe-to-page: a fitted picture cannot be panned either, so a sideways drag
// carries it toward the neighbouring picture and, released far enough, turns the
// page. Zoomed pictures keep that drag for panning, so paging stays available only
// at the fitted size.
const swipeOffset = ref(0);
// The neighbouring picture drawn beside the one on screen (dir 1 = the next one,
// which sits to the right). It is shown for the whole drag, not just for the turn,
// so pulling the picture sideways never exposes empty backdrop.
const swipeIncoming = ref(null);
const swipeDir = ref(1);
// True while the strip moves on its own — a page turn or a snap-back. Only then is
// the transform animated; under the finger it has to follow exactly.
const swipeSliding = ref(false);
let swipeSettleTimer = null;
// The page turn owns the strip while it runs. Its timer and flag are declared up
// here with the rest of the gesture state: `resetZoom()` runs from an immediate
// watcher during setup and has to see them already initialised.
const SWIPE_SLIDE_MS = 200;
let swipeTurnTimer = null;
let swipeTurning = false;
// The step the running turn is heading for, and an id that invalidates the frame
// callback of a turn that was taken over before it started sliding.
let swipePendingStep = 1;
let swipeTurnId = 0;
let suppressZoom = false;
let lastPointerType = "";
// Timestamp and position of the previous touch tap, for double-tap zooming.
let lastTap = null;
const activeVersion = ref(null);
const versionsExpanded = ref(false);
const versionPreviewLimit = 10;
// The legacy download modal tailored its help text to phones; the drawer keeps
// that split so a reader on a phone is not told to run an .exe.
const isMobile = ref(false);
function updateIsMobile() {
  isMobile.value = window.innerWidth <= 800;
}

// Resizing can flip a zoomed picture between "overflows, pannable" and "fits
// whole, frozen in the middle"; keep both the flag and the position in step.
function onLightboxResize() {
  updateIsMobile();
  // Cached geometry and animation targets belong to the old viewport.
  cancelWheelZoom();
  cancelSettle();
  cancelPanInertia();
  if (zoomDrag) flushZoomDrag(zoomDrag);
  if (swipeTurning) {
    commitSwipeTurn();
    resetSwipeStrip();
  }
  if (zoomLock) {
    takeOverZoomAnimation();
    resetZoom();
    return;
  }
  zoomOperationId += 1;
  takeOverZoomAnimation();
  if (!zoomed.value) return;
  refreshPannable();
  const el = lightboxImgEl.value;
  if (!el) return;
  const box = layoutBox(el);
  const scale = pinchScale.value;
  if (pannable.value) {
    const pos = clampPanInBox(panX.value, panY.value, scale, box);
    panX.value = pos.x;
    panY.value = pos.y;
    rebaseZoomDrag(box);
    return;
  }
  panX.value = (window.innerWidth - box.width * scale) / 2 - box.left;
  panY.value = (window.innerHeight - box.height * scale) / 2 - box.top;
  cancelZoomDragFrame();
  zoomDrag = null;
}
// The legacy full-screen modal rendered a per-record description file
// (description.md / .txt from the data folder) on top of the YAML blurb. The
// drawer restores it: without it, records whose write-up lives in a file showed
// only a one-line summary.
const md = createDescriptionMarkdown();
const longDescription = ref("");
const longDescriptionHtml = computed(() => (longDescription.value ? md.render(longDescription.value) : ""));

async function loadLongDescription() {
  longDescription.value = "";
  const record = props.record;
  if (!record) return;
  // MW and MWR both resolve their write-up from a `description.md` inside the
  // record's own data folder; only the category folder differs.
  const category = isMwFamily(record) ? "mw-levels"
    : record.kind === "mwr" ? "mwr-levels" : "mf-games";
  if (record.kind !== "mf" && !isMwFamily(record) && record.kind !== "mwr") return;
  // MWR records carry no `raw` payload and their YAML key is `game`, while the
  // record itself exposes `name`/`author`. The resolver only reads
  // `game`+`author`, so hand it that shape for every catalog.
  const probe = {
    game: (record.raw && record.raw.game) || record.nameZh || record.name,
    author: record.raw && record.raw.author,
  };

  const url = getDescriptionSync(probe, category, contentLang.value);
  if (!url) return;

  // MF and MW descriptions are authored in Simplified Chinese; convert their
  // YAML-adjacent Markdown text for the Traditional Chinese interface.
  const convertForHant = (record.kind === "mf" || isMwFamily(record))
    && localeNeedsConversion(props.locale);
  if (convertForHant) await prepareConversion(true);

  try {
    const response = await axios.get(url);
    const body = typeof response.data === "string" ? response.data : "";
    if (body && !body.trim().startsWith("<!DOCTYPE html>")) {
      longDescription.value = convertForHant ? localizeText(body, props.locale) : body;
    }
  } catch (_e) {
    longDescription.value = "";
  }
}

watch(() => props.record, () => {
  loadLongDescription();
}, { immediate: true });

// ── version picker ─────────────────────────────────────────
const theme = ref(document.documentElement.dataset.nxTheme || "light");

const isOpen = computed(() => props.record != null);

// Rows produced by expandMfRecord describe exactly one build: the drawer must
// then show that build only, instead of offering the other versions again.
const isExpandedVersion = computed(() => !!(props.record && props.record.expandedFrom));

const text = computed(() => ({
  screenshots: t("detail.screenshots"),
  about: t("detail.about"),
  details: t("detail.details"),
  tags: t("detail.tags"),
  versions: t("detail.versions"),
  data: t("detail.data"),
  runtime: t("detail.runtime"),
  links: t("detail.links"),
  videos: t("detail.videos"),
  author: t("detail.author"),
  authorWorks: t("detail.authorWorks"),
  authorFolder: t("detail.authorFolder"),
  region: t("detail.region"),
  madeWith: t("detail.madeWith"),
  engine: t("assetType.engine"),
  platform: (n) => t("detail.platform", { n }),
  released: t("detail.released"),
  updated: t("detail.updated"),
  firstReleased: t("detail.firstReleased"),
  type: t("detail.type"),
  series: t("detail.series"),
  nonMario: t("facet.nonMario"),
  language: t("detail.language"),
  years: t("detail.years"),
  variant: t("detail.variant"),
  date: t("detail.date"),
  releaseSource: (n) => t("detail.releaseSource", { n }),
  mw: t("detail.mw"),
  mdw: t("detail.mdw"),
  mwrVersionLabel: t("facet.smwp"),
  mdwId: t("detail.mdwId"),
  mwrTypeLabel: t("facet.mwrType"),
  mwrTypeName: (value) => {
    const type = String(value).toLowerCase();
    return type === "mfs" && labMergedLevels.value
      ? t("lab.typeMfsMwr")
      : t(`mwrType.${type}`);
  },
  levelTypeLabel: t("facet.mwLevelType"),
  levelTypeName: (value) => {
    const type = String(value);
    if (type === "mfs" && labMergedLevels.value) return t("lab.typeMfsMw");
    const key = {
      mfl: "mwTypeMfl",
      smwl: "mwTypeSmwl",
      mfs: "mwTypeMfs",
      smws: "mwTypeSmws",
      smwp: "mwTypeSmwp",
    }[type];
    return key ? t(`facet.${key}`) : type;
  },
  chinese: t("region.chinese"),
  international: t("region.international"),
  latest: t("detail.latest"),
  repack: t("badge.repack"),
  code: t("detail.code"),
  codeCopyHint: t("detail.codeCopyHint"),
  copied: t("detail.copied"),
  codePassword: t("detail.codePassword"),
  codePasswordCopyHint: t("detail.codePasswordCopyHint"),
  codePasswordCopied: t("detail.codePasswordCopied"),
  requires: t("detail.requires"),
  bundled: t("detail.bundled"),
  playNote: t("detail.playNote"),
  downloadIt: t("detail.downloadIt"),
  bgmNote: t("detail.bgmNote"),
  mwrBgmNote: t("detail.mwrBgmNote"),
  musicPack: t("detail.musicPack"),
  source: t("detail.source"),
  sourceInvalid: t("detail.sourceInvalid"),
  homepage: t("detail.homepage"),
  repo: t("detail.repo"),
  wiki: t("detail.wiki"),
  download: t("detail.download"),
  share: t("detail.share"),
  shareCopied: t("detail.shareCopied"),
  esc: t("detail.esc"),
  collab: t("detail.collab"),
  galleryPrev: t("gallery.prev"),
  galleryNext: t("gallery.next"),
  loadImage: t("common.loadImage"),
}));

// OS badge in the "versions & downloads" line: the brand glyph carries the
// platform, while the name stays available as the accessible label/tooltip.
const PLATFORM_ICONS = {
  Windows: "windows",
  Linux: "linux",
  macOS: "apple",
  Android: "android",
  iOS: "ios",
  J2ME: "java",
  Flash: "flash",
};

function platformIcon(platform) {
  return PLATFORM_ICONS[platform] || null;
}

// Yongshuo E-disk calls its extraction code an access password; the legacy
// download buttons already label it 密码 for these hosts. Mirror that for the
// drawer's code badges, tooltips and copied notice.
const YSEPAN_HOST = /(ysepan|ys168|ysupan)\.com/i;

function isYsepan(url) {
  return YSEPAN_HOST.test(String(url || ""));
}

function codeLabel(item) {
  return isYsepan(item.url) ? text.value.codePassword : text.value.code;
}

function codeCopyHint(item) {
  return isYsepan(item.url) ? text.value.codePasswordCopyHint : text.value.codeCopyHint;
}

watch(() => props.record?.id, () => { versionsExpanded.value = false; });

watch([() => props.record, () => props.versionKey], ([next, versionKey]) => {
  const versions = next && next.versions ? next.versions : [];
  // A build named by the deep link wins over "latest", so a shared link opens
  // the panel it was copied from rather than the newest one.
  const requested = versionKey ? versions.find((v) => v.verKey === versionKey) : null;
  const current = next && next.expandedFrom && next.current
    ? next.current
    : (requested || versions.find((v) => v.latest) || versions[0] || null);
  activeVersion.value = current ? current.verKey : null;
  closeLightbox();
  galleryIndex.value = 0;
  if (next) {
    requestAnimationFrame(() => {
      const body = document.querySelector(".nx-drawer-body");
      if (body) body.scrollTop = 0;
    });
  }
}, { immediate: true });

const version = computed(() => {
  const record = props.record;
  const versions = record && record.versions ? record.versions : [];
  if (versions.length === 0) return null;
  if (record.expandedFrom && record.current) return record.current;
  return versions.find((v) => v.verKey === activeVersion.value) || versions[0];
});

const pickerVersions = computed(() => {
  const versions = props.record?.versions || [];
  if (props.record?.kind !== "mf") return versions;
  return [...versions.filter((version) => version.latest), ...versions.filter((version) => !version.latest)];
});

const collapsedVersions = computed(() => pickerVersions.value.filter((v, index) => (
  index < versionPreviewLimit || v.latest || v.verKey === activeVersion.value
  || v.verKey === props.versionKey || v.verKey === props.record.detailVersionKey
)));
const hiddenVersionCount = computed(() => pickerVersions.value.length - collapsedVersions.value.length);
const visibleVersions = computed(() => versionsExpanded.value ? pickerVersions.value : collapsedVersions.value);

// ── MF play instructions ───────────────────────────────────
// The legacy download modal explained what to do with the file it handed out
// (its "?" tooltip). The drawer restores that text and follows the selected
// build. These instructions are authored in Simplified Chinese only, so the
// section is shown on the Simplified interface and hidden everywhere else — a
// Traditional Chinese (or English/Polish) drawer omits it rather than mixing two
// scripts or showing a half-translated block. `te()` alone is not enough: the
// locale fallback chain would still reach the Simplified messages.
const PLAY_NOTE_TYPES = ["installer", "exe", "apk", "apkMobile", "ios", "mobile", "macos", "linux", "flash", "archive"];

const hasPlayNotes = computed(() => (
  dataLangOf(props.locale) === "zh"
  && !localeNeedsConversion(props.locale)
  && te("detail.playNotes.installer")
));

function playNote(type) {
  const key = `detail.playNotes.${PLAY_NOTE_TYPES.includes(type) ? type : "archive"}`;
  const note = t(key);
  return note === key ? [] : note.split("\n").filter(Boolean);
}

// Same classification as the legacy modal's tooltip (MfGamesEntry.vue).
function playTypeOf(files, verKey) {
  const names = files.map((name) => String(name).toLowerCase());
  if (names.some((name) => name.endsWith(".swf"))) return "flash";
  if (names.some((name) => name.includes("install") || name.includes("setup") || name.includes("安装"))) {
    return "installer";
  }
  if (names.some((name) => name.endsWith(".exe"))) return "exe";
  if (names.some((name) => name.endsWith(".apk"))) return "apk";
  const key = String(verKey || "").toLowerCase();
  // iOS builds ship as unsigned .ipa files; a version keyed "iOS" is treated the
  // same way, matching detectPlatform()'s word-boundary rule.
  if (/(^|[^a-z])(ios|ipados)([^a-z]|$)/.test(key) || names.some((name) => name.endsWith(".ipa"))) {
    return "ios";
  }
  if (key.includes("linux") || names.some((name) => name.includes("linux")
    || name.endsWith(".tar.xz") || name.endsWith(".tar.gz") || name.endsWith(".tgz"))) {
    return "linux";
  }
  if (key.includes("macos") || names.some((name) => name.includes("macos") || name.endsWith(".dmg") || name.endsWith('.app'))) {
    return "macos";
  }
  return "archive";
}

const playNotes = computed(() => {
  if (!hasPlayNotes.value || !props.record || props.record.kind !== "mf") return [];
  const v = version.value;
  if (!v || !v.downloads || v.downloads.length === 0) return [];
  const files = (v.files || []).filter(Boolean);
  if (v.platform === "J2ME") return [];
  const type = playTypeOf(files, v.verKey);
  // On a phone the generic note ("this is a computer build") is wrong for the
  // two mobile platforms, so Android and iOS keep their own instructions.
  if (isMobile.value) {
    if (type === "apk") return playNote("apkMobile");
    if (type === "ios") return playNote("ios");
    return playNote("mobile");
  }
  return playNote(type);
});

// Play notes are rendered as markdown so the Flash note's links to the Adobe
// Flash Player archive and Ruffle stay clickable; plain notes are unaffected.
const playNotesHtml = computed(() => (
  playNotes.value.length ? md.render(playNotes.value.join("\n")) : ""
));

// Gallery = title image first, then every showcase shot. The adapter already
// de-duplicates, so no further filtering is needed here. A non-expanded
// multi-version MF record brings `galleryImages` — every build's title screen
// newest to oldest, then the showcases — while expanded rows and other record
// kinds keep their own `images`.
const gallery = computed(() => {
  const record = props.record;
  if (!record) return [];
  return record.galleryImages || record.images || [];
});

const galleryKey = computed(() => gallery.value.join("\n"));

const showGalleryPlaceholder = computed(() => dataSaver.value
  && gallery.value.length > 0
  && !isImageRevealed(galleryKey.value));

function revealGallery() {
  revealImage(galleryKey.value);
}

const lightboxImg = computed(() => gallery.value[galleryIndex.value] || null);

function openLightbox(src) {
  // A fresh session must never inherit gesture state: a pointer sequence lost while
  // the overlay was fading out would otherwise come back as a phantom second finger
  // and turn every later drag into a pinch.
  resetSwipeStrip();
  clearPointerState();
  resetZoom();
  const index = gallery.value.indexOf(src);
  if (index >= 0) galleryIndex.value = index;
  lightbox.value = true;
}

function closeLightbox() {
  // Closing mid-turn must not leave a timer that swaps a picture in a lightbox
  // that is already gone.
  resetSwipeStrip();
  lightbox.value = false;
  // The fade-out keeps the overlay in the DOM for a moment, but the session is over:
  // drop every pointer and drag it may still be holding.
  clearPointerState();
  resetZoom();
}

// Pointer bookkeeping of the current lightbox session. It has to be wiped whenever
// the overlay opens or closes, because a sequence whose `pointerup` was lost (the
// element disappeared under the finger) leaves ids behind that the next gesture
// mistakes for a second touch.
function cancelZoomDragFrame() {
  if (!zoomDrag || !zoomDrag.frame) return;
  cancelAnimationFrame(zoomDrag.frame);
  zoomDrag.frame = 0;
}

function clearPointerState() {
  pointers.clear();
  dismissDrag = null;
  cancelZoomDragFrame();
  zoomDrag = null;
  pinch = null;
  dismissClosing = false;
  cancelPanInertia();
  if (dismissFrame) {
    cancelAnimationFrame(dismissFrame);
    dismissFrame = 0;
  }
}

function clearZoomTimer() {
  if (!zoomTimer) return;
  clearTimeout(zoomTimer);
  zoomTimer = null;
}

function cancelZoomAnimation() {
  const animation = zoomAnimation;
  if (!animation) return;
  zoomAnimation = null;
  animation.onfinish = null;
  animation.cancel();
}

function computedTransform(el) {
  const value = getComputedStyle(el).transform;
  if (!value || value === "none") return { x: 0, y: 0, scale: 1 };
  try {
    const matrix = new DOMMatrixReadOnly(value);
    return { x: matrix.e, y: matrix.f, scale: Math.hypot(matrix.a, matrix.b) || 1 };
  } catch {
    const values = value.startsWith("matrix(")
      ? value.slice(7, -1).split(",").map(Number)
      : null;
    if (!values || values.length < 6 || values.some((part) => !Number.isFinite(part))) {
      return { x: panX.value, y: panY.value, scale: pinchScale.value || 1 };
    }
    return { x: values[4], y: values[5], scale: Math.hypot(values[0], values[1]) || 1 };
  }
}

// Convert the visible WAAPI frame back to the component's transform state before
// handing control to CSS refs. Otherwise cancelling an animation snaps to its
// underlying (usually final) inline style for a frame.
function takeOverZoomAnimation() {
  const animation = zoomAnimation;
  const el = lightboxImgEl.value;
  if (!animation || !el) return;
  const { x, y, scale } = computedTransform(el);
  panX.value = x;
  panY.value = y;
  pinchScale.value = scale;
  el.style.transform = scale === 1
    ? `translate(${x}px, ${y}px)`
    : `translate(${x}px, ${y}px) scale(${scale})`;
  cancelZoomAnimation();
}

function pageLightbox(step) {
  const total = gallery.value.length;
  if (total < 2) return;
  // The new picture owns a fresh transform. No animation or pending geometry from
  // the old picture may continue writing to the reused image element.
  cancelSettle();
  resetZoom();
  galleryIndex.value = (galleryIndex.value + step + total) % total;
}

// The single entry for every page change. What decides the presentation is the input
// source, not the viewport: a finger swipe already has the neighbouring picture under
// it, so it slides the strip (on phones, tablets and touch laptops alike), while the
// arrows and the arrow keys swap the picture at once everywhere.
function navigateLightbox(step, { slide = false } = {}) {
  if (!lightbox.value || dismissClosing || gallery.value.length < 2) return;
  // The in-flight turn already represents a page change. Commit it and consume
  // this input rather than applying a second step on the same gesture/key event.
  if (swipeTurning) {
    commitSwipeTurn();
    return;
  }
  // The strip transition is designed for a fitted picture. A zoomed or currently
  // shrinking image keeps the established instant-change behavior.
  if (!slide || zoomed.value || zoomLock) {
    // Instant change: the index alone moves the carousel, and it must not inherit
    // the direction of an earlier swipe.
    galleryStep.value = 0;
    resetSwipeStrip();
    pageLightbox(step);
    return;
  }
  turnPage(step);
}

// Stopping the glide leaves the pan right where it is, which is exactly where
// the picture is drawn.
function cancelSettle() {
  if (!settleFrame) return;
  cancelAnimationFrame(settleFrame);
  settleFrame = 0;
}

// Move the pan to (targetX, targetY) over the zoom duration, easing out like the
// zoom animations do.
function settlePan(targetX, targetY) {
  cancelSettle();
  cancelPanInertia();
  const startX = panX.value;
  const startY = panY.value;
  const started = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - started) / ZOOM_MS);
    const eased = 1 - Math.pow(1 - t, 3);
    panX.value = startX + (targetX - startX) * eased;
    panY.value = startY + (targetY - startY) * eased;
    settleFrame = t < 1 ? requestAnimationFrame(step) : 0;
  };
  settleFrame = requestAnimationFrame(step);
}

// Swipe-to-dismiss: how far the picture has to travel before letting go closes
// the lightbox, and the short slide that finishes (or undoes) the gesture.
const DISMISS_LIMIT = 90;

function dismissThreshold() {
  return Math.min(DISMISS_LIMIT, window.innerHeight * 0.12);
}

// How far a sideways swipe has to travel before it turns the page: scaled to the
// window, so a narrow phone needs a short flick rather than a full-width drag. Kept
// low on purpose — while dragging, the picture already follows the finger, so a
// short travel is enough of an intent signal.
function swipeThreshold() {
  return Math.min(60, window.innerWidth * 0.08);
}

// Pixels per millisecond that count as a flick rather than a slow drag.
const SWIPE_FLICK = 0.5;

// The neighbouring picture of a turn, honouring the gallery's wrap-around.
function swipeNeighbour(step) {
  const total = gallery.value.length;
  if (!step || total < 2) return null;
  return gallery.value[(galleryIndex.value + step + total) % total] || null;
}

// Keep the strip showing the picture the finger is heading for, so a drag never
// pulls the shot into empty backdrop — and hide the neighbour again once the
// picture is back in place.
function syncSwipePeer(step) {
  const src = swipeNeighbour(step);
  if (!src) {
    swipeIncoming.value = null;
    return;
  }
  swipeDir.value = step;
  if (src !== swipeIncoming.value) swipeIncoming.value = src;
}

// A swipe that stopped short glides back instead of snapping; the neighbour stays
// mounted until the glide is over, then disappears with it.
function settleSwipe() {
  if (swipeSettleTimer) clearTimeout(swipeSettleTimer);
  swipeSliding.value = true;
  swipeOffset.value = 0;
  swipeSettleTimer = setTimeout(() => {
    swipeSettleTimer = null;
    swipeSliding.value = false;
    swipeIncoming.value = null;
  }, SWIPE_SLIDE_MS);
}

// On phone-sized viewports both pictures travel together until the arriving one sits
// where the next picture belongs, then the index swaps under it. Desktop navigation
// skips this strip animation and changes the image immediately.
function turnPage(step) {
  if (swipeTurning || gallery.value.length < 2) return;
  if (swipeSettleTimer) {
    clearTimeout(swipeSettleTimer);
    swipeSettleTimer = null;
  }
  // A drag already carries the arriving picture, so its slide can start at once.
  // An arrow or key press has none on screen yet: it has to be mounted and painted
  // outside the frame first, otherwise it would simply appear in place.
  const ready = swipeDir.value === step && swipeIncoming.value === swipeNeighbour(step);
  syncSwipePeer(step);
  swipeTurning = true;
  swipePendingStep = step;
  const id = ++swipeTurnId;
  const run = () => {
    // A press or a touch may have taken the strip over — or started another turn —
    // between the frame that mounts the arriving picture and this callback.
    if (id !== swipeTurnId || !swipeTurning || !lightbox.value) return;
    // Start the drawer's carousel at this very moment: waiting for `finishPageTurn`
    // made the picture behind the lightbox change a beat after the strip arrived,
    // which read as a delayed, disconnected background.
    advanceGallery(step);
    swipeSliding.value = true;
    swipeOffset.value = step > 0 ? -window.innerWidth : window.innerWidth;
    swipeTurnTimer = setTimeout(() => finishPageTurn(step), SWIPE_SLIDE_MS);
  };
  if (ready) run();
  else nextTick(() => requestAnimationFrame(run));
}

// Advance the carousel behind the lightbox by one step, in step with the strip.
// The counter is what the gallery reacts to: the lightbox index still points at the
// old picture until the slide finishes, so the index alone cannot carry this.
function advanceGallery(step) {
  if (!step || gallery.value.length < 2) return;
  galleryStep.value = step;
  galleryStepId.value += 1;
}

function finishPageTurn(step) {
  // The timer that would normally finish the turn may still be pending when this is
  // called early (a key press during the slide).
  if (swipeTurnTimer) {
    clearTimeout(swipeTurnTimer);
    swipeTurnTimer = null;
  }
  // The arriving picture already stands where the next one belongs, so the index
  // swap and the copy's removal happen in the same frame it covers.
  pageLightbox(step);
  swipeOffset.value = 0;
  swipeSliding.value = false;
  swipeTurning = false;
  swipeIncoming.value = null;
}

// A touch that lands mid-turn finishes it at once. Holding the strip where it stood
// turned a quick second swipe into a bounce back: the index had not been swapped yet,
// so a gesture that fell short of the threshold put the old picture back. Completing
// the turn first means the new gesture always starts from the picture that is now in
// place, and a fast series of swipes keeps advancing.
function commitSwipeTurn() {
  if (!swipeTurning) return;
  finishPageTurn(swipePendingStep);
}

// The offset the picture is drawn at. While the strip is moving, a transition sits
// between the finger's last value and the one it is heading for; a finger that lands
// then has to continue from what is on screen or the picture would jump first.
function drawnSwipeX() {
  const el = lightboxImgEl.value;
  if (!el) return swipeOffset.value;
  const transform = getComputedStyle(el).transform;
  const values = transform && transform.startsWith("matrix(")
    ? transform.slice(7, -1).split(",")
    : null;
  const x = values ? Number(values[4]) : NaN;
  return Number.isFinite(x) ? x : swipeOffset.value;
}

// Full reset, used when the lightbox closes or shows a different record.
function resetSwipeStrip() {
  if (swipeTurnTimer) {
    clearTimeout(swipeTurnTimer);
    swipeTurnTimer = null;
  }
  if (swipeSettleTimer) {
    clearTimeout(swipeSettleTimer);
    swipeSettleTimer = null;
  }
  swipeTurning = false;
  swipeTurnId += 1;
  swipeSliding.value = false;
  swipeOffset.value = 0;
  swipeIncoming.value = null;
}

// A tap on the backdrop closes the lightbox, but never the click that ends a drag or
// a page turn.
function onBackdropClick(event) {
  if (event.target !== event.currentTarget) return;
  if (dismissClosing) return;
  if (suppressZoom) return;
  if (swipeOffset.value || dismissOffset.value) return;
  closeLightbox();
}

function animateDismiss(targetY, onDone) {
  if (dismissFrame) cancelAnimationFrame(dismissFrame);
  const start = dismissOffset.value;
  const started = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - started) / ZOOM_MS);
    const eased = 1 - Math.pow(1 - t, 3);
    dismissOffset.value = start + (targetY - start) * eased;
    if (t < 1) {
      dismissFrame = requestAnimationFrame(step);
      return;
    }
    dismissFrame = 0;
    if (onDone) onDone();
  };
  dismissFrame = requestAnimationFrame(step);
}

function resetZoom() {
  zoomOperationId += 1;
  cancelZoomAnimation();
  clearZoomTimer();
  zoomed.value = false;
  zoomedWidth.value = 0;
  zoomBaseWidth.value = 0;
  panX.value = 0;
  panY.value = 0;
  pinchScale.value = 1;
  pannable.value = false;
  zoomLock = false;
  cancelZoomDragFrame();
  zoomDrag = null;
  pinch = null;
  dismissOffset.value = 0;
  cancelPanInertia();
  // A page turn is mid-flight: the index change that brought this reset along is
  // its own middle step, so the strip must keep the offset and the arriving picture
  // its glide relies on instead of being yanked to the centre.
  if (!swipeTurning) resetSwipeStrip();
  if (dismissFrame) {
    cancelAnimationFrame(dismissFrame);
    dismissFrame = 0;
  }
  // A finger can be down while the index changes — the touch that completes a page
  // turn is the one that starts the next swipe — and that new drag has to survive
  // this reset, or every quick second swipe would be dropped on the floor.
  if (!pointers.size) {
    dismissDrag = null;
    pointers.clear();
  }
  lastTap = null;
  cancelSettle();
  cancelWheelZoom();
}

const ZOOM_MS = 260;
const ZOOM_EASING = "cubic-bezier(0.32, 0.72, 0, 1)";

// The picture's layout box, with the current transform stripped: it is always
// `translate(pan) scale(pinch)` pivoting on the box's top-left corner.
function layoutBox(el) {
  const rect = el.getBoundingClientRect();
  const s = pinchScale.value || 1;
  return {
    left: rect.left - panX.value,
    top: rect.top - panY.value,
    width: rect.width / s,
    height: rect.height / s,
  };
}

// Placement rules, the same ones a photo viewer uses:
//
// - A direction the picture cannot fill (it is narrower than the window, which
//   is common for screenshots) is centred, so no empty band ever opens up on
//   one side only.
// - A direction it does fill is edge-locked: the picture's edge may not come
//   inside the window, so the top/bottom (or left/right) borders stay flush with
//   the screen and the shot can never be dragged away from its own edge.
//
// The anchor is the picture spot that should land on screen point (anchorX,
// anchorY) — the click for a zoom, the pinch midpoint for a gesture; it is only
// honoured in the directions that can actually move.
//
// The locked edge may sit up to `EDGE_MARGIN` px inside the window, so the shot
// keeps a little breathing room against the screen border instead of touching it.
const EDGE_MARGIN = 64;

// How far inside the window the locked edge may sit: nothing while the picture
// still fits, then the full allowance once it overflows by half a viewport. The
// gradual start is what keeps a slow pinch smooth — at the exact moment the
// picture becomes as wide as the screen the allowance is still zero, so the
// picture cannot snap to a new spot.
function edgeMargin(size, viewport) {
  return EDGE_MARGIN * Math.min(1, Math.max(0, (size - viewport) / (viewport * 0.5)));
}

// One axis of the placement. `target` is the transform offset the anchored spot
// asks for (not a screen coordinate), and the result is the offset to use.
//
// Both the "cannot fill the window, stay centred" and the "fills it, stay
// edge-locked" cases come out of the same expression, and the movable range grows
// out of the centre as the picture passes the window size (see edgeMargin).
function axisPan(target, start, size, viewport) {
  const center = (viewport - size) / 2 - start;
  if (size <= viewport) return center;
  const edge = edgeMargin(size, viewport);
  const min = viewport - size - edge - start;
  const max = edge - start;
  const reached = Math.min(Math.max(target - center, min - center), max - center);
  return center + reached;
}

function placePan(box, scale, anchorX, anchorY, u, v) {
  const width = box.width * scale;
  const height = box.height * scale;
  return {
    x: axisPan(anchorX - box.left - u * width, box.left, width, window.innerWidth),
    y: axisPan(anchorY - box.top - v * height, box.top, height, window.innerHeight),
  };
}

function overflowsViewport(width, height) {
  return width > window.innerWidth + 0.5 || height > window.innerHeight + 0.5;
}

// Keep `pannable` in step with the picture the visitor is looking at.
function refreshPannable() {
  const el = lightboxImgEl.value;
  if (!el || !zoomed.value) {
    pannable.value = false;
    return;
  }
  const box = layoutBox(el);
  pannable.value = overflowsViewport(box.width * pinchScale.value, box.height * pinchScale.value);
}

function clampPanInBox(x, y, scale, box) {
  return {
    x: axisPan(x, box.left, box.width * scale, window.innerWidth),
    y: axisPan(y, box.top, box.height * scale, window.innerHeight),
  };
}

function cancelPanInertia() {
  if (!panInertiaFrame) return;
  cancelAnimationFrame(panInertiaFrame);
  panInertiaFrame = 0;
}

// Let the picture carry on after the finger: the release velocity decays
// exponentially (frame-rate independent), and the glide stops when it hits an edge
// — that axis stops, the other keeps going — or when it is too slow to see.
function startPanInertia(vx, vy, box) {
  cancelPanInertia();
  if (!Number.isFinite(vx) || !Number.isFinite(vy)) return;
  if (Math.hypot(vx, vy) < PAN_INERTIA_MIN * 2) return;
  const el = lightboxImgEl.value;
  const bounds = box || (el ? layoutBox(el) : null);
  if (!bounds) return;
  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(64, Math.max(1, now - last));
    last = now;
    const decay = Math.pow(PAN_INERTIA_DECAY, dt / 16);
    vx *= decay;
    vy *= decay;
    const wantedX = panX.value + vx * dt;
    const wantedY = panY.value + vy * dt;
    const pos = clampPanInBox(wantedX, wantedY, pinchScale.value, bounds);
    // An axis that ran into its edge loses its momentum, the other keeps gliding.
    if (Math.abs(pos.x - wantedX) > 0.5) vx = 0;
    if (Math.abs(pos.y - wantedY) > 0.5) vy = 0;
    panX.value = pos.x;
    panY.value = pos.y;
    if (Math.hypot(vx, vy) < PAN_INERTIA_MIN) {
      panInertiaFrame = 0;
      return;
    }
    panInertiaFrame = requestAnimationFrame(step);
  };
  panInertiaFrame = requestAnimationFrame(step);
}

// Grow toward the click: whatever sits under the cursor stays there and simply
// gets bigger. The transform is affine, so the clicked spot stays pinned for
// the whole animation.
function zoomInAt(clientX, clientY) {
  const el = lightboxImgEl.value;
  const src = lightboxImg.value;
  if (!el || !src) return;
  cancelZoomAnimation();
  clearZoomTimer();
  const operation = ++zoomOperationId;
  const fitRect = el.getBoundingClientRect();
  const fitWidth = el.clientWidth;
  const naturalWidth = el.naturalWidth;
  if (!fitRect.width || !fitWidth || !naturalWidth) return;
  const u = (clientX - fitRect.left) / fitRect.width;
  const v = (clientY - fitRect.top) / fitRect.height;
  // Zooming to the picture's own pixels alone is not enough: an old 640×480
  // screenshot is already displayed 1:1 inside the frame, so the toggle would do
  // nothing visible. Anything much smaller than its pixels therefore doubles the
  // fitted size instead — the click always enlarges the picture.
  zoomBaseWidth.value = fitWidth;
  const target = Math.round(naturalWidth > fitWidth * 1.25 ? naturalWidth : fitWidth * 2);
  zoomedWidth.value = target;
  zoomed.value = true;
  nextTick(() => {
    if (operation !== zoomOperationId || !lightbox.value || lightboxImg.value !== src || lightboxImgEl.value !== el) return;
    // The box is the zoomed one now (still at translate 0): aim the transform so
    // the clicked spot lands under the cursor — or, when the enlarged picture
    // fits the window whole, centre it and leave it there.
    const zoomRect = el.getBoundingClientRect();
    const pos = placePan(
      { left: zoomRect.left, top: zoomRect.top, width: zoomRect.width, height: zoomRect.height },
      1,
      clientX,
      clientY,
      u,
      v
    );
    panX.value = pos.x;
    panY.value = pos.y;
    refreshPannable();
    const animation = el.animate(
      [
        { transform: `translate(${fitRect.left - zoomRect.left}px, ${fitRect.top - zoomRect.top}px) scale(${fitWidth / target})` },
        { transform: `translate(${pos.x}px, ${pos.y}px) scale(1)` },
      ],
      { duration: ZOOM_MS, easing: ZOOM_EASING }
    );
    zoomAnimation = animation;
    animation.onfinish = () => {
      if (zoomAnimation === animation) zoomAnimation = null;
    };
  });
}

// Shrinking animates before the layout collapses and ends exactly where the
// committed fit box will sit (centred in the frame), so a shot that was dragged
// off-centre glides into place instead of teleporting there. A pinch that ends
// at the fitted size comes back through here too.
function shrinkToFit() {
  cancelWheelZoom();
  const el = lightboxImgEl.value;
  const stage = lightboxStageEl.value;
  if (!el || !stage) {
    resetZoom();
    return;
  }
  takeOverZoomAnimation();
  const fitWidth = zoomBaseWidth.value;
  const target = zoomedWidth.value;
  if (!fitWidth || !target) {
    resetZoom();
    return;
  }
  const endScale = fitWidth / target;
  const zoomRect = el.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const fitHeight = el.naturalWidth ? (fitWidth * el.naturalHeight) / el.naturalWidth : zoomRect.height;
  const endX = stageRect.left + (stageRect.width - fitWidth) / 2 - (zoomRect.left - panX.value);
  const endY = stageRect.top + (stageRect.height - fitHeight) / 2 - (zoomRect.top - panY.value);
  // Already in the fitted box: a pinch that never left it has nothing to glide.
  if (
    Math.abs(panX.value - endX) < 1
    && Math.abs(panY.value - endY) < 1
    && Math.abs(pinchScale.value - endScale) < 0.004
  ) {
    resetZoom();
    return;
  }
  zoomLock = true;
  const animation = el.animate(
    [
      { transform: `translate(${panX.value}px, ${panY.value}px) scale(${pinchScale.value})` },
      { transform: `translate(${endX}px, ${endY}px) scale(${endScale})` },
    ],
    { duration: ZOOM_MS, easing: ZOOM_EASING, fill: "forwards" }
  );
  zoomAnimation = animation;
  const commit = () => {
    if (zoomAnimation !== animation || !zoomLock) return;
    clearZoomTimer();
    // Copy the visible final frame into the underlying style before removing the
    // WAAPI fill effect; otherwise the image briefly falls back to its old pan.
    takeOverZoomAnimation();
    resetZoom();
  };
  animation.onfinish = commit;
  // A finished animation can go unreported (a throttled background tab); the
  // lightbox must never stay locked on the zoomed box.
  clearZoomTimer();
  zoomTimer = setTimeout(commit, ZOOM_MS + 80);
}

// Clicking the picture toggles between "fit the screen" and a zoomed size.
function toggleZoom(event) {
  if (suppressZoom || zoomLock) return;
  if (!lightboxImgEl.value) return;
  if (zoomed.value) {
    shrinkToFit();
    return;
  }
  zoomInAt(event.clientX, event.clientY);
}

// Touch zooms on a double tap (or a pinch); a single tap must not flip the zoom
// level, or every attempt to pan would toggle it instead.
const DOUBLE_TAP_MS = 320;
const DOUBLE_TAP_SLOP = 40;

function onZoomClick(event) {
  // The overlay is on its way out; a tap that lands on the closing picture must not
  // zoom it back.
  if (dismissClosing) return;
  if (lastPointerType !== "touch") {
    toggleZoom(event);
    return;
  }
  const now = Date.now();
  const tap = { at: now, x: event.clientX, y: event.clientY };
  const previous = lastTap;
  lastTap = tap;
  if (!previous) return;
  if (now - previous.at > DOUBLE_TAP_MS) return;
  if (Math.hypot(tap.x - previous.x, tap.y - previous.y) > DOUBLE_TAP_SLOP) return;
  lastTap = null;
  toggleZoom(event);
}

// Dragging pans the zoomed picture; two touch pointers pinch it. A drag must not
// be mistaken for the click that zooms back out.
function onZoomPointerDown(event) {
  if (zoomLock) return;
  // The overlay can still be fading out while its node is in the DOM: a touch on it
  // must not start a gesture that will never be finished.
  if (!lightbox.value) return;
  // A vertical swipe already decided to close the lightbox. Anything else that lands
  // during that slide is ignored, above all the sideways swipe that used to be taken
  // as a page turn (or as a grab of the closing picture) halfway through the close.
  if (dismissClosing) return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  takeOverZoomAnimation();
  zoomOperationId += 1;
  // A touch that lands while the previous pinch is still settling takes over
  // from the committed position, so the animation must not outlive it.
  cancelSettle();
  cancelWheelZoom();
  cancelPanInertia();
  // A picture still gliding back from a vertical drag that stopped short is caught
  // here: that one never closed the overlay, so the gesture owns it again.
  if (dismissFrame) {
    cancelAnimationFrame(dismissFrame);
    dismissFrame = 0;
    dismissOffset.value = 0;
  }
  // A turn that is still sliding is completed here rather than taken over: the new
  // gesture then starts from the picture that is already in place, which is what
  // makes consecutive swipes advance instead of snapping back.
  const turned = event.pointerType !== "mouse" && swipeTurning;
  if (turned) commitSwipeTurn();
  lastPointerType = event.pointerType;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (event.currentTarget.setPointerCapture) {
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* ignore */ }
  }
  if (pointers.size === 2) {
    if (zoomDrag) flushZoomDrag(zoomDrag);
    startPinch();
    return;
  }
  // A picture that cannot be panned is dismissed instead: a phone drag moves it
  // with the finger and, past the threshold, out of the lightbox. The same drag
  // sideways turns the page when the picture is at its fitted size.
  if (pointers.size === 1 && event.pointerType !== "mouse" && !pannable.value) {
    // A new touch takes over from a glide still returning the picture.
    if (swipeSettleTimer) {
      clearTimeout(swipeSettleTimer);
      swipeSettleTimer = null;
    }
    swipeSliding.value = false;
    // After a completed turn the picture is centred again, so the drag starts at
    // zero; a strip still gliding back keeps the position it is drawn at.
    const startOffset = zoomed.value || turned ? 0 : drawnSwipeX();
    if (!zoomed.value) swipeOffset.value = startOffset;
    dismissDrag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startedAt: performance.now(),
      moved: false,
      axis: null,
      startOffset,
    };
    return;
  }
  // A picture that still fits the window whole is frozen in the middle, so a
  // drag would move nothing — leave the click to the zoom instead.
  if (pointers.size !== 1 || !zoomed.value || !pannable.value) return;
  cancelPanInertia();
  const box = layoutBox(lightboxImgEl.value);
  zoomDrag = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    panX: panX.value,
    panY: panY.value,
    box,
    frame: 0,
    pendingX: event.clientX,
    pendingY: event.clientY,
    hasPending: false,
    // Velocity is measured from the last move so a release can carry the glide on.
    lastX: event.clientX,
    lastY: event.clientY,
    lastAt: performance.now(),
    vx: 0,
    vy: 0,
    moved: false,
  };
  // Mouse: suppress the browser's own image drag; touch keeps its default so a
  // tap still produces the click.
  if (event.pointerType === "mouse" && event.cancelable) event.preventDefault();
}

// The pinch scales a transform overlay — no re-raster per frame — and the
// settled width is written once, when the fingers lift.
function startPinch() {
  const el = lightboxImgEl.value;
  const pts = [...pointers.values()];
  if (!el || pts.length < 2) return;
  const a = pts[0];
  const b = pts[1];
  // The layout box is frozen for the whole gesture: re-deriving it per frame
  // reads a transform that may not have been applied yet, which shows up as a
  // tremor under the fingers. If a second finger takes over a queued pan, reuse
  // that drag's box so its freshly flushed ref values and geometry stay aligned.
  const box = zoomDrag ? zoomDrag.box : layoutBox(el);
  if (!zoomed.value) {
    // Enter the zoomed state at the fitted width so the pinch has a box to
    // scale; visually nothing changes until the fingers move.
    zoomBaseWidth.value = box.width;
    zoomedWidth.value = box.width;
    zoomed.value = true;
  }
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  zoomDrag = null;
  // A second finger takes over from the dismiss swipe.
  dismissDrag = null;
  dismissOffset.value = 0;
  suppressZoom = true;
  // A picture the wheel has already scaled keeps that scale as the gesture's
  // starting point, so the fingers take over from what is on screen.
  const base = pinchScale.value || 1;
  pinch = {
    dist: Math.hypot(b.x - a.x, b.y - a.y) || 1,
    // The picture spot under the midpoint, measured on the visible picture: it
    // stays put while the pinch scales.
    u: box.width ? (mid.x - box.left - panX.value) / (box.width * base) : 0.5,
    v: box.height ? (mid.y - box.top - panY.value) / (box.height * base) : 0.5,
    base,
    mid,
    box,
  };
}

// Pinch bounds. The smallest is the fitted width — squeezing further would just
// be the fitted picture. The largest is twice the size the click zoom aims for
// (see zoomInAt), which leaves room to enlarge a picture the click already sized;
// both ends are exact values, so lifting the fingers never has to correct the
// size and make it jump.
function pinchLimits() {
  const el = lightboxImgEl.value;
  const base = zoomedWidth.value;
  const fit = zoomBaseWidth.value;
  if (!el || !base) return { min: 1, max: 1 };
  const natural = el.naturalWidth || base;
  const maxWidth = Math.max(natural, fit * 2) * 2;
  return {
    min: fit ? Math.max(fit / base, 0.05) : 0.05,
    max: Math.max(maxWidth / base, 1),
  };
}

function applyZoomDrag(drag) {
  drag.frame = 0;
  if (zoomDrag !== drag || !drag.hasPending) return;
  drag.hasPending = false;
  const dx = drag.pendingX - drag.x;
  const dy = drag.pendingY - drag.y;
  const pos = clampPanInBox(drag.panX + dx, drag.panY + dy, pinchScale.value, drag.box);
  panX.value = pos.x;
  panY.value = pos.y;
}

function flushZoomDrag(drag) {
  if (drag.frame) cancelAnimationFrame(drag.frame);
  applyZoomDrag(drag);
}

function rebaseZoomDrag(box) {
  const drag = zoomDrag;
  if (!drag) return;
  drag.panX = panX.value;
  drag.panY = panY.value;
  drag.x = drag.pendingX;
  drag.y = drag.pendingY;
  drag.box = box;
  drag.pendingX = drag.x;
  drag.pendingY = drag.y;
  drag.hasPending = false;
}

function onZoomPointerMove(event) {
  const pt = pointers.get(event.pointerId);
  if (!pt) return;
  pt.x = event.clientX;
  pt.y = event.clientY;
  const el = lightboxImgEl.value;
  if (!el) return;
  if (pinch && pointers.size >= 2) {
    const pts = [...pointers.values()];
    const a = pts[0];
    const b = pts[1];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const limits = pinchLimits();
    const raw = Math.hypot(b.x - a.x, b.y - a.y) / pinch.dist;
    const s = Math.min(Math.max(raw * pinch.base, limits.min), limits.max);
    // Already at the smallest size: there is nothing left to zoom out of, so the
    // pinch must not drag the shot around either. Write the size and leave the
    // position alone, re-grabbing the spot under the fingers at it — spreading
    // them again then continues from here instead of jumping.
    if (s <= limits.min + 1e-6) {
      pinchScale.value = s;
      if (pinch.box.width && pinch.box.height) {
        pinch.u = (mid.x - pinch.box.left - panX.value) / (pinch.box.width * s);
        pinch.v = (mid.y - pinch.box.top - panY.value) / (pinch.box.height * s);
      }
      pinch.mid = mid;
      return;
    }
    // The midpoint drags its picture spot along and the shot scales around it,
    // with no placement rule applied: whether the picture ends up filling the
    // window is settled when the fingers lift, and the settle glides there.
    // Clamping mid-gesture is what made a pinch near the edge wobble.
    panX.value = mid.x - pinch.box.left - pinch.u * pinch.box.width * s;
    panY.value = mid.y - pinch.box.top - pinch.v * pinch.box.height * s;
    pinchScale.value = s;
    pinch.mid = mid;
    return;
  }
  if (dismissDrag) {
    if (dismissDrag.id !== event.pointerId) return;
    const dx = event.clientX - dismissDrag.x;
    const dy = event.clientY - dismissDrag.y;
    if (!dismissDrag.moved) {
      // Wait until the gesture has a direction: a few pixels of jitter is still a
      // tap. Sideways paging only exists at the fitted size — while zoomed, the
      // same drag belongs to panning — and only when another picture is there.
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      const sideways = Math.abs(dx) > Math.abs(dy);
      dismissDrag.axis = sideways
        ? (gallery.value.length > 1 && !zoomed.value ? "x" : null)
        : "y";
      if (!dismissDrag.axis) {
        dismissDrag = null;
        return;
      }
      // A strip grabbed mid-turn that turns into a vertical dismiss goes back to
      // its place at once: the vertical drag owns the transform from here on.
      if (dismissDrag.axis === "y" && swipeOffset.value) {
        if (swipeSettleTimer) {
          clearTimeout(swipeSettleTimer);
          swipeSettleTimer = null;
        }
        swipeOffset.value = 0;
        swipeIncoming.value = null;
      }
      dismissDrag.moved = true;
    }
    if (dismissDrag.axis === "x") {
      swipeOffset.value = dismissDrag.startOffset + dx;
      // Show the picture the finger is heading for for as long as the drag lasts,
      // flipping sides if the drag turns around.
      syncSwipePeer(swipeOffset.value < 0 ? 1 : swipeOffset.value > 0 ? -1 : 0);
    } else dismissOffset.value = dy;
    return;
  }
  const drag = zoomDrag;
  if (!drag || drag.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moved) {
    // Ignore the jitter of a plain click.
    if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
    drag.moved = true;
  }
  // Smoothed velocity of the last frames: one jittery sample must not fling the
  // picture after the finger lifts.
  const now = performance.now();
  const elapsed = now - drag.lastAt;
  if (elapsed > 0) {
    const k = 0.5;
    drag.vx = drag.vx * (1 - k) + ((event.clientX - drag.lastX) / elapsed) * k;
    drag.vy = drag.vy * (1 - k) + ((event.clientY - drag.lastY) / elapsed) * k;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastAt = now;
  }
  drag.pendingX = event.clientX;
  drag.pendingY = event.clientY;
  drag.hasPending = true;
  if (!drag.frame) drag.frame = requestAnimationFrame(() => applyZoomDrag(drag));
}

function onZoomPointerUp(event) {
  pointers.delete(event.pointerId);
  if (pinch && pointers.size < 2) endPinch();
  if (dismissDrag && dismissDrag.id === event.pointerId) {
    const drag = dismissDrag;
    dismissDrag = null;
    if (drag.moved) {
      // Swallow the click that ends a drag, like the pan gesture does.
      suppressZoom = true;
      setTimeout(() => { suppressZoom = false; }, 150);
      if (drag.axis === "x") {
        // A quick flick pages even when it barely travelled — a fast second swipe is
        // usually short, and measuring distance alone made it snap back. A slow, short
        // drag still returns.
        const distance = Math.abs(swipeOffset.value);
        const velocity = distance / Math.max(1, performance.now() - drag.startedAt);
        if (distance >= swipeThreshold() || (distance > 12 && velocity >= SWIPE_FLICK)) {
          navigateLightbox(swipeOffset.value < 0 ? 1 : -1, { slide: true });
        } else {
          settleSwipe();
        }
      } else if (Math.abs(dismissOffset.value) >= dismissThreshold()) {
        // Past the threshold: carry the picture off-screen, then close. From here on
        // the overlay is on its way out — a sideways swipe that arrives during the
        // slide must not be read as another page turn.
        dismissClosing = true;
        const away = dismissOffset.value > 0 ? window.innerHeight : -window.innerHeight;
        animateDismiss(away, closeLightbox);
      } else {
        animateDismiss(0);
      }
    } else if (swipeOffset.value) {
      // A tap that lands on a strip grabbed mid-turn puts it back in place instead
      // of leaving it off-centre; the tap itself must not toggle the zoom then.
      suppressZoom = true;
      setTimeout(() => { suppressZoom = false; }, 150);
      settleSwipe();
    }
  }
  const drag = zoomDrag;
  if (drag && drag.id === event.pointerId) {
    flushZoomDrag(drag);
    zoomDrag = null;
    if (drag.moved) {
      // Swallow the click that ends a drag.
      suppressZoom = true;
      setTimeout(() => { suppressZoom = false; }, 150);
      // A touch flick carries on: stopping dead under the finger is what felt
      // unnatural. A mouse release stops where the button was let go.
      if (lastPointerType !== "mouse") startPanInertia(drag.vx, drag.vy, drag.box);
    }
  }
}

function endPinch() {
  const p = pinch;
  pinch = null;
  suppressZoom = true;
  setTimeout(() => { suppressZoom = false; }, 150);
  const el = lightboxImgEl.value;
  if (!p || !el) return;
  const fitWidth = zoomBaseWidth.value;
  const width = zoomedWidth.value * pinchScale.value;
  // The gesture applied no placement rule, so a pinch that comes back to the
  // fitted width may sit off-centre: glide into the fitted box instead of
  // snapping to it.
  if (!fitWidth || width <= fitWidth + 1) {
    shrinkToFit();
    return;
  }
  commitZoomWidth(Math.round(width), p.mid.x, p.mid.y, p.u, p.v);
}

// The pinch settles by writing the width once (with the transform reset) and
// re-aiming it. Whether the picture now fills the window — and where its edges
// may therefore rest — is decided here, at the moment the fingers lift, and the
// correction glides over instead of snapping.
function commitZoomWidth(width, anchorX, anchorY, u, v) {
  const el = lightboxImgEl.value;
  const src = lightboxImg.value;
  if (!el || !src) return;
  takeOverZoomAnimation();
  const operation = ++zoomOperationId;
  const before = el.getBoundingClientRect();
  zoomedWidth.value = width;
  pinchScale.value = 1;
  panX.value = 0;
  panY.value = 0;
  nextTick(() => {
    if (operation !== zoomOperationId || !lightbox.value || lightboxImg.value !== src || lightboxImgEl.value !== el) return;
    const rect = el.getBoundingClientRect();
    const pos = placePan(
      { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      1,
      anchorX,
      anchorY,
      u,
      v
    );
    panX.value = pos.x;
    panY.value = pos.y;
    refreshPannable();
    const fromX = before.left - rect.left;
    const fromY = before.top - rect.top;
    if (Math.abs(fromX - pos.x) < 1 && Math.abs(fromY - pos.y) < 1) return;
    panX.value = fromX;
    panY.value = fromY;
    settlePan(pos.x, pos.y);
  });
}

// The wheel zooms, anchored on the pointer: the picture spot under the cursor
// stays under it. Only the transform changes, so each event is a style write
// rather than a reflow. The bounds are the pinch's own, so neither input can ask
// for a size the other refuses, and a notch that reaches a limit does nothing at
// all instead of nudging the picture.
//
// The size is reached through a short smoothing step rather than jumping once
// per notch: the transform chases the size the wheel asked for, so a mouse notch
// glides and a trackpad flick (many small deltas) eases through the sizes in
// between instead of stepping through them.
const WHEEL_ZOOM_RATE = 0.0015;
const WHEEL_ZOOM_TAU = 55;

function cancelWheelZoom() {
  if (!wheelZoom) return;
  if (wheelZoom.frame) cancelAnimationFrame(wheelZoom.frame);
  wheelZoom = null;
}

function stepWheelZoom(now) {
  const w = wheelZoom;
  if (!w) return;
  // A stalled frame must not teleport: dt is capped so one long gap only takes
  // the usual step.
  const dt = Math.max(1, Math.min(64, now - w.last));
  w.last = now;
  const k = 1 - Math.exp(-dt / WHEEL_ZOOM_TAU);
  const scale = pinchScale.value + (w.scale - pinchScale.value) * k;
  const x = panX.value + (w.panX - panX.value) * k;
  const y = panY.value + (w.panY - panY.value) * k;
  const settled = Math.abs(w.scale - scale) < 0.002
    && Math.abs(w.panX - x) < 0.5
    && Math.abs(w.panY - y) < 0.5;
  pinchScale.value = settled ? w.scale : scale;
  panX.value = settled ? w.panX : x;
  panY.value = settled ? w.panY : y;
  pannable.value = overflowsViewport(w.box.width * pinchScale.value, w.box.height * pinchScale.value);
  if (!settled) {
    w.frame = requestAnimationFrame(stepWheelZoom);
    return;
  }
  w.frame = 0;
  wheelZoom = null;
  // Scrolled all the way down to the fitted size: leave the zoomed state through
  // the glide, so the picture ends up centred instead of teleporting there.
  if (w.toFit) shrinkToFit();
}

function onLightboxWheel(event) {
  if (!lightbox.value || dismissClosing || zoomLock || pinch || zoomDrag) return;
  const el = lightboxImgEl.value;
  if (!el) return;
  event.preventDefault();
  // Delta modes are lines or pages for some mice; normalise to pixels so every
  // device zooms by a comparable step.
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
  const delta = Math.max(-320, Math.min(320, event.deltaY * unit));
  if (!delta) return;
  // The fitted picture is the floor: scrolling down at it has nothing to shrink.
  if (!zoomed.value && delta > 0) return;
  takeOverZoomAnimation();
  zoomOperationId += 1;

  // A pinch that is still gliding to its committed position would keep writing
  // the pan under this one.
  cancelSettle();
  const box = wheelZoom ? wheelZoom.box : layoutBox(el);
  if (!box.width || !box.height) return;
  if (!zoomed.value) {
    // Start from the fitted picture, exactly like a pinch does.
    zoomBaseWidth.value = box.width;
    zoomedWidth.value = box.width;
    zoomed.value = true;
  }
  // Measured against the target, not the picture on screen: a second notch while
  // the first is still easing must accumulate on the size it asked for.
  const from = wheelZoom ? wheelZoom.scale : (pinchScale.value || 1);
  const fromX = wheelZoom ? wheelZoom.panX : panX.value;
  const fromY = wheelZoom ? wheelZoom.panY : panY.value;
  const limits = pinchLimits();
  const scale = Math.min(Math.max(from * Math.exp(-delta * WHEEL_ZOOM_RATE), limits.min), limits.max);
  if (Math.abs(scale - from) < 1e-4) return;
  const width = box.width * scale;
  const height = box.height * scale;
  // Where the pointer sits on the picture right now, in layout units.
  const u = (event.clientX - box.left - fromX) / (box.width * from);
  const v = (event.clientY - box.top - fromY) / (box.height * from);
  if (!wheelZoom) {
    // Just the box and the frame slot: the target transform and the timestamp
    // are written by the lines below, before the frame can run.
    wheelZoom = { box, frame: 0 };
  }
  wheelZoom.scale = scale;
  wheelZoom.panX = axisPan(event.clientX - box.left - u * width, box.left, width, window.innerWidth);
  wheelZoom.panY = axisPan(event.clientY - box.top - v * height, box.top, height, window.innerHeight);
  wheelZoom.toFit = width <= zoomBaseWidth.value + 1;
  if (!wheelZoom.frame) {
    wheelZoom.last = performance.now();
    wheelZoom.frame = requestAnimationFrame(stepWheelZoom);
  }
}

const lightboxStyle = computed(() => {
  // A dismiss swipe moves a fitted picture on its own, without a zoom transform;
  // a sideways swipe slides it toward the neighbouring picture.
  const offset = dismissOffset.value;
  if (!zoomed.value) {
    const x = swipeOffset.value;
    if (!offset && !x) return null;
    const style = { transform: `translate(${x}px, ${offset}px)` };
    // Fading as the picture leaves reads as "putting it away" rather than as a
    // broken layout; a sideways swipe keeps full colour, since that picture is
    // about to be replaced, not dismissed.
    if (offset) style.opacity = String(Math.max(0.2, 1 - Math.abs(offset) / (window.innerHeight * 0.6)));
    return style;
  }
  const y = panY.value + offset;
  const transform = pinchScale.value === 1
    ? `translate(${panX.value}px, ${y}px)`
    : `translate(${panX.value}px, ${y}px) scale(${pinchScale.value})`;
  return { width: `${zoomedWidth.value}px`, transform };
});

// The arriving picture is offset by exactly one window from the one on screen, so
// the two form a strip that the same `swipeOffset` carries across.
const swipeIncomingStyle = computed(() => {
  if (!swipeIncoming.value) return null;
  const shift = swipeDir.value > 0 ? window.innerWidth : -window.innerWidth;
  return { transform: `translate(${swipeOffset.value + shift}px, 0px)` };
});

// A different picture always opens at fit size instead of inheriting the zoom.
watch(galleryIndex, resetZoom);

const tagColors = computed(() => (props.record ? props.record.tags.map((tag, index) => ({
  ...tag,
  colors: props.record.kind === "mwcup"
    ? getMwCupTagPillColor(index, theme.value === "dark")
    : getTagPillColor(tag, theme.value === "dark"),
})) : []));

// The legacy catalog linked an author's name to their folder on the File Hub,
// but only where such a folder exists: international MF works, Android builds
// and MW levels. The helper mirrors that decision by handing
// `getAuthorFolderURL` a minimal legacy-shaped item, so the folder rules stay in
// one place.
function authorFolderHref(record, lan) {
  const raw = (record && record.raw) || {};
  // MF / MW display names are converted for zh-Hant; the File Hub folder is named
  // after the original author string, so prefer the raw value here.
  const rawAuthor = record.authorZh || "";
  const author = (record.kind === "mf" && rawAuthor)
    || (record.authors && record.authors[0])
    || record.author || "";

  if (record.kind === "mw") {
    const folder = record.authors && record.authors.length > 1 ? "合作作品" : (rawAuthor || author);
    return getAuthorFolderURL({ category: "mw", smwp_ver: raw.smwp_ver, author: folder }, folder, lan);
  }
  // MWR works live one folder per author under /mario-worker/levels/<author>/,
  // the same tree the download links use. The folder is named after the raw
  // `author`, never the `author_alt` display name, so the link does not follow
  // the interface language.
  if (record.kind === "mwr") return getMwrAuthorFolderUrl(rawAuthor || author);
  if (record.kind !== "mf") return null;

  // Like the legacy modal, the Android branch follows the displayed build.
  const selected = version.value;
  const item = {
    type: raw.type,
    author_alias: raw.author_alias,
    // Only used as the "is this an Android build?" probe.
    currentVer: selected && selected.isApk
      ? { file_name: (selected.files && selected.files[0]) || "" }
      : null,
  };
  return getAuthorFolderURL(item, author, lan);
}

// Collapsed multi-version MF works roll every build into one row, so the record's
// own date is the newest build's update date. The oldest build date is stated
// next to it as "first released". Single-build works, expanded rows (one build
// each) and the other catalogues have no use for it.
const mfFirstReleaseDate = computed(() => {
  const record = props.record;
  if (!record || record.kind !== "mf" || isExpandedVersion.value) return null;
  const versions = record.versions || [];
  if (versions.length <= 1) return null;
  let oldest = null;
  for (const version of versions) {
    const date = version.date;
    if (!(date instanceof Date)) continue;
    if (!oldest || date.getTime() < oldest.getTime()) oldest = date;
  }
  return oldest;
});

// Exact date plus its age in everyday words ("2019-05-03（6 年前）"). The age
// belongs to the MF / MW / MWR / Assets date rows only; Softendo games are
// described by their release year and keep the plain year range. Chinese prose
// brackets the note full-width, Latin scripts half-width.
function dateValue(date) {
  return withRelativeDate(formatIsoDate(date), date, props.locale);
}

// Site a release post lives on, falling back to the bare hostname: a post that
// config.js's `sourceName` table does not know still deserves to be named,
// rather than disappearing into a generic "other" bucket.
function sourceHostname(url) {
  try {
    return new URL(String(url).trim()).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// Every site the work was announced on, newest build first and de-duplicated.
// A multi-build fangame points at a different thread per build, so the info
// section lists them all; an expanded row is one build and lists only its own.
const releaseSources = computed(() => {
  const record = props.record;
  if (!record) return [];
  if (record.kind !== "mf" && !isMwFamily(record) && record.kind !== "mwr" && record.kind !== "asset") {
    return [];
  }
  const builds = isExpandedVersion.value && version.value
    ? [version.value]
    : (record.versions || []).slice().sort((a, b) => {
      const left = a.date instanceof Date ? a.date.getTime() : -Infinity;
      const right = b.date instanceof Date ? b.date.getTime() : -Infinity;
      return right - left;
    });
  const names = [];
  // Chinese interfaces lead with the primary post, the Latin ones with the
  // alternate post — the same order the release-post buttons use.
  const altFirst = prefersAltLinks(props.locale);
  for (const build of builds) {
    const urls = altFirst ? [build.sourceAlt, build.source] : [build.source, build.sourceAlt];
    for (const url of urls) {
      if (!url) continue;
      const name = sourceServiceName(url, props.locale) || sourceHostname(url);
      if (!name || names.includes(name)) continue;
      names.push(name);
    }
  }
  return names;
});

const smwpDisplayVersion = computed(() => {
  const record = props.record;
  return record && record.kind !== "mwr" ? mwVersionDisplayText(record) : "";
});

const runtimeVersionLabel = computed(() => {
  const record = props.record;
  if (!record) return "";
  if (record.kind === "mwr") {
    return record.smwpVersion ? mwrRuntimeName(record.smwpVersion) : "";
  }
  return isMwFamily(record) ? smwpDisplayVersion.value : "";
});

const showRuntimeSection = computed(() => {
  const record = props.record;
  if (!record || (!isMwFamily(record) && record.kind !== "mwr")) return false;
  return !!runtimeVersionLabel.value || !!record.bundled || !!record.hasBgm;
});

const facts = computed(() => {
  const record = props.record;
  if (!record) return [];
  const t = text.value;
  const rows = [];

  if (record.kind === "softendo") {
    // The YAML `type` is a slug (mff / flash …); the drawer shows the series'
    // formal name, matching the filter labels and card tooltip. "Non-Mario" is a
    // category rather than a name, so it follows the interface language.
    const series = record.softendoType || (record.raw && record.raw.type);
    const seriesLabel = series === "non-mario" ? t.nonMario : getFullTypeLabel(series);
    rows.push({ label: t.series, value: series ? seriesLabel : "" });
    // A game can list several makers (e.g. flash + mmf); each is shown by its
    // full name rather than the YAML slug.
    const softwareValues = Array.isArray(record.software) ? record.software : record.software ? [record.software] : [];
    rows.push({
      label: t.madeWith,
      value: softwareValues.map((item) => softendoSoftwareLabel(item, props.locale)).join(" / "),
    });
    if (record.languageLabel) rows.push({ label: t.language, value: record.languageLabel });
    rows.push({ label: t.years, value: record.yearLabel });
    return rows;
  }

  if (record.kind === "asset") {
    rows.push({ label: t.author, value: record.author });
    rows.push({ label: t.type, value: record.assetTypeLabel });
    if (version.value && version.value.label) rows.push({ label: t.variant, value: version.value.label });
    if (record.date) rows.push({ label: t.date, value: dateValue(record.date) });
    if (releaseSources.value.length) {
      rows.push({ label: t.releaseSource(releaseSources.value.length), value: releaseSources.value.join(" / ") });
    }
    return rows;
  }

  // "See all their works" runs the author search; the File Hub folder, where one
  // exists, is offered as a second link. A multi-author MW level is labelled
  // 合作作品 throughout the catalog, so its link searches that label instead of
  // a single name (MF works keep the first author).
  // The name travels in the `?author=` URL, so it stays in the source script: the
  // search index keeps every raw name in addition to the Traditional variant.
  const rawAuthor = (record.authorZh || "").split(", ")[0];
  const firstAuthor = rawAuthor
    || (record.authors && record.authors[0])
    || record.author;
  const isMwCollab = record.kind === "mw" && record.authors && record.authors.length > 1;
  rows.push({
    label: t.author,
    value: record.author,
    href: downloadOptions.hideSources ? null : authorFolderHref(record, contentLang.value),
    authorQuery: record.kind === "mf" || isMwFamily(record) || record.kind === "mwr"
      ? (isMwCollab ? text.value.collab : firstAuthor)
      : null,
  });
  if (record.kind === "mf") {
    const region = record.region === "chinese" ? t.chinese
      : record.region === "international" ? t.international : "—";
    rows.push({ label: t.region, value: region });
  }
  if (isMwFamily(record) && smwpDisplayVersion.value) {
    // Spell the MW prefix out in full in the info section; filter pills and the
    // Runtime section keep their compact source labels.
    rows.push({ label: t.mw, value: smwpDisplayVersion.value });
  }
  if (isMwFamily(record) && record.levelTypes && record.levelTypes.length) {
    // The list shows the raw extensions; here each one is spelled out in full.
    rows.push({
      label: text.value.levelTypeLabel,
      value: record.levelTypes.map((type) => text.value.levelTypeName(type)).join(" / "),
    });
  }
  // MWDB records carry their own source metadata: the engine build, the content
  // kind (Level / Map / Scenario) and the id the mirror was taken from, which is
  // also what the original detail page is addressed by.
  if (record.kind === "mwr") {
    // Label reuses the MW wording ("MW version"); the value names the editor
    // with its full product name, e.g. "Mario Worker Remake v3.0".
    if (record.mwrVer) rows.push({ label: t.mwrVersionLabel, value: mwrDetailVersion(record.mwrVer) });
    if (record.mwrType && record.mwrType.length) {
      // 规范值是 Level / Scenario / Map，展示走 i18n；一个包里可能同时含有
      // Level + Scenario + Map 三种文件，这时全部列出。
      rows.push({
        label: t.mwrTypeLabel,
        value: record.mwrType.map((type) => t.mwrTypeName(type)).join(" / "),
      });
    }
    if (record.mwrId != null) rows.push({ label: t.mdwId, value: String(record.mwrId) });
  }
  const isMf = record.kind === "mf";
  const showAllMfMetadata = isMf && !isExpandedVersion.value && record.versions.length > 1;
  const software = showAllMfMetadata ? record.softwares : ((isMf ? version.value?.software : null) ?? record.software);
  if (software) {
    rows.push({ label: t.madeWith, value: softwareLabel(software, props.locale) });
  }
  if (isMf) {
    const engine = showAllMfMetadata ? record.engines : (version.value?.engine ?? "other");
    rows.push({ label: t.engine, value: formatMfEngines(engine, props.locale) });
  }
  // Every version's platform, not just the selected one: a fangame may ship a
  // Windows build for its current version and a Linux build for an older one.
  // An expanded row is a single build, so it states that build's platform only.
  const platforms = isExpandedVersion.value
    ? (record.platform ? [record.platform] : [])
    : ((record.platforms && record.platforms.length)
      ? record.platforms
      : (record.platform ? [record.platform] : []));
  if (platforms.length) {
    rows.push({ label: t.platform(platforms.length), value: platforms.join(" / ") });
  }
  const firstRelease = mfFirstReleaseDate.value;
  const recordDay = formatIsoDate(record.date);
  if (record.date) {
    const isSingleBuildMf = record.kind === "mf" && (record.versions || []).length <= 1;
    const allMfBuildsReleasedTogether = firstRelease && recordDay
      && record.versions.every(({ date }) => formatIsoDate(date) === recordDay);
    const dateLabel = isMwFamily(record) || record.kind === "mwr"
      || isExpandedVersion.value || isSingleBuildMf || allMfBuildsReleasedTogether
      ? t.released
      : t.updated;
    rows.push({ label: dateLabel, value: dateValue(record.date) });
  }
  if (firstRelease && formatIsoDate(firstRelease) !== recordDay) {
    rows.push({ label: t.firstReleased, value: dateValue(firstRelease) });
  }
  if (releaseSources.value.length) {
    rows.push({ label: t.releaseSource(releaseSources.value.length), value: releaseSources.value.join(" / ") });
  }
  return rows;
});

const downloads = computed(() => visibleDownloads(version.value?.downloads));

function visibleDownloads(items) {
  return (items || []).filter((item) => showDownloadLink(item.url, item.invalid));
}

function showReleasePost(url, invalid) {
  return !!url && !downloadOptions.hideSources && props.record?.kind !== "mwcup"
    && (!downloadOptions.hideInvalid || !invalid);
}

// The release posts are version-scoped, so they sit beside that version's
// download buttons rather than in the record-level links section. Both the
// primary and the alternate post are shown, the reader's language first:
// Chinese (Simplified or Traditional) leads with the primary post, every other
// locale — English, Polish and future ones — with the alternate post.
const versionSources = computed(() => {
  const v = version.value;
  if (!v) return [];
  const posts = prefersAltLinks(props.locale)
    ? [{ url: v.sourceAlt, invalid: v.sourceAltInvalid }, { url: v.source, invalid: v.sourceInvalid }]
    : [{ url: v.source, invalid: v.sourceInvalid }, { url: v.sourceAlt, invalid: v.sourceAltInvalid }];
  const seen = new Set();
  const links = [];
  for (const post of posts) {
    const url = post.url;
    if (!showReleasePost(url, post.invalid) || seen.has(url)) continue;
    seen.add(url);
    // Name the site the post lives on (config.js `sourceName`), as the download
    // buttons already do for their mirrors. The invalid tag joins that same
    // parenthesis instead of forming a second one: "发布页 (B 站, 已失效)".
    // The interface locale (not the content language) picks the name: the tables
    // can carry `desc_zh_hant`, and a Simplified name has to be converted.
    const service = sourceServiceName(url, props.locale);
    const name = text.value.source;
    const tag = post.invalid ? text.value.sourceInvalid : null;
    const detail = [service, tag].filter(Boolean).join(", ");
    const label = detail ? `${name} (${detail})` : name;
    links.push({ url, label, invalid: !!post.invalid, kind: "source", icon: getSourceIcon(url) });

    // Older Tieba posts have an archive mirror; offer it alongside the post so
    // an invalid thread is still readable. A post already flagged invalid has
    // nothing left to back up, so it gets no archive button.
    const backup = post.invalid ? null : tiebaArchiveUrl(url);
    if (backup && !seen.has(backup)) {
      seen.add(backup);
      const backupService = sourceServiceName(backup, props.locale);
      const backupLabel = `${text.value.source} (${backupService || t("detail.sourceBackup")})`;
      links.push({ url: backup, label: backupLabel, invalid: false, kind: "backup" });
    }
  }
  return links;
});

// The whole "versions & downloads" block is pointless for a record with nothing
// to download — an asset that only links to a repository has no files here.
const showVersionsSection = computed(() => {
  const record = props.record;
  if (!record) return false;
  const versions = isExpandedVersion.value ? [version.value] : (record.versions || []);
  return versions.some((v) => v && (
    visibleDownloads(v.downloads).length || visibleDownloads(v.dataDownloads).length
    || showReleasePost(v.source, v.sourceInvalid) || showReleasePost(v.sourceAlt, v.sourceAltInvalid)
  ));
});

// The MW and MWR drawers state the editor version in the runtime block and never
// show a version picker, so their section is a plain list of downloads. MF,
// Softendo, and the embedded SMWP editor choose between builds, so their
// heading names how many there are.
const versionsLabel = computed(() => {
  const record = props.record;
  if (!record) return text.value.versions;
  if (isMwFamily(record) || record.kind === "mwr") return t("detail.downloads");
  if (record.kind !== "mf" && record.kind !== "softendo" && record.id !== "smwp") return text.value.versions;
  // A row from "list every version separately" stands for one build and hides the
  // picker, so its list holds only that build's files: naming the work's total
  // version count there would promise more than the panel shows.
  if (isExpandedVersion.value) return t("detail.downloads");
  const total = (record.versions || []).length;
  return `${t("detail.downloads")} (${t("unit.versions", { n: total })})`;
});

// The "version" line is only meaningful when it carries information.
//  - mf-games: platform alone is worth showing, so the row stays;
//  - assets: an empty version row adds nothing, so it is hidden;
//  - mw-levels: the SMWP version is already stated in the runtime section, so
//    it must not be repeated here.
const showVersionName = computed(() => {
  const record = props.record;
  const v = version.value;
  if (!record || !v) return false;
  // An MW record's version is already stated in the drawer header and its
  // runtime block, so this line would render empty.
  // MW and MWR both state their editor version in the runtime section instead.
  if (isMwFamily(record) || record.kind === "mwr") return false;
  if (v.label) return true;
  if (record.kind === "asset") return false;
  return !!v.platform;
});

// The MW runtime block already prints the SMWP version; suppress the duplicate.
const versionLineLabel = computed(() => {
  const v = version.value;
  if (!v) return "";
  if (isMwFamily(props.record) || (props.record && props.record.kind === "mwr")) return "";
  return v.label || "";
});

// MWR versions use a few named builds next to the numeric ones. The runtime
// sentence spells them out in full; the download button keeps the short label
// (and drops the MWR prefix for those named builds).
function mwrDetailVersion(value) {
  const v = String(value || "").trim();
  if (v === "MCM") return "Mario Constructor Master";
  if (v === "Android") return "Mario Worker Android";
  return /^[\d.]+$/.test(v) ? `Mario Worker Remake v${v}` : v;
}

function mwrRuntimeName(value) {
  const v = String(value || "").trim();
  if (v === "MCM") return "Mario Constructor Master";
  if (v === "Android") return "Mario Worker Android";
  return `Mario Worker Remake ${v}`.trim();
}

// Label of the editor download button. The button always names the thing the
// link actually downloads: an MWR build reads "MWR v3.0", while Android and MCM
// are separate editors and read their full product names.
// For bundled editor downloads, include the Mario Forever Remake version.
const MFR_BUNDLE_VERSION = { "2.5": "3.7", "2.1": "3.1", "2.0": "3.1" };

function mwrDownloadLabel(value) {
  const v = String(value || "").trim();
  if (v === "MCM") return "Mario Constructor Master";
  if (v === "Android") return "MW Android";
  const mfr = MFR_BUNDLE_VERSION[v];
  if (mfr) return `MWR v${v}${t("download.mwrBundled", { app: t("download.mwrBundledMfr", { ver: mfr }) })}`;
  return /^[\d.]+$/.test(v) ? `MWR v${v}` : v;
}

const hasLinks = computed(() => {
  const links = props.record && props.record.links;
  if (!links || downloadOptions.hideSources) return false;
  return !!(links.home || links.repo || links.wiki);
});

// Data-package downloads of the selected version. They keep their own box in the
// drawer because a data package is a different thing from the level/game file.
const dataDownloads = computed(() => visibleDownloads(version.value?.dataDownloads));
const smwpRuntimeDownloads = computed(() => {
  const record = props.record;
  if (!record) return [];
  if (record.kind === "mwr") {
    if (record.bundled) return [];
    return showDownloadLink(record.smwpUrl)
      ? [{ key: record.smwpUrl, url: record.smwpUrl, label: mwrDownloadLabel(record.smwpVersion) }]
      : [];
  }
  if (!isMwFamily(record) || record.bundled) return [];
  return smwpRuntimesOf(record)
    .filter(runtime => runtime.url && showDownloadLink(runtime.url))
    .map(runtime => ({
      key: `${runtime.version || ""}|${runtime.url}`,
      url: runtime.url,
      label: mwEditorVersionDisplay(runtime.downloadVersion || runtime.displayVersion || runtime.version),
    }));
});
const smwpRuntimeDataDownloads = computed(() => {
  if (!isMwFamily(props.record) || props.record.bundled) return [];
  const groups = groupSmwpDataDownloads(smwpRuntimesOf(props.record), mwEditorVersionDisplay)
    .filter(group => showDownloadLink(group.url));
  return groups.map(group => {
    const versions = group.versions.join(" / ");
    return {
      key: group.url,
      url: group.url,
      label: groups.length > 1 && versions
        ? `${text.value.musicPack} (${versions})`
        : text.value.musicPack,
    };
  });
});

// ── download buttons ───────────────────────────────────────
// Softendo builds are colour-coded exactly as the legacy modal documents them
// (markdown/en/softendo.md): blue installer, orange installer-with-toolbar, green exe,
// purple archive, red swf, pink self-extracting, turquoise Kliktopia.
const TONE_CLASS = {
  exe: "is-tone-exe",
  archive: "is-tone-archive",
  swf: "is-tone-swf",
  kliktopia: "is-tone-kliktopia",
  selfextract: "is-tone-selfextract",
  installer: "is-tone-installer",
};

function downloadToneClass(item) {
  if (item.toolbar) return "is-tone-toolbar";
  if (item.tone && TONE_CLASS[item.tone]) return TONE_CLASS[item.tone];
  if (item.kind === "installer") return TONE_CLASS.installer;
  return "";
}

// Clicking a download that carries an extraction code copies it, so the drawer
// needs no separate copy button. The copy runs synchronously inside the click
// handler (clipboard access requires a user gesture) and falls back to a
// temporary selection when the async clipboard API is unavailable.
const copiedCode = ref("");
const copiedCodeIsPassword = ref(false);
let copiedTimer = null;

function writeClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
      return true;
    } catch (_e) {
      // fall through
    }
  }
  return legacyCopy(text);
}

function legacyCopy(text) {
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch (_e) {
    return false;
  }
}

function onDownloadClick(event, item) {
  if (item.confirmToolbar && !window.confirm(t("mfTable.toolbarConfirm"))) {
    event.preventDefault();
    return;
  }
  if (!item.code) return;
  // Copy the code, then let the link open as usual. The copy must happen inside
  // the click handler's synchronous turn for the clipboard permission to hold.
  writeClipboard(item.code);
  copiedCode.value = item.code;
  copiedCodeIsPassword.value = isYsepan(item.url);
  if (copiedTimer) clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => { copiedCode.value = ""; }, 2400);
}

// ── share ──────────────────────────────────────────────────
// The shared address must name the catalog that owns the record, not the page
// the drawer happens to be open on: a documentation page embeds the same drawer
// through NxEntryPreview (see NxEntry.vue), and its own address cannot reopen
// the record. `design=next` travels as an implicit parameter (applied on load,
// then stripped from the address bar) because only the redesigned catalog reads
// the `?id=` deep link — a recipient still on the legacy UI would otherwise land
// on a page where the drawer never opens.
const KIND_PAGE = {
  mf: "mf-games",
  mw: "mw-levels",
  mwcup: "mw-levels",
  mwr: "mwr-levels",
  asset: "assets",
  softendo: "softendo",
};

const shareHint = ref("");
let shareTimer = null;

function shareUrl() {
  const record = props.record;
  if (!record) return "";
  const pageId = KIND_PAGE[record.kind];
  if (!pageId) return "";
  const id = record.id === "softendo::Mario Forever" && version.value
    ? `${record.id}::${version.value.verKey}`
    : record.id;
  return buildPageUrl(pageId, { design: "next", id });
}

function onShare() {
  const url = shareUrl();
  if (!url) return;
  writeClipboard(url);
  shareHint.value = text.value.shareCopied;
  if (shareTimer) clearTimeout(shareTimer);
  shareTimer = setTimeout(() => { shareHint.value = ""; }, 2400);
}

// A toast left over from the previous record must not greet the next one.
watch(() => props.record, () => { shareHint.value = ""; });

// ── file size (restored from the legacy modal) ─────────────
// Sizes of the selected version's downloads and data packages, keyed by URL
// (only the File Hub exposes a size; netdisk mirrors have no public metadata).
const downloadSizeMap = ref({});
const downloadSizeLoading = ref(false);
let downloadSizeRequest = 0;
const dataSizeMap = ref({});
const dataSizeLoading = ref(false);
let dataSizeRequest = 0;
const showFileSize = getShowFileSize();

function canFetchFileSize(url) {
  return url && String(url).includes("file.marioforever.net");
}

function downloadButtonLabel(item) {
  if (props.record?.kind !== "softendo") return item.label;
  const size = downloadSizeMap.value[item.url];
  if (size) return `${item.label} (${size})`;
  if (downloadSizeLoading.value && canFetchFileSize(item.url)) {
    return `${item.label} (${t("detail.calculatingFileSize")})`;
  }
  return item.label;
}

async function fetchDownloadSizes(items) {
  const request = ++downloadSizeRequest;
  downloadSizeMap.value = {};
  downloadSizeLoading.value = false;
  if (!showFileSize.value) return;
  const urls = items
    .map((item) => item.url)
    .filter(canFetchFileSize);
  if (urls.length === 0) return;

  downloadSizeLoading.value = true;
  try {
    await batchFetchFileSizes(urls, (url, size) => {
      if (request === downloadSizeRequest) {
        downloadSizeMap.value = { ...downloadSizeMap.value, [url]: size };
      }
    });
  } catch (_e) {
    // Silent: sizes are a nicety, not a prerequisite for downloading.
  } finally {
    if (request === downloadSizeRequest) downloadSizeLoading.value = false;
  }
}

async function fetchDataSizes(items) {
  const request = ++dataSizeRequest;
  dataSizeMap.value = {};
  dataSizeLoading.value = false;
  if (!showFileSize.value) return;
  const urls = items
    .map((item) => item.url)
    .filter(canFetchFileSize);
  if (urls.length === 0) return;

  dataSizeLoading.value = true;
  try {
    await batchFetchFileSizes(urls, (url, size) => {
      if (request === dataSizeRequest) {
        dataSizeMap.value = { ...dataSizeMap.value, [url]: size };
      }
    });
  } catch (_e) {
    // Silent for the same reason as above.
  } finally {
    if (request === dataSizeRequest) dataSizeLoading.value = false;
  }
}

// Names and sizes are paired per file, so a multi-file build reads
// "file A 1 MB · file B 2 MB" instead of a list of names followed by a list of
// sizes whose order the reader has to work out.
// A record may already carry the size (the MWDB mirror records do: the size was
// measured while downloading the file, and that site offers no metadata endpoint
// to query), so `item.size` is used before falling back to the fetched map.
function fileSizePairs(downloads, sizeMap, loading) {
  // One record can expose the same file through several hosts (MWR entries have
  // both a File Hub copy and the original MWDB / netdisk link). The file list
  // describes the *files*, not the buttons, so repeat names collapse into one
  // entry — otherwise the same name printed twice under "versions & downloads".
  const seen = new Set();
  const pairs = [];
  for (const item of downloads || []) {
    if (!item.file) continue;
    const name = String(item.file);
    if (seen.has(name)) continue;
    seen.add(name);
    const size = item.size || sizeMap[item.url] || "";
    pairs.push({
      key: `${item.url}::${name}`,
      name,
      size,
      loading: !size && !!loading && canFetchFileSize(item.url),
    });
  }
  return pairs;
}

// Softendo builds have several differently-packaged links per version, so a
// per-file name/size line only added noise there; that catalogue omits it.
const versionFilePairs = computed(() => {
  if (props.record && props.record.kind === "softendo") return [];
  return fileSizePairs(
    downloads.value,
    downloadSizeMap.value,
    downloadSizeLoading.value,
  );
});

const dataFilePairs = computed(() => fileSizePairs(
  dataDownloads.value,
  dataSizeMap.value,
  dataSizeLoading.value,
));

// The meta line only exists when it has something to say; hiding an empty one
// keeps the download buttons from being pushed down.
const showVersionMeta = computed(() => {
  const v = version.value;
  if (!v) return false;
  // MW states its date in the drawer header and runtime block; MWR does too,
  // so neither repeats it inside the versions & downloads panel.
  const hasDate = props.record
    && !isMwFamily(props.record)
    && props.record.kind !== "mwr"
    && !!v.date;
  return !!(hasDate || v.rating || versionFilePairs.value.length);
});

watch([downloads, dataDownloads, showFileSize], () => {
  fetchDownloadSizes(downloads.value);
  fetchDataSizes(dataDownloads.value);
}, { immediate: true });

// Typing must never be hijacked by a shortcut that acts on the record.
function isTypingTarget(target) {
  return !!(target && target.closest && target.closest("input, textarea, select, [contenteditable='true']"));
}

// Holding an arrow key pages at a readable pace. Key auto-repeat fires dozens of
// times a second, which turned a held arrow into a blur of screenshots; one step
// every 150 ms is faster than anyone reads and still feels responsive.
const KEY_REPEAT_MS = 150;
let lastKeyStepAt = 0;

function onKeydown(event) {
  if (event.key === "Escape") {
    if (lightbox.value) {
      closeLightbox();
      return;
    }
    emit("close");
    return;
  }
  // The full-screen picture pages with the arrow keys exactly like its arrows
  // do. The carousel behind it hands the keys over while the lightbox is open
  // (see the `keyboard` prop), so one press moves one step either way.
  if (!lightbox.value) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (isTypingTarget(event.target)) return;
  const now = performance.now();
  if (event.repeat && now - lastKeyStepAt < KEY_REPEAT_MS) return;
  lastKeyStepAt = now;
  navigateLightbox(event.key === "ArrowRight" ? 1 : -1);
  // The scroll lock's key set only covers the vertical keys, so the sideways
  // default (horizontal scrolling of whatever is behind) is cancelled here.
  event.preventDefault();
}

// The Android back button closes the drawer — or the image lightbox first, when
// one is open, so it behaves like Escape does here.
let releaseBack = null;

// One back press closes the lightbox first. That press consumed the drawer's
// sentinel, so a fresh one is armed straight away: without it the next press would
// navigate away from the page instead of closing the drawer underneath.
function onGuardBack() {
  if (lightbox.value) {
    closeLightbox();
    releaseBack = pushBackGuard(onGuardBack);
    return;
  }
  emit("close");
}

watch(isOpen, (open) => {
  lockScroll(open);
  if (open) {
    releaseBack = pushBackGuard(onGuardBack);
  } else if (releaseBack) {
    releaseBack();
    releaseBack = null;
  }
});

// Theme changes must recolour the tag chips while the drawer is open.
let themeObserver = null;

onMounted(() => {
  document.addEventListener("keydown", onKeydown);
  updateIsMobile();
  window.addEventListener("resize", onLightboxResize);
  theme.value = document.documentElement.dataset.nxTheme || "light";
  themeObserver = new MutationObserver(() => {
    theme.value = document.documentElement.dataset.nxTheme || "light";
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-nx-theme"] });
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKeydown);
  window.removeEventListener("resize", onLightboxResize);
  if (shareTimer) clearTimeout(shareTimer);
  resetSwipeStrip();
  clearPointerState();
  resetZoom();
  if (releaseBack) releaseBack();
  releaseScroll();
  if (themeObserver) {
    themeObserver.disconnect();
    themeObserver = null;
  }
});
</script>

<template>
  <Teleport to="body">
    <Transition name="nx-fade">
      <button
        v-if="isOpen"
        class="nx-scrim"
        type="button"
        :aria-label="text.esc"
        @click="emit('close')"
      />
    </Transition>

    <Transition name="nx-slide">
      <aside
        v-if="isOpen"
        class="nx-drawer"
        role="dialog"
        aria-modal="true"
        :aria-label="record.name"
      >
        <div class="nx-drawer-head">
          <div style="min-width: 0; flex: 1;">
            <h2 class="nx-drawer-title">
              {{ record.name }}
              <NxNewBadge v-if="!hideNewBadge" :date="record.releaseDate" :locale="locale" />
            </h2>
            <div class="nx-drawer-sub">
              <span v-if="record.kind === 'asset' && record.assetTypeLabel">{{ record.assetTypeLabel }}</span>
              <!-- A multi-author level is labelled 合作作品 here like it is in the
                   list; the facts section below still names every author. -->
              <template v-if="record.displayAuthor || record.author">
                <span v-if="record.kind === 'asset' && record.assetTypeLabel">·</span>
                <span>{{ record.displayAuthor || record.author }}</span>
              </template>
              <!-- A row listing one build at a time has no version picker below,
                   so the build it stands for is stated here. -->
              <template v-if="isExpandedVersion && record.versionLabel">
                <span>·</span>
                <span class="nx-num">{{ record.versionLabel }}</span>
              </template>
              <template v-if="record.date">
                <span v-if="record.displayAuthor || record.author || (isExpandedVersion && record.versionLabel) || (record.kind === 'asset' && record.assetTypeLabel)">·</span>
                <span class="nx-num">{{ formatIsoDate(record.date) }}</span>
              </template>
              <template v-if="record.kind === 'softendo' && record.yearLabel">
                <span>·</span>
                <span class="nx-num">{{ record.yearLabel }}</span>
              </template>
            </div>
          </div>
          <div class="nx-head-actions">
            <!-- Share sits to the left of close: it copies the drawer's own deep
                 link, so the recipient lands on this record. -->
            <button
              v-if="!embeddedOnly && KIND_PAGE[record.kind]"
              class="nx-close"
              type="button"
              :aria-label="text.share"
              :title="text.share"
              @click="onShare"
            >
              <NxIcon
                name="share"
                :size="14"
              />
            </button>
            <button
              class="nx-close"
              type="button"
              :aria-label="text.esc"
              @click="emit('close')"
            >
              <NxIcon
                name="close"
                :size="15"
              />
            </button>
          </div>
        </div>

        <div class="nx-drawer-body">
          <!-- gallery: title image + showcase slider, pagination below -->
          <div
            v-if="gallery.length"
            class="nx-section"
          >
            <div class="nx-section-label">{{ text.screenshots }}</div>

            <!-- Data saver: the screenshots stay unloaded until the placeholder
                 is clicked, so nothing is fetched until asked for. -->
            <div
              v-if="showGalleryPlaceholder"
              class="nx-detail-gallery-ph"
            >
              <NxImagePlaceholder
                :label="text.loadImage"
                :locale="locale"
                :kind="record.kind"
                :asset-type="record.assetType"
                :worker="!!record.isMwGame"
                variant="cover"
                @load="revealGallery"
              />
            </div>
            <!-- one shared gallery component, so the drawer, the entry cards
                 and the documentation pages cannot drift apart -->
            <NxGallery
              v-else
              v-model:active="galleryIndex"
              :images="gallery"
              :alt="record.name"
              :locale="locale"
              :active-step="galleryStep"
              :active-step-id="galleryStepId"
              aspect-ratio="16 / 9"
              :autoplay="lightbox ? 0 : 3000"
              :keyboard="!lightbox"
              @select="openLightbox"
            />
          </div>

          <!-- facts -->
          <div
            v-if="facts.length"
            class="nx-section"
          >
            <div class="nx-section-label">{{ text.details }}</div>
            <dl class="nx-facts">
              <template
                v-for="fact in facts"
                :key="fact.label"
              >
                <dt>{{ fact.label }}</dt>
                <dd>
                  {{ fact.value || "—" }}
                  <button
                    v-if="fact.authorQuery"
                    type="button"
                    class="nx-author-link"
                    @click="emit('searchAuthor', fact.authorQuery)"
                  >{{ text.authorWorks }}</button>
                  <a
                    v-if="fact.href"
                    class="nx-author-link"
                    :href="fact.href"
                    target="_blank"
                    rel="noopener"
                  >{{ text.authorFolder }}</a>
                </dd>
              </template>
            </dl>
          </div>

          <!-- Content tags only: MW / MWR runtime badges live in the runtime
               block instead of duplicating themselves here. -->
          <div
            v-if="tagColors.length"
            class="nx-section"
          >
            <div class="nx-section-label">{{ text.tags }}</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;">
              <span
                v-for="tag in tagColors"
                :key="tag.key"
                class="nx-tag"
                :style="{ color: tag.colors.text, borderColor: tag.colors.border, background: tag.colors.bg }"
              >{{ tag.label }}</span>
            </div>
          </div>

          <!-- versions & downloads -->
          <div
            v-if="showVersionsSection"
            class="nx-section"
          >
            <div class="nx-section-label">{{ versionsLabel }}</div>

            <div
              v-if="record.versions.length > 1 && !isExpandedVersion"
              class="nx-picker"
            >
              <button
                v-for="v in visibleVersions"
                :key="v.verKey"
                type="button"
                class="nx-pick"
                :class="{ on: v.verKey === activeVersion }"
                @click="activeVersion = v.verKey"
              >
                {{ v.displayLabel || v.label }}
                <span
                  v-if="v.latest"
                  class="nx-pick-cur"
                >{{ text.latest }}</span>
              </button>
              <button
                v-if="hiddenVersionCount"
                type="button"
                class="nx-pick"
                :aria-expanded="versionsExpanded"
                @click="versionsExpanded = !versionsExpanded"
              >
                {{ versionsExpanded ? t("detail.collapseVersions") : t("detail.expandVersions", { n: hiddenVersionCount }) }}
              </button>
            </div>

            <div
              v-if="version"
              class="nx-versions"
            >
              <div class="nx-version">
                <div
                  v-if="showVersionName"
                  class="nx-version-name"
                >
                  <span v-if="versionLineLabel">{{ versionLineLabel }}</span>
                  <span v-if="version.lts" class="nx-tag">LTS</span>
                  <span
                    v-if="version.repacker"
                    class="nx-dot nx-dot-warn"
                  >{{ text.repack }}</span>
                  <span
                    v-if="version.platform"
                    class="nx-dot nx-dot-plain nx-platform-dot"
                    :title="version.platform"
                    :aria-label="version.platform"
                  >
                    <NxIcon
                      v-if="platformIcon(version.platform)"
                      :name="platformIcon(version.platform)"
                      :size="12"
                    />
                    <template v-else>{{ version.platform }}</template>
                  </span>
                </div>
                <div
                  v-if="showVersionMeta"
                  class="nx-version-meta"
                >
                  <!-- Values only: the position in the line already says what each
                       one is (date, file name, file size). An MW level has no date
                       here because the drawer header and runtime block carry it. -->
                  <span v-if="version.date && !isMwFamily(record) && record.kind !== 'mwr'">{{ formatIsoDate(version.date) }}</span>
                  <NxMfRating v-if="version.rating" :rating="version.rating" :label="t('mfTable.rating')" />
                  <span
                    v-if="versionFilePairs.length"
                    class="nx-file-list"
                  >
                    <template
                      v-for="(item, index) in versionFilePairs"
                      :key="item.key"
                    >
                      <span
                        v-if="index > 0"
                        class="nx-file-sep"
                      >·</span>
                      <span class="nx-file-pair">
                        <span>{{ item.name }}</span>
                        <span
                          v-if="item.size"
                          class="nx-file-size"
                        >{{ item.size }}</span>
                        <span
                          v-else-if="item.loading"
                          class="nx-file-size nx-file-size-loading"
                        >({{ t("detail.calculatingFileSize") }})</span>
                      </span>
                    </template>
                  </span>
                </div>

                <div
                  v-if="downloads.length || versionSources.length"
                  class="nx-dl-row"
                >
                  <!-- Each download is a link; when the target needs an
                       extraction code the code is copied on click, so no
                       separate copy button is needed. -->
                  <a
                    v-for="item in downloads"
                    :key="item.url + item.label"
                    class="nx-dl"
                    :class="[
                      downloadToneClass(item),
                      { 'is-primary': item.primary && !item.tone, 'is-invalid': item.invalid, 'is-warn': item.toolbar },
                    ]"
                    :href="item.url"
                    target="_blank"
                    rel="noopener"
                    :title="item.code ? `${codeCopyHint(item)}: ${item.code}` : item.label"
                    @click="onDownloadClick($event, item)"
                  >
                    <NxIcon
                      name="download"
                      :size="12"
                    />
                    {{ downloadButtonLabel(item) }}
                    <span
                      v-if="item.code"
                      class="nx-dl-code-inline"
                    >{{ codeLabel(item) }} {{ item.code }}</span>
                  </a>
                  <!-- The release posts belong to this build, so they trail its
                       download buttons. -->
                  <a
                    v-for="link in versionSources"
                    :key="link.url"
                    class="nx-dl"
                    :class="{ 'is-source-invalid': link.invalid }"
                    :href="link.url"
                    target="_blank"
                    rel="noopener"
                  >
                    <NxIcon
                      :name="link.icon || 'link'"
                      :size="12"
                    />
                    <span class="nx-dl-label">{{ link.label }}</span>
                  </a>
                </div>

                <div
                  v-if="copiedCode"
                  class="nx-code-row"
                >
                  <span class="nx-code-label">{{ copiedCodeIsPassword ? text.codePassword : text.code }}</span>
                  <span class="nx-code">{{ copiedCode }}</span>
                  <span style="font-size:10.5px;color:var(--nx-cur);">{{ copiedCodeIsPassword ? text.codePasswordCopied : text.copied }}</span>
                </div>

                <!-- Legacy download-modal help (Chinese only): what to do with
                     the selected build's file once it is on disk. -->
                <div
                  v-if="playNotes.length"
                  class="nx-play-note"
                >
                  <div
                    class="nx-section-label"
                    style="margin-bottom: 3px;"
                  >{{ text.playNote }}</div>
                  <div
                    class="nx-play-note-body"
                    v-html="playNotesHtml"
                  />
                </div>
              </div>

              <!-- The data package shares the work's download frame, but keeps
                   its own name/size line so the two are not confused. -->
              <div
                v-if="dataDownloads.length"
                class="nx-version"
              >
                <div
                  v-if="dataDownloads.length"
                  class="nx-version-meta"
                >
                  <span class="nx-data-line">
                    <span class="nx-meta-key">{{ text.data }}</span>
                    <span
                      v-if="dataFilePairs.length"
                      class="nx-file-list"
                    >
                      <template
                        v-for="(item, index) in dataFilePairs"
                        :key="item.key"
                      >
                        <span
                          v-if="index > 0"
                          class="nx-file-sep"
                        >·</span>
                        <span class="nx-file-pair">
                          <span>{{ item.name }}</span>
                          <span
                            v-if="item.size"
                            class="nx-file-size"
                          >{{ item.size }}</span>
                          <span
                            v-else-if="item.loading"
                            class="nx-file-size nx-file-size-loading"
                          >({{ t("detail.calculatingFileSize") }})</span>
                        </span>
                      </template>
                    </span>
                  </span>
                </div>
                <div class="nx-dl-row">
                  <a
                    v-for="item in dataDownloads"
                    :key="`data-${item.url}`"
                    class="nx-dl"
                    :class="{
                      'is-primary': item.kind === 'filehub' && !item.tone,
                      'is-invalid': item.invalid,
                    }"
                    :href="item.url"
                    target="_blank"
                    rel="noopener"
                    :title="item.code ? `${codeCopyHint(item)}: ${item.code}` : item.label"
                    @click="onDownloadClick($event, item)"
                  >
                    <NxIcon
                      name="download"
                      :size="12"
                    />
                    {{ item.label }}
                    <span
                      v-if="item.code"
                      class="nx-dl-code-inline"
                    >{{ codeLabel(item) }} {{ item.code }}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <!-- MW / MWR runtime note -->
          <div
            v-if="showRuntimeSection"
            class="nx-section"
          >
            <div class="nx-section-label">{{ text.runtime }}</div>
            <p
              v-if="runtimeVersionLabel || record.bundled"
              style="font-size:12.5px;line-height:1.6;color:var(--nx-ink-2);"
            >
              {{ record.bundled ? text.bundled : text.requires }}
              {{ runtimeVersionLabel || "MW" }}
            </p>
            <div
              v-if="smwpRuntimeDownloads.length || smwpRuntimeDataDownloads.length"
              class="nx-dl-row"
            >
              <a
                v-for="runtime in smwpRuntimeDownloads"
                :key="runtime.key"
                class="nx-dl"
                :href="runtime.url"
                target="_blank"
                rel="noopener"
                :title="text.downloadIt"
              >
                <NxIcon
                  name="download"
                  :size="12"
                />
                {{ runtime.label }}
              </a>
              <a
                v-for="runtime in smwpRuntimeDataDownloads"
                :key="runtime.key"
                class="nx-dl"
                :href="runtime.url"
                target="_blank"
                rel="noopener"
              >
                <NxIcon
                  name="download"
                  :size="12"
                />
                {{ runtime.label }}
              </a>
            </div>
            <!-- The BGM warning is about the level itself, so it follows the
                 SMWP downloads instead of reading as one of them. -->
            <p
              v-if="record.hasBgm"
              style="font-size:12px;line-height:1.6;color:var(--nx-muted);margin-top:6px;"
            >{{ record.kind === "mwr" ? text.mwrBgmNote : text.bgmNote }}</p>
          </div>

          <!-- links -->
          <div
            v-if="hasLinks"
            class="nx-section"
          >
            <div class="nx-section-label">{{ text.links }}</div>
            <div class="nx-dl-row" style="margin-top:0;">
              <a
                v-if="record.links.home"
                class="nx-dl"
                :href="record.links.home"
                target="_blank"
                rel="noopener"
              >
                <NxIcon
                  name="home"
                  :size="12"
                />
                {{ text.homepage }}
              </a>
              <a
                v-if="record.links.repo"
                class="nx-dl"
                :href="record.links.repo"
                target="_blank"
                rel="noopener"
              >
                <NxIcon
                  name="github"
                  :size="12"
                />
                {{ text.repo }}
              </a>
              <a
                v-if="record.links.wiki"
                class="nx-dl"
                :href="record.links.wiki"
                target="_blank"
                rel="noopener"
              >
                <NxIcon
                  name="wiki"
                  :size="12"
                />
                {{ text.wiki }}
              </a>
            </div>
          </div>

          <!-- videos -->
          <div
            v-if="!downloadOptions.hideSources && record.links?.video?.length"
            class="nx-section"
          >
            <div class="nx-section-label">{{ text.videos }}</div>
            <ul style="display:grid;gap:5px;">
              <li
                v-for="video in record.links.video"
                :key="video.url"
                style="display:flex;align-items:center;gap:7px;font-size:12px;"
              >
                <NxIcon
                  name="video"
                  :size="12"
                />
                <a
                  :href="video.url"
                  target="_blank"
                  rel="noopener"
                  style="color:var(--nx-accent);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"
                >{{ video.title }}</a>
                <span style="color:var(--nx-faint);font-size:10.5px;">{{ video.site }}</span>
              </li>
            </ul>
          </div>

          <!-- The write-up goes last: a long description would otherwise push
               the downloads and facts below the fold of the drawer. -->
          <div
            v-if="record.description || longDescriptionHtml || record.logoImage"
            class="nx-section"
          >
            <div class="nx-section-label">{{ text.about }}</div>
            <!-- The logo is a banner, not a screenshot: it is centred here under
                 the heading instead of mixing into the gallery above. -->
            <img
              v-if="record.logoImage"
              class="nx-detail-logo"
              :src="record.logoImage"
              :alt="record.name"
            />
            <p
              v-if="record.description"
              style="font-size:12.5px;line-height:1.65;color:var(--nx-ink-2);white-space:pre-wrap;overflow-wrap:break-word;"
            >
              {{ record.description }}
            </p>
            <div
              v-if="longDescriptionHtml"
              class="nx-detail-md"
              v-html="longDescriptionHtml"
            />
          </div>
        </div>
      </aside>
    </Transition>

    <!-- Lightbox. The backdrop closes it, the picture zooms on a click toward
         the cursor (touch pinches, a mouse wheel zooms at the pointer), the
         zoomed shot drags to pan, and the arrow keys — or, on a desktop, the
         arrows — page through the gallery; on a phone a sideways swipe on the
         fitted picture does the same. `galleryIndex` is shared with the carousel,
         so both stay on the same shot. -->
    <Transition name="nx-fade">
      <div
        v-if="lightbox && lightboxImg"
        class="nx-lightbox"
        @click.self="closeLightbox"
        @wheel="onLightboxWheel"
      >
        <div
          ref="lightboxStageEl"
          class="nx-lightbox-stage"
          @click.self="closeLightbox"
        >
          <!-- Gesture surface around the picture. A touch that lands beside it — or
               on the strip while a page turn is still moving — has to keep driving
               the lightbox, otherwise the next swipe waits until the picture has
               settled back under the finger. -->
          <div
            class="nx-lightbox-gesture"
            @pointerdown="onZoomPointerDown"
            @pointermove="onZoomPointerMove"
            @pointerup="onZoomPointerUp"
            @pointercancel="onZoomPointerUp"
            @click="onBackdropClick"
          />
          <img
            ref="lightboxImgEl"
            :src="lightboxImg"
            alt=""
            draggable="false"
            :class="{ 'is-zoomed': zoomed, 'is-pannable': pannable, 'is-swipe-slide': swipeSliding }"
            :style="lightboxStyle"
            @pointerdown="onZoomPointerDown"
            @pointermove="onZoomPointerMove"
            @pointerup="onZoomPointerUp"
            @pointercancel="onZoomPointerUp"
            @click="onZoomClick"
          />
          <!-- The neighbouring picture of a swipe: drawn beside the one on screen
               for as long as the drag lasts, so both slide as one strip. It never
               takes pointer events. -->
          <img
            v-if="swipeIncoming"
            class="nx-lightbox-incoming"
            :class="{ 'is-swipe-slide': swipeSliding }"
            :src="swipeIncoming"
            :style="swipeIncomingStyle"
            alt=""
            draggable="false"
          />
        </div>
        <button
          v-if="gallery.length > 1"
          type="button"
          class="nx-lightbox-arrow is-prev"
          :aria-label="text.galleryPrev"
          @click="navigateLightbox(-1)"
        >
          <NxIcon
            name="chevronLeft"
            :size="18"
          />
        </button>
        <button
          v-if="gallery.length > 1"
          type="button"
          class="nx-lightbox-arrow is-next"
          :aria-label="text.galleryNext"
          @click="navigateLightbox(1)"
        >
          <NxIcon
            name="chevronRight"
            :size="18"
          />
        </button>
      </div>
    </Transition>

    <!-- Outside the drawer so its overflow cannot clip the popup. -->
    <Transition name="nx-fade">
      <div
        v-if="shareHint"
        class="nx-share-toast"
        role="status"
      >
        <NxIcon
          name="check"
          :size="13"
        />
        {{ shareHint }}
      </div>
    </Transition>
  </Teleport>
</template>
