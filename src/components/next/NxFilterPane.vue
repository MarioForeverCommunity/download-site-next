<script setup>
// Secondary filter sidebar.
//
// Filters are *always visible* next to the results instead of living in
// dropdowns: on a catalog you narrow and re-narrow constantly, so each click
// should cost one action, not two.
//
// Facets are multi-select (values inside one facet are OR-ed) because narrowing
// a large catalog is rarely a single choice. Tags and exclude-capable facets
// share the same tri-state cycle ("any of" / "all of" / "excludes").
import { computed, ref, onMounted, onBeforeUnmount, watch } from "vue";
import NxIcon from "./NxIcon.vue";
import NxTagGlossary from "./NxTagGlossary.vue";
import { useI18n } from "../../i18n/index.js";
import { normalizedIncludes } from "../../util/SearchUtil.js";
import { hasTagDescription, packChipRows, triStateMark } from "../../util/TagUtil.js";
import { formatLocalDate } from "../../util/DateUtil.js";

const props = defineProps({
  catalog: {
    type: Object,
    required: true
  },
  facets: {
    type: Array,
    default: () => []
  },
  // Interface locale (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  },
  // Narrow-screen open state: a full-window panel on real phones, a right-hand
  // drawer on other devices. Applied on the pane's own root because a class
  // passed from the parent is merged onto that element, which already carries
  // `nx-pane`.
  open: {
    type: Boolean,
    default: false
  },
  showTags: {
    type: Boolean,
    default: true
  },
  showTagGuide: {
    type: Boolean,
    default: true
  },
  // Wording for the image answers when a catalog calls its rows something other
  // than works (Assets: 项目). Answers left out keep the shared `filter.image*`
  // text; keys match the answer values (with / single / multi / none).
  imageLabels: {
    type: Object,
    default: () => ({})
  }
});

const emit = defineEmits(["close"]);
const { t } = useI18n(() => props.locale);

const paneRef = ref(null);
const filterDragX = ref(0);
const filterDragging = ref(false);
let filterDrag = null;
let clickBlockedUntil = 0;
let clickBlockTimer = null;
const FILTER_AXIS_LOCK_DISTANCE = 10;
const FILTER_AXIS_LOCK_MARGIN = 4;

const filterDragStyle = computed(() => (filterDragging.value
  ? { transform: `translateX(${filterDragX.value}px)` }
  : undefined));

function filterHorizontalIntent(dx, dy) {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  return Math.max(absX, absY) >= FILTER_AXIS_LOCK_DISTANCE
    && absX > absY + FILTER_AXIS_LOCK_MARGIN;
}

function preventFilterTouchScroll(event) {
  const drag = filterDrag;
  if (!drag || !event.cancelable) return;
  const touch = event.touches && event.touches[0];
  if (!touch) return;
  const dx = touch.clientX - drag.startX;
  const dy = touch.clientY - drag.startY;
  if (drag.active || filterHorizontalIntent(dx, dy)) event.preventDefault();
}

function resetFilterDrag() {
  document.removeEventListener("touchmove", preventFilterTouchScroll);
  filterDrag = null;
  filterDragX.value = 0;
  filterDragging.value = false;
}

function startFilterDrag(event, captureElement, fromOutside = false) {
  if (!props.open || !window.matchMedia("(max-width: 860px)").matches) return;
  if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
  const target = event.target;
  if (!fromOutside && target && target.closest && target.closest("input, textarea, select, [contenteditable='true']")) return;
  const element = paneRef.value;
  if (!element) return;
  filterDrag = {
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    lastX: event.clientX,
    lastAt: event.timeStamp,
    velocity: 0,
    width: element.getBoundingClientRect().width,
    element,
    captureElement: captureElement || element,
    active: false,
    captured: false
  };
  // Installed at touch-down, so the first horizontal touchmove can already be
  // prevented before the browser starts a vertical pan.
  document.addEventListener("touchmove", preventFilterTouchScroll, { passive: false });
}

function onPointerDown(event) {
  startFilterDrag(event, event.currentTarget);
}

function startExternalDrag(event) {
  startFilterDrag(event, event.currentTarget, true);
}

