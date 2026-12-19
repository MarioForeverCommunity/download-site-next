<script setup>
// Embedded Mario Worker Cup level list for the documentation pages.
//
// Shows every MW Cup level with year / MW-version filters, search, sorting and
// the global page-size pagination. Opening a work shows the detail drawer in
// place, so the reader never leaves the write-up.
import { ref, computed, onMounted, watch } from "vue";
import NxRow from "./NxRow.vue";
import NxCard from "./NxCard.vue";
import NxDetail from "./NxDetail.vue";
import NxIcon from "./NxIcon.vue";
import { getLocale, localeNeedsConversion, useI18n } from "../../i18n/index.js";
import { prepareConversion } from "../../i18n/convert.js";
import { shellConfig } from "../../util/next/shellStore.js";
import { ensureMwCupList } from "../../util/useMwCupList.js";
import { buildMwRecords } from "../../util/next/records.js";
import { loadImageIndex } from "../../util/ImageUtil.js";
import { searchWithFuzzyFallback, fuzzyMatch, normalizedIncludes } from "../../util/SearchUtil.js";
import { getDefaultSort, getDisplayModeState, setDisplayModeCard, setDisplayModeLine } from "../../util/GlobalSettingsUtil.js";
import { usePagination } from "../../util/usePagination.js";
import { navigateTo } from "../../util/next/router.js";
import { abandonBackGuard } from "../../util/backGuard.js";

// Documents are rendered inside the app shell, so the locale the page published
// is the one the records must be built in.
const locale = computed(() => shellConfig.locale || getLocale());
const { t } = useI18n(() => locale.value);

const text = computed(() => ({
  search: t("shell.search"),
  searchAuthor: t("shell.searchAuthor"),
  count: (n, total) => t(n === total ? "catalog.count" : "catalog.countFiltered", { n, total }),
  name: t("catalog.colName"),
  author: t("catalog.colAuthor"),
  version: t("facet.smwp"),
  date: t("catalog.colDate"),
  tags: t("catalog.colMarks"),
  year: t("filter.byYear"),
  all: t("filter.all"),
  emptyTitle: t("catalog.emptyTitle"),
  emptyHint: t("catalog.emptyHint"),
  cardView: t("catalog.cardView"),
  listView: t("catalog.listView"),
  clear: t("common.clear"),
  pages: t("catalog.pagination"),
  prevPage: t("catalog.prevPage"),
  nextPage: t("catalog.nextPage"),
  pageJump: t("catalog.pageJump"),
  pageTotal: (n) => t("catalog.pageTotal", { n }),
}));

const records = ref([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const [cupList] = await Promise.all([
      ensureMwCupList(),
      loadImageIndex().catch(() => null),
    ]);
    if (localeNeedsConversion(locale.value)) await prepareConversion(true);
    records.value = buildMwRecords(cupList, locale.value);
  } catch (error) {
    console.error("Failed to resolve MW Cup level list:", error);
    records.value = [];
  } finally {
    loading.value = false;
  }
}

// ── filters ──────────────────────────────────────────────────
const yearFilter = ref("");
const versionFilter = ref("");

function recordYear(record) {
  return String((record.raw && record.raw.tag && record.raw.tag[1]) || "");
}

function recordVersion(record) {
  return String(record.smwpVersion || record.versionLabel || "");
}

const yearOptions = computed(() => {
  const values = [...new Set(records.value.map(recordYear).filter(Boolean))];
  return values.sort((a, b) => Number(b) - Number(a));
});

const versionOptions = computed(() => {
  const map = new Map();
  for (const record of records.value) {
    const value = recordVersion(record);
    if (!value || map.has(value)) continue;
    map.set(value, record.smwpDisplayVersion || value);
  }
  return [...map.entries()].sort((a, b) => {
    // MW 4.4 / MW 4.0 first, then newest SMWP builds first.
    const rank = (value) => {
      if (value === "MW 4.4") return 1;
      if (value === "MW 4.0") return 0;
      return 2;
    };
    const ra = rank(a[0]);
    const rb = rank(b[0]);
    if (ra !== rb) return rb - ra;
    return b[0].localeCompare(a[0], undefined, { numeric: true });
  });
});

// ── search / sort / view ─────────────────────────────────────
const query = ref("");
const authorQuery = ref("");

