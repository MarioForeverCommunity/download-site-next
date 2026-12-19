<script setup>
// Shared catalog surface: filter pane + results + detail drawer + deep link.
//
// Every redesigned catalog page mounts this and supplies adapter-built records,
// so sorting, filtering, view switching and the drawer behave identically across
// fangames, MW levels, assets and Softendo.
import { computed, onMounted, watch, onBeforeUnmount, ref } from "vue";
import NxFilterPane from "./NxFilterPane.vue";
import NxRow from "./NxRow.vue";
import NxCard from "./NxCard.vue";
import NxDetail from "./NxDetail.vue";
import NxIcon from "./NxIcon.vue";
import { setViewDensity } from "../../util/Theme.js";
import { getFilterDrawer } from "../../util/GlobalSettingsUtil.js";
import { lockScroll } from "../../util/next/scrollLock.js";
import { pushBackGuard } from "../../util/backGuard.js";
import { useI18n } from "../../i18n/index.js";

const props = defineProps({
  catalog: {
    type: Object,
    required: true
  },
  facets: {
    type: Array,
    default: () => []
  },
  sorters: {
    type: Array,
    default: () => []
  },
  // Interface locale the catalog renders in (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  },
  showCards: {
    type: Boolean,
    default: true
  },
  showRandom: {
    type: Boolean,
    default: false
  },
  showTags: {
    type: Boolean,
    default: true
  },
  // 是否显示标签说明（筛选栏信息按钮与标签悬停提示）；MWR 目录暂不提供。
  showTagGuide: {
    type: Boolean,
    default: true
  },
  showDate: {
    type: Boolean,
    default: true
  },
  // Catalogs whose records have no per-row links (Softendo) drop the download
  // column entirely rather than leaving an empty track.
  showActions: {
    type: Boolean,
    default: true
  },
  emptyTitle: {
    type: String,
    default: ""
  },
  emptyHint: {
    type: String,
    default: ""
  },
  columns: {
    type: Object,
    default: () => ({})
  },
  // The catalog data's last update, rendered in the results bar.
  updated: {
    type: String,
    default: ""
  },
  // MF catalogs pass this while their versions are collapsed: the phone meta
  // line then shows the author and date only (see NxRow's `hideVersion`).
  hideVersion: {
    type: Boolean,
    default: false
  },
  // Extra class on the header and body rows, so a page can tweak the column
  // template for its own record shape (MW keeps the original version width).
  rowClass: {
    type: String,
    default: ""
  },
  // Per-answer wording for the image filter, for a catalog that names its rows
  // something other than works (Assets: 项目). See NxFilterPane's prop.
  imageLabels: {
    type: Object,
    default: () => ({})
  }
});

const emit = defineEmits(["random"]);

const { t } = useI18n(() => props.locale);

const text = computed(() => ({
  count: (n, total, filtered) => t(filtered ? "catalog.countFiltered" : "catalog.count", { n, total }),
  name: t("catalog.colName"),
  author: t("catalog.colAuthor"),
  version: t("catalog.colVersion"),
  date: t("catalog.colDate"),
  tags: t("catalog.colTags"),
  actions: t("catalog.colActions"),
  emptyTitle: t("catalog.emptyTitle"),
  emptyHint: t("catalog.emptyHint"),
  clear: t("catalog.clearFilters"),
  reset: t("catalog.reset"),
  cardView: t("catalog.cardView"),
  listView: t("catalog.listView"),
  random: t("catalog.random"),
  pages: t("catalog.pagination"),
  prevPage: t("catalog.prevPage"),
  nextPage: t("catalog.nextPage"),
  pageJump: t("catalog.pageJump"),
  pageTotal: (n) => t("catalog.pageTotal", { n }),
  filters: t("catalog.filters"),
  close: t("catalog.closeFilters"),
  lastUpdated: t("catalog.lastUpdated"),
}));

const current = computed(() => {
  const id = props.catalog.activeId.value;
  if (id == null) return null;
  return props.catalog.filtered.value.find((record) => record.id === id)
    || props.catalog.allRecords.value.find((record) => record.id === id)
    || null;
});