function onPointerMove(event) {
  const drag = filterDrag;
  if (!drag || event.pointerId !== drag.id) return;
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;
  if (!drag.active) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < FILTER_AXIS_LOCK_DISTANCE) return;
    // Lock the axis once: vertical or near-diagonal motion belongs to the
    // pane's scroll, and must never turn into a close swipe mid-gesture.
    if (!filterHorizontalIntent(dx, dy)) {
      resetFilterDrag();
      return;
    }
    if (dx <= 0) {
      resetFilterDrag();
      return;
    }
    drag.active = true;
    filterDragging.value = true;
  }
  filterDragX.value = Math.max(0, Math.min(drag.width, dx));
  const elapsed = event.timeStamp - drag.lastAt;
  if (elapsed > 0) drag.velocity = (event.clientX - drag.lastX) / elapsed;
  drag.lastX = event.clientX;
  drag.lastAt = event.timeStamp;
  if (!drag.captured && drag.captureElement.setPointerCapture) {
    try {
      drag.captureElement.setPointerCapture(event.pointerId);
      drag.captured = true;
    } catch {
      // The document listeners remain a fallback if capture is unavailable.
    }
  }
  if (event.cancelable) event.preventDefault();
}

function shouldCloseFilter(drag, offset) {
  // Match the navigation drawer: a quick right flick closes after 24px, while
  // a slow drag has to cross a quarter of the pane's width.
  const flicked = (drag.velocity || 0) > 0.5 && offset > 24;
  return flicked || offset > drag.width / 4;
}

function blockGestureClick() {
  clickBlockedUntil = performance.now() + 350;
  if (clickBlockTimer) clearTimeout(clickBlockTimer);
  clickBlockTimer = setTimeout(() => {
    clickBlockedUntil = 0;
    clickBlockTimer = null;
  }, 350);
}

function onPointerUp(event) {
  const drag = filterDrag;
  if (!drag || event.pointerId !== drag.id) return;
  const active = drag.active;
  const offset = filterDragX.value;
  resetFilterDrag();
  if (!active) return;
  blockGestureClick();
  if (shouldCloseFilter(drag, offset)) emit("close");
}

function onPointerCancel(event) {
  const drag = filterDrag;
  if (!drag || event.pointerId !== drag.id) return;
  const offset = filterDragX.value;
  resetFilterDrag();
  if (!drag.active) return;
  blockGestureClick();
  if (shouldCloseFilter(drag, offset)) emit("close");
}

function onDocumentClickCapture(event) {
  if (performance.now() >= clickBlockedUntil) return;
  clickBlockedUntil = 0;
  if (clickBlockTimer) clearTimeout(clickBlockTimer);
  clickBlockTimer = null;
  event.preventDefault();
  event.stopPropagation();
}

watch(() => props.open, (open) => {
  if (!open) resetFilterDrag();
});

onMounted(() => {
  document.addEventListener("click", onDocumentClickCapture, true);
  document.addEventListener("pointermove", onPointerMove);
  document.addEventListener("pointerup", onPointerUp);
  document.addEventListener("pointercancel", onPointerCancel);
});
onBeforeUnmount(() => {
  document.removeEventListener("click", onDocumentClickCapture, true);
  document.removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("pointerup", onPointerUp);
  document.removeEventListener("pointercancel", onPointerCancel);
  resetFilterDrag();
  if (clickBlockTimer) clearTimeout(clickBlockTimer);
});

defineExpose({ startExternalDrag });

const text = computed(() => ({
  tags: t("filter.tags"),
  date: t("filter.releaseDate"),
  byYear: t("filter.byYear"),
  byRange: t("filter.byRange"),
  from: t("filter.from"),
  to: t("filter.to"),
  reset: t("filter.reset"),
  all: t("filter.all"),
  rangeHint: t("filter.rangeHint"),
  tagHint: t("filter.tagHint"),
  tagGuide: t("tagGuide.open"),
  searchTags: t("filter.searchTags"),
  noTagMatch: t("filter.noTagMatch"),
  searchOptions: t("filter.searchOptions"),
  noOptionMatch: t("filter.noOptionMatch"),
  anyYear: t("filter.anyYear"),
  title: t("filter.title"),
  close: t("common.close"),
  image: t("filter.image"),
}));

const catalog = computed(() => props.catalog);

// Section collapse state lives in the pane (not in the catalog) so it resets
// with the page: a section folded away on one catalog should not hide the same
// section on the next one.
const collapsedSections = ref(new Set());

const isCollapsed = (key) => collapsedSections.value.has(key);

