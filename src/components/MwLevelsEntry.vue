<script setup>
import { useLegacyDetailLink } from "../util/LegacyDetailLink.js"
import { formatSmwpVersion, groupSmwpDataDownloads, smwpDownloadTitle, smwpRuntimesOf } from "../util/SmwpCatalog.js";
import { ref, computed, onMounted, onBeforeUnmount, watch, defineAsyncComponent } from "vue"
import { useFloating, flip, shift, offset, autoUpdate } from "@floating-ui/vue"
import { getLanguage, getUseDirectLink, getShowFileSize, filterDownloadEntries, showDownloadLink } from "../util/GlobalSettingsUtil.js"
import { getDownloadEntries, getDownloadInfo, getName, getVideoDesc, getCodeLabel, toResourceDirectUrl } from "../util/GameUtil.js"
import { getGameImageSync, loadImageIndex } from "../util/ImageUtil.js"
import { ensureMwList, resolveMwLevel } from "../util/useMwList.js"
import ClipboardButton from "./ButtonClipboard.vue"
import GameCard from "./GameCard.vue"
import { disableScroll, enableScroll } from "../util/ScrollLock.js"
import { useBackGuard } from "../util/useBackGuard.js"
import { batchFetchFileSizes } from "../util/OpenListApi.js"

const FullscreenModal = defineAsyncComponent(() => import("./FullscreenModal.vue"))
const props = defineProps({
  // Works to show, in display order. A plain name resolves like before;
  // `{ name, author }` picks one of several works that share a name.
  names: {
    type: Array,
    default: () => []
  }
})

let imageIndexPromise = null

const ensureImageIndex = async () => {
  if (imageIndexPromise) return imageIndexPromise
  imageIndexPromise = loadImageIndex()
  return imageIndexPromise
}

const lan = ref(getLanguage())

const useDirectLink = getUseDirectLink()
const showFileSize = getShowFileSize()

// 根据直链开关转换资源站链接（非资源站链接不受影响）
const resourceUrl = (url) => useDirectLink.value ? toResourceDirectUrl(url) : url

const handleLanguageChanged = (event) => {
  const nextLan = event?.detail?.language || getLanguage()
  lan.value = nextLan
}

const levels = ref([])
const missing = ref([])
const isLoading = ref(true)
const selectedDownload = ref(null)
const selectedSmwp = ref(null)
const selectedSmwpDownloads = computed(() => {
  return smwpRuntimesOf(selectedSmwp.value).filter(runtime => runtime.url)
})
const selectedSmwpDataDownloads = computed(() => {
  return groupSmwpDataDownloads(selectedSmwpDownloads.value)
})
const selectedSmwpFileUrls = computed(() => [...new Set(
  smwpRuntimesOf(selectedSmwp.value).flatMap(runtime => [runtime.url, runtime.dataUrl]).filter(Boolean)
)])
const fileSizeMap = ref({})
const fileSizeLoading = ref(false)
let fileSizeRequest = 0
const selectedVideo = ref(null)
const tiebaDialog = ref(null)
const selectedGameDetail = ref(null)
useLegacyDetailLink(() => levels.value, "mw-levels", () => lan.value, entry => { selectedGameDetail.value = entry })

// Android 返回键关闭列表中的任意卡片打开的弹框
useBackGuard(() => selectedDownload.value != null, () => { selectedDownload.value = null })
useBackGuard(() => selectedSmwp.value != null, () => { selectedSmwp.value = null })
useBackGuard(() => selectedVideo.value != null, () => { selectedVideo.value = null })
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