function open(record) {
  deepLinkVersion.value = null;
  props.catalog.setActive(record.id);
  scheduleUrlWrite(() => updateUrl(record));
}

function close() {
  deepLinkVersion.value = null;
  props.catalog.setActive(null);
  scheduleUrlWrite(() => updateUrl(null));
}

// "See all works" for a domestic MF author: no File Hub folder exists, so the
// author search box takes the first author's name (and the title query is
// cleared, otherwise it would keep narrowing the results).
function searchAuthor(name) {
  props.catalog.setQuery("");
  props.catalog.setAuthorQuery(name);
  close();
}

// No history write may run inside the `popstate` dispatch.
//
// The back guard closes the drawer from its own `popstate` listener, and that
// close reached `updateUrl()` synchronously, so `replaceState` ran while the
// browser was still delivering the event. Well-behaved browsers have already
// landed on the entry by then and accept it, but some Android browsers treat a
// URL change during the dispatch as a fresh navigation: they drop the traversal
// in flight and continue backwards, so one back press both closed the drawer and
// left for the previous page. Only this catalog hit it — the documentation
// entry cards never write to history while their drawer is open or closing.
//
// Deferring to a task lets the traversal settle first. It also puts the `?id=`
// written at open time onto the *sentinel* entry rather than the page entry
// underneath it (the guard pushes its sentinel from a Vue watcher, i.e. a
// microtask, so it always wins the race), which means a back press lands on a
// page entry that is already clean and needs no write at all.
//
// Calls coalesce: the last intent wins, and a write that would not change the
// URL is dropped so history is never touched for nothing.
let urlWriteTimer = null;

function scheduleUrlWrite(write) {
  if (typeof window === "undefined") return;
  if (urlWriteTimer !== null) clearTimeout(urlWriteTimer);
  urlWriteTimer = setTimeout(() => {
    urlWriteTimer = null;
    write();
  }, 0);
}

function updateUrl(record) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  url.searchParams.delete("game");
  url.searchParams.delete("asset");
  if (record) url.searchParams.set("id", record.id);
  else url.searchParams.delete("id");
  if (url.toString() === window.location.href) return;
  // `history.state` carries the router's page id and the back-guard sentinel;
  // replacing it with `{}` would break both.
  window.history.replaceState(window.history.state, "", url.toString());
}

// The URL must stop naming the record as soon as its drawer is gone, whichever
// way it went away.
//
// Clearing it in `close()` alone was not enough: the drawer's back guard undoes
// its sentinel with `history.back()` when it closes, and that restores the entry
// that was current when the record was opened — an entry that may still carry a
// `?id=` brought in by a shared link. The back then landed on a URL naming a
// record whose drawer had just closed, so the parameter has to be cleared again
// on the entry the pop returns to.
function clearDeepLink() {
  if (typeof window === "undefined") return;
  scheduleUrlWrite(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("id") && !url.searchParams.has("game") && !url.searchParams.has("asset")) return;
    updateUrl(null);
  });
}

function onPopState() {
  if (props.catalog.activeId.value == null) clearDeepLink();
}

// A record can also disappear from the drawer without `close()` being called —
// a filter change that hides it resets `activeId` from the catalog store.
watch(() => props.catalog.activeId.value, (id) => {
  if (id == null) clearDeepLink();
});

// The two topbar searches (`?q=` / `?author=`) — including an author query that
// arrives from a doc card's "View all their works" — are owned by useCatalog,
// which seeds them from the URL and rewrites them as they change.

// A deep link can name one build (`<record id>::<verKey>`), which is the id of a
// row produced by expandMfRecord — that is what the drawer's share link contains
// when it was copied from a version row. Those rows only exist in the list when
// the visitor turns "list every version" on, so the base record is matched by
// the suffix and the drawer opens with that version selected.
const deepLinkVersion = ref(null);

