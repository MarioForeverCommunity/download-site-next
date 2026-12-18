<script setup>
import { computed, onMounted, shallowRef } from "vue";
import NxEntryPreview from "./NxEntryPreview.vue";
import { getLocale, useI18n } from "../../i18n/index.js";
import { shellConfig } from "../../util/next/shellStore.js";
import { assetTypeLabel } from "../../util/next/records.js";
import { getUseDirectLink } from "../../util/GlobalSettingsUtil.js";
import { toResourceDirectUrl } from "../../util/GameUtil.js";
import { smwpEditor, loadSmwpCatalog } from "../../util/SmwpEntry.js";
import { getSmwpDataPackageUrl } from "../../util/SmwpCatalog.js";

const props = defineProps({ images: { type: Array, required: true } });
const locale = computed(() => shellConfig.locale || getLocale());
const { t } = useI18n(() => locale.value);
const useDirect = getUseDirectLink();
const catalog = shallowRef(null);
onMounted(async () => { catalog.value = await loadSmwpCatalog(); });

function fileHubDownload(url, file) {
  return {
    kind: "filehub",
    label: t("download.filehub"),
    file,
    url: useDirect.value ? toResourceDirectUrl(url) : url,
    primary: true,
  };
}

const record = computed(() => {
  const stable = catalog.value?.stable;
  const versions = (catalog.value?.releasesByDate || []).map(release => {
    const dataUrl = getSmwpDataPackageUrl(release.version);
    return {
      verKey: release.version,
      label: release.version,
      displayLabel: release.version,
      date: release.date ? new Date(`${release.date}T00:00:00`) : null,
      lts: release.lts,
      downloads: [fileHubDownload(release.url, release.file)],
      dataDownloads: dataUrl ? [fileHubDownload(dataUrl, dataUrl.split("/").pop())] : [],
    };
  });
  return {
    id: "smwp",
    kind: "asset",
    name: smwpEditor.name,
    author: smwpEditor.author,
    tags: [],
    assetType: smwpEditor.type,
    assetTypeLabel: assetTypeLabel(smwpEditor.type, locale.value),
    versionLabel: stable?.version,
    detailVersionKey: stable?.version,
    buttonDownloads: versions.find(version => version.verKey === stable?.version)?.downloads || [],
    versions,
    links: { home: smwpEditor.source_url, repo: smwpEditor.repo },
    image: props.images[0] || null,
    images: props.images,
  };
});
</script>

<template>
  <NxEntryPreview :record="record" :locale="locale" embedded-only />
</template>
