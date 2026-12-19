<script setup>
import { useLegacyDetailLink } from "../util/LegacyDetailLink.js"
import { ref, computed, onMounted, onBeforeUnmount, watch, defineAsyncComponent } from "vue"
import { useFloating, flip, shift, offset, autoUpdate } from "@floating-ui/vue"
import { getLanguage, getUseDirectLink, getGalleryAutoplay, getShowFileSize, filterDownloadEntries, showDownloadLink } from "../util/GlobalSettingsUtil.js"
import { parseVer, getMfPlayNoteType, isPhoneDevice } from "../util/Misc.js"
import { getDataResourceURL, getDownloadEntries, getDownloadInfo, getName, getResourceURL, getVideoDesc, getCodeLabel, toResourceDirectUrl } from "../util/GameUtil.js"
import { getGameImageSync, getShowcaseImagesSync, loadImageIndex } from "../util/ImageUtil.js"
import { ensureMfList, findMfByName, resolveVerRaw } from "../util/useMfList.js"
import { Carousel, Slide, Navigation } from "vue3-carousel"
import "vue3-carousel/dist/carousel.css"
import ClipboardButton from "./ButtonClipboard.vue"
import Tooltip from "./ToolTip.vue"
import Icon from "./icons/Icon.vue";
import GameCard from "./GameCard.vue"
import { disableScroll, enableScroll } from "../util/ScrollLock.js"
import { useBackGuard } from "../util/useBackGuard.js"
import { getFormattedFileSize } from "../util/OpenListApi.js"

const FullscreenModal = defineAsyncComponent(() => import("./FullscreenModal.vue"))

const props = defineProps({
  name: {
    type: String,
    required: true
  },
  ver: {
    type: String,
    default: null
  },
  defaultVer: {
    type: String,
    default: null
  }
})

let imageIndexPromise = null
const imageIndexLoaded = ref(false)

const ensureImageIndex = async () => {
  if (imageIndexPromise) return imageIndexPromise
  imageIndexPromise = loadImageIndex().then((index) => {
    imageIndexLoaded.value = true
    return index
  })
  return imageIndexPromise
}

const lan = ref(getLanguage())

const useDirectLink = getUseDirectLink()
const showFileSize = getShowFileSize()
// The legacy design keeps working with the shared autoplay setting (0 = off).
const galleryAutoplay = getGalleryAutoplay()

const handleLanguageChanged = (event) => {
  const nextLan = event?.detail?.language || getLanguage()
  lan.value = nextLan
}

const game = ref(null)
const isLoading = ref(true)
const notFound = ref(false)
const selectedDownload = ref(null)
const selectedFileSize = ref(null)
const selectedDataFileSize = ref(null)
const fileSizeLoading = ref(false)
let fileSizeRequest = 0
const selectedVideo = ref(null)
const tiebaDialog = ref(null)
const selectedGameDetail = ref(null)
useLegacyDetailLink(() => game.value ? [game.value] : [], "mf-games", () => lan.value, entry => { selectedGameDetail.value = entry })
const entryRef = ref(null)
const entryWidth = ref(0)

// Android 返回键关闭本卡片打开的弹框
useBackGuard(() => selectedDownload.value != null, () => { selectedDownload.value = null })
useBackGuard(() => selectedVideo.value != null, () => { selectedVideo.value = null })
useBackGuard(() => tiebaDialog.value != null, () => { tiebaDialog.value = null })

const itemsToShow = computed(() => entryWidth.value > 0 && entryWidth.value < 600 ? 1 : 2)

const shouldUseCompactSlide = computed(() => entryWidth.value > 0 && entryWidth.value < 600)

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

watch([selectedDownload, selectedVideo, tiebaDialog, selectedGameDetail], ([newDownload, newVideo, newTieba, newDetail]) => {
  if (newDownload || newVideo || newTieba || newDetail) {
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
    fetchFileSize(newDownload)
  } else {
    fileSizeRequest++
    selectedFileSize.value = null
    selectedDataFileSize.value = null
    fileSizeLoading.value = false
  }
})

watch(showFileSize, (enabled) => {
  if (enabled && selectedDownload.value) {
    fetchFileSize(selectedDownload.value)
  } else {
    fileSizeRequest++
    selectedFileSize.value = null
    selectedDataFileSize.value = null
    fileSizeLoading.value = false
  }
})

