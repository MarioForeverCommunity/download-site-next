<script setup>
// Centred screenshot gallery.
//
// One implementation for the documentation pages, the embedded entry cards and
// the record drawer, so they cannot drift apart.
//
// The active slide is *centred* with its neighbours filling the sides — that is
// how the legacy design's slider looked. vue3-carousel always left-aligns the
// active slide and shows a fixed number of whole slides, which is what produced
// the empty bands on both sides. This component therefore drives the track
// itself: a flex row translated so the active slide sits at the midpoint, with
// the previous and next slides adjacent and visible.
//
// Infinite scrolling is done by rendering a clone of the last image before the
// list and a clone of the first after it; reaching a clone snaps back to the
// real slide without a transition, so the loop is seamless in both directions.
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount, defineAsyncComponent, getCurrentInstance } from "vue";
import NxIcon from "./NxIcon.vue";
import NxImagePlaceholder from "./NxImagePlaceholder.vue";
import { getLocale, useI18n } from "../../i18n/index.js";
import { shellConfig } from "../../util/next/shellStore.js";
import { isNextDesign } from "../../util/Design.js";
import { getDataSaver, getGalleryAutoplay, isImageRevealed, revealImage } from "../../util/GlobalSettingsUtil.js";

// Legacy design only. Lazy so the redesigned UI never downloads vue3-carousel.
const NxLegacyGallery = defineAsyncComponent(() => import("./NxLegacyGallery.vue"));

