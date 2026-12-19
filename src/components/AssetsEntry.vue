<script setup>
import { useLegacyDetailLink } from "../util/LegacyDetailLink.js"
import { computed, ref, onMounted, onBeforeUnmount, watch, defineAsyncComponent } from "vue"
import { useFloating, flip, shift, offset, autoUpdate } from "@floating-ui/vue"
import { getLanguage,  getUseDirectLink, getShowFileSize, getGalleryAutoplay, filterDownloadEntries } from "../util/GlobalSettingsUtil.js"
import { parseVer } from "../util/Misc.js"
import { getName, getDownloadEntries, toResourceDirectUrl } from "../util/GameUtil.js"
import { ensureAssetsList, findAssetsByName, resolveVariantRaw, getVariantDisplayName } from "../util/useAssetsList.js"
import ClipboardButton from "./ButtonClipboard.vue"
import AssetCard from "./AssetCard.vue"
import { Carousel, Slide, Navigation } from "vue3-carousel"
import "vue3-carousel/dist/carousel.css"
import { disableScroll, enableScroll } from "../util/ScrollLock.js"
import { useBackGuard } from "../util/useBackGuard.js"
import { batchFetchFileSizes } from "../util/OpenListApi.js"
import { getAssetResourceURLs } from "../util/AssetUtil.js"
import { getAssetImagesSync } from "../util/ImageUtil.js"

const FullscreenModal = defineAsyncComponent(() => import("./FullscreenModal.vue"))

const props = defineProps({
  name: {
    type: String,
    required: true
  },
  variant: {
    type: String,
    default: null
  },
  ver: {
    type: String,
    default: null
  }
})

const lan = ref(getLanguage())

const useDirectLink = getUseDirectLink()
const showFileSize = getShowFileSize()

// 根据直链开关转换资源站链接（非资源站链接不受影响）
const resourceUrl = (url) => useDirectLink.value ? toResourceDirectUrl(url) : url

const handleLanguageChanged = (event) => {
  const nextLan = event?.detail?.language || getLanguage()
  lan.value = nextLan
}

const asset = ref(null)
const isLoading = ref(true)
const notFound = ref(false)
const selectedDownload = ref(null)
const fileSizeMap = ref({})
const fileSizeLoading = ref(false)
let fileSizeRequest = 0
const tiebaDialog = ref(null)
const selectedAssetDetail = ref(null)
useLegacyDetailLink(() => asset.value ? [asset.value] : [], "assets", () => lan.value, entry => { selectedAssetDetail.value = entry })

// Android 返回键关闭本条目打开的弹框
useBackGuard(() => selectedDownload.value != null, () => { selectedDownload.value = null })
useBackGuard(() => tiebaDialog.value != null, () => { tiebaDialog.value = null })

const reference = ref(null)
const floating = ref(null)
const floatingText = ref(null)
const { floatingStyles } = useFloating(reference, floating,
  {
    middleware: [flip(), shift(), offset(10)],
    whileElementsMounted: autoUpdate,
  })

function tooltipMouseEnter(obj) {
  if (obj[0] != reference.value) {
    reference.value = obj[0]
    floatingText.value = obj[1]
  }
}

function tooltipMouseLeave(obj) {
  if (obj == reference.value) {
    reference.value = null
    floatingText.value = null
  }
}

watch([selectedDownload, tiebaDialog, selectedAssetDetail], ([newDownload, newTieba, newAssetDetail]) => {
  if (newDownload || newTieba || newAssetDetail) {
    document.documentElement.classList.add("modal-open")
    document.body.classList.add("modal-open")
    disableScroll()
  } else {
    document.documentElement.classList.remove("modal-open")
    document.body.classList.remove("modal-open")
    enableScroll()
  }
})

watch(selectedDownload, (newDownload) => {
  if (newDownload) {
    fetchFileSizes(newDownload)
  } else {
    fileSizeRequest++
    fileSizeMap.value = {}
    fileSizeLoading.value = false
  }
})

watch(showFileSize, (enabled) => {
  if (!enabled) {
    fileSizeRequest++
    fileSizeMap.value = {}
    fileSizeLoading.value = false
    return
  }
  if (selectedDownload.value) {
    fetchFileSizes(selectedDownload.value)
  }
})

