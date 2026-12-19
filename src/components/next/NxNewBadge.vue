<script setup>
import { computed } from "vue";
import { useI18n } from "../../i18n/index.js";

const props = defineProps({
  date: { type: Date, default: null },
  locale: { type: String, required: true },
});

const { t } = useI18n(() => props.locale);
const dayMs = 24 * 60 * 60 * 1000;
const isNew = computed(() => {
  if (!props.date) return false;
  const age = Math.floor(Date.now() / dayMs) - Math.floor(props.date.getTime() / dayMs);
  return age >= 0 && age < 30;
});
</script>

<template>
  <template v-if="isNew">
    {{ " " }}<span
      class="nx-new-badge"
      :data-nx-tip="t('badge.newReleaseHint')"
    >{{ t("badge.newRelease") }}</span>
  </template>
</template>

<style scoped>
.nx-new-badge {
  display: inline-block;
  vertical-align: middle;
  padding: 1px 5px;
  border: 1px solid var(--nx-accent-border);
  border-radius: 4px;
  background: var(--nx-accent-soft);
  color: var(--nx-ink);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}
</style>
