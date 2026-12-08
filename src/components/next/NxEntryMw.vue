<script setup>
// Embedded Mario Worker level list for the documentation pages.
//
// The document names the works it wants (a fixed list, in the order written);
// this component turns them into the same records the MW catalog uses and shows
// them as a small catalog of its own: search, sorting and the list/card switch,
// no filters. Opening a work shows the detail drawer in place, so the reader
// never leaves the write-up.
import { ref, computed, onMounted, watch } from "vue";
import NxRow from "./NxRow.vue";
import NxCard from "./NxCard.vue";
import NxDetail from "./NxDetail.vue";
import NxIcon from "./NxIcon.vue";
import { getLocale, localeNeedsConversion, useI18n } from "../../i18n/index.js";
import { prepareConversion } from "../../i18n/convert.js";
import { shellConfig } from "../../util/next/shellStore.js";
import { ensureMwList, findMwByName } from "../../util/useMwList.js";
import { buildMwRecords } from "../../util/next/records.js";
import { loadImageIndex, getGameImageSync, getShowcaseImagesSync } from "../../util/ImageUtil.js";
import { searchWithFuzzyFallback, fuzzyMatch, normalizedIncludes } from "../../util/SearchUtil.js";
import { getDefaultSort, getDisplayModeState, setDisplayModeCard, setDisplayModeLine } from "../../util/Language.js";
import { navigateTo } from "../../util/next/router.js";
import { abandonBackGuard } from "../../util/backGuard.js";

const props = defineProps({
  // Works to show, in display order. A plain name resolves like the legacy
  // `<MwLevelsEntry>` did; `{ name, author }` picks one of several works that
  // share a name (the YAML keeps two different "Old World" levels).
  names: {
    type: Array,
    default: () => []
  }
});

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
  emptyTitle: t("catalog.emptyTitle"),
  emptyHint: t("catalog.emptyHint"),
  cardView: t("catalog.cardView"),
  listView: t("catalog.listView"),
  notFound: t("entry.notFoundMw"),
  clear: t("common.clear"),
}));

const records = ref([]);
const missing = ref([]);
const loading = ref(true);

function authorNames(entry) {
  const list = [];
  for (const value of [entry.author, entry.author_alt]) {
    if (Array.isArray(value)) list.push(...value.filter(Boolean));
    else if (value) list.push(value);
  }
  return list;
}

// One name can match several records (an alias, or a title two authors used).
// Prefer the one with artwork, then the newest — the same rule the legacy card
// used, so the list shows the work a reader expects.
function pickCandidate(candidates, author) {
  let list = candidates;
  if (author) {
    const needle = String(author).trim().toLowerCase();
    const matched = list.filter((entry) => authorNames(entry)
      .some((name) => String(name).trim().toLowerCase() === needle));
    if (matched.length) list = matched;
  }
  if (list.length <= 1) return list[0] || null;

  const scored = list.map((entry) => {
    const title = getGameImageSync(entry, "mw-levels");
    const showcases = getShowcaseImagesSync(entry, "mw-levels");
    const imageCount = (title ? 1 : 0) + (showcases ? showcases.length : 0);
    return { entry, imageCount, time: entry.date instanceof Date ? entry.date.getTime() : -1 };
  });
  scored.sort((a, b) => (b.imageCount - a.imageCount) || (b.time - a.time));
  return scored[0].entry;
}

async function load() {
  loading.value = true;
  try {
    await ensureMwList();
    await loadImageIndex().catch(() => null);
    if (localeNeedsConversion(locale.value)) await prepareConversion(true);

    const next = [];
    const missingNames = [];
    for (const item of props.names || []) {
      const name = typeof item === "string" ? item : item && item.name;
      const author = typeof item === "string" ? null : item && item.author;
      if (!name) continue;
      const chosen = pickCandidate(findMwByName(name), author);
      if (!chosen) {
        missingNames.push(name);
        continue;
      }
      const record = buildMwRecords([chosen], locale.value)[0];
      if (record) next.push(record);
      else missingNames.push(name);
    }
    records.value = next;
    missing.value = missingNames;
  } catch (error) {
    console.error("Failed to resolve MW level list:", error);
    records.value = [];
    missing.value = [];
  } finally {
    loading.value = false;
  }
}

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
  if (!titleNeedle && !authorNeedle) return sorted.value;
  return searchWithFuzzyFallback(sorted.value, (record, fuzzy) => {
    const matcher = fuzzy ? fuzzyMatch : normalizedIncludes;
    const matches = (fields, needle) => (fields || [])
      .some((value) => value != null && matcher(value, needle));
    if (titleNeedle && !matches(record.titleSearch, titleNeedle)) return false;
    if (authorNeedle && !matches(record.authorSearch, authorNeedle)) return false;
    return true;
  }).items;
});

const isFiltered = computed(() => !!(query.value.trim() || authorQuery.value.trim()));

function clearSearch() {
  query.value = "";
  authorQuery.value = "";
}

// Shared with the catalogs and with every other list on this page: the switch
// is one reactive value, so toggling one panel toggles the others too, and the
// choice is remembered for the next visit.
const view = computed(() => (getDisplayModeState().value === "card" ? "cards" : "list"));

function toggleView() {
  if (view.value === "cards") setDisplayModeLine();
  else setDisplayModeCard();
}

// ── detail drawer ────────────────────────────────────────────
const activeId = ref(null);
const activeRecord = computed(() => records.value.find((record) => record.id === activeId.value) || null);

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
watch(() => props.names, load, { deep: true });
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
          :title="view === 'cards' ? text.listView : text.cardView"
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
        v-for="record in filtered"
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
        v-for="record in filtered"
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

    <p
      v-if="missing.length"
      class="nx-doc-levels-note"
    >
      {{ text.notFound }}: {{ missing.join("、") }}
    </p>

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