async function fetchFileSize(download) {
  const request = ++fileSizeRequest
  if (!download) {
    selectedFileSize.value = null
    selectedDataFileSize.value = null
    return
  }
  if (!showFileSize.value) {
    selectedFileSize.value = null
    selectedDataFileSize.value = null
    fileSizeLoading.value = false
    return
  }

  fileSizeLoading.value = true
  selectedFileSize.value = null
  selectedDataFileSize.value = null

  // 优先获取主文件与数据包大小（失败时静默跳过，各自完成后立即展示）
  const resourceUrl = getResourceURL(download, lan.value)
  const dataResourceUrl = getDataResourceURL(download, lan.value)

  try {
    await Promise.all([
      (async () => {
        if (!resourceUrl) return
        const size = await getFormattedFileSize(resourceUrl)
        if (request === fileSizeRequest) selectedFileSize.value = size
      })(),
      (async () => {
        if (!dataResourceUrl) return
        const dataSize = await getFormattedFileSize(dataResourceUrl)
        if (request === fileSizeRequest) selectedDataFileSize.value = dataSize
      })()
    ])
  } finally {
    if (request === fileSizeRequest) fileSizeLoading.value = false
  }
}

const selectBestCandidate = (candidates, desiredVerStr) => {
  const scored = candidates.map((entry) => {
    const verRaw = resolveVerRaw(entry, desiredVerStr)
    const verKey = verRaw ? Object.keys(verRaw)[0] : entry.currentVerStr
    const verObj = verRaw ? parseVer(verRaw) : entry.currentVer
    const probe = {
      ...entry,
      currentVerStr: verKey,
      currentVerStrAlt: verObj ? verObj.ver_alt : null,
      currentVer: verObj
    }

    const titleImage = getGameImageSync(probe, "mf-games")
    const showcases = getShowcaseImagesSync(probe, "mf-games")
    const imageCount = (titleImage ? 1 : 0) + (showcases ? showcases.length : 0)
    const date = verObj?.date instanceof Date ? verObj.date.getTime() : -1

    return {
      entry,
      verRaw,
      verKey,
      verObj,
      hasImage: imageCount > 0,
      imageCount,
      date
    }
  })

  scored.sort((a, b) => {
    if (a.hasImage !== b.hasImage) return a.hasImage ? -1 : 1
    if (a.imageCount !== b.imageCount) return b.imageCount - a.imageCount
    return b.date - a.date
  })

  return scored[0] || null
}

const applyVersion = (entry, verRaw) => {
  const verKey = Object.keys(verRaw)[0]
  const verObj = parseVer(verRaw)
  return {
    ...entry,
    currentVerStr: verKey,
    currentVerStrAlt: verObj ? verObj.ver_alt : null,
    currentVer: verObj
  }
}

const loadGame = async () => {
  isLoading.value = true
  notFound.value = false
  await ensureMfList()

  const candidates = findMfByName(props.name)

  if (candidates.length === 0) {
    game.value = null
    notFound.value = true
    isLoading.value = false
    return
  }

  const imageIndexTask = ensureImageIndex()
  const shouldAwaitImageIndex = candidates.length > 1
  if (shouldAwaitImageIndex) {
    await imageIndexTask
  }

  // Determine which version string to use for initial selection
  const desiredVer = props.ver || props.defaultVer

  const selected = candidates.length === 1
    ? { entry: candidates[0], verRaw: resolveVerRaw(candidates[0], desiredVer) }
    : selectBestCandidate(candidates, desiredVer)

  const base = selected?.entry || candidates[0]
  const verRaw = selected?.verRaw || resolveVerRaw(base, desiredVer)
  let next = verRaw ? applyVersion(base, verRaw) : { ...base }

  // If ver prop is set, lock to that version only (cannot switch)
  if (props.ver && verRaw) {
    next = {
      ...next,
      ver: [verRaw]
    }
  }
  // If defaultVer is set (without ver), version can still be switched
  // (currentVer/currentVerStr are already set by applyVersion)

  game.value = next
  isLoading.value = false
}

let resizeObserver = null

onMounted(() => {
  window.addEventListener("custom-language-changed", handleLanguageChanged)
  loadGame()

  if (entryRef.value) {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        entryWidth.value = entry.contentRect.width
      }
    })
    resizeObserver.observe(entryRef.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener("custom-language-changed", handleLanguageChanged)
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})

watch(() => props.name, () => {
  game.value = null
  notFound.value = false
  isLoading.value = true
  loadGame()
})