function findVersionDeepLink(records, id) {
  for (const record of records) {
    for (const version of record.versions || []) {
      if (`${record.id}::${version.verKey}` === id) {
        return { record, verKey: version.verKey };
      }
    }
  }
  return null;
}

// ?id= for the new design, and the legacy ?game= / ?asset= slugs, so a link
// copied from either interface keeps working after switching.
function readDeepLink() {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const records = props.catalog.allRecords.value;

  const id = params.get("id");
  if (id) {
    const record = records.find((item) => item.id === id);
    if (record) {
      props.catalog.setActive(record.id);
      return;
    }
    const build = findVersionDeepLink(records, id);
    if (build) {
      deepLinkVersion.value = build.verKey;
      props.catalog.setActive(build.record.id);
      return;
    }
  }

  const legacySlug = params.get("game") || params.get("asset");
  if (legacySlug) {
    const match = records.find((item) => legacySlugs(item).includes(legacySlug));
    if (match) props.catalog.setActive(match.id);
  }
}

function legacySlugs(record) {
  const slugify = (value) => String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // Legacy `?game=` slugs are built from the YAML strings, so use the unconverted
  // names here: a zh-Hant record displays converted text but must still resolve
  // the link the legacy page produced.
  const name = record.nameZh || record.name;
  const rawAuthors = record.authorZh
    ? record.authorZh.split(", ").filter(Boolean)
    : (record.authors || []);
  const slugs = [slugify(name)];
  if (rawAuthors.length) {
    slugs.push(slugify(`${name}-${rawAuthors.join("-")}`));
    for (const author of rawAuthors) slugs.push(slugify(`${name}-${author}`));
  } else if (record.author) {
    slugs.push(slugify(`${name}-${record.author}`));
  }
  return slugs;
}

let stopDensityWatch = null;

onMounted(() => {
  readDeepLink();
  // Density follows the view: a list is for scanning, a card grid for browsing.
  setViewDensity(props.catalog.view.value);
  stopDensityWatch = watch(() => props.catalog.view.value, (view) => setViewDensity(view));
  // Closing the drawer pops its back-guard sentinel; the entry it restores is
  // the one whose deep link has to be cleaned up (see clearDeepLink).
  window.addEventListener("popstate", onPopState);
  if (typeof window !== "undefined" && window.matchMedia) {
    wideTagMedia = window.matchMedia(WIDE_TAG_QUERY);
    wideTagLayout.value = wideTagMedia.matches;
    wideTagMedia.addEventListener("change", syncWideTagLayout);
  }
});

onBeforeUnmount(() => {
  if (stopDensityWatch) stopDensityWatch();
  cancelFilterModeFrames();
  if (wideTagMedia) {
    wideTagMedia.removeEventListener("change", syncWideTagLayout);
    wideTagMedia = null;
  }
  window.removeEventListener("popstate", onPopState);
  // A navigation swaps this catalog out; a write still queued for it would
  // land on the entry of the page that replaced it.
  if (urlWriteTimer !== null) {
    clearTimeout(urlWriteTimer);
    urlWriteTimer = null;
  }
});

function sortArrow(field) {
  if (props.catalog.sort.value.field !== field) return null;
  return props.catalog.sort.value.asc ? "sortUp" : "sortDown";
}

const availableSorts = computed(() => props.sorters.map((sorter) => sorter.field));
const sortYearsInVersionColumn = computed(() => !props.showDate
  && props.catalog.dateFilter === "year" && availableSorts.value.includes("date"));

function columnLabel(key, fallback) {
  return props.columns[key] || fallback;
}

// Removing a single active filter from the pill row.
function removeFilter(item) {
  if (item.type === "facet") props.catalog.toggleFacet(item.key, item.value);
  else if (item.type === "date") props.catalog.clearDate();
  else if (item.type === "tag") props.catalog.removeTag(item.key);
  else if (item.type === "search") {
    if (item.key === "query") props.catalog.setQuery("");
    else props.catalog.setAuthorQuery("");
  }
}

function activeTagLabel(key) {
  const item = props.catalog.tagList.value.find((entry) => entry.tag === key);
  return item ? item.label : key;
}