const props = defineProps({
  legacyPagination: { type: Boolean, default: true },
  images: {
    type: Array,
    default: () => []
  },
  alt: {
    type: String,
    default: ""
  },
  // Interface locale (see src/i18n/locales/*). Optional: galleries embedded in
  // the markdown documents inherit the locale the page published to the shell.
  locale: {
    type: String,
    default: ""
  },
  // Caps the slide height; the slide width follows from the aspect ratio, and
  // the neighbours still fill the remaining space.
  maxHeight: {
    type: Number,
    default: 0
  },
  // "contain" shows the whole picture, "cover" fills the slide.
  fit: {
    type: String,
    default: "contain"
  },
  aspectRatio: {
    type: String,
    default: "4 / 3"
  },
  // Non-zero lets this gallery auto-advance; the interval itself is the
  // visitor's global setting (0 there turns autoplay off everywhere).
  autoplay: {
    type: Number,
    default: 0
  },
  // Fraction of the viewport the active slide occupies on wide screens; the
  // rest is shared by the two neighbours. Only used by the "peek" layout.
  peek: {
    type: Number,
    default: 0.58
  },
  // "peek" centres the active slide with neighbours visible (entry cards);
  // "fill" shows one slide across the whole viewport (documentation pages).
  layout: {
    type: String,
    default: "peek"
  },
  // Controlled active slide (real index, see `v-model:active`). -1 leaves the
  // slider self-managed, which is what the documents and entry cards want. The
  // record drawer binds it so the lightbox and the carousel page in step.
  active: {
    type: Number,
    default: -1
  },
  // Direction of a parent-driven change: 1 / -1 tells the track to slide one step
  // (wrapping through the clones, so the drawer's carousel moves with the lightbox
  // on a phone), 0 lands instantly (the desktop lightbox swaps its picture without
  // a transition, and a track sliding behind it would only read as noise).
  activeStep: {
    type: Number,
    default: 0
  },
  // Bumped by the drawer when it starts a swipe slide, so the carousel behind the
  // lightbox moves at that same moment instead of a beat later, when the lightbox
  // finally commits the new index. A counter (not the direction) because two
  // swipes in a row may go the same way.
  activeStepId: {
    type: Number,
    default: 0
  },
  // Opt-in arrow-key paging. Pages that show several galleries at once (the
  // documents, the entry cards) must not all react to the same key press, so
  // only the record drawer asks for it — and only while its lightbox is shut.
  keyboard: {
    type: Boolean,
    default: false
  },
  // Lets the active slide use the whole container width so it can reach
  // `maxHeight`; neighbours are pushed past the edges instead of pinning the
  // middle picture to `peek` of the width. When that width is still too narrow
  // the whole picture is scaled down — never cropped. Entry cards use this.
  preferMaxHeight: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(["select", "update:active"]);

// Only the record drawer listens for `select` (it opens the lightbox). The
// documentation pages and the entry cards render the gallery as a plain slider,
// so their pictures must not advertise a click that does nothing.
const instance = getCurrentInstance();
const interactive = computed(() => Boolean(instance && instance.vnode.props && instance.vnode.props.onSelect));

// The visitor's global autoplay interval (0 = off, see GlobalSettingsUtil.js).
const galleryAutoplay = getGalleryAutoplay();

const TRANSITION_MS = 320;

const containerRef = ref(null);
const containerW = ref(0);
const pos = ref(2);
const noTransition = ref(false);
// The transform transition is armed only around a deliberate move (goTo).
// Layout changes — the first transform application, images decoding at their
// natural ratios, a container resize — must land instantly: animating them
// made the strip slide in from the track origin (the wrap clones of the last
// picture) the moment the drawer opened, looking like "last -> first".
const animating = ref(false);

let snapTimer = null;
let autoplayTimer = null;
let animateTimer = null;
let observer = null;

const count = computed(() => props.images.length);
const isSingle = computed(() => count.value <= 1);

// The markdown documents are shared by both designs, so the legacy pages render
// this component too. There the screenshots block must keep its original
// vue3-carousel look, which NxLegacyGallery renders unchanged.
const isLegacy = computed(() => !isNextDesign());

// Data saver (new design only): a bare gallery — one embedded straight into a
// write-up rather than behind a card or drawer placeholder — keeps its picture
// request back until the visitor clicks the slot. Hosts that already show their
// own placeholder (the entry cards and the record drawer) reveal the very same
// picture set, so their gallery opens straight away instead of asking twice.
const dataSaver = getDataSaver();
const saverKey = computed(() => props.images.join("\n"));
const showSaver = computed(() => !isLegacy.value
  && dataSaver.value
  && count.value > 0
  && !isImageRevealed(saverKey.value));

function revealSaver() {
  revealImage(saverKey.value);
}

// Fallback aspect ratio for slides whose picture has not decoded yet.
const fallbackRatio = computed(() => {
  const match = String(props.aspectRatio || "").match(/([\d.]+)\s*\/\s*([\d.]+)/);
  if (!match) return 4 / 3;
  const w = Number(match[1]);
  const h = Number(match[2]);
  return w && h ? w / h : 4 / 3;
});

// Each picture's own aspect ratio, keyed by URL. Screenshot sets are often
// mixed — a 4:3 game frame next to a 16:10 window shot — so sizing every slide
// from one shared ratio letterboxed the odd ones out. Every slide is now sized
// from its own picture, which keeps the row gapless at any ratio.
const naturalRatios = ref({});

function onImgLoad(event) {
  const img = event.target;
  if (!img.naturalWidth || !img.naturalHeight) return;
  // The raw prop value is carried on the element: `img.src` is already resolved
  // to an absolute URL and would not match the key used by ratioFor().
  const key = img.dataset.srcKey || img.getAttribute("src");
  if (!key) return;
  const next = img.naturalWidth / img.naturalHeight;
  if (naturalRatios.value[key] === next) return;
  naturalRatios.value = { ...naturalRatios.value, [key]: next };
}

function ratioFor(src) {
  return naturalRatios.value[src] || fallbackRatio.value;
}

// On a phone the active slide takes the whole width: peeking neighbours would
// leave too little room to read the screenshot.
const peekFraction = computed(() => (containerW.value < 640 ? 1 : props.peek));

// Viewport width, tracked separately from the gallery's own width: the pager
// size follows the window, so a narrow desktop window keeps the middle size even
// inside the drawer.
const viewportW = ref(typeof window !== "undefined" ? window.innerWidth : 0);

function onViewportResize() {
  viewportW.value = window.innerWidth;
}

// Pager tier from the window width: phones keep the original compact size,
// narrow desktop windows the middle size, and wide ones the largest.
const pagerTier = computed(() => {
  const width = viewportW.value;
  if (width < 861) return "compact";
  if (width < 1024) return "narrow";
  return "wide";
});

// Glyph size follows the tier: the original 16 on phones, 18 on narrow desktop
// windows, and the enlarged 20 once the gallery has room.
const arrowIconSize = computed(() => ({ compact: 16, narrow: 18, wide: 20 })[pagerTier.value]);

// Height of the slide band. Every slide is exactly this tall; its width follows
// its own ratio, so the carousel never changes height while paging.
//
// `maxHeight` is a cap, not a promise: a 4:3 screenshot at a 480px cap needs
// 640px of width, which does not exist on a phone, and the picture was cropped.
// The band is therefore also limited by the space actually available — the
// container width divided by the first picture's ratio — so the whole frame is
// always visible.
//
// `preferMaxHeight` widens the active slide to the full container width, so the
// picture can actually reach the cap (a peek-sized slide at 58% of the width
// could never get there); the same width bound then scales the whole picture
// down on narrow screens without cropping.
//
// The height is pinned to the *first* picture, never to the slide in view:
// screenshot sets routinely mix 4:3 game frames with 16:10 window shots, and
// deriving the band from the active slide made the whole carousel jump on every
// swap.
const slideH = computed(() => {
  if (!containerW.value) return 0;
  const ratio = ratioFor(props.images[0]) || 4 / 3;
  const share = props.preferMaxHeight ? 1 : peekFraction.value;
  const widthBound = (containerW.value * share) / ratio;
  if (!props.maxHeight) return widthBound;
  return Math.min(props.maxHeight, widthBound);
});

// A slide's box follows its own picture's ratio, but never grows past the
// container: since the band height is fixed, a picture wider than the first one
// is letterboxed whole inside a full-width slide instead of being clipped by
// the viewport.
function widthFor(src) {
  if (!slideH.value) return 0;
  return Math.min(slideH.value * ratioFor(src), containerW.value);
}

// Slides rendered: [2nd-last clone, last clone, ...images, first clone, 2nd
// clone] — two clones on each end. The wrap positions (1 and count+2) then have
// neighbours on both sides: a single-clone track left a grey gap where the next
// picture should be for the whole wrap animation, until the snap brought the
// real slides in.
const slides = computed(() => {
  const n = count.value;
  if (n <= 1) return props.images.map((src, index) => ({ src, real: index }));
  const cloneOf = (i) => ({ src: props.images[i], real: i, clone: true });
  const list = [cloneOf((n - 2) % n), cloneOf(n - 1)];
  props.images.forEach((src, index) => list.push({ src, real: index }));
  list.push(cloneOf(0), cloneOf(1 % n));
  return list;
});

// The active real index, tolerating the transient clone positions.
const activeIndex = computed(() => {
  if (count.value === 0) return 0;
  return ((pos.value - 2) % count.value + count.value) % count.value;
});

// Cumulative x offsets, since slides differ in width.
const slideOffsets = computed(() => {
  const list = slides.value;
  const offsets = [];
  let x = 0;
  for (let i = 0; i < list.length; i++) {
    offsets.push(x);
    x += widthFor(list[i].src);
  }
  return offsets;
});

const trackWidth = computed(() => {
  const list = slides.value;
  if (!list.length) return 0;
  return slideOffsets.value[list.length - 1] + widthFor(list[list.length - 1].src);
});

const trackStyle = computed(() => {
  if (!slideH.value) return { opacity: 0 };
  const current = slides.value[pos.value];
  const activeW = widthFor(current ? current.src : props.images[0]);
  // Centre the active slide in the viewport; neighbours continue on both sides.
  const offset = containerW.value / 2 - activeW / 2 - (slideOffsets.value[pos.value] || 0);
  return {
    width: `${Math.round(trackWidth.value)}px`,
    transform: `translate3d(${offset}px, 0, 0)`,
    // Only a deliberate move animates; any other offset change (first layout,
    // decoded ratios, resize) must land instantly — see `animating` above.
    transition: (animating.value && !noTransition.value)
      ? `transform ${TRANSITION_MS}ms cubic-bezier(0.32, 0.72, 0, 1)`
      : "none"
  };
});

const singleStyle = computed(() => {
  const r = ratioFor(props.images[0]) || 4 / 3;
  const base = { aspectRatio: String(r) };
  if (!props.maxHeight) return base;
  // Same reasoning as slideH: cap the height, but never beyond what the width
  // allows, or the picture is cropped on narrow screens.
  const widthBound = containerW.value ? containerW.value / r : props.maxHeight;
  const height = Math.min(props.maxHeight, widthBound);
  return {
    ...base,
    maxHeight: `${Math.round(height)}px`,
    maxWidth: `${Math.round(height * r)}px`,
    marginInline: "auto"
  };
});

// An explicit prop wins (a markdown document may pin its own language); otherwise
// the gallery follows the page's published locale, then the visitor's choice.
const activeLocale = computed(() => props.locale || shellConfig.locale || getLocale());

const { t } = useI18n(() => activeLocale.value);

const text = computed(() => ({
  prev: t("gallery.prev"),
  next: t("gallery.next"),
  loadImage: t("common.loadImage"),
}));

// Move to a track position. Wrapping is handled on transitionend: after
// sliding onto a clone the track is snapped (without animation) onto the real
// slide, so the loop is seamless in both directions.
//
// Positions outside [1, count+2] are refused. The wrap clones are only ever
// reached deliberately (that is the wrap); a burst of clicks used to walk the
// track past them, where the offset lookup failed and the strip slid into
// blank space with no state left able to bring it back.
function goTo(nextPos) {
  if (isSingle.value || count.value < 2) return;
  // Real slides occupy [2, count+1]; 1 and count+2 are the wrap positions.
  // Anything beyond is refused — the extra clones at 0 and count+3 exist only
  // as neighbours, never as targets.
  if (nextPos < 1 || nextPos > count.value + 2) return;
  clearSnap();
  clearAnimate();
  // Make sure transitions are enabled *before* the position changes, otherwise
  // the browser coalesces both style writes into one frame and the slide jumps.
  noTransition.value = false;
  animating.value = true;
  pos.value = nextPos;
  // transitionend can be lost (a retargeted transition never reports its end,
  // background tabs throttle): resolve any pending wrap the same way once the
  // slide time is up, so the carousel cannot get stranded on a clone.
  snapTimer = setTimeout(resolveWrap, TRANSITION_MS + 40);
  // The animation window is bounded even without transitionend, so a layout
  // change right after a move still lands instantly.
  animateTimer = setTimeout(() => { animating.value = false; }, TRANSITION_MS + 40);
}

function clearSnap() {
  if (snapTimer) {
    clearTimeout(snapTimer);
    snapTimer = null;
  }
}

function clearAnimate() {
  if (animateTimer) {
    clearTimeout(animateTimer);
    animateTimer = null;
  }
  animating.value = false;
}

// Parked on a wrap clone? Land on the identical real slide without animating:
// the picture and its position are the same, only the track offset differs.
function resolveWrap() {
  if (pos.value === count.value + 2) {
    snapTo(2);
  } else if (pos.value === 1) {
    snapTo(count.value + 1);
  }
}

function onTransitionEnd(event) {
  // transitionend bubbles from the slides' children; only the track's own
  // transform matters here.
  if (event.target !== event.currentTarget) return;
  if (event.propertyName !== "transform") return;
  resolveWrap();
}

// Jump without animating (used for wrapping and for dot clicks).
function snapTo(nextPos) {
  clearSnap();
  clearAnimate();
  noTransition.value = true;
  pos.value = nextPos;
  // Re-enable transitions on a later frame so the snap itself is not animated.
  nextTick(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { noTransition.value = false; });
    });
  });
}

