<script setup>
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import AssetCard from "./AssetCard.vue";
import NxGallery from "./next/NxGallery.vue";
import FullscreenModal from "./FullscreenModal.vue";
import { getUseDirectLink, getShowFileSize } from "../util/GlobalSettingsUtil.js";
import { toResourceDirectUrl } from "../util/GameUtil.js";
import { smwpEditor, loadSmwpCatalog } from "../util/SmwpEntry.js";
import { getSmwpDataPackageUrl } from "../util/SmwpCatalog.js";
import { useBackGuard } from "../util/useBackGuard.js";
import { disableScroll, enableScroll } from "../util/ScrollLock.js";
import { batchFetchFileSizes } from "../util/OpenListApi.js";
import { useLegacyDetailLink } from "../util/LegacyDetailLink.js";

const props = defineProps({
  images: { type: Array, required: true },
  lan: { type: String, required: true },
});
const detailOpen = ref(false);
const downloadOpen = ref(false);
const closeDownload = () => { downloadOpen.value = false; };
const fileSizes = shallowRef({});
const loadingSizes = ref(false);
const showFileSize = getShowFileSize();
useBackGuard(() => downloadOpen.value, closeDownload);
watch([downloadOpen, showFileSize], async ([open, enabled], _previous, onCleanup) => {
  if (!open) return;
  disableScroll();
  let closed = false;
  onCleanup(() => {
    closed = true;
    enableScroll();
  });
  fileSizes.value = {};
  if (!enabled) {
    loadingSizes.value = false;
    return;
  }
  loadingSizes.value = true;
  try {
    await batchFetchFileSizes(downloads.value.map(item => item.rawUrl), (url, size) => {
      if (closed) return;
      fileSizes.value = { ...fileSizes.value, [url]: size };
    });
  } finally {
    if (!closed) loadingSizes.value = false;
  }
});
const useDirect = getUseDirectLink();
const catalog = shallowRef(null);
onMounted(async () => { catalog.value = await loadSmwpCatalog(); });
const stable = computed(() => catalog.value?.stable);
const detailDataPackages = computed(() => [
  {
    url: getSmwpDataPackageUrl("v1.5.0"),
    name: props.lan === "zh" ? "数据包（v1.5 及更高版本）" : "Data package (v1.5 and later)",
  },
  {
    url: getSmwpDataPackageUrl("v1.4.0"),
    name: props.lan === "zh" ? "数据包（v1.4）" : "Data package (v1.4)",
  },
]);
const downloads = computed(() => [
  { rawUrl: stable.value?.url, sizeLabel: props.lan === "en" ? "File size" : "文件大小", loadingLabel: props.lan === "en" ? "Fetching file size..." : "获取文件大小中..." },
  { rawUrl: getSmwpDataPackageUrl(stable.value?.version), title: props.lan === "en" ? "Download data package" : "下载数据包", sizeLabel: props.lan === "en" ? "Data package size" : "数据包大小", loadingLabel: props.lan === "en" ? "Fetching data package size..." : "获取数据包大小中..." },
].filter(item => item.rawUrl).map(item => ({
  ...item,
  url: useDirect.value ? toResourceDirectUrl(item.rawUrl) : item.rawUrl,
})));
const asset = computed(() => ({
  ...smwpEditor,
  currentVer: { ver: stable.value?.version, file_url: stable.value?.url, date: stable.value?.date },
  ver: (catalog.value?.releasesByDate || []).map(release => ({
    [release.version]: { file_url: release.url },
  })),
}));
useLegacyDetailLink(() => catalog.value ? [asset.value] : [], "assets", () => props.lan, () => { detailOpen.value = true; });
</script>

<template>
  <div class="entry-card">
    <AssetCard
      :asset="asset"
      :lan="lan"
      @select-download="downloadOpen = true"
      @open-modal="detailOpen = true"
    >
      <template v-if="props.images.length" #image>
        <NxGallery
          :images="props.images"
          :alt="asset.name"
          :max-height="400"
          :autoplay="3000"
          :legacy-pagination="false"
        />
      </template>
    </AssetCard>
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="downloadOpen" class="modal-bg" @click.self="closeDownload">
          <div
            class="modal-content"
            role="dialog"
            aria-modal="true"
            :aria-label="asset.name"
          >
            <div>{{ lan === 'en' ? 'Download' : '下载' }} {{ asset.name }} {{ stable?.version }}</div>
            <template v-for="item in downloads" :key="item.rawUrl">
              <div v-if="item.title" class="button-line" style="margin-top: 8px;">{{ item.title }}</div>
              <div v-if="loadingSizes || fileSizes[item.rawUrl]" class="file-size-info">
                <span v-if="fileSizes[item.rawUrl]" class="file-size-text">{{ item.sizeLabel }}: {{ fileSizes[item.rawUrl] }}</span>
                <span v-else-if="loadingSizes" class="file-size-loading">{{ item.loadingLabel }}</span>
              </div>
              <div class="button-line">
                <a
                  class="download"
                  :href="item.url"
                  target="_blank"
                  rel="noopener"
                >{{ lan === 'en' ? 'Community File Hub' : '社区资源站' }}</a>
              </div>
            </template>
          </div>
        </div>
      </Transition>
    </Teleport>
    <FullscreenModal
      :show="detailOpen"
      :game="detailOpen ? asset : null"
      :lan="lan"
      :images="images"
      :data-packages="detailDataPackages"
      category="assets"
      @close="detailOpen = false"
    />
  </div>
</template>

<style scoped>
.modal-bg {
  position: fixed;
  z-index: 1001;
  inset: 0;
  overflow: auto;
  background: rgb(0 0 0 / 40%);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.5s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-content {
  position: absolute;
  top: 50%;
  left: 50%;
  margin-right: -50%;
  transform: translate(-50%, -50%);
  background-color: #fff;
  box-shadow: 0 0 10px rgb(0 0 0 / 10%);
  max-width: 80vw;
  max-height: 80vh;
  padding: 1em;
  border-radius: 0.5em;
  overflow-y: auto;
  text-align: left;
  font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
}

.button-line {
  margin-top: 0.5em;
}

.download {
  display: inline-block;
  margin: 0.25em;
  padding: 0.5em;
  border-radius: 0.5em;
  background: #008cff;
  color: white;
  line-height: 1.5em;
}

.download:hover,
.download:focus {
  background-color: #30acff;
  text-decoration: none;
}

.download:active {
  background-color: #007cdf;
}

.file-size-info {
  margin-bottom: 8px;
  font-size: 0.9em;
}

.file-size-loading {
  color: #888;
}

.file-size-text {
  color: #666;
}

body.dark .file-size-loading,
body.dark .file-size-text {
  color: #aaa;
}
</style>