async function fetchFileSizes(download) {
  if (!download) {
    fileSizeMap.value = {}
    return
  }

  const request = ++fileSizeRequest
  fileSizeMap.value = {}
  fileSizeLoading.value = false
  if (!showFileSize.value) return
  fileSizeLoading.value = true

  const urls = []

  // Collect resource URLs（按当前语言）
  const resourceUrls = getAssetResourceURLs(download, lan.value)
  urls.push(...resourceUrls.map(u => u.url))

  // Collect download entries URLs
  const entries = getVisibleDownloadEntries(download)
  urls.push(...entries.map(e => e.url))

  try {
    await batchFetchFileSizes(urls, (url, size) => {
      if (request !== fileSizeRequest) return
      fileSizeMap.value = { ...fileSizeMap.value, [url]: size }
    })
  } finally {
    if (request === fileSizeRequest) fileSizeLoading.value = false
  }
}

function getSingleFileSize(download) {
  const urls = getAssetResourceURLs(download, lan.value)
  if (urls.length === 0) return null
  const url = urls[0].url
  return fileSizeMap.value[url] || null
}

// 下载弹框与详情共用「禁用无效链接」「仅保留社区资源站下载链接」两项设置
function getVisibleDownloadEntries(download) {
  return filterDownloadEntries(getDownloadEntries(download, lan.value))
}

const applyVariant = (entry, desiredVariant, desiredVer) => {
  const exact = resolveVariantRaw(entry, desiredVariant, desiredVer)
  if (exact) {
    const key = Object.keys(exact)[0]
    return {
      ...entry,
      currentVer: parseVer(exact),
      currentVerStr: key,
      _variantName: desiredVariant ? key : null
    }
  }

  if (desiredVariant) {
    const byVariant = resolveVariantRaw(entry, desiredVariant, null)
    if (byVariant) {
      const key = Object.keys(byVariant)[0]
      return {
        ...entry,
        currentVer: parseVer(byVariant),
        currentVerStr: key,
        _variantName: key
      }
    }
  }

  if (desiredVer) {
    const byVer = resolveVariantRaw(entry, null, desiredVer)
    if (byVer) {
      const key = Object.keys(byVer)[0]
      return {
        ...entry,
        currentVer: parseVer(byVer),
        currentVerStr: key,
        _variantName: null
      }
    }
  }

  return entry
}

const selectBestCandidate = (candidates) => {
  const scored = candidates.map((entry) => {
    const date = entry?.currentVer?.date instanceof Date ? entry.currentVer.date.getTime() : -1
    const variantCount = Array.isArray(entry.ver) ? entry.ver.length : 0
    const hasExact = !!resolveVariantRaw(entry, props.variant, props.ver)
    const hasVariant = props.variant ? !!resolveVariantRaw(entry, props.variant, null) : false
    const hasVer = props.ver ? !!resolveVariantRaw(entry, null, props.ver) : false
    return { entry, date, variantCount, hasExact, hasVariant, hasVer }
  })
  scored.sort((a, b) => {
    if (a.hasExact !== b.hasExact) return a.hasExact ? -1 : 1
    if (a.hasVariant !== b.hasVariant) return a.hasVariant ? -1 : 1
    if (a.hasVer !== b.hasVer) return a.hasVer ? -1 : 1
    if (a.variantCount !== b.variantCount) return b.variantCount - a.variantCount
    return b.date - a.date
  })
  return scored[0]?.entry || null
}

const loadAsset = async () => {
  isLoading.value = true
  notFound.value = false
  await ensureAssetsList()

  const candidates = findAssetsByName(props.name)

  if (candidates.length === 0) {
    asset.value = null
    notFound.value = true
    isLoading.value = false
    return
  }

  const selected = candidates.length === 1 ? { ...candidates[0] } : { ...selectBestCandidate(candidates) }
  const resolved = applyVariant(selected, props.variant, props.ver)
  asset.value = props.variant ? resolved : { ...resolved, _variantName: null }
  isLoading.value = false
}

onMounted(() => {
  window.addEventListener("custom-language-changed", handleLanguageChanged)
  loadAsset()
})