// A step requested while parked on a wrap clone must land on the equivalent real
// slide *before* animating onward. Writing both positions in one tick lets Vue
// batch them into a single DOM update: the browser then retargets the in-flight
// transition from the far-away clone offset, so the strip races backwards through
// the whole track instead of taking one step forward. Committing the snap on its
// own tick gives the transition the right starting point. The clone and the real
// slide are the same picture at the same visual place, so the extra frame is
// imperceptible — unlike the old wait-for-transitionend pause.
function stepFromWrap(realPos, dir) {
  snapTo(realPos);
  nextTick(() => {
    // Another step may have taken over between the snap and this frame.
    if (pos.value !== realPos) return;
    const track = containerRef.value && containerRef.value.querySelector(".nx-gallery-track");
    // Force the snapped transform (transition: none) to become the browser's
    // current style before goTo arms the next animation.
    if (track) void getComputedStyle(track).transform;
    goTo(pos.value + dir);
    restartAutoplay();
  });
}

function next() {
  if (pos.value === count.value + 2) {
    stepFromWrap(2, 1);
    return;
  }
  goTo(pos.value + 1);
  restartAutoplay();
}

function prev() {
  if (pos.value === 1) {
    stepFromWrap(count.value + 1, -1);
    return;
  }
  goTo(pos.value - 1);
  restartAutoplay();
}