// The opening order follows the global default sort (settings drawer); a field
// this list does not offer (version count, …) falls back to name sort.
const SORT_MAP = {
  name_asc: { field: "name", asc: true },
  name_desc: { field: "name", asc: false },
  author_asc: { field: "author", asc: true },
  author_desc: { field: "author", asc: false },
  date_asc: { field: "date", asc: true },
  date_desc: { field: "date", asc: false },
};
const DEFAULT_SORT = { field: "name", asc: true };

const sort = ref(SORT_MAP[getDefaultSort().value] || DEFAULT_SORT);
watch(getDefaultSort(), (value) => {
  sort.value = SORT_MAP[value] || DEFAULT_SORT;
});

const sorters = computed(() => [
  { field: "name", label: text.value.name, compare: (a, b) => String(a.name).localeCompare(String(b.name)) },
  { field: "author", label: text.value.author, compare: (a, b) => String(a.author).localeCompare(String(b.author)) },
  { field: "date", label: text.value.date, compare: (a, b) => (a.date ? a.date.getTime() : 0) - (b.date ? b.date.getTime() : 0) },
]);

// Cycle through the three sort fields; each click flips the direction.
function toggleSort(field) {
  if (sort.value.field !== field) {
    sort.value = { field, asc: true };
    return;
  }
  sort.value = { field, asc: !sort.value.asc };
}

const sorted = computed(() => {
  const field = sort.value.field;
  if (!field) return records.value;
  const sorter = sorters.value.find((item) => item.field === field);
  if (!sorter) return records.value;
  const direction = sort.value.asc ? 1 : -1;
  return [...records.value].sort((a, b) => direction * sorter.compare(a, b));
});

const filtered = computed(() => {
  const titleNeedle = query.value.trim();
  const authorNeedle = authorQuery.value.trim();
  const year = yearFilter.value;
  const version = versionFilter.value;
  const base = sorted.value.filter((record) => {
    if (year && recordYear(record) !== year) return false;
    if (version && recordVersion(record) !== version) return false;
    return true;
  });
  if (!titleNeedle && !authorNeedle) return base;
  return searchWithFuzzyFallback(base, (record, fuzzy) => {
    const matcher = fuzzy ? fuzzyMatch : normalizedIncludes;
    const matches = (fields, needle) => (fields || [])
      .some((value) => value != null && matcher(value, needle));
    if (titleNeedle && !matches(record.titleSearch, titleNeedle)) return false;
    if (authorNeedle && !matches(record.authorSearch, authorNeedle)) return false;
    return true;
  }).items;
});

const isFiltered = computed(() => !!(
  query.value.trim()
  || authorQuery.value.trim()
  || yearFilter.value
  || versionFilter.value
));

function clearSearch() {
  query.value = "";
  authorQuery.value = "";
  yearFilter.value = "";
  versionFilter.value = "";
}

// Global page size + `?page=` URL parameter, shared with the catalog pages.
const { page, pageCount, paged, setPage } = usePagination(filtered);

// Shared with the catalogs and with every other list on this page: the switch
// is one reactive value, so toggling one panel toggles the others too, and the
// choice is remembered for the next visit.
const view = computed(() => (getDisplayModeState().value === "card" ? "cards" : "list"));

function toggleView() {
  if (view.value === "cards") setDisplayModeLine();
  else setDisplayModeCard();
}