function toggleSection(key) {
  const next = new Set(collapsedSections.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  collapsedSections.value = next;
}

const choiceFacets = computed(() => props.facets.filter((facet) => facet.kind !== "tags"));

// Single-choice image filter, ordered from the loosest question to the strictest.
const imageOptions = computed(() => [
  { value: "with", label: props.imageLabels.with || t("filter.imageWith") },
  { value: "single", label: props.imageLabels.single || t("filter.imageSingle") },
  { value: "multi", label: props.imageLabels.multi || t("filter.imageMulti") },
  { value: "none", label: props.imageLabels.none || t("filter.imageNone") },
]);

function countImageOptions(records) {
  const counts = { all: 0, with: 0, single: 0, multi: 0, none: 0 };
  for (const record of records) {
    const n = catalog.value.imageCount(record);
    counts.all += 1;
    if (n === 0) counts.none += 1;
    else {
      counts.with += 1;
      if (n === 1) counts.single += 1;
      else counts.multi += 1;
    }
  }
  return counts;
}

const imageCounts = computed(() => countImageOptions(catalog.value.allRecords.value));
const hasActiveFilters = computed(() => catalog.value.imageFilter.value !== "all"
  || catalog.value.activeFacets.value.length > 0);

const filteredImageCounts = computed(() => countImageOptions(catalog.value.filtered.value));

const filteredFacetCounts = computed(() => {
  const counts = new Map();
  if (!hasActiveFilters.value) return counts;
  for (const facet of choiceFacets.value) {
    const records = catalog.value.recordsForFacetCount(facet);
    const options = new Map();
    for (const option of facet.options) {
      if (option.count == null) continue;
      let count = 0;
      for (const record of records) {
        if (facet.test(record, option.value)) count += 1;
      }
      options.set(option.value, count);
    }
    counts.set(facet.key, options);
  }
  return counts;
});

function formatCheckCount(total, filtered) {
  return hasActiveFilters.value ? `${filtered} / ${total}` : total;
}

function formatFacetCount(facet, option) {
  return formatCheckCount(option.count, filteredFacetCounts.value.get(facet.key)?.get(option.value) ?? 0);
}

function chipCount(total, filtered) {
  return hasActiveFilters.value ? (filtered ?? 0) : total;
}

function formatImageCount(value) {
  return formatCheckCount(imageCounts.value[value], hasActiveFilters.value ? filteredImageCounts.value[value] : 0);
}

// An answer that matches nothing, or everything, would not narrow the list at all:
// the first would only ever show an empty catalog and the second changes nothing,
// so neither is offered. "Exactly one" and "several" only split "has images" in
// two: when no record ships several, "exactly one" asks what "has images" already
// asks, so it is dropped as well — Assets cap every entry at a single picture.
// When no answer is left the whole section disappears — a catalog whose works all
// ship the same number of pictures has nothing to ask.
const visibleImageOptions = computed(() => imageOptions.value.filter((option) => {
  const count = imageCounts.value[option.value] || 0;
  if (count <= 0 || count >= imageCounts.value.all) return false;
  if (option.value === "single" && imageCounts.value.multi === 0) return false;
  return true;
}));

const facetQueries = ref({});

function facetOptions(facet) {
  const query = (facetQueries.value[facet.key] || "").trim();
  if (!query) return facet.options;
  return facet.options.filter((option) => normalizedIncludes(option.label, query)
    || normalizedIncludes(option.value, query));
}

const tagList = computed(() => catalog.value.tagList.value);
const tagState = (tag) => catalog.value.tagStates.value[tag] || null;
const tagGuideOpen = ref(false);
// MW / MWR 标签暂不提供说明：当前目录没有任何带说明的标签、或所在目录关闭说明时不显示信息按钮。
const hasTagGuide = computed(() => props.showTagGuide
  && tagList.value.some((item) => hasTagDescription(item.tag)));
const tagQuery = ref("");
const filteredTagList = computed(() => {
  const query = tagQuery.value.trim();
  if (!query) return tagList.value;
  return tagList.value.filter((item) => normalizedIncludes(item.label, query) || normalizedIncludes(item.tag, query));
});

// Fixed-membership chip rows. Row assignment is measured once from each chip's
// widest state (always has "+" and the max digit count of its total). Rows are
// rendered with `flex-wrap: nowrap` and a fixed 22px height, while each chip
// inside keeps its natural dynamic width and normal 4px gaps: clicking a chip
// can only nudge later chips on the same row sideways, never change any chip's
// row or vertical position, and never push the widest combination out of view.
const chipMeasureRef = ref(null);
const tagChipRows = ref([]);
const yearChipRows = ref([]);
const facetChipRows = ref({});

function maxCountText(count) {
  const digits = String(Math.max(0, Number(count) || 0)).length;
  return "8".repeat(Math.max(1, digits));
}

function measureMaxChipWidths(specs) {
  const host = chipMeasureRef.value;
  if (!host || !specs.length) return [];
  const nodes = specs.map((spec) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.tabIndex = -1;
    btn.className = "nx-chip";
    if (spec.triState) {
      const mark = document.createElement("span");
      mark.className = "nx-chip-mark";
      mark.textContent = triStateMark("and");
      btn.appendChild(mark);
    }
    btn.appendChild(document.createTextNode(spec.label));
    if (spec.showCount) {
      const n = document.createElement("span");
      n.className = "nx-chip-n";
      n.textContent = maxCountText(spec.count);
      btn.appendChild(n);
    }
    host.appendChild(btn);
    return btn;
  });
  // Read all rects back-to-back without interleaved DOM writes (one layout pass).
  const widths = nodes.map((node) => node.getBoundingClientRect().width);
  host.textContent = "";
  return widths;
}

