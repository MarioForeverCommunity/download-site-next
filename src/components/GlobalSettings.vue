<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import { getLanguage, getUseDirectLink, getShowFileSize, getDefaultSort, setDefaultSort, getPageSize, setPageSize, getGalleryAutoplay, setGalleryAutoplay, downloadOptions } from '../util/GlobalSettingsUtil.js';
import { MAX_PAGE_SIZE, MIN_PAGE_SIZE, PAGE_SIZE_PRESETS, PAGE_SIZE_STEP, normalizePageSize } from '../util/PageSizeRules.js';
import DesignSwitch from './DesignSwitch.vue';
import Icon from './icons/Icon.vue';
import { disableScroll, enableScroll } from '../util/ScrollLock.js';
import { useBackGuard } from '../util/useBackGuard.js';

const lan = ref(getLanguage());
const showSettings = ref(false);
const useDirectLink = getUseDirectLink();
const showFileSize = getShowFileSize();
const defaultSort = getDefaultSort();
const pageSize = getPageSize();
const galleryAutoplay = getGalleryAutoplay();

// 临时值：弹框内编辑，确定后提交，取消则丢弃
const tempUseDirectLink = ref(false);
const tempShowFileSize = ref(true);
const tempDefaultSort = ref('date_desc');
const tempPageSizeInput = ref('50');
const tempShowAll = ref(false);
const tempGalleryAutoplay = ref(3000);
const tempHideInvalid = ref(false);
const tempFileHubOnly = ref(false);

const sortOptions = [
  { value: "name_asc", labelZh: "名称正序", labelEn: "Name (A to Z)" },
  { value: "name_desc", labelZh: "名称倒序", labelEn: "Name (Z to A)" },
  { value: "author_asc", labelZh: "作者正序", labelEn: "Author (A to Z)" },
  { value: "author_desc", labelZh: "作者倒序", labelEn: "Author (Z to A)" },
  { value: "date_asc", labelZh: "日期正序", labelEn: "Date (oldest first)" },
  { value: "date_desc", labelZh: "日期倒序", labelEn: "Date (newest first)" },
];

const normalizedTempPageSize = computed(() => normalizePageSize(tempPageSizeInput.value));

function normalizeLegacyPageSizeInput() {
  if (tempShowAll.value) return;
  tempPageSizeInput.value = String(normalizedTempPageSize.value ?? 50);
}

function selectLegacyPageSize(value) {
  tempShowAll.value = false;
  tempPageSizeInput.value = String(value);
}

// 与新版设计的全局设置共用同一项（localStorage 的 galleryAutoplay），0 表示不自动切换
const galleryAutoplayOptions = [
  { value: 0, labelZh: "关闭", labelEn: "Off" },
  { value: 3000, labelZh: "3 秒", labelEn: "3 s" },
  { value: 5000, labelZh: "5 秒", labelEn: "5 s" },
  { value: 8000, labelZh: "8 秒", labelEn: "8 s" },
];

// 监听语言切换事件
const handleLanguageChanged = (event) => {
  const nextLan = event?.detail?.language || getLanguage();
  lan.value = nextLan;
};

onMounted(() => {
  window.addEventListener('custom-language-changed', handleLanguageChanged);
  window.addEventListener('language-changed', handleLanguageChanged);
});

onBeforeUnmount(() => {
  window.removeEventListener('custom-language-changed', handleLanguageChanged);
  window.removeEventListener('language-changed', handleLanguageChanged);
});

function toggleSettings() {
  showSettings.value = !showSettings.value;
  if (showSettings.value) {
    tempUseDirectLink.value = useDirectLink.value;
    tempShowFileSize.value = showFileSize.value;
    tempDefaultSort.value = defaultSort.value;
    tempShowAll.value = pageSize.value === 0;
    tempPageSizeInput.value = String(pageSize.value === 0 ? 50 : pageSize.value);
    tempGalleryAutoplay.value = galleryAutoplay.value;
    tempHideInvalid.value = downloadOptions.hideInvalid;
    tempFileHubOnly.value = downloadOptions.fileHubOnly;
    disableScroll();
  } else {
    enableScroll();
  }
}

