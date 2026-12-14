<script setup>
import { computed } from "vue";
import Icon from "./icons/Icon.vue";
import { getName, getAuthorList, hasDownloadableContent } from "../util/GameUtil.js";
import { getVariantDisplayName } from "../util/useAssetsList.js";
import { getAssetSource } from "../util/AssetUtil.js";
import { sourceName } from "../config.js";
import Tooltip from "./ToolTip.vue";
import SearchHighlight from "./SearchHighlight.vue";

const props = defineProps({
  asset: {
    type: Object,
    required: true
  },
  getAssetImage: {
    type: Function,
    required: false,
    default: () => null
  },
  lan: {
    type: String,
    default: "zh"
  },
  downloadHref: { type: String, default: null },
  // Search needle of the catalog page; highlights the printed name / authors.
  query: {
    type: String,
    default: ""
  }
});

const emit = defineEmits(['selectDownload', 'showTooltip', 'hideTooltip', 'showTiebaDialog', 'openModal']);

const handleImageError = (event) => {
  event.target.parentElement.style.display = 'none';
};

const getAssetImage = () => {
  return props.getAssetImage ? props.getAssetImage(props.asset) : null;
};

const source = computed(() => getAssetSource(props.asset, props.lan));

const getAssetSourceDesc = () => {
  const link = source.value?.url;
  if (!link) {
    return null;
  }
  for (const entry of sourceName) {
    if (link.match(entry.domain)) {
      return props.lan === 'en'
        ? (entry.desc_en || entry.desc_zh)
        : (entry.desc_zh || entry.desc_en);
    }
  }
  return null;
};

const handleSourceClick = (event) => {
  const sourceUrl = source.value?.url;
  if (sourceUrl && sourceUrl.includes('tieba.baidu.com/p/')) {
    const postId = sourceUrl.match(/\/p\/(\d+)/);
    if (postId) {
      const tid = parseInt(postId[1]);
      if (tid > 6856592056) {
        return;
      }
      event.preventDefault();
      emit('showTiebaDialog', {
        originalUrl: sourceUrl,
        archiveUrl: `https://archive.marioforever.net/post/${postId[1]}`
      });
    }
  }
};

const getTypeLabel = (type) => {
  const types = {
    engine: props.lan === 'en' ? 'Engine' : '引擎',
    addon: props.lan === 'en' ? 'Addon' : '拓展',
    editor: props.lan === 'en' ? 'Editor' : '编辑器',
    effect: props.lan === 'en' ? 'Effect' : '特效',
    sprite: props.lan === 'en' ? 'Sprite' : '素材',
    tool: props.lan === 'en' ? 'Tool' : '工具',
    mwtool: props.lan === 'en' ? 'MW Tool' : 'MW工具'
  };
  return types[type] || type;
};

const getTypeClass = (type) => {
  const classes = {
    engine: 'engine-dot',
    addon: 'addon-dot',
    editor: 'editor-dot',
    effect: 'effect-dot',
    sprite: 'sprite-dot',
    tool: 'tool-dot',
    mwtool: 'mwtool-dot'
  };
  return classes[type] || '';
};

const getTypeTooltip = (type) => {
  const tooltips = {
    engine: props.lan === 'en' ? 'Engine' : '制作模板 (引擎)',
    addon: props.lan === 'en' ? 'Addon' : '拓展资源',
    editor: props.lan === 'en' ? 'Editor' : '编辑器',
    effect: props.lan === 'en' ? 'Effect' : '特效',
    sprite: props.lan === 'en' ? 'Sprite' : '素材',
    tool: props.lan === 'en' ? 'Tool' : '工具程序',
    mwtool: props.lan === 'en' ? 'Tool (Mario Worker)' : '工具 (Mario Worker)'
  };
  return tooltips[type] || type;
};

const getVersionString = () => {
  if (props.asset.currentVer && props.asset.currentVer.ver) {
    return props.asset.currentVer.ver;
  }
  return '';
};

const getDateString = () => {
  if (props.asset.currentVer && props.asset.currentVer.date) {
    const date = props.asset.currentVer.date;
    if (typeof date === 'string') {
      return date;
    }
    return date.toISOString().split('T')[0];
  }
  return '';
};

const getVariantName = () => {
  if (!props.asset._variantName) return null;
  return getVariantDisplayName(props.asset, props.asset._variantName, props.lan);
};

const getAssetDescription = (asset) => {
  if (props.lan === "en" && asset.description_alt) return asset.description_alt;
  return asset.description;
};
</script>