function sameChipRows(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].length !== b[i].length) return false;
    for (let j = 0; j < a[i].length; j++) {
      if (a[i][j] !== b[i][j]) return false;
    }
  }
  return true;
}

function updateChipRows() {
  const paneEl = paneRef.value;
  if (!chipMeasureRef.value || !paneEl) return;
  const cs = getComputedStyle(paneEl);
  const innerWidth = paneEl.clientWidth
    - (parseFloat(cs.paddingLeft) || 0)
    - (parseFloat(cs.paddingRight) || 0);
  // Measure each group's own inner width (excludes any vertical scrollbar in
  // capped scrollable chip panels), and watch group width changes too: a
  // scrollbar appearing or disappearing when search narrows a panel changes it.
  const groupEls = new Map();
  paneEl.querySelectorAll(".nx-chips[data-chip-group]").forEach((el) => {
    groupEls.set(el.dataset.chipGroup, el);
  });
  if (chipResizeObserver) {
    chipObservedGroups = new Set(Array.from(chipObservedGroups).filter((el) => el.isConnected && groupEls.get(el.dataset.chipGroup) === el));
    for (const el of groupEls.values()) {
      if (!chipObservedGroups.has(el)) {
        chipObservedGroups.add(el);
        chipResizeObserver.observe(el);
      }
    }
  }
  const groupWidth = (key) => {
    const el = groupEls.get(key);
    return el && el.clientWidth > 0 ? el.clientWidth : innerWidth;
  };

  const yearOptions = catalog.value.yearOptions.value;
  const groups = [
    {
      key: "tags",
      items: filteredTagList.value,
      specs: filteredTagList.value.map((item) => ({ label: item.label, count: item.count, showCount: true, triState: true })),
    },
    {
      key: "years",
      items: yearOptions,
      specs: yearOptions.map((year) => ({
        label: String(year),
        count: catalog.value.yearCounts.value.get(year),
        showCount: true,
        triState: false,
      })),
    },
    ...choiceFacets.value.filter((facet) => facet.as === "chips").map((facet) => {
      const options = facetOptions(facet);
      return {
        key: `facet:${facet.key}`,
        facetKey: facet.key,
        items: options,
        specs: options.map((option) => ({
          label: option.label,
          count: option.count,
          showCount: option.count != null,
          triState: !!facet.excludeable,
        })),
      };
    }),
  ];
  const widths = measureMaxChipWidths(groups.flatMap((group) => group.specs));
  const nextFacetRows = {};
  let offset = 0;
  for (const group of groups) {
    const groupWidths = widths.slice(offset, offset + group.items.length);
    offset += group.items.length;
    const rows = packChipRows(group.items, groupWidths, groupWidth(group.key));
    if (!group.facetKey) {
      const target = group.key === "tags" ? tagChipRows : yearChipRows;
      if (!sameChipRows(target.value, rows)) target.value = rows;
    } else {
      const prev = facetChipRows.value[group.facetKey];
      nextFacetRows[group.facetKey] = prev && sameChipRows(prev, rows) ? prev : rows;
    }
  }
  facetChipRows.value = nextFacetRows;
}

let chipResizeObserver = null;
let chipObservedGroups = new Set();
let chipRepackRaf = 0;
function scheduleChipRepack() {
  if (chipRepackRaf) cancelAnimationFrame(chipRepackRaf);
  chipRepackRaf = requestAnimationFrame(() => {
    chipRepackRaf = 0;
    updateChipRows();
  });
}