const gallery = computed(() => {
  imageIndexLoaded.value
  if (!game.value) return []
  const images = []
  const title = getGameImageSync(game.value, "mf-games")
  if (title) images.push(title)

  const showcases = getShowcaseImagesSync(game.value, "mf-games")
  if (Array.isArray(showcases)) {
    for (const img of showcases) {
      if (img?.url) images.push(img.url)
    }
  }

  const uniq = []
  const seen = new Set()
  for (const url of images) {
    if (!url || seen.has(url)) continue
    seen.add(url)
    uniq.push(url)
  }
  return uniq
})

const currentImageIndex = ref(0)

watch(gallery, (next) => {
  if (!next || next.length === 0) {
    currentImageIndex.value = 0
    return
  }
  if (currentImageIndex.value >= next.length) {
    currentImageIndex.value = 0
  }
})

const getGameImage = () => {
  return null
}

const handleSelectVersion = (entry) => {
  game.value = entry
}

function getTooltipType(download) {
  if (!download || !download.currentVer) {
    return "archive"
  }
  return getMfPlayNoteType(download.currentVerStr, download.currentVer.file_name, download.currentVer.platform)
}

function shouldShowResourceLink(download) {
  return !!getResourceURL(download, lan.value)
}

// 根据直链开关返回资源站链接（开启时转换为直链）
function getResourceDirectUrl(download) {
  const url = getResourceURL(download, lan.value)
  return useDirectLink.value ? toResourceDirectUrl(url) : url
}

function getDataResourceDirectUrl(download) {
  const url = getDataResourceURL(download, lan.value)
  return useDirectLink.value ? toResourceDirectUrl(url) : url
}

// 下载弹框与详情共用「禁用无效链接」「仅保留社区资源站下载链接」两项设置
function getDownloadEntriesForView(download) {
  return filterDownloadEntries(getDownloadEntries(download, lan.value));
}

function showDataDownloadLink(download) {
  return showDownloadLink(download?.currentVer?.data_download_url, download?.currentVer?.data_download_url_invalid);
}

function hasDataDownload(download) {
  if (!download?.currentVer) return false
  return showDataDownloadLink(download) || !!getDataResourceURL(download, lan.value)
}
</script>

