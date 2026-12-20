<script setup>
import { computed } from "vue";
import { useI18n } from "../../i18n/index.js";

const props = defineProps({
  date: { type: Date, default: null },
  // 作品的最新更新日期（MF 作品用于判断“最近更新”标记）。
  updatedDate: { type: Date, default: null },
  kind: { type: String, default: "" },
  locale: { type: String, required: true },
});

const { t } = useI18n(() => props.locale);
const dayMs = 24 * 60 * 60 * 1000;
function isRecent(date) {
  if (!date) return false;
  const age = Math.floor(Date.now() / dayMs) - Math.floor(date.getTime() / dayMs);
  return age >= 0 && age < 30;
}
const isNew = computed(() => isRecent(props.date));
const isUpdated = computed(() => props.kind === "mf"
  && isRecent(props.updatedDate));
</script>

<template>
  <template v-if="isNew">
    {{ " " }}<span
      class="nx-new-badge"
      :data-nx-tip="t('badge.newReleaseHint')"
      :data-nx-tip-tap="true"
      :data-nx-tip-label="t('badge.newRelease')"
      data-nx-tip-tone="new"
    >{{ t("badge.newRelease") }}</span>
  </template>
  <template v-if="isUpdated">
    {{ " " }}<span
      class="nx-updated-badge"
      :data-nx-tip="t('badge.updatedHint')"
      :data-nx-tip-tap="true"
      :data-nx-tip-label="t('badge.updated')"
      data-nx-tip-tone="updated"
    >{{ t("badge.updated") }}</span>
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
  color: var(--nx-accent-hover);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}

.nx-updated-badge {
  display: inline-block;
  vertical-align: middle;
  padding: 1px 5px;
  border: 1px solid #e8a877;
  border-radius: 4px;
  background: #fff0e2;
  color: #c2410c;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}

body.dark .nx-updated-badge {
  border-color: #8a4b26;
  background: #2d1a10;
  color: #ff9a5c;
}
</style>