watch(
  [filteredTagList, choiceFacets, facetQueries, () => catalog.value.yearOptions.value, () => props.locale],
  scheduleChipRepack,
  { deep: true }
);

onMounted(() => {
  updateChipRows();
  if (typeof ResizeObserver !== "undefined" && paneRef.value) {
    chipResizeObserver = new ResizeObserver(scheduleChipRepack);
    chipResizeObserver.observe(paneRef.value);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleChipRepack).catch(() => {});
  }
});

onBeforeUnmount(() => {
  if (chipResizeObserver) chipResizeObserver.disconnect();
  if (chipRepackRaf) cancelAnimationFrame(chipRepackRaf);
});

const isRangeMode = computed(() => catalog.value.dateMode.value === "range");

const quickRanges = computed(() => [
  { label: t("filter.last30"), from: isoDaysAgo(30), to: isoDaysAgo(0) },
  { label: t("filter.last90"), from: isoDaysAgo(90), to: isoDaysAgo(0) },
  { label: t("filter.last6Months"), from: isoMonthsAgo(6), to: isoDaysAgo(0) },
  { label: t("filter.last1Year"), from: isoMonthsAgo(12), to: isoDaysAgo(0) },
  { label: t("filter.last2Years"), from: isoMonthsAgo(24), to: isoDaysAgo(0) },
]);

function isoDate(date) {
  return formatLocalDate(date);
}

function isoDaysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return isoDate(date);
}

// 「近半年 / 近 1 年 / 近 2 年」按日历月回退，和月份长度无关。先把日期落到 1 号再
// 回退月份，避免 31 号减 6 个月时溢出到 3 月（setMonth 会自动进位）。
function isoMonthsAgo(months) {
  const date = new Date();
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() - months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return isoDate(date);
}

function applyQuick(range) {
  catalog.value.setDateMode("range");
  catalog.value.setRange(range.from, range.to);
}

function onFromInput(event) {
  catalog.value.setRange(event.target.value, catalog.value.rangeTo.value);
}

function onToInput(event) {
  catalog.value.setRange(catalog.value.rangeFrom.value, event.target.value);
}

function isFacetOn(key, value) {
  return !!catalog.value.facetState(key, value);
}

function facetChipState(key, value) {
  return catalog.value.facetState(key, value);
}

function facetCount(key) {
  return Object.keys(catalog.value.facetStates.value[key] || {}).length;
}

// Single-choice facets replace the selection instead of toggling it.
function selectSingle(facet, value) {
  const on = isFacetOn(facet.key, value);
  catalog.value.setFacet(facet.key, on ? "" : value);
}
</script>