// ── pagination ───────────────────────────────────────────────
// Page buttons: first and last are always reachable, with a window around the
// current page and an ellipsis where the sequence skips.
const pageItems = computed(() => {
  const total = pageCount.value;
  const current = page.value;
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
  setPage(value);
  // The controls sit under the list, so a new page would otherwise open below
  // the fold with the previous page's last rows in view.
  if (typeof window !== "undefined") window.scrollTo({ top: 0 });
}

const pageJump = ref("");
watch(page, (value) => { pageJump.value = String(value); }, { immediate: true });

function onPageJumpInput(event) {
  const digits = String(event.target.value).replace(/\D/g, "").slice(0, 3);
  pageJump.value = digits;
  if (event.target.value !== digits) event.target.value = digits;
}

function submitPageJump() {
  const value = Math.round(Number(pageJump.value));
  if (!Number.isFinite(value) || !pageJump.value) {
    pageJump.value = String(page.value);
    return;
  }
  const clamped = Math.min(Math.max(1, value), pageCount.value || 1);
  pageJump.value = String(clamped);
  if (clamped !== page.value) goPage(clamped);
}

// ── detail drawer ────────────────────────────────────────────
const activeId = ref(null);
const activeRecord = computed(() => filtered.value.find((record) => record.id === activeId.value) || null);

function open(record) {
  activeId.value = record.id;
}

function close() {
  activeId.value = null;
}

// "View all their works" belongs to the MW catalog, which owns the level list;
// the drawer is closed as the page navigates there.
function searchAuthor(name) {
  if (!name) return;
  abandonBackGuard();
  navigateTo("mw-levels", { query: { author: name } });
  activeId.value = null;
}

function sortArrow(field) {
  if (sort.value.field !== field) return null;
  return sort.value.asc ? "▲" : "▼";
}

onMounted(load);
watch(locale, load);
</script>

<template>
  <div class="nx-doc-levels">
    <div class="nx-results-bar">
      <div class="nx-search">
        <span class="nx-search-icon"><NxIcon
          name="search"
          :size="14"
        /></span>
        <input
          v-model="query"
          type="search"
          :placeholder="text.search"
          :aria-label="text.search"
        >
        <button
          v-if="query"
          type="button"
          class="nx-search-clear"
          :aria-label="text.clear"
          @click="query = ''"
        >×</button>
      </div>

      <div class="nx-search">
        <span class="nx-search-icon"><NxIcon
          name="user"
          :size="14"
        /></span>
        <input
          v-model="authorQuery"
          type="search"
          :placeholder="text.searchAuthor"
          :aria-label="text.searchAuthor"
        >
        <button
          v-if="authorQuery"
          type="button"
          class="nx-search-clear"
          :aria-label="text.clear"
          @click="authorQuery = ''"
        >×</button>
      </div>

      <label class="nx-filter-field">
        <span>{{ text.year }}</span>
        <select
          v-model="yearFilter"
          class="nx-filter-select"
        >
          <option value="">{{ text.all }}</option>
          <option
            v-for="year in yearOptions"
            :key="year"
            :value="year"
          >{{ year }}</option>
        </select>
      </label>

      <label class="nx-filter-field">
        <span>{{ text.version }}</span>
        <select
          v-model="versionFilter"
          class="nx-filter-select"
        >
          <option value="">{{ text.all }}</option>
          <option
            v-for="[value, label] in versionOptions"
            :key="value"
            :value="value"
          >{{ label }}</option>
        </select>
      </label>

      <div class="nx-count-sort">
        <span
          class="nx-results-count"
          v-html="text.count(filtered.length, records.length)"
        />

        <div class="nx-sort-field">
          <button
            v-for="sorter in sorters"
            :key="sorter.field"
            type="button"
            class="nx-sort-btn"
            :class="{ on: sort.field === sorter.field }"
            @click="toggleSort(sorter.field)"
          >
            {{ sorter.label }}
            <span
              v-if="sortArrow(sorter.field)"
              style="font-size:8px;"
            >{{ sortArrow(sorter.field) }}</span>
          </button>
        </div>
      </div>

      <div class="nx-results-actions">
        <button
          type="button"
          class="nx-icon-btn"
          :aria-label="view === 'cards' ? text.listView : text.cardView"
          :data-nx-tip="view === 'cards' ? text.listView : text.cardView"
          @click="toggleView()"
        >
          <NxIcon
            :name="view === 'cards' ? 'list' : 'grid'"
            :size="14"
          />
        </button>
      </div>
    </div>

    <div
      v-if="loading"
      class="nx-doc-levels-note"
    >
      {{ t("entry.loading") }}
    </div>

    <div
      v-else-if="filtered.length === 0"
      class="nx-empty"
    >
      <div class="nx-empty-title">{{ text.emptyTitle }}</div>
      <p>{{ text.emptyHint }}</p>
      <button
        v-if="isFiltered"
        type="button"
        @click="clearSearch()"
      >{{ text.clear }}</button>
    </div>

    <div
      v-else-if="view === 'cards'"
      class="nx-cards"
    >
      <NxCard
        v-for="record in paged"
        :key="record.id"
        :record="record"
        :locale="locale"
        :active="record.id === activeId"
        :query="query"
        :author-query="authorQuery"
        @open="open"
      />
    </div>

    <div
      v-else
      class="nx-list"
    >
      <div class="nx-row nx-row-head is-mw">
        <button
          type="button"
          class="nx-th"
          :class="{ on: sort.field === 'name' }"
          @click="toggleSort('name')"
        >
          {{ text.name }}
          <span
            v-if="sortArrow('name')"
            class="nx-th-arrow"
          >{{ sortArrow("name") }}</span>
        </button>
        <button
          type="button"
          class="nx-th"
          :class="{ on: sort.field === 'author' }"
          @click="toggleSort('author')"
        >
          {{ text.author }}
          <span
            v-if="sortArrow('author')"
            class="nx-th-arrow"
          >{{ sortArrow("author") }}</span>
        </button>
        <span>{{ text.version }}</span>
        <button
          type="button"
          class="nx-th"
          :class="{ on: sort.field === 'date' }"
          @click="toggleSort('date')"
        >
          {{ text.date }}
          <span
            v-if="sortArrow('date')"
            class="nx-th-arrow"
          >{{ sortArrow("date") }}</span>
        </button>
        <span class="nx-row-tags-col">{{ text.tags }}</span>
        <span />
      </div>

      <NxRow
        v-for="record in paged"
        :key="record.id"
        class="is-mw"
        :record="record"
        :locale="locale"
        :active="record.id === activeId"
        :query="query"
        :author-query="authorQuery"
        @open="open"
      />
    </div>

    <nav
      v-if="pageCount > 1"
      class="nx-pages"
      :aria-label="text.pages"
    >
      <button
        type="button"
        class="nx-page-btn"
        :disabled="page === 1"
        :aria-label="text.prevPage"
        @click="goPage(page - 1)"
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
          :class="{ on: item === page }"
          :aria-current="item === page ? 'page' : undefined"
          @click="goPage(item)"
        >{{ item }}</button>
      </template>

      <button
        type="button"
        class="nx-page-btn"
        :disabled="page === pageCount"
        :aria-label="text.nextPage"
        @click="goPage(page + 1)"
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
        <span>{{ text.pageTotal(pageCount) }}</span>
      </label>
    </nav>

    <NxDetail
      :record="activeRecord"
      :locale="locale"
      @close="close"
      @search-author="searchAuthor"
    />
  </div>
</template>

<style scoped>
.nx-doc-levels {
  margin: 14px 0 4px;
  border: 1px solid var(--nx-line);
  border-radius: var(--nx-r-lg);
  background: var(--nx-canvas);
  overflow: hidden;
  text-align: left;
}

/* The catalog's bars are pinned to the page scroller; inside a write-up the
   panel scrolls with the article instead. */
.nx-doc-levels :deep(.nx-results-bar) {
  position: static;
  background: var(--nx-pane);
  padding: 5px 12px;
}

/* Keep each search field readable: below this width it wraps to its own line
   instead of squeezing into an unusable input. */
.nx-doc-levels :deep(.nx-search) {
  flex: 2 1 120px;
  min-width: 120px;
}

/* Phone layout: two search fields on one row, everything else on the next. */
@media (max-width: 640px) {
  .nx-doc-levels :deep(.nx-results-bar) {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 8px;
    padding: 8px 8px;
  }

  .nx-doc-levels :deep(.nx-search) {
    flex: 1 1 calc(50% - 4px);
    min-width: 120px;
  }

  .nx-doc-levels :deep(.nx-count-sort),
  .nx-doc-levels :deep(.nx-results-actions) {
    flex: none;
  }

  .nx-doc-levels :deep(.nx-results-actions) {
    margin-left: auto;
  }
}

.nx-doc-levels :deep(.nx-row-head) {
  position: static;
}

.nx-doc-levels :deep(.nx-cards) {
  padding: 12px;
}

.nx-doc-levels :deep(.nx-list > .nx-row:last-child) {
  border-bottom: 0;
}

.nx-doc-levels :deep(.nx-empty) {
  padding: 28px 14px;
}

.nx-filter-field {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--nx-muted);
  font-size: 11px;
  white-space: nowrap;
}

.nx-filter-select {
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--nx-line);
  border-radius: var(--nx-r);
  background: var(--nx-fill);
  color: var(--nx-ink);
  font-size: 12px;
}

.nx-doc-levels :deep(.nx-pages) {
  position: static;
  border-top: 1px solid var(--nx-line);
  background: var(--nx-pane);
  /* The catalog's 36px bottom gap exists because the card grid above already
     pads its own bottom; inside this panel the border is the visual end, so
     keep the inset tight instead of leaving a dead band. */
  padding: 12px;
}

.nx-doc-levels-note {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 10px 12px;
  color: var(--nx-faint);
  font-size: 12px;
}
</style>