// Arrow keys page the slides — the same step the arrows take — but only where
// the host opted in. Nothing has cancelled the event by the time it arrives here:
// the overlay scroll lock only claims the vertical keys.
//
// A held key is throttled: auto-repeat fires dozens of times a second and ran the
// slides together, so one step is taken every 150 ms while the key stays down.
const KEY_REPEAT_MS = 150;
let lastKeyStepAt = 0;

function onKeydown(event) {
  if (!props.keyboard || count.value < 2 || showSaver.value) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const target = event.target;
  if (target && target.closest && target.closest("input, textarea, select, [contenteditable='true']")) return;
  const now = performance.now();
  if (event.repeat && now - lastKeyStepAt < KEY_REPEAT_MS) return;
  lastKeyStepAt = now;
  event.preventDefault();
  if (event.key === "ArrowLeft") prev();
  else next();
}

// Touch swiping. Pointer events cover finger, pen and mouse drag in one path, so
// the gallery can be swiped on a phone and dragged on a desktop trackpad-less
// device without a second code path.
//
// The gesture is only claimed once it is clearly horizontal: a mostly vertical
// drag is the page scrolling, and stealing it would make the carousel feel like
// it traps the page.
let dragStartX = 0;
let dragStartY = 0;
let dragDx = 0;
let dragging = false;
let dragDecided = false;

