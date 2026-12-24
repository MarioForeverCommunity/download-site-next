<script setup>
// Shared searchable, sortable list used inside documentation pages. Catalog
// wrappers provide the selected records and optional filters; this component
// owns presentation, search, sorting, pagination and the in-place detail drawer.
import { computed, ref, watch } from "vue";
import NxRow from "./NxRow.vue";
import NxCard from "./NxCard.vue";
import NxDetail from "./NxDetail.vue";
import NxIcon from "./NxIcon.vue";
import NxPagination from "./NxPagination.vue";
import { useI18n } from "../../i18n/index.js";
import { searchWithFuzzyFallback, fuzzyMatch, normalizedIncludes } from "../../util/SearchUtil.js";
import { getDefaultSort, getDisplayModeState, getNextPageSize, setDisplayModeCard, setDisplayModeLine } from "../../util/GlobalSettingsUtil.js";
import { getLabSingleColumnCards } from "../../util/Lab.js";
import { useMediaQuery } from "../../util/useMediaQuery.js";
import { usePagination } from "../../util/usePagination.js";
import { navigateTo } from "../../util/next/router.js";
import { abandonBackGuard } from "../../util/backGuard.js";

const props = defineProps({
  records: {
    type: Array,
    default: () => []
  },
  totalCount: {
    type: Number,
    default: null
  },
  loading: {
    type: Boolean,
    default: false
  },
  missing: {
    type: Array,
    default: () => []
  },
  locale: {
    type: String,
    required: true
  },
  hideNewBadge: {
    type: Boolean,
    default: false
  },
  paginate: {
    type: Boolean,
    default: false
  },
  externalFilterActive: {
    type: Boolean,
    default: false
  }
});

const labSingleColumnCards = getLabSingleColumnCards();
const compactListLayout = useMediaQuery("(max-width: 1024px)");

const emit = defineEmits(["clear-external-filters"]);

const { t } = useI18n(() => props.locale);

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
  pages: t("catalog.pagination"),
  prevPage: t("catalog.prevPage"),
  nextPage: t("catalog.nextPage"),
  pageJump: t("catalog.pageJump"),
  pageTotal: (n) => t("catalog.pageTotal", { n }),
}));

const query = ref("");
const authorQuery = ref("");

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

function toggleSort(field) {
  if (sort.value.field !== field) {
    sort.value = { field, asc: true };
    return;
  }
  sort.value = { field, asc: !sort.value.asc };
}

const sorted = computed(() => {
  const field = sort.value.field;
  if (!field) return props.records;
  const sorter = sorters.value.find((item) => item.field === field);
  if (!sorter) return props.records;
  const direction = sort.value.asc ? 1 : -1;
  return [...props.records].sort((a, b) => direction * sorter.compare(a, b));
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

const isFiltered = computed(() => !!(
  query.value.trim()
  || authorQuery.value.trim()
  || props.externalFilterActive
));

function clearSearch() {
  query.value = "";
  authorQuery.value = "";
  if (props.externalFilterActive) emit("clear-external-filters");
}

const { page, pageCount, paged, setPage } = usePagination(filtered, { syncUrl: props.paginate, pageSize: getNextPageSize() });
const displayed = computed(() => (props.paginate ? paged.value : filtered.value));

function goPage(value) {
  if (!Number.isFinite(value)) return;
  setPage(value);
  if (typeof window !== "undefined") window.scrollTo({ top: 0 });
}

const view = computed(() => (getDisplayModeState().value === "card" ? "cards" : "list"));

function toggleView() {
  if (view.value === "cards") setDisplayModeLine();
  else setDisplayModeCard();
}

const activeId = ref(null);
const activeRecord = computed(() => {
  const source = props.paginate ? filtered.value : props.records;
  return source.find((record) => record.id === activeId.value) || null;
});

function open(record) {
  activeId.value = record.id;
}

function close() {
  activeId.value = null;
}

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

const countTotal = computed(() => props.totalCount ?? props.records.length);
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

      <slot name="filters" />

      <div class="nx-count-sort">
        <span
          class="nx-results-count"
          v-html="text.count(filtered.length, countTotal)"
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
      v-else-if="view === 'cards' || (labSingleColumnCards && compactListLayout)"
      class="nx-cards"
      :class="{ 'nx-cards-row-view': view !== 'cards' }"
    >
      <NxCard
        v-for="record in displayed"
        :key="record.id"
        :hide-new-badge="hideNewBadge"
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
        v-for="record in displayed"
        :key="record.id"
        class="is-mw"
        :hide-new-badge="hideNewBadge"
        :record="record"
        :locale="locale"
        :active="record.id === activeId"
        :query="query"
        :author-query="authorQuery"
        @open="open"
      />
    </div>

    <NxPagination
      v-if="paginate && pageCount > 1"
      :page="page"
      :page-count="pageCount"
      :labels="text"
      @change="goPage"
    />

    <p
      v-if="missing.length"
      class="nx-doc-levels-note"
    >
      {{ text.notFound }}: {{ missing.join("、") }}
    </p>

    <NxDetail
      :hide-new-badge="hideNewBadge"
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

.nx-doc-levels :deep(.nx-results-bar) {
  position: static;
  background: var(--nx-pane);
  padding: 5px 12px;
}

.nx-doc-levels :deep(.nx-search) {
  flex: 2 1 120px;
  min-width: 120px;
}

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

.nx-doc-levels :deep(.nx-pages) {
  position: static;
  border-top: 1px solid var(--nx-line);
  background: var(--nx-pane);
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