watch([selectedDownload, selectedSmwp, selectedVideo, tiebaDialog, selectedGameDetail], ([newDownload, newSmwp, newVideo, newTieba, newDetail]) => {
  if (newDownload || newSmwp || newVideo || newTieba || newDetail) {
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

watch(selectedSmwp, async (newSmwp) => {
  if (newSmwp) {
    await fetchSmwpFileSize()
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
  } else if (selectedSmwp.value) {
    fetchSmwpFileSize()
  }
})

async function fetchSmwpFileSize() {
  const request = ++fileSizeRequest
  fileSizeMap.value = {}
  fileSizeLoading.value = false
  const urls = selectedSmwpFileUrls.value
  if (!urls.length || !showFileSize.value) return
  fileSizeLoading.value = true

  try {
    await batchFetchFileSizes(urls, (url, size) => {
      if (request !== fileSizeRequest) return
      fileSizeMap.value = { ...fileSizeMap.value, [url]: size }
    })
  } finally {
    if (request === fileSizeRequest) fileSizeLoading.value = false
  }
}

function smwpFileSize(url) {
  return url ? (fileSizeMap.value[url] || null) : null
}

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

  // Collect all URLs from file_urls array
  if (download.file_urls) {
    urls.push(...download.file_urls.map(u => u.url))
  }

  // Collect the download link currently visible under the global download settings
  const downloadEntry = getVisibleDownloadEntry(download)
  if (downloadEntry?.url) {
    urls.push(downloadEntry.url)
  }

  // Collect data file URLs
  if (download.currentVer?.data_file_urls) {
    urls.push(...download.currentVer.data_file_urls.map(u => u.url))
  }

  // Collect data download URL
  if (showDataDownloadLink(download)) {
    urls.push(download.currentVer.data_download_url)
  }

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
  if (!download.file_urls || download.file_urls.length === 0) return null
  const url = download.file_urls[0].url
  return fileSizeMap.value[url] || null
}

function getSingleDataFileSize(download) {
  if (!download.currentVer?.data_file_urls || download.currentVer.data_file_urls.length === 0) return null
  const url = download.currentVer.data_file_urls[0].url
  return fileSizeMap.value[url] || null
}

// 下载弹框与详情共用「禁用无效链接」「仅保留社区资源站下载链接」两项设置
function getVisibleDownloadEntry(download) {
  return filterDownloadEntries(getDownloadEntries(download, lan.value))[0] || null
}

function showDataDownloadLink(download) {
  return showDownloadLink(download?.currentVer?.data_download_url, download?.currentVer?.data_download_url_invalid)
}

const loadLevels = async () => {
  isLoading.value = true
  await ensureMwList()
  await ensureImageIndex()

  const next = []
  const missingNames = []
  for (const item of props.names || []) {
    const name = typeof item === "string" ? item : item && item.name
    const author = typeof item === "string" ? null : item && item.author
    if (!name) continue
    const chosen = resolveMwLevel(name, author)
    if (!chosen) {
      missingNames.push(name)
      continue
    }
    next.push({ ...chosen })
  }

  // 旧版始终按日期正序排列（新版可手动切换排序）
  next.sort((a, b) => (a.date instanceof Date ? a.date.getTime() : 0) - (b.date instanceof Date ? b.date.getTime() : 0))

  levels.value = next
  missing.value = missingNames
  isLoading.value = false
}

onMounted(() => {
  window.addEventListener("custom-language-changed", handleLanguageChanged)
  loadLevels()
})

onBeforeUnmount(() => {
  window.removeEventListener("custom-language-changed", handleLanguageChanged)
})

watch(() => props.names, () => {
  loadLevels()
}, { deep: true })

const getGameImage = (game) => {
  return getGameImageSync(game, "mw-levels")
}
</script>

<template>
  <div class="mw-entry">
    <div v-if="isLoading" class="placeholder">
      {{ lan === "zh" ? "加载中…" : "Loading…" }}
    </div>
    <div v-else class="card-container">
      <div v-for="(level, index) in levels" :key="`${index}-${level.game}`">
        <GameCard
          :game="level"
          :lan="lan"
          :get-game-image="getGameImage"
          @select-game="(entry) => { selectedDownload = entry }"
          @select-videos="(entry) => { selectedVideo = entry }"
          @select-version="(entry) => { Object.assign(level, entry) }"
          @show-tooltip="(obj) => tooltipMouseEnter(obj)"
          @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
          @show-tieba-dialog="(data) => { tiebaDialog = data }"
          @show-game-detail="(entry) => { selectedGameDetail = entry }"
          @select-smwp="(entry) => { selectedSmwp = entry }"
        />
      </div>
    </div>
    <div v-if="missing.length && !isLoading" class="placeholder">
      {{ lan === "zh" ? "未找到作品：" : "Not found: " }}{{ missing.join(lan === "zh" ? "、" : ", ") }}
    </div>

    <Transition name="modal">
      <div v-if="selectedDownload != null" class="modal-bg" @click="selectedDownload = null;">
        <div class="modal-content" @click.stop="">
          <div class="download-title">
            {{ lan == 'en' ? 'Download' : '下载' }} {{ getName(selectedDownload, lan) }}
          </div>
          <!-- Single file: show file size above buttons -->
          <div v-if="!selectedDownload.file_urls || selectedDownload.file_urls.length <= 1" class="file-size-info">
            <span v-if="getSingleFileSize(selectedDownload)" class="file-size-text">{{ lan == 'en' ? 'File size' : '文件大小' }}: {{ getSingleFileSize(selectedDownload) }}</span>
            <span v-else-if="fileSizeLoading" class="file-size-loading">{{ lan == 'en' ? 'Fetching file size...' : '获取文件大小中...' }}</span>
          </div>
          <!-- Multiple files: show loading indicator -->
          <div v-if="selectedDownload.file_urls && selectedDownload.file_urls.length > 1 && fileSizeLoading" class="file-size-loading">
            {{ lan == 'en' ? 'Fetching file sizes...' : '获取文件大小中...' }}
          </div>
          <div class="button-line">
            <span v-if="selectedDownload.file_urls">
              <!-- Single file: normal button -->
              <template v-if="selectedDownload.file_urls.length <= 1">
                <a
                  class="download"
                  v-for="url in selectedDownload.file_urls"
                  :key="url.url"
                  :href="resourceUrl(url.url)"
                  target="_blank"
                >{{ url.name }}</a>
              </template>
              <!-- Multiple files: show size in button -->
              <template v-else>
                <a
                  class="download"
                  v-for="url in selectedDownload.file_urls"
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
            <template v-if="getVisibleDownloadEntry(selectedDownload)">
              <a
                class="download"
                :href="getVisibleDownloadEntry(selectedDownload).url"
                target="_blank"
              >{{ getVisibleDownloadEntry(selectedDownload).desc }}</a>
              <ClipboardButton
                v-if="getVisibleDownloadEntry(selectedDownload).code"
                :code="getVisibleDownloadEntry(selectedDownload).code"
                :link="getVisibleDownloadEntry(selectedDownload).url"
                :lan="lan"
              ></ClipboardButton>
            </template>
          </div>
          <div v-if="selectedDownload.currentVer && (showDataDownloadLink(selectedDownload) || (selectedDownload.currentVer.data_file_urls && selectedDownload.currentVer.data_file_urls.length > 0))" class="button-line" style="margin-top: 8px;">
            <span class="download-title">{{ lan == 'en' ? `Download ${getName(selectedDownload, lan)} Data` : `下载 ${getName(selectedDownload, lan)} 数据包` }}</span>
          </div>
          <!-- Single data file: show file size above buttons -->
          <div v-if="selectedDownload.currentVer && selectedDownload.currentVer.data_file_urls && selectedDownload.currentVer.data_file_urls.length <= 1 && (fileSizeLoading || getSingleDataFileSize(selectedDownload))" class="file-size-info">
            <span v-if="getSingleDataFileSize(selectedDownload)" class="file-size-text">{{ lan == 'en' ? 'Data file size' : '数据包大小' }}: {{ getSingleDataFileSize(selectedDownload) }}</span>
            <span v-else-if="fileSizeLoading" class="file-size-loading">{{ lan == 'en' ? 'Fetching data file size...' : '获取数据包大小中...' }}</span>
          </div>
          <!-- Multiple data files: show loading indicator -->
          <div v-if="selectedDownload.currentVer && selectedDownload.currentVer.data_file_urls && selectedDownload.currentVer.data_file_urls.length > 1 && fileSizeLoading" class="file-size-loading">
            {{ lan == 'en' ? 'Fetching data file sizes...' : '获取数据包大小中...' }}
          </div>
          <div v-if="selectedDownload.currentVer && (showDataDownloadLink(selectedDownload) || (selectedDownload.currentVer.data_file_urls && selectedDownload.currentVer.data_file_urls.length > 0))" class="button-line">
            <span v-if="selectedDownload.currentVer.data_file_urls">
              <!-- Single data file: normal button -->
              <template v-if="selectedDownload.currentVer.data_file_urls.length <= 1">
                <a
                  class="download"
                  v-for="url in selectedDownload.currentVer.data_file_urls"
                  :key="url.url"
                  :href="resourceUrl(url.url)"
                  target="_blank"
                >{{ url.name }}</a>
              </template>
              <!-- Multiple data files: show size in button -->
              <template v-else>
                <a
                  class="download"
                  v-for="url in selectedDownload.currentVer.data_file_urls"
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
            <template v-if="showDataDownloadLink(selectedDownload)">
              <a class="download" :href="selectedDownload.currentVer.data_download_url" target="_blank">
                {{ getDownloadInfo(null, selectedDownload.currentVer.data_download_url, lan).desc }}
                <template v-if="selectedDownload.currentVer.data_code">
                  ({{ getCodeLabel(selectedDownload.currentVer.data_download_url, lan) }}: {{ selectedDownload.currentVer.data_code }})
                </template>
              </a>
              <ClipboardButton
                v-if="selectedDownload.currentVer.data_code"
                :code="selectedDownload.currentVer.data_code"
                :link="selectedDownload.currentVer.data_download_url"
                :lan="lan"
                style="margin-left:2px;"
              />
            </template>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal">
      <div v-if="selectedVideo != null" class="modal-bg" @click="selectedVideo = null;">
        <div class="modal-content" @click.stop="">
          <div>
            {{ lan == 'en' ? "Related videos of " : "相关视频：" }}{{ getName(selectedVideo, lan) }}
            <ul>
              <li v-for="video in (selectedVideo.video || [])" :key="Object.keys(video)[0]">
                <a :href="Object.values(video)[0]" target="_blank">{{ Object.keys(video)[0] }} ({{ getVideoDesc(Object.values(video)[0], lan) }})</a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal">
      <div v-if="selectedSmwp != null" class="modal-bg" @click="selectedSmwp = null;">
        <div class="modal-content" @click.stop="">
          <div>
            {{ selectedSmwpDownloads.length > 1
              ? (lan == 'en' ? 'Download required MW versions' : '下载所需的 MW 版本')
              : `${lan == 'en' ? 'Download' : '下载'} ${smwpDownloadTitle(selectedSmwp)}` }}
          </div>
          <div
            v-for="runtime in selectedSmwpDownloads"
            :key="`${runtime.version}|${runtime.url}`"
          >
            <div v-if="selectedSmwpDownloads.length > 1" class="button-line" style="margin-top: 8px;">
              <span>{{ formatSmwpVersion(runtime.downloadVersion || runtime.version) }}</span>
            </div>
            <div v-if="fileSizeLoading || smwpFileSize(runtime.url)" class="file-size-info">
              <span v-if="smwpFileSize(runtime.url)" class="file-size-text">{{ lan == 'en' ? 'File size:' : '文件大小:' }} {{ smwpFileSize(runtime.url) }}</span>
              <span v-else-if="fileSizeLoading" class="file-size-loading">{{ lan == 'en' ? 'Fetching file size...' : '获取文件大小中...' }}</span>
            </div>
            <div class="button-line">
              <a class="download" :href="resourceUrl(runtime.url)" target="_blank">{{ lan == 'en' ? 'Community File Hub' : '社区资源站' }}</a>
            </div>
          </div>
          <template v-if="selectedSmwpDataDownloads.length">
            <div class="button-line" style="margin-top: 8px;">
              <span>{{ lan == 'en' ? 'Download Data' : '下载数据包' }}</span>
            </div>
            <div
              v-for="runtime in selectedSmwpDataDownloads"
              :key="runtime.url"
            >
              <div v-if="selectedSmwpDataDownloads.length > 1" class="button-line">
                <span>{{ runtime.versions.join(" / ") }}</span>
              </div>
              <div v-if="fileSizeLoading || smwpFileSize(runtime.url)" class="file-size-info">
                <span v-if="smwpFileSize(runtime.url)" class="file-size-text">{{ lan == 'en' ? 'Data size:' : '数据包大小:' }} {{ smwpFileSize(runtime.url) }}</span>
                <span v-else-if="fileSizeLoading" class="file-size-loading">{{ lan == 'en' ? 'Fetching data size...' : '获取数据包大小中...' }}</span>
              </div>
              <div class="button-line">
                <a class="download" :href="resourceUrl(runtime.url)" target="_blank">{{ lan == 'en' ? 'Community File Hub' : '社区资源站' }}</a>
              </div>
            </div>
          </template>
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
      :show="selectedGameDetail != null"
      :game="selectedGameDetail"
      :lan="lan"
      category="mw-levels"
      @close="selectedGameDetail = null"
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

/* general.css 的 .card-container 宽度（100vw / 固定 1200px）是给旧版目录页
   的全宽容器用的，放在 md-container 里会越出内容区；这里限宽为容器的 100%，
   窄屏下列宽也不再保底 350px。 */
.card-container {
  width: 100%;
  max-width: 100%;
  grid-template-columns: repeat(auto-fill, minmax(min(350px, 100%), 1fr));
}

/* 手机上与其他 Entry 卡片一致：铺到屏幕两侧，不再留出 md-container 的左右内边距。 */
@media (max-width: 600px) {
  .card-container {
    width: 100vw;
    max-width: 100vw;
    margin-left: calc(-50vw + 50%);
    margin-right: calc(-50vw + 50%);
  }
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

.modal-bg {
  position: fixed;
  z-index: 1001;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  overflow: auto;
  background-color: rgba(0,0,0,0.4);
}

.modal-enter-active, .modal-leave-active {
  transition: opacity 0.5s ease;
}

.modal-enter-from, .modal-leave-to {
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
  border-radius: .5em;
  overflow-y: auto;
  font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
}

.download {
  color: white;
  cursor: pointer;
  background-color: #008cff;
  padding: .5em;
  border-radius: .5em;
  margin-right: .5em;
  margin: .25em;
  display: inline-block;
  line-height: 1.5em;
  text-decoration: none;
}

.download:hover, .download:focus {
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