<template>
  <div class="container card">
    <div class="first-line">
      <div class="asset-name" @click="$emit('openModal', asset)">
        <SearchHighlight :text="getName(asset, 'zh')" :query="query" /><span v-if="getVariantName()" class="asset-variant"> ({{ getVariantName() }})</span>
      </div>
      <div class="asset-version" v-if="getVersionString()">
        <span>{{ getVersionString() }}</span>
      </div>
    </div>
    <div class="body-line">
      <div class="asset-date">
        <Tooltip>
          <span class="dot" :class="getTypeClass(asset.type)"><span class="dot-text">{{ getTypeLabel(asset.type) }}</span></span>
          <template #popper>{{ getTypeTooltip(asset.type) }}</template>
        </Tooltip>
        <span v-if="getDateString()">{{ getDateString() }}</span>
      </div>
      <p v-if="asset.description">{{ getAssetDescription(asset) }}</p>
    </div>
    <div class="asset-image" v-if="$slots.image || getAssetImage()">
      <slot name="image">
        <img
          :src="getAssetImage()"
          :alt="getName(asset, 'zh')"
          loading="lazy"
          decoding="async"
          @error="handleImageError"
        />
      </slot>
    </div>
    <div class="last-line-padding">
      &nbsp;
    </div>
    <div class="last-line">
      <div class="asset-author">
        <Tooltip>
          <span class="inline-block author-ellipsis">
            <Icon name="user" class="icon author-icon"></Icon>
            <span class="author-text">
              <template v-if="typeof getAuthorList(asset, props.lan) == 'string'">
                <SearchHighlight :text="getAuthorList(asset, props.lan)" :query="query" />
              </template>
              <template v-else>
                <span
                  class="inline-block"
                  v-for="(author, authorindex) in getAuthorList(asset, props.lan)"
                  :key="author + authorindex"
                >
                  <SearchHighlight :text="author" :query="query" /><span v-if="authorindex != getAuthorList(asset, props.lan).length - 1">,&nbsp;</span>
                </span>
              </template>
            </span>
          </span>
          <template #popper>
            <span>
              <span v-if="typeof getAuthorList(asset, props.lan) == 'string'">{{ getAuthorList(asset, props.lan) }}</span>
              <template v-else>
                <span v-for="(author, authorindex) in getAuthorList(asset, props.lan)" :key="author + authorindex">
                  {{ author }}<span v-if="authorindex != getAuthorList(asset, props.lan).length - 1">, </span>
                </span>
              </template>
            </span>
          </template>
        </Tooltip>
      </div>
      <div class="asset-options">
        <Tooltip v-if="source">
          <a :href="source.url" target="_blank" @click="handleSourceClick">
            <Icon name="link" class="icon button" :class="{ invalid: source.invalid }"></Icon>
          </a>
          <template #popper>
            <span class="content-center">
              {{ props.lan === 'en' ? 'Source' : '发布页' }}
              <span v-if="getAssetSourceDesc()" class="small"><br>({{ getAssetSourceDesc() }})</span>
            </span>
          </template>
        </Tooltip>
        <Tooltip v-if="asset.repo">
          <a :href="asset.repo" target="_blank">
            <Icon name="github" class="icon button"></Icon>
          </a>
          <template #popper>{{ props.lan === 'en' ? 'Source Code' : '源代码' }}</template>
        </Tooltip>
        <Tooltip v-if="hasDownloadableContent(asset)">
          <a
            v-if="downloadHref"
            :href="downloadHref"
            target="_blank"
            rel="noopener"
          >
            <Icon name="download" class="icon button"></Icon>
          </a>
          <Icon
            v-else
            name="download"
            class="icon button"
            @click="$emit('selectDownload', asset)"
          ></Icon>
          <template #popper>{{ props.lan === 'en' ? 'Download' : '下载链接' }}</template>
        </Tooltip>
      </div>
    </div>
  </div>
</template>

<style scoped>
  @import "../assets/general.css";
</style>