const searchPills = computed(() => {
  const pills = [];
  if (props.catalog.query.value.trim()) {
    pills.push({ type: "search", key: "query", label: `“${props.catalog.query.value.trim()}”` });
  }
  if (props.catalog.authorQuery.value.trim()) {
    pills.push({ type: "search", key: "author", label: `${text.value.author}: ${props.catalog.authorQuery.value.trim()}` });
  }
  return pills;
});

const allPills = computed(() => [...searchPills.value, ...props.catalog.activeFacets.value]);

// On narrow screens the filter pane becomes an overlay instead of a block above
// the results: a full-width column of facets pushed the catalog below the fold.
// Real phones get the full-window panel, other narrow devices the right-hand
// drawer; the toggle lives in the results bar. On desktop the same drawer is
// opted into globally (`filterDrawer`), which frees the pane's column for the
// results.
const filtersOpen = ref(false);
const filterPaneRef = ref(null);
const filterDrawer = getFilterDrawer();
// The tag column only has room for every tag once the row is at its wide
// desktop width; in the 861–1240px drawer layout the per-record cap stays.
const WIDE_TAG_QUERY = "(min-width: 1241px)";
const wideTagLayout = ref(typeof window !== "undefined"
  && window.matchMedia
  && window.matchMedia(WIDE_TAG_QUERY).matches);
let wideTagMedia = null;

function syncWideTagLayout(event) {
  wideTagLayout.value = event.matches;
}
// Briefly disables the pane's slide transition while the desktop drawer mode
// itself is being toggled, so switching the setting makes the pane jump to its
// new position instead of playing a closing animation.
const filterModeSwitching = ref(false);
let filterModeFrames = [];

function cancelFilterModeFrames() {
  for (const frame of filterModeFrames) cancelAnimationFrame(frame);
  filterModeFrames = [];
}

function suppressFilterModeTransition() {
  cancelFilterModeFrames();
  filterModeSwitching.value = true;
  // Two frames: the first paints the transition-disabled state, the second
  // restores the transition once the pane is already in place.
  filterModeFrames = [
    requestAnimationFrame(() => {
      filterModeFrames = [
        requestAnimationFrame(() => {
          filterModeFrames = [];
          filterModeSwitching.value = false;
        })
      ];
    })
  ];
}

// Turning the desktop drawer back off closes an open overlay so it cannot stay
// stuck above the restored inline pane.
watch(filterDrawer, (enabled) => {
  if (!enabled) filtersOpen.value = false;
  suppressFilterModeTransition();
});

function onFilterScrimPointerDown(event) {
  filterPaneRef.value?.startExternalDrag(event);
}

function toggleFilters() {
  filtersOpen.value = !filtersOpen.value;
}

function closeFilters() {
  filtersOpen.value = false;
}

function onFilterKeydown(event) {
  if (event.key === "Escape" && filtersOpen.value) filtersOpen.value = false;
}

// While the filter overlay is open the page behind it must not scroll or take
// pointer input: the scrim already covers the content, and this stops the wheel
// from scrolling the catalog underneath.
// The Android back button closes the filter overlay instead of leaving the page.
let releaseBack = null;

watch(filtersOpen, (open) => {
  lockScroll(open);
  if (open) {
    releaseBack = pushBackGuard(closeFilters);
  } else if (releaseBack) {
    releaseBack();
    releaseBack = null;
  }
});

onMounted(() => document.addEventListener("keydown", onFilterKeydown));
onBeforeUnmount(() => {
  document.removeEventListener("keydown", onFilterKeydown);
  // A navigation can swap this component out while the drawer is open; without
  // this the page would stay scroll-locked.
  if (filtersOpen.value) lockScroll(false);
});

function randomRecord() {
  const list = props.catalog.filtered.value;
  if (!list.length) return;
  const record = list[Math.floor(Math.random() * list.length)];
  open(record);
  emit("random", record);
}

