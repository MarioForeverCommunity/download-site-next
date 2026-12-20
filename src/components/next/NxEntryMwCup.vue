<script setup>
// Embedded Mario Worker Cup level list for documentation pages. Cup-specific
// year and version filters live here; the shared embedded list owns search,
// sorting, pagination, view switching and the in-place detail drawer.
import { computed, onMounted, ref, watch } from "vue";
import NxEmbeddedLevelList from "./NxEmbeddedLevelList.vue";
import { getLocale, localeNeedsConversion, useI18n } from "../../i18n/index.js";
import { prepareConversion } from "../../i18n/convert.js";
import { shellConfig } from "../../util/next/shellStore.js";
import { ensureMwCupList } from "../../util/useMwCupList.js";
import { buildMwRecords } from "../../util/next/records.js";
import { loadImageIndex } from "../../util/ImageUtil.js";

const locale = computed(() => shellConfig.locale || getLocale());
const { t } = useI18n(() => locale.value);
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

const visibleRecords = computed(() => records.value.filter((record) => (
  (!yearFilter.value || recordYear(record) === yearFilter.value)
  && (!versionFilter.value || recordVersion(record) === versionFilter.value)
)));

const extraFiltersActive = computed(() => !!(yearFilter.value || versionFilter.value));
const filterText = computed(() => ({
  year: t("filter.byYear"),
  version: t("facet.smwp"),
  all: t("filter.all"),
}));

function clearExternalFilters() {
  yearFilter.value = "";
  versionFilter.value = "";
}

onMounted(load);
watch(locale, load);
</script>

<template>
  <NxEmbeddedLevelList
    :records="visibleRecords"
    :total-count="records.length"
    :loading="loading"
    :locale="locale"
    :paginate="true"
    :external-filter-active="extraFiltersActive"
    @clear-external-filters="clearExternalFilters"
  >
    <template #filters>
      <label class="nx-filter-field">
        <span>{{ filterText.year }}</span>
        <select
          v-model="yearFilter"
          class="nx-filter-select"
        >
          <option value="">{{ filterText.all }}</option>
          <option
            v-for="year in yearOptions"
            :key="year"
            :value="year"
          >{{ year }}</option>
        </select>
      </label>

      <label class="nx-filter-field">
        <span>{{ filterText.version }}</span>
        <select
          v-model="versionFilter"
          class="nx-filter-select"
        >
          <option value="">{{ filterText.all }}</option>
          <option
            v-for="[value, label] in versionOptions"
            :key="value"
            :value="value"
          >{{ label }}</option>
        </select>
      </label>
    </template>
  </NxEmbeddedLevelList>
</template>

<style scoped>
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
</style>