onBeforeUnmount(() => {
  window.removeEventListener("custom-language-changed", handleLanguageChanged)
})

watch([() => props.name, () => props.variant, () => props.ver], () => {
  loadAsset()
})

const images = computed(() => getAssetImagesSync(asset.value?.currentVer?.image || asset.value?.image))
const getAssetImage = () => images.value[0] || null
const galleryAutoplay = getGalleryAutoplay()
const galleryWidth = ref(0)
const galleryRef = ref(null)
const compactGallery = computed(() => galleryWidth.value > 0 && galleryWidth.value < 600)
watch(galleryRef, (element, _previous, onCleanup) => {
  if (!element) return
  const observer = new ResizeObserver(([entry]) => { galleryWidth.value = entry.contentRect.width })
  observer.observe(element)
  onCleanup(() => observer.disconnect())
})

</script>

<template>
  <div class="assets-entry entry-card">
    <div v-if="isLoading" class="placeholder">
      {{ lan === "zh" ? "加载中…" : "Loading…" }}
    </div>
    <div v-else-if="notFound" class="placeholder">
      {{ lan === "zh" ? `未找到资源：${name}` : `Not found: ${name}` }}
    </div>
    <template v-else>
      <AssetCard
        :asset="asset"
        :lan="lan"
        :get-asset-image="getAssetImage"
        @select-download="(entry) => { selectedDownload = entry }"
        @show-tooltip="(obj) => tooltipMouseEnter(obj)"
        @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
        @show-tieba-dialog="(data) => { tiebaDialog = data }"
        @open-modal="(entry) => { selectedAssetDetail = entry }"
      >
        <template v-if="images.length > 1" #image>
          <div ref="galleryRef" class="asset-carousel" :class="{ 'is-wide': !compactGallery }">
            <Carousel
              :key="images[0]"
              :autoplay="galleryAutoplay"
              :items-to-show="compactGallery ? 1 : 2"
              :wrap-around="true"
            >
              <Slide v-for="image in images" :key="image">
                <img
                  :src="image"
                  :alt="getName(asset, lan)"
                  loading="lazy"
                  decoding="async"
                />
              </Slide>
              <template #addons><Navigation /></template>
            </Carousel>
          </div>
        </template>
      </AssetCard>
    </template>

    <Transition name="modal">
      <div v-if="selectedDownload != null" class="modal-bg" @click="selectedDownload = null;">
        <div class="modal-content" @click.stop="">
          <div class="download-title">
            {{ lan == 'en' ? 'Download' : '下载' }} {{ getName(selectedDownload, lan) }}{{ selectedDownload._variantName ? ` (${getVariantDisplayName(selectedDownload, selectedDownload._variantName, lan)})` : '' }}{{ selectedDownload.currentVer && selectedDownload.currentVer.ver ? ` ${selectedDownload.currentVer.ver}` : '' }}
          </div>
          <!-- Single file: show file size above buttons -->
          <div v-if="getAssetResourceURLs(selectedDownload, lan).length <= 1" class="file-size-info">
            <span v-if="getSingleFileSize(selectedDownload)" class="file-size-text">{{ lan == 'zh' ? '文件大小' : 'File size' }}: {{ getSingleFileSize(selectedDownload) }}</span>
            <span v-else-if="fileSizeLoading" class="file-size-loading">{{ lan == 'zh' ? '获取文件大小中...' : 'Fetching file size...' }}</span>
          </div>
          <!-- Multiple files: show loading indicator -->
          <div v-if="getAssetResourceURLs(selectedDownload, lan).length > 1 && fileSizeLoading" class="file-size-loading">
            {{ lan == 'zh' ? '获取文件大小中...' : 'Fetching file sizes...' }}
          </div>
          <div class="button-line">
            <span v-if="getAssetResourceURLs(selectedDownload, lan).length > 0">
              <!-- Single file: normal button -->
              <template v-if="getAssetResourceURLs(selectedDownload, lan).length <= 1">
                <a
                  class="download"
                  v-for="url in getAssetResourceURLs(selectedDownload, lan)"
                  :key="url.url"
                  :href="resourceUrl(url.url)"
                  target="_blank"
                >{{ url.name }}</a>
              </template>
              <!-- Multiple files: show size in button -->
              <template v-else>
                <a
                  class="download"
                  v-for="url in getAssetResourceURLs(selectedDownload, lan)"
                  :key="url.url"
                  :href="resourceUrl(url.url)"
                  target="_blank"
                >{{ url.name }}
                  <span v-if="fileSizeMap[url.url]" class="btn-file-size">
                    ({{ fileSizeMap[url.url] }})
                  </span>
                </a>
              </template>
            </span>
            <template v-for="entry in getVisibleDownloadEntries(selectedDownload)" :key="entry.url">
              <a class="download" :href="entry.url" target="_blank">{{ entry.desc }}</a>
              <ClipboardButton
                v-if="entry.code"
                :code="entry.code"
                :link="entry.url"
                :lan="lan"
              ></ClipboardButton>
            </template>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal">
      <div v-if="tiebaDialog != null" class="modal-bg" @click="tiebaDialog = null;">
        <div class="modal-content" @click.stop="">
          <div>
            {{ lan == 'en' ? 'Choose Link to Visit' : '选择要访问的链接' }}
          </div>
          <div class="button-line">
            <a class="download" :href="tiebaDialog.originalUrl" target="_blank">{{ lan == 'en' ? 'Baidu Tieba (tieba.baidu.com)' : '百度贴吧源站' }}</a>
            <a class="download" :href="tiebaDialog.archiveUrl" target="_blank">{{ lan == 'en' ? 'Tieba Archive (archive.marioforever.net)' : '社区备份站' }}</a>
          </div>
        </div>
      </div>
    </Transition>

    <FullscreenModal
      :show="selectedAssetDetail != null"
      :game="selectedAssetDetail"
      :lan="lan"
      category="assets"
      @close="selectedAssetDetail = null"
    />

    <div
      ref="floating"
      class="floating-obj"
      v-if="floatingText"
      :style="floatingStyles"
      v-html="floatingText"
    >
    </div>
  </div>