// Page buttons: first and last are always reachable, with a window around the
// current page and an ellipsis where the sequence skips.
const pageItems = computed(() => {
  const total = props.catalog.pageCount.value;
  const current = props.catalog.page.value;
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const start = Math.max(2, Math.min(current - 1, total - 4));
  const end = Math.min(total - 1, Math.max(current + 1, 5));
  const items = [1];
  if (start > 2) items.push("…");
  for (let value = start; value <= end; value++) items.push(value);
  if (end < total - 1) items.push("…");
  items.push(total);
  return items;
});

function goPage(value) {
  if (!Number.isFinite(value)) return;
  props.catalog.setPage(value);
  // The controls sit under the list, so a new page would otherwise open below
  // the fold with the previous page's last rows in view.
  if (typeof window !== "undefined") window.scrollTo({ top: 0 });
}

// "Jump to page": the field mirrors the current page and only a deliberate Enter
// moves the reader. A number outside the range is corrected rather than ignored,
// so a typo never looks like a dead control; leaving the field changes nothing —
// neither the page nor the typed digits.
const pageJump = ref("");
watch(() => props.catalog.page.value, (value) => { pageJump.value = String(value); }, { immediate: true });

// The field only ever holds up to three digits: digits are kept, everything else
// (letters, signs, pasted punctuation) is dropped, and the bound value is written
// back so the visible text always matches what will be committed.
function onPageJumpInput(event) {
  const digits = String(event.target.value).replace(/\D/g, "").slice(0, 3);
  pageJump.value = digits;
  if (event.target.value !== digits) event.target.value = digits;
}

function submitPageJump() {
  const value = Math.round(Number(pageJump.value));
  if (!Number.isFinite(value) || !pageJump.value) {
    pageJump.value = String(props.catalog.page.value);
    return;
  }
  const clamped = Math.min(Math.max(1, value), props.catalog.pageCount.value || 1);
  pageJump.value = String(clamped);
  if (clamped !== props.catalog.page.value) goPage(clamped);
}

defineExpose({ randomRecord, open });
</script>

