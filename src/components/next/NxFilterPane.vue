<script setup>
// Secondary filter sidebar.
//
// Filters are *always visible* next to the results instead of living in
// dropdowns: on a catalog you narrow and re-narrow constantly, so each click
// should cost one action, not two.
//
// Facets are multi-select (values inside one facet are OR-ed) because narrowing
// a large catalog is rarely a single choice. Tags stay tri-state because
// "has any of" / "has all of" / "excludes" are genuinely different questions.
import { computed, ref } from "vue";
import NxIcon from "./NxIcon.vue";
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
  // Interface locale (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  },
  // Phone-only: the pane is a right-hand drawer and this says whether it is
  // slid in. Applied on the pane's own root because a class passed from the
  // parent is merged onto that element, which already carries `nx-pane`.
  open: {
    type: Boolean,
    default: false
  },
  showTags: {
    type: Boolean,
    default: true
  },
  // Pages without a meaningful release date (Softendo ships year ranges) hide
  // the whole date section.
  showDate: {
    type: Boolean,
    default: true
  }
});

const { t } = useI18n(() => props.locale);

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
  anyYear: t("filter.anyYear"),
  title: t("filter.title"),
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

const tagList = computed(() => catalog.value.tagList.value);
const tagState = (tag) => catalog.value.tagStates.value[tag] || null;

const isRangeMode = computed(() => catalog.value.dateMode.value === "range");

const quickRanges = computed(() => [
  { label: t("filter.last30"), from: isoDaysAgo(30), to: isoDaysAgo(0) },
  { label: t("filter.last90"), from: isoDaysAgo(90), to: isoDaysAgo(0) },
  { label: t("filter.last6Months"), from: isoMonthsAgo(6), to: isoDaysAgo(0) },
  { label: t("filter.last1Year"), from: isoMonthsAgo(12), to: isoDaysAgo(0) },
  { label: t("filter.last2Years"), from: isoMonthsAgo(24), to: isoDaysAgo(0) },
]);

function isoDate(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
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
  return (catalog.value.facetValues.value[key] || []).includes(value);
}

function facetCount(key) {
  return (catalog.value.facetValues.value[key] || []).length;
}

// Single-choice facets replace the selection instead of toggling it.
function selectSingle(facet, value) {
  const on = isFacetOn(facet.key, value);
  catalog.value.setFacet(facet.key, on ? "" : value);
}
</script>

<template>
  <aside
    class="nx-pane"
    :class="{ 'is-open': open }"
    :aria-label="text.title"
  >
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
        <div
          v-if="facet.as === 'chips'"
          class="nx-chips"
        >
          <button
            v-for="option in facet.options"
            :key="option.value"
            type="button"
            class="nx-chip"
            :class="{ 'on-or': isFacetOn(facet.key, option.value) }"
            :aria-pressed="isFacetOn(facet.key, option.value)"
            @click="catalog.toggleFacet(facet.key, option.value)"
          >
            {{ option.label }}
            <span
              v-if="option.count != null"
              class="nx-chip-n"
            >{{ option.count }}</span>
          </button>
        </div>

        <div
          v-else
          class="nx-checks"
        >
          <button
            v-if="!facet.single"
            type="button"
            class="nx-check"
            :class="{ on: !facetCount(facet.key) }"
            @click="catalog.clearFacet(facet.key)"
          >
            <span class="nx-check-box">
              <NxIcon
                v-if="!facetCount(facet.key)"
                name="check"
                :size="10"
              />
            </span>
            <span>{{ text.all }}</span>
            <span class="nx-check-count">{{ catalog.total.value }}</span>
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
            >{{ option.count }}</span>
          </button>
        </div>
      </div>
    </section>

    <!-- release date: year(s) OR exact range, mutually exclusive -->
    <section
      v-if="showDate"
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
          <span>{{ text.date }}</span>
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
        <div class="nx-seg">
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
        >
          <button
            v-for="year in catalog.yearOptions.value"
            :key="year"
            type="button"
            class="nx-chip"
            :class="{ 'on-or': (catalog.filterYears.value || []).includes(year) }"
            :aria-pressed="(catalog.filterYears.value || []).includes(year)"
            @click="catalog.toggleYear(year)"
          >
            {{ year }}
            <span class="nx-chip-n">{{ catalog.yearCounts.value.get(year) || 0 }}</span>
          </button>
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
          <span>{{ text.tags }}<span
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
        <p class="nx-chip-hint">
          {{ text.tagHint }}
        </p>
        <div class="nx-chips">
          <button
            v-for="item in tagList"
            :key="item.tag"
            type="button"
            class="nx-chip"
            :class="tagState(item.tag) ? `on-${tagState(item.tag)}` : ''"
            :aria-pressed="!!tagState(item.tag)"
            :data-tag="item.tag"
            @click="catalog.cycleTag(item.tag)"
          >
            <span
              v-if="tagState(item.tag) === 'and'"
              class="nx-chip-mark"
            >+</span>
            <span
              v-else-if="tagState(item.tag) === 'not'"
              class="nx-chip-mark"
            >−</span>
            {{ item.label }}
            <span class="nx-chip-n">{{ item.count }}</span>
          </button>
        </div>
      </div>
    </section>

    <!-- page-specific extras (e.g. "list every version separately") -->
    <slot name="extras" />
  </aside>
</template>
