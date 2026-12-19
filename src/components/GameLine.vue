<script setup>
import { parseVer } from "../util/Misc.js";
import Icon from "./icons/Icon.vue";
import { getSourceLink, getSourceLinkValidity, getSourceDesc, getName, getAuthorList, getAuthorFolderURL, hasDownloadableContent, getMfPlatform } from "../util/GameUtil.js";
import { getSourceIcon } from "../util/SourceUtil.js";
import { showSourceLink } from "../util/GlobalSettingsUtil.js";
import { formatSmwpVersion, normalizeSmwpVersions } from "../util/SmwpCatalog.js";
import Tooltip from "./ToolTip.vue";
import SearchHighlight from "./SearchHighlight.vue";

const props = defineProps({
  game: {
    type: Object,
    required: true
  },
  lan: {
    type: String,
    required: true
  },
  getGameImage: {
    type: Function,
    required: false,
    default: () => null
  },
  // Search needle of the catalog page; highlights the printed name / authors.
  query: {
    type: String,
    default: ""
  }
});

const emit = defineEmits(['selectGame', 'selectVideos', 'showTooltip', 'hideTooltip', 'selectVersion', 'showTiebaDialog', 'showGameDetail', 'selectSmwp']);

const selectVersion = (ver) => {
  // 通过emit事件通知父组件更新版本信息
  emit('selectVersion', {
    ...props.game,
    currentVer: parseVer(ver),
    currentVerStr: Object.keys(ver)[0],
    currentVerStrAlt: parseVer(ver).ver_alt
  });
};

const getImageUrl = () => {
  if (!props.getGameImage) return null;
  return props.getGameImage(props.game);
};

// Known release sites get their own brand mark (YouTube, Bilibili, …); the rest
// keep the generic link icon.
const sourceIconName = () => getSourceIcon(getSourceLink(props.game, props.lan)) || 'link';
// 发布页入口：只受「禁用无效链接」控制，「仅保留社区资源站下载链接」不作用于它
const sourceLinkVisible = () => showSourceLink(
  getSourceLink(props.game, props.lan),
  !getSourceLinkValidity(props.game, props.lan)
);
const smwpVersionText = () => normalizeSmwpVersions(props.game.smwp_ver)
  .join(" / ");
const smwpVersionTitle = () => normalizeSmwpVersions(props.game.smwp_ver)
  .map(formatSmwpVersion)
  .join(" / ");