<template>
  <div
    class="nx-content"
    :class="{ 'is-no-tag-guide': !showTagGuide, 'is-filter-drawer': filterDrawer, 'is-filter-switching': filterModeSwitching }"
  >
    <!-- results bar: count, sorting, last updated, active filters, view + random -->
    <div class="nx-results-bar">
      <span
        class="nx-results-count"
        v-html="text.count(catalog.count.value, catalog.total.value, catalog.isFiltered.value)"
      />

      <div class="nx-sort-field">
        <button
          v-for="field in availableSorts"
          :key="field"
          type="button"
          class="nx-sort-btn"
          :class="{ on: catalog.sort.value.field === field }"
          @click="catalog.toggleSort(field)"
        >
          {{ columnLabel(field, field) }}
          <span
            v-if="sortArrow(field)"
            class="nx-th-arrow"
            style="font-size:8px;"
          >{{ catalog.sort.value.asc ? "▲" : "▼" }}</span>
        </button>
      </div>

      <div
        v-if="allPills.length"
        class="nx-active-filters"
      >
        <span
          v-for="(pill, index) in allPills"
          :key="`${pill.type}-${pill.key}-${pill.value || ''}-${index}`"
          class="nx-filter-pill"
          :data-tag-tip="pill.type === 'tag' ? pill.key : null"
          :data-tag-label="pill.type === 'tag' ? activeTagLabel(pill.key) : null"
        >
          <span
            class="nx-filter-pill-label"
            :data-nx-tip="pill.type === 'tag' ? null : pill.label"
          >{{ pill.label }}</span>
          <button
            type="button"
            :aria-label="text.clear"
            @click="removeFilter(pill)"
          >×</button>
        </span>
        <button
          type="button"
          class="nx-sort-btn"
          @click="catalog.clearAll()"
        >{{ text.reset }}</button>
      </div>

      <!-- Last updated for the catalog's data, so the stamp is visible without
           opening the description drawer or reading the topbar.
           It travels with the action buttons: `display: contents` on desktop
           puts the stamp right after the sort buttons (the pills follow it),
           while the <=512px block turns the wrapper into one full-width row
           with the stamp left-aligned beside the buttons. -->
      <div
        class="nx-results-tail"
        :class="{ 'is-stampless': !updated }"
      >
        <span
          v-if="updated"
          class="nx-results-updated nx-num"
        >{{ text.lastUpdated }}{{ updated }}</span>

        <!-- random sits immediately left of the view switch, per review -->
        <div class="nx-results-actions">
          <!-- Narrow screens, and desktop with the filter drawer setting on:
               opens the filter overlay. Otherwise the desktop pane stays visible
               beside the results and the button is hidden. -->
          <button
            type="button"
            class="nx-icon-btn nx-filter-toggle"
            :class="{ 'is-on': filtersOpen }"
            :aria-expanded="filtersOpen"
            :aria-label="text.filters"
            :data-nx-tip="text.filters"
            @click="toggleFilters()"
          >
            <NxIcon
              name="filter"
              :size="15"
            />
          </button>
          <button
            v-if="showRandom"
            type="button"
            class="nx-icon-btn"
            :aria-label="text.random"
            :data-nx-tip="text.random"
            @click="randomRecord()"
          >
            <NxIcon
              name="dice"
              :size="15"
            />
          </button>
          <button
            v-if="showCards"
            type="button"
            class="nx-icon-btn"
            :aria-label="catalog.view.value === 'cards' ? text.listView : text.cardView"
            :data-nx-tip="catalog.view.value === 'cards' ? text.listView : text.cardView"
            @click="catalog.toggleView()"
          >
            <NxIcon
              :name="catalog.view.value === 'cards' ? 'list' : 'grid'"
              :size="14"
            />
          </button>
        </div>
      </div>
    </div>

    <div class="nx-content-main">
      <!-- Scrim behind the narrow-screen filter overlay -->
      <button
        v-if="filtersOpen"
        type="button"
        class="nx-scrim nx-filter-scrim"
        :aria-label="text.close"
        @pointerdown="onFilterScrimPointerDown"
        @click="closeFilters()"
      />
      <NxFilterPane
        ref="filterPaneRef"
        :open="filtersOpen"
        :catalog="catalog"
        :facets="facets"
        :locale="locale"
        :show-tags="showTags"
        :show-tag-guide="showTagGuide"
        :image-labels="imageLabels"
        @close="closeFilters"
      >
        <template #extras>
          <slot name="pane-extras" />
        </template>
      </NxFilterPane>

      <div class="nx-results">
        <div
          v-if="catalog.filtered.value.length === 0"
          class="nx-empty"
        >
          <div class="nx-empty-title">{{ emptyTitle || text.emptyTitle }}</div>
          <p>{{ emptyHint || text.emptyHint }}</p>
          <button
            type="button"
            @click="catalog.clearAll()"
          >{{ text.clear }}</button>
        </div>

        <div
          v-else-if="catalog.view.value === 'cards' && showCards"
          class="nx-cards"
        >
          <NxCard
            v-for="record in catalog.pageRecords.value"
            :key="record.id"
            :record="record"
            :locale="locale"
            :active="record.id === catalog.activeId.value"
            :show-tags="showTags"
            :show-date="showDate"
            :show-actions="showActions"
            :query="catalog.query.value"
            :author-query="catalog.authorQuery.value"
            @open="open"
          />
        </div>

        <div
          v-else
          class="nx-list"
        >
          <div
            class="nx-row nx-row-head"
            :class="[rowClass, { 'is-softendo': !showDate, 'is-no-tags': !showTags, 'is-no-actions': !showActions }]"
          >
            <button
              type="button"
              class="nx-th"
              :class="{ on: catalog.sort.value.field === 'name' }"
              @click="catalog.toggleSort('name')"
            >
              {{ columnLabel("name", text.name) }}
              <span
                v-if="sortArrow('name')"
                class="nx-th-arrow"
              >{{ catalog.sort.value.asc ? "▲" : "▼" }}</span>
            </button>

            <button
              v-if="availableSorts.includes('author')"
              type="button"
              class="nx-th"
              :class="{ on: catalog.sort.value.field === 'author' }"
              @click="catalog.toggleSort('author')"
            >
              {{ columnLabel("author", text.author) }}
              <span
                v-if="sortArrow('author')"
                class="nx-th-arrow"
              >{{ catalog.sort.value.asc ? "▲" : "▼" }}</span>
            </button>
            <span v-else>{{ columnLabel("author", text.author) }}</span>

            <span v-if="!sortYearsInVersionColumn">{{ columnLabel("version", text.version) }}</span>
            <template v-if="showDate || sortYearsInVersionColumn">
              <button
                v-if="availableSorts.includes('date')"
                type="button"
                class="nx-th"
                :class="{ on: catalog.sort.value.field === 'date' }"
                @click="catalog.toggleSort('date')"
              >
                {{ columnLabel("date", text.date) }}
                <span
                  v-if="sortArrow('date')"
                  class="nx-th-arrow"
                >{{ catalog.sort.value.asc ? "▲" : "▼" }}</span>
              </button>
              <span v-else>{{ columnLabel("date", text.date) }}</span>
            </template>

            <span
              v-if="showTags"
              class="nx-row-tags-col"
            >{{ columnLabel("tags", text.tags) }}</span>
            <span
              v-if="showActions"
              class="nx-row-actions-head"
            >{{ columnLabel("actions", text.actions) }}</span>
          </div>

          <NxRow
            v-for="record in catalog.pageRecords.value"
            :key="record.id"
            :record="record"
            :class="rowClass"
            :locale="locale"
            :active="record.id === catalog.activeId.value"
            :show-tags="showTags"
            :show-all-tags="filterDrawer && wideTagLayout"
            :show-date="showDate"
            :show-actions="showActions"
            :hide-version="hideVersion"
            :query="catalog.query.value"
            :author-query="catalog.authorQuery.value"
            @open="open"
          />
        </div>

        <!-- Pagination sits under the results, so the first rows stay on screen
             while paging. Hidden when everything fits on one page. -->
        <nav
          v-if="catalog.pageCount.value > 1"
          class="nx-pages"
          :aria-label="text.pages"
        >
          <button
            type="button"
            class="nx-page-btn"
            :disabled="catalog.page.value === 1"
            :aria-label="text.prevPage"
            @click="goPage(catalog.page.value - 1)"
          >
            <NxIcon
              name="chevronLeft"
              :size="13"
            />
          </button>

          <template
            v-for="(item, index) in pageItems"
            :key="`page-${index}-${item}`"
          >
            <span
              v-if="item === '…'"
              class="nx-page-gap"
              aria-hidden="true"
            >…</span>
            <button
              v-else
              type="button"
              class="nx-page-btn nx-num"
              :class="{ on: item === catalog.page.value }"
              :aria-current="item === catalog.page.value ? 'page' : undefined"
              @click="goPage(item)"
            >{{ item }}</button>
          </template>

          <button
            type="button"
            class="nx-page-btn"
            :disabled="catalog.page.value === catalog.pageCount.value"
            :aria-label="text.nextPage"
            @click="goPage(catalog.page.value + 1)"
          >
            <NxIcon
              name="chevronRight"
              :size="13"
            />
          </button>

          <label class="nx-page-jump">
            <span>{{ text.pageJump }}</span>
            <input
              :value="pageJump"
              class="nx-page-input nx-num"
              type="text"
              inputmode="numeric"
              maxlength="3"
              pattern="[0-9]*"
              :aria-label="text.pageJump"
              @input="onPageJumpInput"
              @keydown.enter.prevent="submitPageJump"
            >
            <span>{{ text.pageTotal(catalog.pageCount.value) }}</span>
          </label>
        </nav>
      </div>

      <NxDetail
        :record="current"
        :locale="locale"
        :version-key="deepLinkVersion"
        @close="close"
        @search-author="searchAuthor"
      />
    </div>
  </div>
</template>
