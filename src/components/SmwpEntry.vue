<script setup>
import { computed, onMounted, ref, shallowRef } from "vue";
import AssetCard from "./AssetCard.vue";
import NxGallery from "./next/NxGallery.vue";
import FullscreenModal from "./FullscreenModal.vue";
import { getUseDirectLink } from "../util/Language.js";
import { toResourceDirectUrl } from "../util/GameUtil.js";
import { smwpEditor, loadSmwpCatalog } from "../util/SmwpEntry.js";

const props = defineProps({
  images: { type: Array, required: true },
  lan: { type: String, required: true },
});
const detailOpen = ref(false);
const useDirect = getUseDirectLink();
const catalog = shallowRef(null);
onMounted(async () => { catalog.value = await loadSmwpCatalog(); });
const stable = computed(() => catalog.value?.stable);
const downloadUrl = computed(() => useDirect.value ? toResourceDirectUrl(stable.value?.url) : stable.value?.url);
const asset = computed(() => ({
  ...smwpEditor,
  currentVer: { ver: stable.value?.version, file_url: stable.value?.url, date: stable.value?.date },
  ver: (catalog.value?.releasesByDate || []).map(release => ({
    [release.version]: { file_url: release.url },
  })),
}));
</script>

<template>
  <div class="entry-card">
    <AssetCard
      :asset="asset"
      :lan="lan"
      :download-href="downloadUrl"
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
    <FullscreenModal
      :show="detailOpen"
      :game="detailOpen ? asset : null"
      :lan="lan"
      :images="images"
      category="assets"
      @close="detailOpen = false"
    />
  </div>
</template>