const handleSourceClick = (event) => {
  const sourceUrl = getSourceLink(props.game, props.lan);
  if (sourceUrl && sourceUrl.includes('tieba.baidu.com/p/')) {
    const postId = sourceUrl.match(/\/p\/(\d+)/);
    if (postId) {
      const tid = parseInt(postId[1]);
      if (tid > 6856592056) {
        // 对于较新的帖子，直接访问，不弹框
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

const handleGameNameClick = () => {
  emit('showGameDetail', props.game);
};

const getDisplayAuthorList = () => {
  const authorList = getAuthorList(props.game, props.lan);
  if (props.game.category === 'mw' && Array.isArray(authorList)) {
    return '合作作品';
  }
  return authorList;
};

const getRepoUrl = () => {
  if (props.game.currentVer && props.game.currentVer.repo) {
    return props.game.currentVer.repo;
  }
  return props.game.repo;
};

const getHomepageUrl = () => {
  if (props.game.category === 'mw') {
    return props.game.homepage || null;
  }
  if (props.game.category === 'mf') {
    if (props.lan === 'zh') {
      return props.game.homepage_zh || props.game.homepage_en || null;
    }
    return props.game.homepage_en || props.game.homepage_zh || null;
  }
  return null;
};

</script>

<template>
  <div class="container game-container">
    <div class="game-name">
      <span class="game-name-link" @click="handleGameNameClick"><SearchHighlight :text="getName(game, lan)" :query="query" /></span>
      <Tooltip v-if="game.type === 'chinese'">
        <span class="dot cn-dot"><span class="cn-text">{{ lan === 'en' ? 'CN' : '国内' }}</span></span>
        <template #popper>{{ lan === 'en' ? 'Chinese' : '国内作品' }}</template>
      </Tooltip>
      <Tooltip v-if="game.type === 'international'">
        <span class="dot en-dot"><span class="en-text">{{ lan === 'en' ? 'INT' : '国外' }}</span></span>
        <template #popper>{{ lan === 'en' ? 'International' : '国外作品' }}</template>
      </Tooltip>
      <Tooltip v-if="game.currentVer && game.currentVer.repacker">
        <Icon name="cube" class="icon"></Icon>
        <template #popper>
          {{ lan == "en" ? "Repackaged Game" : "重打包版本" }}
        </template>
      </Tooltip>
      <!-- MW自带标识 -->
      <Tooltip v-if="game.category === 'mw' && game.has_bundled_smwp">
        <span class="dot mw-dot"><span class="mw-text">专用MW</span></span>
        <template #popper>需专用 MW</template>
      </Tooltip>
      <!-- BGM标识 -->
      <Tooltip v-if="game.category === 'mw' && game.has_bgm">
        <span class="dot bgm-dot"><span class="bgm-text">BGM</span></span>
        <template #popper>需替换或使用自定义 BGM</template>
      </Tooltip>
      <Tooltip v-if="lan == 'zh' && game.category == 'mf' && game.description_zh">
        <Icon name="info" class="icon button-shift"></Icon>
        <template #popper>{{ game.description_zh }}</template>
      </Tooltip>
      <Tooltip v-if="lan == 'en' && game.category == 'mf' && game.description_en">
        <Icon name="info" class="icon button-shift"></Icon>
        <template #popper>{{ game.description_en }}</template>
      </Tooltip>
      <Tooltip v-if="game.category == 'mw' && game.description">
        <Icon name="info" class="icon button-shift"></Icon>
        <template #popper>{{ game.description }}</template>
      </Tooltip>
      <Tooltip v-if="getMfPlatform(game) === 'android'">
        <Icon name="android" class="icon apk-icon platform-icon"></Icon>
        <template #popper>{{ lan === 'en' ? 'Android' : '安卓版' }}</template>
      </Tooltip>
      <Tooltip v-if="getMfPlatform(game) === 'linux'">
        <Icon name="linux" class="icon platform-icon"></Icon>
        <template #popper>{{ lan === 'en' ? 'Linux' : 'Linux 版' }}</template>
      </Tooltip>
      <Tooltip v-if="getMfPlatform(game) === 'macos'">
        <Icon name="apple" class="icon platform-icon"></Icon>
        <template #popper>{{ lan === 'en' ? 'macOS' : 'macOS 版' }}</template>
      </Tooltip>
      <Tooltip v-if="getMfPlatform(game) === 'ios'">
        <Icon name="ios" class="icon platform-icon"></Icon>
        <template #popper>{{ lan === 'en' ? 'iOS' : 'iOS 版' }}</template>
      </Tooltip>
      <Tooltip v-if="getMfPlatform(game) === 'j2me'">
        <Icon name="java" class="icon platform-icon"></Icon>
        <template #popper>{{ lan === 'en' ? 'J2ME' : 'J2ME 版' }}</template>
      </Tooltip>
      <Tooltip v-if="getMfPlatform(game) === 'flash'">
        <Icon name="flash" class="icon platform-icon"></Icon>
        <template #popper>{{ lan === 'en' ? 'Flash' : 'Flash 版' }}</template>
      </Tooltip>
      <Tooltip v-if="getImageUrl()">
        <Icon name="image" class="icon image-icon"></Icon>
        <template #popper>
          <div class="image-preview">
            <img :data-src="getImageUrl()" :alt="getName(game, lan)" />
          </div>
        </template>
      </Tooltip>
    </div>
    <div class="game-author">
      <span v-if="typeof getDisplayAuthorList() == 'string'">
        <template v-if="getAuthorFolderURL(game, getDisplayAuthorList(), lan)">
          <a class="external-link" :href="getAuthorFolderURL(game, getDisplayAuthorList(), lan)" target="_blank">
            <SearchHighlight :text="getDisplayAuthorList()" :query="query" />
          </a>
        </template>
        <template v-else>
          <SearchHighlight :text="getDisplayAuthorList()" :query="query" />
        </template>
      </span>
      <template v-else>
        <span v-for="(author, authorindex) in getDisplayAuthorList()" :key="author + authorindex">
          <br v-if="authorindex != 0" />
          <template v-if="getAuthorFolderURL(game, author, lan)">
            <a class="external-link" :href="getAuthorFolderURL(game, author, lan)" target="_blank">
              <SearchHighlight :text="author" :query="query" />
            </a>
          </template>
          <template v-else>
            <SearchHighlight :text="author" :query="query" />
          </template>
        </span>
      </template>
    </div>
    <div class="game-version" v-if="game.category == 'mf'">
      <span style="display: inline-block;" :class="game.ver.length > 1 ? 'dropdown' : ''">{{ lan == "en" && game.currentVerStrAlt ? game.currentVerStrAlt : game.currentVerStr }}</span>
      <Tooltip v-if="game._isLatestVersion">
        <span class="dot cur-dot"><span class="cur-text">{{ lan == 'en' ? 'CUR' : '最新' }}</span></span>
        <template #popper>{{ lan == 'en' ? 'Current version' : '当前最新' }}</template>
      </Tooltip>
      <div :class="game.ver.length > 1 ? 'dropdown' : ''">
        <Icon name="chevronDown" v-if="game.ver.length > 1" class="icon rotate-button"></Icon>
        <div v-if="game.ver.length > 1" class="dropdown-content">
          <div
            v-for="ver in game.ver"
            :key="Object.keys(ver)[0]"
            class="dropdown-item"
            @click="selectVersion(ver)"
          >{{ lan == "en" && parseVer(ver).ver_alt != null ? parseVer(ver).ver_alt : Object.keys(ver)[0] }}</div>
        </div>
      </div>
    </div>
    <div class="game-version" v-if="game.category == 'mw'">
      {{ smwpVersionText() }}<Tooltip v-if="game.smwp_url && !game.has_bundled_smwp">
        <a @click.prevent="emit('selectSmwp', game)">
          <Icon name="download" class="icon button"></Icon>
        </a>
        <template #popper>
          下载 {{ smwpVersionTitle() }}
        </template>
      </Tooltip>
    </div>
    <div class="game-date">{{ game.currentVer.date.toISOString().split('T')[0] }}</div>
    <div class="game-buttons">
      <div>
        <Tooltip v-if="game.wiki_zh_url != null && lan == 'zh'">
          <a :href="game.wiki_zh_url" target="_blank">
            <Icon name="wiki" class="icon button"></Icon>
          </a>
          <template #popper>Wiki 页面</template>
        </Tooltip>
        <Tooltip v-if="game.wiki_en_url != null && lan == 'en'">
          <a :href="game.wiki_en_url" target="_blank">
            <Icon name="wiki" class="icon button"></Icon>
          </a>
          <template #popper>Wiki Page</template>
        </Tooltip>
        <Tooltip v-if="(game.video_en != null || game.video != null) && lan == 'en'">
          <Icon name="video" class="icon button" @click="$emit('selectVideos', game)"></Icon>
          <template #popper>Related Videos</template>
        </Tooltip>
        <Tooltip v-if="(game.video_zh != null || game.video != null) && lan == 'zh'">
          <Icon name="video" class="icon button" @click="$emit('selectVideos', game)"></Icon>
          <template #popper>相关视频</template>
        </Tooltip>
        <Tooltip v-if="getHomepageUrl()">
          <a :href="getHomepageUrl()" target="_blank" class="inline-block">
            <Icon name="home" class="icon button"></Icon>
          </a>
          <template #popper>{{ lan == 'en' ? 'Homepage' : '主页' }}</template>
        </Tooltip>
        <Tooltip v-if="sourceLinkVisible() && sourceIconName() != 'youtube'">
          <a
            :href="getSourceLink(game, lan)"
            target="_blank"
            class="inline-block"
            @click="handleSourceClick"
          >
            <Icon :name="sourceIconName()" class="icon button" :class="getSourceLinkValidity(game, lan) ? '' : 'invalid'"></Icon>
          </a>
          <template #popper>
            <span class="content-center">
              {{ lan == "en" ? "Source" : "发布页" }}
              <span v-if="getSourceDesc(game, lan)" class="small"><br>({{ getSourceDesc(game, lan) }}{{ getSourceLinkValidity(game, lan) ? "" : (lan == "en" ? ", Invalid" : ", 已失效") }})</span>
            </span>
          </template>
        </Tooltip>
        <Tooltip v-if="sourceLinkVisible() && sourceIconName() == 'youtube'">
          <a :href="getSourceLink(game, lan)" target="_blank">
            <Icon :name="sourceIconName()" class="icon button" :class="getSourceLinkValidity(game, lan) ? '' : 'invalid'"></Icon>
          </a>
          <template #popper>
            {{ lan == "en" ? "YouTube" : "发布视频" }}
            <span v-if="!getSourceLinkValidity(game, lan)" class="small"><br>(YouTube, {{ lan == "en" ? "Invalid" : "已失效" }})</span>
          </template>
        </Tooltip>
        <Tooltip v-if="getRepoUrl()">
          <a :href="getRepoUrl()" target="_blank" class="inline-block">
            <Icon name="github" class="icon button"></Icon>
          </a>
          <template #popper>{{ lan == 'en' ? 'Source Code' : '源代码' }}</template>
        </Tooltip>
        <Tooltip v-if="hasDownloadableContent(game)">
          <Icon name="download" class="icon button" @click="$emit('selectGame', game)"></Icon>
          <template #popper>
            {{ lan == "en" ? "Download" : "下载链接" }}
          </template>
        </Tooltip>
      </div>
    </div>
  </div>
</template>

<style scoped>
  @import "../assets/download-style-table.css";
  @import "../assets/general.css";
</style>

<style scoped>
  .game-buttons div {
    float: right;
    text-align: right;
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

  .platform-icon {
    transform: translateY(-1px);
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

  .game-version .button {
    margin-left: .3em;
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

  .game-author a {
    color: inherit;
    text-decoration: none;
  }

  .game-author a:hover {
    color: inherit;
    text-decoration: underline;
  }

  a.external-link::after {
    content: " ↗";
    font-size: .75em;
  }

  .game-name-link {
    cursor: pointer;
    color: inherit;
    text-decoration: none;
    margin-right: 0.25em;
  }

  .game-name-link:hover {
    color: inherit;
    text-decoration: underline;
  }

  .rotate-button {
    transition: transform 0.25s ease;
  }

  .rotate-button:hover, .rotate-button:focus {
    transform: rotate(180deg);
  }

  .small {
    font-size: 0.8em;
  }

  .button-shift {
    transform: translateY(-1px);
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
    margin-left: 3px;
    margin-right: 3px;
    vertical-align: middle;
    box-sizing: border-box;
    position: relative;
    text-align: center;
    line-height: 1em;
    transform: translateY(-1px);
  }
  .dot.cn-dot {
    background: #ff3330;
    border: 1.5px solid #b71c1c;
  }
  .dot.en-dot {
    background: #008cff;
    border: 1.5px solid #0d47a1;
  }
  .dot.cur-dot {
    background: #27ae60;
    border: 1.5px solid #1e824c;
  }
  /* 新增MW和BGM标识样式 */
  .dot.mw-dot {
    background: #f39c12;
    border: 1.5px solid #e67e22;
  }
  .dot.bgm-dot {
    background: #d5006d;
    border: 1.5px solid #a50036;
  }
  body.dark .dot.cn-dot,
  body.dark .dot.en-dot,
  body.dark .dot.cur-dot,
  body.dark .dot.mw-dot,
  body.dark .dot.bgm-dot {
    background: #bbb;
    border: 0px;
  }
  body.dark .dot .cn-text {
    color: #eb3333;
  }
  body.dark .dot .en-text {
    color: #1160d8;
  }
  body.dark .dot .cur-text {
    color: #1e824c;
  }

  .image-icon {
    margin-left: 5px;
    transform: translateY(-1px);
  }

  .image-preview {
    max-width: 320px;
    line-height: 0;
  }

  .image-preview img {
    display: block;
    width: 100%;
    height: auto;
    margin: 3px 0;
    border-radius: 2px;
  }

  body.dark .dot .mw-text {
    color: #f87400;
  }
  body.dark .dot .bgm-text {
    color: #d5006d;
  }
  .dot .cn-text,
  .dot .en-text,
  .dot .cur-text,
  .dot .mw-text,
  .dot .bgm-text {
    color: #fff;
    font-size: 0.75em;
    font-weight: bold;
    letter-spacing: 0.02em;
    pointer-events: none;
    user-select: none;
    line-height: 1;
    white-space: nowrap;
  }

</style>