<template>
  <div ref="entryRef" class="mf-entry entry-card">
    <div v-if="isLoading" class="placeholder">
      {{ lan === "zh" ? "加载中…" : "Loading…" }}
    </div>
    <div v-else-if="notFound" class="placeholder">
      {{ lan === "zh" ? `未找到作品：${name}` : `Not found: ${name}` }}
    </div>
    <template v-else>
      <GameCard
        :game="game"
        :lan="lan"
        :get-game-image="getGameImage"
        @select-game="(entry) => { selectedDownload = entry }"
        @select-videos="(entry) => { selectedVideo = entry }"
        @select-version="handleSelectVersion"
        @show-tooltip="(obj) => tooltipMouseEnter(obj)"
        @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
        @show-tieba-dialog="(data) => { tiebaDialog = data }"
        @show-game-detail="(entry) => { selectedGameDetail = entry }"
      >
        <template v-if="gallery.length === 1" #gallery>
          <div class="entry-gallery single-image">
            <img
              :src="gallery[0]"
              :alt="getName(game, lan)"
              class="entry-image"
              loading="lazy"
              decoding="async"
            />
          </div>
        </template>
        <template v-else-if="gallery.length > 1" #gallery>
          <div class="entry-gallery" :class="{ 'is-wide': !shouldUseCompactSlide }">
            <Carousel
              :autoplay="galleryAutoplay"
              v-model="currentImageIndex"
              :items-to-show="itemsToShow"
              :wrap-around="true"
            >
              <Slide v-for="img in gallery" :key="img">
                <img
                  :src="img"
                  :alt="getName(game, lan)"
                  class="entry-image"
                  loading="lazy"
                  decoding="async"
                />
              </Slide>
              <template #addons>
                <Navigation />
              </template>
            </Carousel>
          </div>
        </template>
      </GameCard>
    </template>

    <Transition name="modal">
      <div v-if="selectedDownload != null" class="modal-bg" @click="selectedDownload = null;">
        <div class="modal-content" @click.stop="">
          <div class="download-title">
            {{ lan == 'en' ? "Download" : "下载" }} {{ getName(selectedDownload, lan) }} {{ lan == 'en' && selectedDownload.currentVerStrAlt ? selectedDownload.currentVerStrAlt : selectedDownload.currentVerStr }}
            <Tooltip
              v-if="lan == 'zh' && getTooltipType(selectedDownload)"
              :in-card="false"
              @show-tooltip="(obj)=>tooltipMouseEnter(obj)"
              @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
            >
              <Icon name="question" class="icon button-shift" style="vertical-align: middle; cursor: help;" />
              <template #popper>
                <span v-if="getTooltipType(selectedDownload) === 'ios'" style="text-align: left; display: block;">
                  本作品为 iOS 版，提供 .ipa 安装文件，需使用 AltStore、SideStore、Sideloadly 等侧载工具，配合 Apple ID 对应用进行签名后安装。<br><br>
                  使用免费 Apple ID 签名的应用，有效期通常为 7 天，到期后需重新签名才能继续使用；免费账号还存在同时安装应用数量等限制。通过付费 Apple Developer 账号签名的应用，有效期最长可达 1 年。<br><br>
                  每次签名（包括到期后的重新签名）通常需要一台 Windows 或 macOS 电脑。使用 Windows 电脑时，需预先安装官方安装包版本（非 Microsoft Store 版本）的 iTunes 以及官方版本的 iCloud。<br><br>
                  首次使用侧载工具时，请按照其官方安装指南完成必要的设备信任、配对及开发者模式设置（iOS 16 及以上版本通常需要启用开发者模式）。
                </span>
                <span v-else-if="isPhoneDevice() && getTooltipType(selectedDownload) === 'apk'" style="text-align: left; display: block;">
                  本作品为 Android 版，提供 .apk 文件，可在安卓手机上直接安装运行。<br><br>
                  下载 APK 文件后，请在文件管理器中找到该文件并点击打开，按照系统提示完成安装。若系统提示阻止安装，请前往手机「设置」，为当前使用的文件管理器等应用开启「允许安装未知应用」权限。不同 Android 版本及手机品牌的设置路径可能有所差异。<br><br>
                  在部分较新系统上，安装非应用商店来源的应用还可能触发额外的安全验证；安装前可暂时断开网络连接（关闭 Wi-Fi 与移动数据），通常能跳过大部分验证步骤，安装完成后再恢复网络；或按照系统提示完成相应操作。
                </span>
                <span v-else-if="isPhoneDevice()" style="text-align: left; display: block;">
                  您当前正在使用手机浏览本页面。本作品为电脑平台设计，通常无法在手机上直接运行。<br><br>
                  如需游玩，可将文件传输至电脑上运行；也可以尝试在手机上借助 PC 模拟器（如最新版盖世游戏、GameNative）运行电脑版，但部分作品可能出现画面故障或无法运行。<br><br>
                  参考教程：<a href="https://www.marioforever.net/thread-3885-1-1.html" target="_blank" rel="noopener noreferrer">https://www.marioforever.net/thread-3885-1-1.html</a>
                </span>
                <template v-else>
                  <span v-if="getTooltipType(selectedDownload) === 'installer'" style="text-align: left; display: block;">
                    本作品以安装程序形式提供，需运行安装程序完成安装，建议选择非系统盘作为安装路径。<br>
                    安装完成后，打开桌面快捷方式即可启动游戏。
                  </span>
                  <span v-else-if="getTooltipType(selectedDownload) === 'exe'" style="text-align: left; display: block;">
                    本作品为可执行文件（.exe），可以直接打开运行。<br>
                    建议将其放在一个独立文件夹中，避免与其他作品的文件混合存放，不要将文件放在桌面。
                  </span>
                  <span v-else-if="getTooltipType(selectedDownload) === 'apk'" style="text-align: left; display: block;">
                    本作品为 Android 版，提供 .apk 安装文件，为安卓设备专用，电脑无法直接运行。<br>
                    请将文件传输至安卓手机或平板，在文件管理器中找到该文件并点击安装；如确需在电脑上运行，可使用 Android 模拟器。
                  </span>
                  <span v-else-if="getTooltipType(selectedDownload) === 'macos'" style="text-align: left; display: block;">
                    本作品为 macOS 版，macOS 作品分为 .dmg 磁盘映像或 .app 应用程序两种格式。<br><br>
                    若为 .dmg 文件：双击挂载磁盘映像，然后将游戏图标拖入「应用程序（Applications）」文件夹即可完成安装。<br><br>
                    若为 .app 应用程序（通常以压缩包形式提供）：请先解压，解压后直接双击 .app 即可运行；也可以将其拖入「应用程序（Applications）」文件夹以便管理。<br><br>
                    如果首次启动时 macOS 提示无法打开游戏或无法验证开发者，请按照以下步骤操作：<br><br>
                    1. 尝试打开游戏，在弹出的安全提示中点击「完成」。<br>
                    2. 打开「系统设置 → 隐私与安全性」，向下滚动至「安全性」区域。<br>
                    3. 找到关于该游戏被阻止打开的提示，点击「仍要打开」。<br>
                    4. 根据提示进行确认，必要时输入管理员密码，即可完成首次启动。之后通常无需重复此操作。
                  </span>
                  <span v-else-if="getTooltipType(selectedDownload) === 'linux'" style="text-align: left; display: block;">
                    本作品为 Linux 版。如下载的是压缩包，请先解压到用户目录（例如主文件夹）下。<br><br>
                    如系统提示文件不可执行，可在终端中进入作品所在目录，执行 chmod +x 文件名 为其赋予执行权限。<br><br>
                    随后双击启动主程序即可；若双击无法启动，请检查文件管理器是否设置为直接运行可执行文件，或在终端中进入作品所在目录执行 ./文件名 启动。
                  </span>
                  <span v-else-if="getTooltipType(selectedDownload) === 'flash'" style="text-align: left; display: block;">
                    游玩本作需使用 Adobe Flash Player 或 Ruffle。
                  </span>
                  <span v-else style="text-align: left; display: block;">
                    本作品以压缩包形式提供，需使用解压软件（如 7-Zip）解压。<br>
                    请将所有文件解压至一个单独文件夹，避免与其他作品的文件混合存放，不要将文件放在桌面。<br>
                    解压完成后，打开生成的 .exe 文件即可启动游戏。
                  </span>
                </template>
              </template>
            </Tooltip>
          </div>
          <div v-if="selectedDownload.currentVer && selectedDownload.currentVer.repacker" class="italic">
            {{ lan == "en" ? `Repackaged by ${selectedDownload.currentVer.repacker_alt ? selectedDownload.currentVer.repacker_alt : selectedDownload.currentVer.repacker}.` : `该版本由 ${selectedDownload.currentVer.repacker} 重打包。` }}
            <Tooltip
              v-if="lan == 'zh'"
              :in-card="false"
              @show-tooltip="(obj)=>tooltipMouseEnter(obj)"
              @hide-tooltip="(obj) => tooltipMouseLeave(obj)"
            >
              <Icon name="question" class="icon button-shift" style="vertical-align: middle; cursor: help;" />
              <template #popper>
                <span style="text-align: left; display: block;">
                  重打包作品即由非原作者打包的 Mario Forever 作品。由于一些老作品的原下载链接已失效，作者提供的压缩包已经失传，而部分吧友的电脑中可能仍有存留，经考虑后，决定开放收录此类作品。<br>
                  <br>
                  重打包作品收录的原则是：<br>
                  1. 只收录原压缩包已失传的作品；<br>
                  2. 作品内容（包括游戏本体、自带文档、BGM 等）不得被篡改；<br>
                  3. 不影响游戏游玩的文件（BGM 除外）在保证不破坏游戏本体完整性的前提下可以缺失，但不得随意增删文件；<br>
                  4. 重打包的作品不应包含游玩过的存档文件。
                </span>
              </template>
            </Tooltip>
          </div>
          <div v-if="fileSizeLoading || selectedFileSize" class="file-size-info">
            <span v-if="selectedFileSize" class="file-size-text">{{ lan == 'en' ? 'File size' : '游戏大小' }}: {{ selectedFileSize }}</span>
            <span v-else-if="fileSizeLoading" class="file-size-loading">{{ lan == 'en' ? 'Fetching file size...' : '获取游戏大小中...' }}</span>
          </div>
          <div class="button-line">
            <a
              class="download"
              v-if="shouldShowResourceLink(selectedDownload)"
              :href="getResourceDirectUrl(selectedDownload)"
              target="_blank"
            >{{ lan == "en" ? "Community File Hub" : "社区资源站" }}</a>
            <template v-for="entry in getDownloadEntriesForView(selectedDownload)" :key="entry.url">
              <a class="download" :href="entry.url" target="_blank">{{ entry.desc }}</a>
              <ClipboardButton
                v-if="entry.code"
                :code="entry.code"
                :link="entry.url"
                :lan="lan"
              ></ClipboardButton>
            </template>
          </div>
          <div v-if="hasDataDownload(selectedDownload)" class="button-line" style="margin-top: 8px;">
            <span class="download-title">{{ lan == 'en' ? `Download ${getName(selectedDownload, lan)} ${selectedDownload.currentVerStrAlt || selectedDownload.currentVerStr || ''} Data` : `下载 ${getName(selectedDownload, lan)} ${selectedDownload.currentVerStr || ''} 数据包` }}</span>
          </div>
          <div v-if="hasDataDownload(selectedDownload) && (fileSizeLoading || selectedDataFileSize)" class="file-size-info">
            <span v-if="selectedDataFileSize" class="file-size-text">{{ lan == 'en' ? 'Data file size' : '数据包大小' }}: {{ selectedDataFileSize }}</span>
            <span v-else-if="fileSizeLoading" class="file-size-loading">{{ lan == 'en' ? 'Fetching data file size...' : '获取数据包大小中...' }}</span>
          </div>
          <div v-if="hasDataDownload(selectedDownload)" class="button-line">
            <template v-if="showDataDownloadLink(selectedDownload) || getDataResourceURL(selectedDownload, lan)">
              <a
                class="download"
                v-if="getDataResourceURL(selectedDownload, lan)"
                :href="getDataResourceDirectUrl(selectedDownload)"
                target="_blank"
              >{{ lan == "en" ? "Community File Hub" : "社区资源站" }}</a>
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
            <ul v-if="lan == 'zh'">
              <li v-for="video in (selectedVideo.video_zh || selectedVideo.video || [])" :key="Object.keys(video)[0] + (Object.values(video)[0] || '')">
                <a :href="Object.values(video)[0]" target="_blank">{{ Object.keys(video)[0] }} ({{ getVideoDesc(Object.values(video)[0], lan) }})</a>
              </li>
            </ul>
            <ul v-if="lan == 'en'">
              <li v-for="video in (selectedVideo.video_en || selectedVideo.video || [])" :key="Object.keys(video)[0] + (Object.values(video)[0] || '')">
                <a :href="Object.values(video)[0]" target="_blank">{{ Object.keys(video)[0] }} ({{ getVideoDesc(Object.values(video)[0], lan) }})</a>
              </li>
            </ul>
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
            <a
              class="download"
              :href="tiebaDialog.originalUrl"
              target="_blank"
              @click="tiebaDialog = null;"
            >
              {{ lan == 'en' ? 'Baidu Tieba (tieba.baidu.com)' : '百度贴吧源站' }}
            </a>
            <a
              class="download"
              :href="tiebaDialog.archiveUrl"
              target="_blank"
              @click="tiebaDialog = null;"
            >
              {{ lan == 'en' ? 'Tieba Archive (archive.marioforever.net)' : '社区备份站' }}
            </a>
          </div>
        </div>
      </div>
    </Transition>

    <FullscreenModal
      :show="selectedGameDetail != null"
      :game="selectedGameDetail"
      :lan="lan"
      category="mf-games"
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
/* vue3-carousel sets `.carousel { z-index: 1 }`, which lifts the gallery above
   the legacy design's fixed buttons (back to top / dark mode / settings).
   Drop the stacking layer so those buttons stay on top. */
:deep(.carousel) {
  z-index: auto;
}

:deep(.carousel__prev) {
  margin-left: 8px;
}

:deep(.carousel__next) {
  margin-right: 8px;
}

.placeholder {
  padding: 0.5em 0;
  color: #666;
}

.entry-gallery {
  margin-top: 0.4em;
  background-color: #f5f5f5;
  overflow: hidden;
}

.entry-gallery.single-image {
  max-height: 400px;
}

.entry-gallery.is-wide :deep(.carousel__slide) {
  aspect-ratio: 4 / 3;
}

.entry-gallery.single-image .entry-image {
  width: 100%;
  max-height: 400px;
  object-fit: contain;
}

body.dark .entry-gallery {
  background-color: #2a2a2a;
}

.entry-image {
  width: 100%;
  height: auto;
  object-fit: cover;
  display: block;
}

.entry-gallery.is-wide .entry-image {
  height: 100%;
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

.button-line {
  margin-top: .5em;
}

.italic {
  font-style: italic;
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

.button-shift {
  transform: translateY(-1px);
}

.icon {
  color: #000;
  width: 16px;
  height: 16px;
  display: inline-block;
  vertical-align: middle;
}
</style>