<style scoped>
  .card {
    box-sizing: border-box;
    display: block;
    position: relative;
    padding: 1em;
    width: 100%;
    height: 100%;
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
  }

  .asset-image {
    width: 100%;
    margin-top: 0.4em;
    overflow: hidden;
    background-color: #f5f5f5;
  }

  .asset-image img {
    width: 100%;
    height: auto;
    display: block;
    object-fit: cover;
  }

  .icon {
    color: #000;
    width: 16px;
    height: 16px;
    margin-left: 5px;
    display: inline-block;
    vertical-align: middle;
  }

  .icon.invalid{
    color: #ccc;
  }

  /* Keep invalid links grey while hovered: `.button:hover` has the same
     specificity and would otherwise jump the icon to near-black. */
  .icon.invalid:hover,
  .icon.invalid:focus {
    color: #ccc;
  }

  .author-icon {
    margin-left: 0;
    margin-right: 3px;
  }

  .author-text {
    display: inline-block;
    vertical-align: middle;
    position: relative;
  }

  .asset-name {
    display: inline-block;
    vertical-align: top;
    line-height: 1.25em;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    cursor: pointer;
  }

  .asset-name:hover {
    text-decoration: underline;
  }

  .asset-version {
    display: inline-flex;
    vertical-align: top;
    line-height: 1.25em;
    flex-shrink: 0;
  }

  .first-line {
    width: 100%;
    vertical-align: top;
    margin-bottom: 0.1em;
    display: flex;
    justify-content: space-between;
  }

  .asset-date {
    font-size: 0.9em;
    color: #666;
  }

  .asset-date > :not(:first-child) .dot {
    margin-left: 4px;
  }

  .asset-variant {
    color: #666;
  }

  .last-line-padding {
    padding-bottom: 1em;
    opacity: 0;
    -webkit-user-select: none;
    -khtml-user-select: none;
    -moz-user-select: none;
    -ms-user-select: none;
    -o-user-select: none;
    user-select: none;
  }

  .last-line {
    position: absolute;
    bottom: .5em;
    width: calc(100% - 2em);
    border-top: 1px solid #ccc;
    padding-top: .5em;
  }

  .button {
    border: 1px solid rgba(0, 0, 0, 0);
    padding: 4px;
    border-radius: .25em;
    transition: transform 0.25s ease, box-shadow 0.25s ease;
    cursor: pointer;
    margin-left: 0px;
    margin-right: 0px;
  }

  .button:hover, .button:focus {
    border: 1px solid rgba(0, 0, 0, 0.15);
    box-shadow: rgba(0, 0, 0, 0.1) 2px 2px 6px;
    color: rgba(0, 0, 0, 0.65);
  }

  .button:hover {
    transform: translateY(-1px);
  }

  .button:active {
    background-color: #F0F0F1;
    border: 1px solid rgba(0, 0, 0, 0.15);
    box-shadow: rgba(0, 0, 0, 0.06) 1px 1px 2px;
    color: rgba(0, 0, 0, 0.65);
    transform: translateY(0);
  }

  .asset-options {
    display: inline;
    float: right;
    text-align: right;
  }

  .asset-author {
    display: inline-block;
    margin-top: .1em;
    max-width: calc(100% - 80px);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: top;
    cursor: pointer;
  }

  .author-ellipsis {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: inline-block;
    max-width: 100%;
    vertical-align: top;
  }

  .content-center {
    display: inline-block;
    text-align: center;
  }

  .dot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 1em;
    padding: 0 0.2em;
    border-radius: 0.6em;
    margin-right: 4px;
    vertical-align: middle;
    box-sizing: border-box;
    position: relative;
    text-align: center;
    line-height: 1em;
    transform: translateY(-1px);
  }

  .dot.engine-dot {
    background: #9c27b0;
    border: 1.5px solid #6a1b9a;
  }

  .dot.editor-dot {
    background: #be185d;
    border: 1.5px solid #9d174d;
  }

  .dot.addon-dot {
    background: #2196f3;
    border: 1.5px solid #1565c0;
  }

  .dot.effect-dot {
    background: #00bcd4;
    border: 1.5px solid #0097a7;
  }

  .dot.sprite-dot {
    background: #4caf50;
    border: 1.5px solid #388e3c;
  }

  .dot.tool-dot {
    background: #607d8b;
    border: 1.5px solid #455a64;
  }

  .dot.mwtool-dot {
    background: #ff9800;
    border: 1.5px solid #e65100;
  }

  body.dark .dot.engine-dot,
  body.dark .dot.editor-dot,
  body.dark .dot.addon-dot,
  body.dark .dot.effect-dot,
  body.dark .dot.sprite-dot,
  body.dark .dot.tool-dot,
  body.dark .dot.mwtool-dot {
    background: #bbb;
    border: 0px;
  }

  body.dark .dot.engine-dot .dot-text {
    color: #ab47bc;
  }

  body.dark .dot.editor-dot .dot-text {
    color: #831843;
  }

  body.dark .dot.addon-dot .dot-text {
    color: #2196f3;
  }

  body.dark .dot.effect-dot .dot-text {
    color: #00bcd4;
  }

  body.dark .dot.sprite-dot .dot-text {
    color: #4caf50;
  }

  body.dark .dot.tool-dot .dot-text {
    color: #607d8b;
  }

  body.dark .dot.mwtool-dot .dot-text {
    color: #f87400;
  }

  body.dark .asset-image {
    background-color: #2a2a2a;
  }

  body.dark .asset-ver,
  body.dark .asset-date,
  body.dark .asset-variant {
    color: #888;
  }

  .dot .dot-text {
    color: #fff;
    font-size: 0.75em;
    font-weight: bold;
    letter-spacing: 0.02em;
    pointer-events: none;
    user-select: none;
    line-height: 1;
    white-space: nowrap;
  }

  .rotate-button {
    transition: all 250ms;
  }

  .dropdown:hover .rotate-button {
    transform: rotate(180deg);
  }
</style>