const SWIPE_THRESHOLD = 40;

function onPointerDown(event) {
  if (isSingle.value || count.value < 2) return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  dragStartX = event.clientX;
  dragStartY = event.clientY;
  dragDx = 0;
  dragging = true;
  dragDecided = false;
}

function onPointerMove(event) {
  if (!dragging) return;
  const dx = event.clientX - dragStartX;
  const dy = event.clientY - dragStartY;
  dragDx = dx;

  if (!dragDecided) {
    // Wait until the gesture is long enough to have a direction.
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    if (Math.abs(dy) > Math.abs(dx)) {
      // Vertical intent: hand the gesture back to the page.
      dragging = false;
      return;
    }
    dragDecided = true;
    if (event.target && event.target.setPointerCapture) {
      try { event.target.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    }
  }
}

// True right after a swipe, so the trailing click does not open the picture.
let suppressClick = false;

function onPointerUp() {
  if (!dragging) return;
  dragging = false;
  const dx = dragDx;
  dragDx = 0;
  if (!dragDecided) return;
  // Swipe left shows the next picture, swipe right the previous one.
  if (dx <= -SWIPE_THRESHOLD) next();
  else if (dx >= SWIPE_THRESHOLD) prev();
  // A swipe ends with a click on whatever is under the finger; that click would
  // open the lightbox. Swallow it once.
  suppressClick = true;
  setTimeout(() => { suppressClick = false; }, 350);
}

function onSlideClick(src) {
  if (suppressClick) return;
  emit("select", src);
}

function onPointerCancel() {
  dragging = false;
  dragDecided = false;
  dragDx = 0;
}

function jumpTo(realIndex) {
  if (realIndex === activeIndex.value) return;
  snapTo(realIndex + 2);
  restartAutoplay();
}

function restartAutoplay() {
  // Clearing first matters: pausing autoplay (the drawer stops it while the
  // lightbox is open) must not leave the old interval running.
  if (autoplayTimer) clearInterval(autoplayTimer);
  autoplayTimer = null;
  // Data saver keeps the pictures unrequested; stepping a hidden track would
  // only move the slider behind the placeholder.
  if (showSaver.value) return;
  if (!props.autoplay || isSingle.value || !galleryAutoplay.value) return;
  // Through `next()` so the auto-advance wraps the same way a click does; stepping
  // the position directly would be refused on the wrap clone.
  autoplayTimer = setInterval(() => next(), galleryAutoplay.value);
}

function onResize() {
  if (!containerRef.value) return;
  containerW.value = containerRef.value.clientWidth;
}

watch(() => props.images, () => {
  snapTo(2);
  restartAutoplay();
});

watch(() => props.autoplay, restartAutoplay);
watch(galleryAutoplay, restartAutoplay);
// Leaving the data saver placeholder starts the carousel the visitor just loaded.
watch(showSaver, (on) => { if (!on) restartAutoplay(); });

// Two-way link with a controlling parent (`v-model:active`): the record drawer
// keeps its lightbox index here, so paging in the lightbox moves the carousel,
// and clicking a neighbour slide moves the lightbox with it.
//
// A parent-led step (see `activeStepId`) leaves the parent's index on the leaving
// picture until the lightbox finishes moving. Suppress exactly that one index
// report by its target value, not by a timing flag: a wrap step now commits the
// new position in a later tick, so releasing a flag on `nextTick` would let the
// report through too early and swap the picture under the finger.
let parentTargetIndex = -1;

watch(activeIndex, (value) => {
  if (parentTargetIndex === value) {
    parentTargetIndex = -1;
    return;
  }
  emit("update:active", value);
});

// The drawer starts its swipe slide with this counter, so the carousel behind the
// lightbox begins moving at the same moment instead of waiting for the index to be
// committed once the strip has arrived.
watch(() => props.activeStepId, () => {
  if (props.activeStep !== 1 && props.activeStep !== -1) return;
  if (count.value < 2) return;
  parentTargetIndex = (activeIndex.value + props.activeStep + count.value) % count.value;
  if (props.activeStep === 1) next();
  else prev();
});

watch(() => props.active, (value) => {
  if (!Number.isInteger(value) || value < 0 || value === activeIndex.value) return;
  if (count.value < 2) return;
  // A parent-driven jump with no step behind it — the desktop arrows and keys —
  // lands instantly: the lightbox swaps its picture without a transition, and a
  // track gliding behind it would only read as noise.
  snapTo(value + 2);
  restartAutoplay();
});

onMounted(() => {
  onResize();
  onViewportResize();
  if (typeof ResizeObserver !== "undefined" && containerRef.value) {
    observer = new ResizeObserver(onResize);
    observer.observe(containerRef.value);
  }
  window.addEventListener("resize", onViewportResize);
  window.addEventListener("keydown", onKeydown);
  restartAutoplay();
});

onBeforeUnmount(() => {
  clearSnap();
  clearAnimate();
  if (autoplayTimer) clearInterval(autoplayTimer);
  if (observer) observer.disconnect();
  window.removeEventListener("resize", onViewportResize);
  window.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <div
    ref="containerRef"
    class="nx-gallery"
    :class="{
      'is-clickable': interactive,
      'is-compact': pagerTier === 'compact',
      'is-narrow': pagerTier === 'narrow',
    }"
  >
    <div
      v-if="showSaver"
      class="nx-gallery-saver"
    >
      <NxImagePlaceholder
        :label="text.loadImage"
        :locale="activeLocale"
        @load="revealSaver"
      />
    </div>

    <NxLegacyGallery
      v-else-if="isLegacy && count > 0"
      :show-pagination="legacyPagination"
      :images="images"
      :alt="alt"
      :autoplay="autoplay"
    />

    <div
      v-else-if="isSingle && count > 0"
      class="nx-gallery-single"
      :style="singleStyle"
    >
      <img
        :src="images[0]"
        :data-src-key="images[0]"
        :alt="alt"
        loading="lazy"
        decoding="async"
        :class="['nx-gallery-img', `is-${fit}`]"
        @load="onImgLoad"
        @click="emit('select', images[0])"
      />
    </div>

    <template v-else-if="count > 1">
      <div
        class="nx-gallery-viewport"
        :style="{ height: slideH ? `${slideH}px` : undefined }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
      >
        <div
          class="nx-gallery-track"
          :style="trackStyle"
          @transitionend="onTransitionEnd"
        >
          <div
            v-for="(slide, index) in slides"
            :key="`${slide.src}-${index}`"
            class="nx-gallery-slide"
            :class="{ 'is-active': index === pos }"
            :style="{ width: widthFor(slide.src) ? `${widthFor(slide.src)}px` : '100%', height: slideH ? `${slideH}px` : undefined }"
          >
            <img
              :src="slide.src"
              :data-src-key="slide.src"
              :alt="`${alt} ${slide.real + 1}`"
              :loading="slide.clone ? 'eager' : 'lazy'"
              decoding="async"
              :class="['nx-gallery-img', `is-${fit}`]"
              @load="onImgLoad"
              @click="onSlideClick(slide.src)"
            />
          </div>
        </div>

        <button
          type="button"
          class="nx-gallery-arrow is-prev"
          :aria-label="text.prev"
          @click="prev"
        >
          <NxIcon
            name="chevronLeft"
            :size="arrowIconSize"
          />
        </button>
        <button
          type="button"
          class="nx-gallery-arrow is-next"
          :aria-label="text.next"
          @click="next"
        >
          <NxIcon
            name="chevronRight"
            :size="arrowIconSize"
          />
        </button>
      </div>

      <div class="nx-gallery-nav">
        <div class="nx-gallery-dots">
          <button
            v-for="(img, index) in images"
            :key="`dot-${img}-${index}`"
            type="button"
            class="nx-gallery-dot"
            :class="{ on: index === activeIndex }"
            :aria-label="`${index + 1}`"
            :aria-current="index === activeIndex ? 'true' : undefined"
            @click="jumpTo(index)"
          />
        </div>
        <span class="nx-gallery-count nx-num">{{ activeIndex + 1 }} / {{ count }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
  .nx-gallery {
    width: 100%;
    min-width: 0;
  }

  /* ── data saver placeholder ───────────────────────────────── */
  /* Same box as the card multi-image placeholder (NxEntryPreview): full width,
     4:3, capped at 320px tall. */
  .nx-gallery-saver {
    width: 100%;
    aspect-ratio: 4 / 3;
    max-height: 320px;
    overflow: hidden;
    border-radius: 4px;
    background: var(--nx-fill);
  }

  /* ── single image ─────────────────────────────────────────── */
  .nx-gallery-single {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: 4px;
    background: var(--nx-fill);
  }

  /* ── track ────────────────────────────────────────────────── */
  .nx-gallery-viewport {
    position: relative;
    width: 100%;
    overflow: hidden;
    border-radius: 4px;
    background: var(--nx-fill);
    /* The gallery handles horizontal swipes itself; vertical panning must stay
       with the page so the carousel does not trap scrolling. */
    touch-action: pan-y;
    -webkit-user-select: none;
    user-select: none;
  }

  .nx-gallery-track {
    display: flex;
    align-items: stretch;
    will-change: transform;
  }

  .nx-gallery-slide {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: var(--nx-fill);
    position: relative;
  }

  .nx-gallery-img {
    display: block;
    object-position: center;
  }

  /* A clickable picture gets the hand cursor — the picture itself is the
     control here, so the default arrow was wrong. */
  .nx-gallery.is-clickable .nx-gallery-img {
    cursor: pointer;
  }

  /* Whole picture, scaled to fill the frame without cropping: small screenshots
     are enlarged so they do not leave grey bands around the image. */
  /* The picture scales to the frame while preserving its aspect ratio. A small
     screenshot is enlarged only until one dimension reaches the frame, so it
     never sits as a tiny thumbnail in a 480px band, and a large one is reduced
     to fit. `contain` on a 100% box achieves this without cropping. */
  .nx-gallery-img.is-contain {
    width: 100%;
    height: 100%;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    object-position: center;
  }

  /* Fills the slide. */
  .nx-gallery-img.is-cover {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* ── arrows ───────────────────────────────────────────────── */
  .nx-gallery-arrow {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 36px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    /* No backdrop in the idle state, so the icon itself must stay readable on
       bright and dark screenshots alike: white glyph plus a soft dark halo
       works on either. */
    color: #fff;
    filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.7)) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45));
    box-shadow: none;
    cursor: pointer;
    z-index: 2;
    transition: background-color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease, color 0.16s ease, filter 0.16s ease;
  }

  /* The background and border are only drawn while the arrow is hovered, so the
     idle state does not put a solid chip on top of the screenshot. */
  .nx-gallery-arrow:hover {
    border-color: var(--nx-line-2);
    background: var(--nx-canvas);
    box-shadow: var(--nx-shadow-1);
    color: var(--nx-ink);
    filter: none;
  }

  .nx-gallery-arrow.is-prev {
    left: 8px;
  }

  .nx-gallery-arrow.is-next {
    right: 8px;
  }

  /* Phones keep the pager at the size it had before the desktop buttons grew;
     narrow desktop windows get a middle size, since the full button crowds the
     screenshot there. The tiers follow the window width (see pagerTier). */
  .nx-gallery.is-compact .nx-gallery-arrow {
    width: 28px;
    height: 28px;
  }

  .nx-gallery.is-narrow .nx-gallery-arrow {
    width: 32px;
    height: 32px;
  }

  /* ── pagination ───────────────────────────────────────────── */
  .nx-gallery-nav {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
  }

  .nx-gallery-dots {
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 1;
    flex-wrap: wrap;
  }

  .nx-gallery-dot {
    width: 16px;
    height: 3px;
    border: 0;
    padding: 0;
    border-radius: 2px;
    background: var(--nx-line-2);
    cursor: pointer;
  }

  .nx-gallery-dot.on {
    background: var(--nx-accent);
  }

  .nx-gallery-count {
    font-size: 10.5px;
    color: var(--nx-faint);
    flex: none;
  }
</style>