<template>
  <aside
    ref="paneRef"
    class="nx-pane"
    :class="{ 'is-open': open, 'is-dragging': filterDragging }"
    :style="filterDragStyle"
    :aria-label="text.title"
    @pointerdown="onPointerDown"
  >
    <!-- Phones fill the whole window with this pane; the scrim and its tap
         target are then hidden, so the header carries the visible close. -->
    <div class="nx-pane-heading">
      <h3 class="nx-pane-title">{{ text.title }}</h3>
      <button
        type="button"
        class="nx-icon-btn nx-close nx-pane-close"
        :aria-label="text.close"
        :data-nx-tip="text.close"
        @click.stop="emit('close')"
      >
        <NxIcon
          name="close"
          :size="15"
        />
      </button>
    </div>

    <!-- page-specific extras (e.g. "list every version separately") lead the
         pane: they change what a row *is*, so they read before the facets that
         only decide which rows match. -->
    <slot name="extras" />

    <!-- single-choice facets: region, platform/engine, classification.
         `as: "chips"` renders a compact pill list instead of a checkbox column —
         used for long option sets such as MW versions. -->
    <section
      v-for="facet in choiceFacets"
      :key="facet.key"
      class="nx-pane-section"
      :class="{ 'is-collapsed': isCollapsed(facet.key) }"
    >
      <h4>
        <button
          type="button"
          class="nx-pane-toggle"
          :aria-expanded="!isCollapsed(facet.key)"
          @click="toggleSection(facet.key)"
        >
          <span>{{ facet.label }}</span>
          <NxIcon
            class="nx-pane-caret"
            :class="{ 'is-collapsed': isCollapsed(facet.key) }"
            name="chevronDown"
            :size="9"
          />
        </button>
        <button
          v-if="facetCount(facet.key)"
          type="button"
          class="nx-pane-reset"
          @click="catalog.clearFacet(facet.key)"
        >{{ text.reset }}</button>
      </h4>

      <div
        v-show="!isCollapsed(facet.key)"
        class="nx-pane-body"
      >
        <template v-if="facet.as === 'chips'">
          <div
            v-if="facet.searchable"
            class="nx-tag-search nx-facet-search"
          >
            <span class="nx-tag-search-icon">
              <NxIcon
                name="search"
                :size="12"
              />
            </span>
            <input
              v-model="facetQueries[facet.key]"
              class="nx-tag-search-input"
              type="search"
              :placeholder="facet.searchPlaceholder || text.searchOptions"
              :aria-label="facet.searchPlaceholder || text.searchOptions"
            />
            <button
              v-if="facetQueries[facet.key]"
              type="button"
              class="nx-tag-search-clear"
              :aria-label="t('common.clear')"
              @click="facetQueries[facet.key] = ''"
            >×</button>
          </div>
          <p
            v-if="facet.hint"
            class="nx-chip-hint"
          >{{ facet.hint }}</p>
          <p
            v-if="!facetOptions(facet).length"
            class="nx-tag-empty"
          >{{ facet.noOptionMatch || text.noOptionMatch }}</p>
          <div
            v-else
            class="nx-chips"
            :data-chip-group="`facet:${facet.key}`"
          >
            <div
              v-for="(row, rowIndex) in (facetChipRows[facet.key] || [facetOptions(facet)])"
              :key="rowIndex"
              class="nx-chip-row"
            >
              <button
                v-for="option in row"
                :key="option.value"
                type="button"
                class="nx-chip"
                :class="facetChipState(facet.key, option.value) ? `on-${facetChipState(facet.key, option.value)}` : ''"
                :aria-pressed="!!facetChipState(facet.key, option.value)"
                @click="catalog.toggleFacet(facet.key, option.value)"
              >
                <span
                  v-if="triStateMark(facetChipState(facet.key, option.value))"
                  class="nx-chip-mark"
                >{{ triStateMark(facetChipState(facet.key, option.value)) }}</span>
                {{ option.label }}
                <span
                  v-if="option.count != null"
                  class="nx-chip-n"
                >{{ chipCount(option.count, filteredFacetCounts.get(facet.key)?.get(option.value)) }}</span>
              </button>
            </div>
          </div>
        </template>

        <div
          v-else
          class="nx-checks"
        >
          <button
            type="button"
            class="nx-check"
            :class="{ on: !facetCount(facet.key) }"
            @click="catalog.clearFacet(facet.key)"
          >
            <!-- Single-choice facets get an explicit "All" radio as well, so the
                 group can be cleared from inside it instead of only by clicking
                 the active option a second time. -->
            <span
              v-if="facet.single"
              class="nx-radio"
              :class="{ on: !facetCount(facet.key) }"
            />
            <span
              v-else
              class="nx-check-box"
            >
              <NxIcon
                v-if="!facetCount(facet.key)"
                name="check"
                :size="10"
              />
            </span>
            <span>{{ text.all }}</span>
            <span class="nx-check-count">{{ formatCheckCount(catalog.total.value, catalog.count.value) }}</span>
          </button>

          <button
            v-for="option in facet.options"
            :key="option.value"
            type="button"
            class="nx-check"
            :class="{ on: isFacetOn(facet.key, option.value) }"
            @click="facet.single ? selectSingle(facet, option.value) : catalog.toggleFacet(facet.key, option.value)"
          >
            <!-- single-choice facets use a radio dot, multi-select use a checkbox -->
            <span
              v-if="facet.single"
              class="nx-radio"
              :class="{ on: isFacetOn(facet.key, option.value) }"
            />
            <span
              v-else
              class="nx-check-box"
            >
              <NxIcon
                v-if="isFacetOn(facet.key, option.value)"
                name="check"
                :size="10"
              />
            </span>
            <span>{{ option.label }}</span>
            <span
              v-if="option.count != null"
              class="nx-check-count"
            >{{ formatFacetCount(facet, option) }}</span>
          </button>
        </div>
      </div>
    </section>

    <!-- release date: year(s) OR exact range, mutually exclusive -->
    <section
      v-if="catalog.dateFilter"
      class="nx-pane-section"
      :class="{ 'is-collapsed': isCollapsed('date') }"
    >
      <h4>
        <button
          type="button"
          class="nx-pane-toggle"
          :aria-expanded="!isCollapsed('date')"
          @click="toggleSection('date')"
        >
          <span>{{ catalog.dateFilter === 'year' ? text.byYear : text.date }}</span>
          <NxIcon
            class="nx-pane-caret"
            :class="{ 'is-collapsed': isCollapsed('date') }"
            name="chevronDown"
            :size="9"
          />
        </button>
        <button
          v-if="catalog.hasDateFilter.value"
          type="button"
          class="nx-pane-reset"
          @click="catalog.clearDate()"
        >{{ text.reset }}</button>
      </h4>

      <div
        v-show="!isCollapsed('date')"
        class="nx-pane-body"
      >
        <div
          v-if="catalog.dateFilter === true"
          class="nx-seg"
        >
          <button
            type="button"
            :class="{ on: !isRangeMode }"
            @click="catalog.setDateMode('year')"
          >{{ text.byYear }}</button>
          <button
            type="button"
            :class="{ on: isRangeMode }"
            @click="catalog.setDateMode('range')"
          >{{ text.byRange }}</button>
        </div>

        <!-- years as multi-select chips: a 14-row radio list would bury the
             filters below it, and several years are often wanted at once -->
        <div
          v-if="!isRangeMode"
          class="nx-chips"
          data-chip-group="years"
        >
          <div
            v-for="(row, rowIndex) in (yearChipRows.length ? yearChipRows : [catalog.yearOptions.value])"
            :key="rowIndex"
            class="nx-chip-row"
          >
            <button
              v-for="year in row"
              :key="year"
              type="button"
              class="nx-chip"
              :class="{ 'on-or': (catalog.filterYears.value || []).includes(year) }"
              :aria-pressed="(catalog.filterYears.value || []).includes(year)"
              @click="catalog.toggleYear(year)"
            >
              {{ year }}
              <span class="nx-chip-n">{{ chipCount(catalog.yearCounts.value.get(year), catalog.filteredYearCounts.value.get(year)) }}</span>
            </button>
          </div>
        </div>

        <div
          v-else
          class="nx-daterange"
        >
          <div class="nx-daterange-row">
            <label :for="`nx-from-${catalog.uid}`">{{ text.from }}</label>
            <input
              :id="`nx-from-${catalog.uid}`"
              class="nx-date"
              type="date"
              :min="catalog.dateBounds.value.min"
              :max="catalog.dateBounds.value.max"
              :value="catalog.rangeFrom.value"
              @input="onFromInput"
            />
          </div>
          <div class="nx-daterange-row">
            <label :for="`nx-to-${catalog.uid}`">{{ text.to }}</label>
            <input
              :id="`nx-to-${catalog.uid}`"
              class="nx-date"
              type="date"
              :min="catalog.dateBounds.value.min"
              :max="catalog.dateBounds.value.max"
              :value="catalog.rangeTo.value"
              @input="onToInput"
            />
          </div>
          <div class="nx-quick">
            <button
              v-for="range in quickRanges"
              :key="range.label"
              type="button"
              @click="applyQuick(range)"
            >{{ range.label }}</button>
          </div>
          <p class="nx-daterange-hint">{{ text.rangeHint }}</p>
        </div>
      </div>
    </section>

    <!-- tags: tri-state -->
    <section
      v-if="showTags && tagList.length"
      class="nx-pane-section"
      :class="{ 'is-collapsed': isCollapsed('tags') }"
    >
      <h4>
        <button
          type="button"
          class="nx-pane-toggle"
          :aria-expanded="!isCollapsed('tags')"
          @click="toggleSection('tags')"
        >
          <!-- the number is how many tags are selected, not how many records match -->
          <span>{{ catalog.tagLabel.value || text.tags }}<span
            v-if="catalog.activeTagCount.value"
            class="nx-pane-count"
          > ({{ catalog.activeTagCount.value }})</span></span>
          <NxIcon
            class="nx-pane-caret"
            :class="{ 'is-collapsed': isCollapsed('tags') }"
            name="chevronDown"
            :size="9"
          />
        </button>
        <button
          v-if="hasTagGuide"
          type="button"
          class="nx-pane-info"
          :aria-label="text.tagGuide"
          :data-nx-tip="text.tagGuide"
          @click.stop="tagGuideOpen = true"
        >
          <NxIcon
            name="info"
            :size="11"
          />
        </button>
        <button
          v-if="catalog.activeTagCount.value"
          type="button"
          class="nx-pane-reset"
          @click="catalog.clearTags()"
        >{{ text.reset }}</button>
      </h4>
      <div
        v-show="!isCollapsed('tags')"
        class="nx-pane-body"
      >
        <div class="nx-tag-search">
          <span class="nx-tag-search-icon">
            <NxIcon
              name="search"
              :size="12"
            />
          </span>
          <input
            v-model="tagQuery"
            class="nx-tag-search-input"
            type="search"
            :placeholder="text.searchTags"
            :aria-label="text.searchTags"
          />
          <button
            v-if="tagQuery"
            type="button"
            class="nx-tag-search-clear"
            :aria-label="t('common.clear')"
            @click="tagQuery = ''"
          >×</button>
        </div>
        <p class="nx-chip-hint">
          {{ catalog.tagHint.value || text.tagHint }}
        </p>
        <p
          v-if="!filteredTagList.length"
          class="nx-tag-empty"
        >{{ text.noTagMatch }}</p>
        <div
          v-else
          class="nx-chips"
          data-chip-group="tags"
        >
          <div
            v-for="(row, rowIndex) in (tagChipRows.length ? tagChipRows : [filteredTagList])"
            :key="rowIndex"
            class="nx-chip-row"
          >
            <button
              v-for="item in row"
              :key="item.tag"
              type="button"
              class="nx-chip"
              :class="tagState(item.tag) ? `on-${tagState(item.tag)}` : ''"
              :aria-pressed="!!tagState(item.tag)"
              :data-tag="item.tag"
              :data-tag-tip="item.tag"
              :data-tag-label="item.label"
              @click="catalog.cycleTag(item.tag)"
            >
              <span
                v-if="triStateMark(tagState(item.tag))"
                class="nx-chip-mark"
              >{{ triStateMark(tagState(item.tag)) }}</span>
              {{ item.label }}
              <span
                class="nx-chip-n"
                :data-nx-tip="tagState(item.tag) === 'not' ? t('filter.excludedCount') : undefined"
              >{{ chipCount(item.count, catalog.filteredTagCounts.value.get(item.tag)) }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- image count: any / exactly one / several / none, as a single choice so the
         answers cannot contradict each other. -->
    <section
      v-if="visibleImageOptions.length"
      class="nx-pane-section"
      :class="{ 'is-collapsed': isCollapsed('image') }"
    >
      <h4>
        <button
          type="button"
          class="nx-pane-toggle"
          :aria-expanded="!isCollapsed('image')"
          @click="toggleSection('image')"
        >
          <span>{{ text.image }}</span>
          <NxIcon
            class="nx-pane-caret"
            :class="{ 'is-collapsed': isCollapsed('image') }"
            name="chevronDown"
            :size="9"
          />
        </button>
        <button
          v-if="catalog.imageFilter.value !== 'all'"
          type="button"
          class="nx-pane-reset"
          @click="catalog.imageFilter.value = 'all'"
        >{{ text.reset }}</button>
      </h4>

      <div
        v-show="!isCollapsed('image')"
        class="nx-pane-body"
      >
        <div class="nx-checks">
          <button
            type="button"
            class="nx-check"
            :class="{ on: catalog.imageFilter.value === 'all' }"
            @click="catalog.imageFilter.value = 'all'"
          >
            <span
              class="nx-radio"
              :class="{ on: catalog.imageFilter.value === 'all' }"
            />
            <span>{{ text.all }}</span>
            <span class="nx-check-count">{{ formatImageCount('all') }}</span>
          </button>
          <button
            v-for="option in visibleImageOptions"
            :key="option.value"
            type="button"
            class="nx-check"
            :class="{ on: catalog.imageFilter.value === option.value }"
            @click="catalog.imageFilter.value = option.value"
          >
            <span
              class="nx-radio"
              :class="{ on: catalog.imageFilter.value === option.value }"
            />
            <span>{{ option.label }}</span>
            <span class="nx-check-count">{{ formatImageCount(option.value) }}</span>
          </button>
        </div>
      </div>
    </section>

    <div
      ref="chipMeasureRef"
      class="nx-chip-measure"
      aria-hidden="true"
    />
    <NxTagGlossary
      :show="tagGuideOpen"
      :locale="locale"
      :available-tags="tagList.map((item) => item.tag)"
      @close="tagGuideOpen = false"
    />
  </aside>
</template>