</template>

<style scoped>
@import "../assets/general.css";
</style>

<style scoped>
.placeholder {
  padding: 0.5em 0;
  color: #666;
}

.floating-obj {
  background-color: #fff;
  color: #17181a;
  text-align: left;
  border: 1px solid #e6e4df;
  border-radius: 6px;
  width: max-content;
  max-width: calc(min(800px, 90vw));
  padding: 5px 8px;
  z-index: 1002;
  box-shadow: 0 6px 18px rgba(23, 24, 26, 0.14);
  font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
  font-size: 16px;
  line-height: 1.45;
}

body.dark .floating-obj {
  border-color: rgba(255, 255, 255, 0.12);
  background-color: rgba(22, 23, 26, 0.96);
  color: #f0f1f3;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
}

.assets-entry :deep(.asset-image > img) {
  max-height: 400px;
  object-fit: contain;
}

.asset-carousel img {
  display: block;
  width: 100%;
  height: auto;
  object-fit: cover;
}

.asset-carousel.is-wide img { height: 100%; }

.asset-carousel :deep(.carousel) { z-index: auto; }
.asset-carousel.is-wide :deep(.carousel__slide) { aspect-ratio: 4 / 3; }
.asset-carousel :deep(.carousel__prev) { margin-left: 8px; }
.asset-carousel :deep(.carousel__next) { margin-right: 8px; }

.modal-bg {
  position: fixed;
  z-index: 1001;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  overflow: auto;
  background-color: rgba(0, 0, 0, 0.4);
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
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
  max-width: 80vw;
  max-height: 80vh;
  padding: 1em;
  border-radius: 0.5em;
  overflow-y: auto;
  font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
}

.button-line {
  margin-top: 0.5em;
}

.download {
  color: white;
  cursor: pointer;
  background-color: #008cff;
  padding: 0.5em;
  border-radius: 0.5em;
  margin: 0.25em;
  display: inline-block;
  line-height: 1.5em;
  text-decoration: none;
}

.download:hover,
.download:focus {
  background-color: #30acff;
  text-decoration: none;
}

.download:active {
  background-color: #007cdf;
}

.btn-file-size {
  font-size: 0.85em;
  opacity: 0.85;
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

.button-line {
  margin-top: .5em;
}
</style>
