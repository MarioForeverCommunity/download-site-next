<script setup>
import { computed } from "vue";
import NxIcon from "./NxIcon.vue";
import { pickDownloadLink, pickListLink } from "../../util/GlobalSettingsUtil.js";
import { sourceServiceName } from "../../util/next/records.js";
import { getSourceIcon } from "../../config.js";
import { prefersAltLinks, useI18n } from "../../i18n/index.js";

const props = defineProps({
  record: {
    type: Object,
    required: true
  },
  locale: {
    type: String,
    required: true
  }
});

const emit = defineEmits(["open"]);

const { t } = useI18n(() => props.locale);

const altLinksFirst = computed(() => prefersAltLinks(props.locale));

const primaryDownload = computed(() => {
  const downloads = props.record.downloads || [];
  return pickDownloadLink(downloads);
});

// One link is one click. When the entry is really several resource-site files
// (split archives) or also ships a data package, the action opens the detail
// drawer instead, where every file can be picked — sending the visitor to an
// arbitrary "first" file hid the rest of the download.
const downloadChoice = computed(() => props.record.downloadChoice === true && !!primaryDownload.value);

// Prefer a usable release post, with the reader's language breaking ties.
const sourceLink = computed(() => {
  const links = props.record.links;
  if (!links) return null;
  // MW 杯关卡不提供发布页按钮；发布来源筛选仍读取记录的 source 数据。
  if (props.record.kind === "mwcup") return null;
  const primary = { url: links.source, invalid: links.sourceInvalid };
  const alt = { url: links.sourceAlt, invalid: links.sourceAltInvalid };
  return pickListLink(altLinksFirst.value ? [alt, primary] : [primary, alt]);
});

const sourceIconName = computed(() => getSourceIcon(sourceLink.value?.url) || "link");
const downloadActionLabel = computed(() => actionLabel(t("common.download"), primaryDownload.value));
const sourceActionLabel = computed(() => {
  const link = sourceLink.value;
  if (!link) return "";
  const service = sourceServiceName(link.url, props.locale);
  const detail = [service, link.invalid ? t("detail.sourceInvalid") : null].filter(Boolean).join(", ");
  const label = t("detail.source");
  return detail ? `${label} (${detail})` : label;
});

function actionLabel(label, link) {
  return link?.invalid ? `${label} (${t("detail.sourceInvalid")})` : label;
}

function openLinks(event) {
  event.stopPropagation();
}
</script>

<template>
  <div @keydown.stop>
    <button
      v-if="primaryDownload && downloadChoice"
      type="button"
      :data-nx-tip="downloadActionLabel"
      :aria-label="downloadActionLabel"
      @click.stop="emit('open')"
    >
      <NxIcon name="download" :size="14" />
    </button>
    <a
      v-else-if="primaryDownload"
      :href="primaryDownload.url"
      target="_blank"
      rel="noopener"
      :data-nx-tip="downloadActionLabel"
      :aria-label="downloadActionLabel"
      @click="openLinks"
    >
      <NxIcon name="download" :size="14" />
    </a>
    <a
      v-if="sourceLink"
      :href="sourceLink.url"
      target="_blank"
      rel="noopener"
      :data-nx-tip="sourceActionLabel"
      :aria-label="sourceActionLabel"
      @click="openLinks"
    >
      <NxIcon :name="sourceIconName" :size="14" />
    </a>
    <a
      v-if="record.links && record.links.repo"
      :href="record.links.repo"
      target="_blank"
      rel="noopener"
      :data-nx-tip="t('detail.repo')"
      :aria-label="t('detail.repo')"
      @click="openLinks"
    >
      <NxIcon name="github" :size="14" />
    </a>
    <a
      v-if="record.links && record.links.wiki"
      :href="record.links.wiki"
      target="_blank"
      rel="noopener"
      :data-nx-tip="t('detail.wiki')"
      :aria-label="t('detail.wiki')"
      @click="openLinks"
    >
      <NxIcon name="wiki" :size="14" />
    </a>
    <a
      v-if="record.links && record.links.home"
      :href="record.links.home"
      target="_blank"
      rel="noopener"
      :data-nx-tip="t('detail.homepage')"
      :aria-label="t('detail.homepage')"
      @click="openLinks"
    >
      <NxIcon name="home" :size="14" />
    </a>
  </div>
</template>
