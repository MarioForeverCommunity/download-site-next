<script setup>
// Embedded Mario Worker level list for documentation pages. Names stay in the
// order written; the shared list component owns search, sorting, view switching
// and the in-place detail drawer.
import { computed, onMounted, ref, watch } from "vue";
import NxEmbeddedLevelList from "./NxEmbeddedLevelList.vue";
import { getLocale, localeNeedsConversion } from "../../i18n/index.js";
import { prepareConversion } from "../../i18n/convert.js";
import { shellConfig } from "../../util/next/shellStore.js";
import { ensureMwList, resolveMwLevel } from "../../util/useMwList.js";
import { buildMwRecords } from "../../util/next/records.js";
import { loadImageIndex } from "../../util/ImageUtil.js";

const props = defineProps({
  names: {
    type: Array,
    default: () => []
  }
});

const locale = computed(() => shellConfig.locale || getLocale());
const records = ref([]);
const missing = ref([]);
const loading = ref(true);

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
      const chosen = resolveMwLevel(name, author);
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

onMounted(load);
watch(locale, load);
watch(() => props.names, load, { deep: true });
</script>

<template>
  <NxEmbeddedLevelList
    :records="records"
    :missing="missing"
    :loading="loading"
    :locale="locale"
    hide-new-badge
  />
</template>