function confirmSettings() {
  useDirectLink.value = tempUseDirectLink.value;
  showFileSize.value = tempShowFileSize.value;
  setDefaultSort(tempDefaultSort.value);
  setPageSize(tempShowAll.value ? 0 : normalizedTempPageSize.value ?? 50);
  setGalleryAutoplay(tempGalleryAutoplay.value);
  downloadOptions.hideInvalid = tempHideInvalid.value;
  downloadOptions.fileHubOnly = tempFileHubOnly.value;
  showSettings.value = false;
  enableScroll();
}

function cancelSettings() {
  showSettings.value = false;
  enableScroll();
}

// Android 返回键关闭设置弹框，与「取消」按钮走同一条路径
useBackGuard(() => showSettings.value, cancelSettings);
</script>

<template>
  <button class="icon-inner settings-btn" @click="toggleSettings" title="设置">
    <Icon name="settings" class="settings-glyph" />
  </button>

  <Transition name="modal">
    <div v-if="showSettings" class="modal-bg">
      <div class="modal-content">
        <div class="settings-header">
          <h3>{{ lan === 'zh' ? '全局设置' : 'Global Settings' }}</h3>
        </div>
        <div class="settings-body">
          <div class="settings-item">
            <span>{{ lan === 'zh' ? '默认排序' : 'Default Sort' }}</span>
            <select v-model="tempDefaultSort" class="settings-sort-select">
              <option v-for="opt in sortOptions" :key="opt.value" :value="opt.value">
                {{ lan === 'zh' ? opt.labelZh : opt.labelEn }}
              </option>
            </select>
          </div>
          <div class="settings-item settings-item-page-size">
            <span>{{ lan === 'zh' ? '每页显示条数' : 'Records per page' }}</span>
            <div class="legacy-page-size-control">
              <div class="legacy-page-size-row">
                <input
                  v-model="tempPageSizeInput"
                  class="legacy-page-size-input"
                  type="number"
                  inputmode="numeric"
                  :min="MIN_PAGE_SIZE"
                  :max="MAX_PAGE_SIZE"
                  :step="PAGE_SIZE_STEP"
                  :disabled="tempShowAll"
                  :aria-label="lan === 'zh' ? '每页显示条数' : 'Records per page'"
                  @change="normalizeLegacyPageSizeInput"
                >
                <label class="legacy-page-size-all">
                  <input v-model="tempShowAll" type="checkbox">
                  <span>{{ lan === 'zh' ? '全部显示' : 'Show all' }}</span>
                </label>
              </div>
              <div
                class="legacy-page-size-presets"
                role="group"
                :aria-label="lan === 'zh' ? '每页显示条数快捷选择' : 'Records per page presets'"
              >
                <button
                  v-for="size in PAGE_SIZE_PRESETS"
                  :key="size"
                  type="button"
                  class="legacy-page-size-preset"
                  :class="{ on: !tempShowAll && normalizedTempPageSize === size }"
                  :aria-pressed="!tempShowAll && normalizedTempPageSize === size"
                  @click="selectLegacyPageSize(size)"
                >
                  {{ lan === 'zh' ? `${size} 条` : size }}
                </button>
              </div>
            </div>
          </div>
          <div class="settings-item">
            <span>{{ lan === 'zh' ? '图集自动播放间隔' : 'Gallery autoplay' }}</span>
            <select v-model="tempGalleryAutoplay" class="settings-sort-select">
              <option v-for="opt in galleryAutoplayOptions" :key="opt.value" :value="opt.value">
                {{ lan === 'zh' ? opt.labelZh : opt.labelEn }}
              </option>
            </select>
          </div>
          <label class="settings-item">
            <input type="checkbox" v-model="tempUseDirectLink" />
            <span>{{ lan === 'zh' ? '资源站使用直链' : 'Use direct link for Community File Hub' }}</span>
          </label>
          <label class="settings-item">
            <input type="checkbox" v-model="tempShowFileSize" />
            <span>{{ lan === 'zh' ? '显示文件大小' : 'Show file sizes' }}</span>
          </label>
          <label class="settings-item">
            <input type="checkbox" v-model="tempHideInvalid" />
            <span>{{ lan === 'zh' ? '禁用无效链接' : 'Hide invalid links' }}</span>
          </label>
          <label class="settings-item">
            <input type="checkbox" v-model="tempFileHubOnly" />
            <span>{{ lan === 'zh' ? '仅保留社区资源站下载链接' : 'Keep only Community File Hub downloads' }}</span>
          </label>
          <div class="settings-item settings-item-design">
            <span>{{ lan === 'zh' ? '界面设计' : 'Interface' }}</span>
            <DesignSwitch
              current="legacy"
              variant="row"
              :label="lan === 'zh' ? '切换到新版设计' : 'Switch to new design'"
            />
          </div>
        </div>
        <div class="settings-footer">
          <button class="md-button md-button-secondary" @click="cancelSettings">{{ lan === 'zh' ? '取消' : 'Cancel' }}</button>
          <button class="md-button" @click="confirmSettings">{{ lan === 'zh' ? '确定' : 'OK' }}</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
  .icon-inner {
    color: #000;
    display: inline-block;
    vertical-align: middle;
    margin: 2px;
  }

  .settings-btn {
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 44px;
    height: 44px;
    background-color: #afdcff;
    box-shadow: rgba(0, 0, 0, 0.2) 1px 1px 2px;
    font-size: 22px;
    border-radius: 50%;
    transition: all 250ms;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .settings-btn:hover {
    background-color: #97ccf5;
    box-shadow: rgba(0, 0, 0, 0.2) 1px 1px 2px;
    color: rgba(0, 0, 0, 0.65);
    transform: translateY(-3px);
  }

  .settings-glyph {
    width: 20px;
    height: 20px;
  }

  body.dark .settings-btn {
    background-color: #555 !important;
    color: #bbb;
  }

  body.dark .settings-btn:hover {
    background-color: #444 !important;
    color: #999;
  }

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
    transition: opacity 0.3s ease;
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
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
    width: 90vw;
    max-width: 340px;
    max-height: 80vh;
    padding: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
  }

  .settings-header {
    padding: 1em 1.2em 0.6em;
    border-bottom: 1px solid #eee;
  }

  .settings-header h3 {
    margin: 0;
    font-size: 1.15em;
  }

  .settings-body {
    padding: 1em 1.2em;
    overflow-y: auto;
    flex: 1;
  }

  .settings-item {
    display: flex;
    align-items: center;
    gap: .5em;
    cursor: pointer;
    user-select: none;
    font-size: 0.95em;
  }

  .settings-item input {
    cursor: pointer;
  }

  .settings-item + .settings-item {
    margin-top: .9em;
  }

  .settings-item-page-size {
    display: block;
    cursor: default;
  }

  .legacy-page-size-control {
    margin-top: .5em;
  }

  .legacy-page-size-row {
    display: flex;
    align-items: center;
    gap: .6em;
  }

  .settings-item .legacy-page-size-input {
    width: 92px;
    height: 32px;
    padding: 0 .55em;
    border: 1px solid #cfd4db;
    border-radius: 5px;
    outline: none;
    background: #fff;
    color: #4e6e8e;
    font: inherit;
    font-variant-numeric: tabular-nums;
    cursor: text;
  }

  .legacy-page-size-input:hover:not(:disabled),
  .legacy-page-size-input:focus {
    border-color: #008cff;
  }

  .legacy-page-size-input:disabled {
    opacity: .55;
    cursor: not-allowed;
  }

  .legacy-page-size-all {
    display: inline-flex;
    align-items: center;
    gap: .35em;
    cursor: pointer;
  }

  .legacy-page-size-presets {
    display: flex;
    flex-wrap: wrap;
    gap: .45em;
    margin-top: .5em;
  }

  .legacy-page-size-preset {
    min-width: 50px;
    height: 28px;
    padding: 0 .7em;
    border: 1px solid #cfd4db;
    border-radius: 999px;
    background: #fff;
    color: #4e6e8e;
    font: inherit;
    font-size: .88em;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }

  .legacy-page-size-preset:hover {
    border-color: #008cff;
    background: #f3f9ff;
    color: #245f91;
  }

  .legacy-page-size-preset.on {
    border-color: #008cff;
    background: #e6f4ff;
    color: #0068c4;
    font-weight: 600;
  }

  /* Interface design row: the label and the switch button share one line, with
     the button on the right. It must be allowed to shrink so a long label never
     pushes it past the dialog's edge. */
  .settings-item-design {
    display: flex;
    align-items: center;
    gap: .6em;
    cursor: default;
  }

  .settings-item-design > span {
    flex: 0 1 auto;
    min-width: 0;
  }

  .settings-item-design > :deep(.design-switch),
  .settings-item-design > .design-switch {
    flex: 0 1 auto;
    width: auto;
    max-width: 62%;
    min-width: 0;
    margin-top: 0;
    margin-left: auto;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .settings-sort-select {
    margin-left: auto;
    cursor: pointer;
    color: #4e6e8e;
    display: inline-block;
    border: 1px solid #cfd4db;
    border-radius: 5px;
    outline: none;
    padding: .3em .4em;
  }

  .settings-sort-select:hover,
  .settings-sort-select:focus {
    cursor: pointer;
    border-color: #008cff;
  }

  .settings-footer {
    display: flex;
    justify-content: flex-end;
    padding: .8em 1.2em;
    border-top: 1px solid #eee;
  }

  .settings-footer .md-button {
    font-size: 0.9em;
    padding: 0.4em 1em;
  }

  .md-button {
    color: white;
    cursor: pointer;
    background-color: #008cff;
    padding: .5em;
    border-radius: .5em;
    margin-right: .5em;
    margin: .25em;
    display: inline-block;
  }

  .md-button:hover,
  .md-button:focus {
    background-color: #30acff;
    text-decoration: none;
    color: white;
  }

  .md-button:active {
    background-color: #007cdf;
  }

  .md-button-secondary {
    background-color: #eee;
    color: #555;
    border-color: #ccc;
  }

  .md-button-secondary:hover,
  .md-button-secondary:focus {
    background-color: #ddd;
    color: #555;
  }

  /* Dark mode（对齐 MfGames 标签筛选弹框） */
  body.dark .modal-content {
    background-color: #2a2a2a !important;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  }

  body.dark .settings-header {
    border-bottom-color: #444;
  }

  body.dark .settings-footer {
    border-top-color: #444;
  }

  body.dark .settings-item .legacy-page-size-input {
    border-color: #555;
    background: #333;
    color: #ddd;
  }

  body.dark .legacy-page-size-input:hover:not(:disabled),
  body.dark .legacy-page-size-input:focus {
    border-color: #4da3ff;
  }

  body.dark .legacy-page-size-preset {
    border-color: #555;
    background: #333;
    color: #bbb;
  }

  body.dark .legacy-page-size-preset:hover {
    border-color: #4da3ff;
    background: #3a4652;
    color: #f0f0f0;
  }

  body.dark .legacy-page-size-preset.on {
    border-color: #4da3ff;
    background: #1f3d57;
    color: #f0f0f0;
  }

  body.dark .md-button-secondary {
    background-color: #3a3a3a !important;
    color: #bbb !important;
    border-color: #555 !important;
  }

  body.dark .md-button-secondary:hover {
    background-color: #444 !important;
    color: #bbb !important;
  }
</style>
