<script setup>
// Card density: the same record with its screenshot as the primary signal.
// This is the browsing mode; the list is the scanning mode.
import { computed } from "vue";
import { formatIsoDate, mwVersionDisplayText } from "../../util/next/records.js";
import { getMwCupTagColor, getTagPillColor } from "../../util/TagUtil.js";
import { getTheme } from "../../util/Theme.js";
import { getDataSaver, isImageRevealed, revealImage } from "../../util/GlobalSettingsUtil.js";
import { getLabSingleColumnCards } from "../../util/Lab.js";
import NxLogoPlaceholder from "./NxLogoPlaceholder.vue";
import NxImagePlaceholder from "./NxImagePlaceholder.vue";
import NxHighlight from "./NxHighlight.vue";
import NxNewBadge from "./NxNewBadge.vue";
import NxRecordActions from "./NxRecordActions.vue";
import { useI18n } from "../../i18n/index.js";

const props = defineProps({
  hideNewBadge: Boolean,
  record: {
    type: Object,
    required: true
  },
  // Interface locale (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  },
  active: {
    type: Boolean,
    default: false
  },
  showActions: {
    type: Boolean,
    default: true
  },
  // Current search needles, used to highlight the printed name and author.
  // Fields the card never shows (aliases, file names) stay unmarked.
  query: {
    type: String,
    default: ""
  },
  authorQuery: {
    type: String,
    default: ""
  }
});

const emit = defineEmits(["open"]);

const { t } = useI18n(() => props.locale);

const theme = getTheme();
const dataSaver = getDataSaver();
const labSingleColumnCards = getLabSingleColumnCards();

const showImagePlaceholder = computed(() => !!props.record.image
  && dataSaver.value
  && !isImageRevealed(props.record.image));

const metaDate = computed(() => formatIsoDate(props.record.date));

// Same cap as the list row: `tagDisplayLimit` keeps a card readable when the
// source site allows dozens of tags per upload.
const visibleTags = computed(() => {
  const limit = props.record.tagDisplayLimit;
  return limit ? props.record.tags.slice(0, limit) : props.record.tags;
});

// MW 杯卡片：第一个 tag 是选手码，显示在作者名之后；其余四个路径标记按
// 位置固定配色。列表沿用 record.tags 原样，不受这里影响。
const isMwCup = computed(() => props.record.kind === "mwcup");
const cupPlayerCode = computed(() => isMwCup.value
  ? (props.record.tags?.[0]?.label || "")
  : "");

const decoratedTags = computed(() => {
  const tags = isMwCup.value ? visibleTags.value.slice(1) : visibleTags.value;
  return tags.map((tag, index) => {
    const colors = isMwCup.value
      ? getMwCupTagColor(index, theme.value === "dark")
      : getTagPillColor(tag, theme.value === "dark");
    return { ...tag, style: { color: colors.text, borderColor: colors.border, background: colors.bg } };
  });
});

// MW and MWR entries carry runtime flags separately from their content tags.
// They describe the level's runtime rather than its content, so they sit on the
// version line beside the editor instead of on the date line with content tags.
const runtimeTags = computed(() => (props.record.runtimeTags || []).map((tag) => {
  const colors = getTagPillColor(tag, theme.value === "dark");
  return { ...tag, style: { color: colors.text, borderColor: colors.border, background: colors.bg } };
}));

const tagPills = computed(() => decoratedTags.value);

// MWR works show their level-file extensions ahead of the content tags,
// matching the list row. The raw extension names are shown here; the detail
// drawer spells them out in full.
const mwrTypePills = computed(() => (props.record.kind === "mwr"
  ? (props.record.mwrType || []).map((type) => String(type).toLowerCase())
  : []));

// The MW catalog prints its raw level-file extensions right of the version too.
const mwLevelTypes = computed(() => (isMwCup.value || props.record.kind === "mw"
  ? (props.record.levelTypes || [])
  : []));

// Softendo games list their languages as separate pills beside the genres.
const languageTags = computed(() => props.record.languageTags || []);

// The tool a Softendo game was made with leads the tag line, matching the list
// row's type column.
const softwareTags = computed(() => props.record.softwareTags || []);

const regionLabel = computed(() => {
  const region = props.record.region;
  if (region === "chinese") return t("region.chinese");
  if (region === "international") return t("region.international");
  return null;
});

const regionTip = computed(() => {
  const region = props.record.region;
  if (region === "chinese") return t("region.chineseTooltip");
  if (region === "international") return t("region.internationalTooltip");
  return "";
});

// assets 类型说明沿用旧版提示文案，缺少词条时回退到简短类型名。
const assetTypeTip = computed(() => {
  if (!props.record.assetType) return "";
  const key = `assetTypeTooltip.${props.record.assetType}`;
  const text = t(key);
  return text !== key ? text : (props.record.assetTypeLabel || "");
});

// Cards have no version column, so the identifying version has to appear in the
// body. What counts as "the version" differs per catalog:
//   assets - the variant name and its version ("Full", "0.10.7.1")
//   mf     - only when every version is listed separately: the row's own
//            version. Collapsed rows show the newest build only, so a version
//            line there would just repeat the title's implicit "latest".
//   mw     - the SMWP editor the level needs ("SMWP v1.7.12" / "MW 4.4" or "MW 1.1")
const versionText = computed(() => {
  const r = props.record;
  if (!r) return "";
  if (r.kind === "asset") {
    const parts = [];
    if (r.variantLabel) parts.push(r.variantLabel);
    if (r.versionLabel && r.versionLabel !== r.variantLabel) parts.push(r.versionLabel);
    return parts.join(" \u00b7 ");
  }
  if (r.kind === "mw" || r.kind === "mwcup") return mwVersionDisplayText(r);
  if (r.kind === "mwr") {
    const raw = r.versionLabel || "";
    if (!raw) return "";
    if (raw === "Android") return "MW Android";
    if (raw === "MCM") return "Mario Constructor Master";
    if (/^[\d.]+$/.test(raw)) return `MW Remake v${raw}`;
    return raw;
  }
  // `expandedFrom` is only set on rows produced by expandMfRecord, i.e. when the
  // "list every version separately" option is on.
  if (!r.expandedFrom) return "";
  return r.versionLabel || "";
});
const wrapVersion = computed(() => ["mw", "mwcup", "mwr"].includes(props.record.kind));

// Only meaningful when every version is listed separately: a collapsed card
// shows no version line at all, so a badge would have nothing to qualify. The
// list row prints the same badge in its tags column.
const showLatestBadge = computed(() => !!props.record.expandedFrom
  && props.record.isLatestVersion === true);
</script>

<template>
  <div
    class="nx-card"
    :class="{ 'is-active': active }"
    role="button"
    tabindex="0"
    @click="emit('open', record)"
    @keydown.enter.prevent="emit('open', record)"
    @keydown.space.prevent="emit('open', record)"
  >
    <div class="nx-card-shot">
      <div
        v-if="showImagePlaceholder"
        class="nx-card-shot-ph"
      >
        <NxImagePlaceholder
          :label="t('common.loadImage')"
          :locale="locale"
          :kind="record.kind"
          :asset-type="record.assetType"
          :worker="!!record.isMwGame"
          variant="cover"
          @load="revealImage(record.image)"
        />
      </div>
      <img
        v-else-if="record.image"
        :src="record.image"
        :alt="record.name"
        loading="lazy"
        decoding="async"
      />
      <NxLogoPlaceholder
        v-else
        :locale="locale"
        :kind="record.kind"
        :asset-type="record.assetType"
        :worker="!!record.isMwGame"
        variant="cover"
      />
    </div>
    <div class="nx-card-body">
      <div class="nx-card-name">
        <NxHighlight :text="record.name" :query="query" />
        <NxNewBadge
          v-if="!hideNewBadge"
          :date="record.releaseDate"
          :updated-date="record.updatedDate"
          :kind="record.kind"
          :locale="locale"
        />
      </div>
      <div class="nx-card-author-row">
        <!-- Softendo's "author" line is its series: shown with the same tinted
             type dot as the list. -->
        <span
          v-if="record.kind === 'softendo' && record.softendoType"
          class="nx-dot"
          :class="`nx-type-${record.softendoType}`"
          :data-nx-tip="record.seriesFullLabel"
          :data-nx-tip-tap="true"
          :data-nx-tip-label="record.displayAuthor || record.author"
        ><NxHighlight
          :text="record.displayAuthor || record.author"
          :query="authorQuery"
        /></span>
        <span
          v-else-if="record.displayAuthor || record.author"
          class="nx-card-author"
        ><NxHighlight
          :text="record.displayAuthor || record.author"
          :query="authorQuery"
        /></span>
        <!-- MW 杯选手码紧跟用户名，不占用标记列。 -->
        <span
          v-if="cupPlayerCode"
          class="nx-dot nx-dot-player"
        >{{ cupPlayerCode }}</span>
        <!-- region tag sits beside the author in card view, per review -->
        <span
          v-if="regionLabel"
          class="nx-dot"
          :class="record.region === 'chinese' ? 'nx-dot-cn' : 'nx-dot-intl'"
          :data-nx-tip="regionTip"
          :data-nx-tip-tap="true"
          :data-nx-tip-label="regionLabel"
        >{{ regionLabel }}</span>
      </div>
      <div
        v-if="versionText || showLatestBadge || runtimeTags.length || mwrTypePills.length || mwLevelTypes.length"
        class="nx-card-version"
        :class="{ 'is-wrap-version': wrapVersion }"
      >
        <span
          v-if="versionText"
          class="nx-card-version-text"
        >{{ versionText }}</span>
        <!-- The latest build of an expanded catalog carries the same "latest"
             badge the list row prints, here right beside its version number. -->
        <span
          v-if="showLatestBadge"
          class="nx-dot nx-dot-cur nx-card-latest"
          :data-nx-tip="t('badge.latestHint')"
          :data-nx-tip-tap="true"
          :data-nx-tip-label="t('badge.latest')"
        >{{ t("badge.latest") }}</span>
        <!-- Runtime badges lead the extension pills in every level catalog,
             matching the list row. -->
        <span
          v-for="tag in runtimeTags"
          :key="tag.key"
          class="nx-tag"
          :style="tag.style"
          :data-tag-tip="tag.key"
          :data-tag-label="tag.label"
          :data-tag-tip-desc="tag.description"
          :data-tag-tone="tag.tone"
        >{{ tag.label }}</span>
        <!-- MWR level-format extensions follow the runtime badges. -->
        <span
          v-for="type in mwrTypePills"
          :key="`type-${type}`"
          class="nx-tag nx-tag-type"
        >{{ type }}</span>
        <span
          v-for="levelType in mwLevelTypes"
          :key="`lvl-${levelType}`"
          class="nx-tag nx-tag-type"
        >{{ levelType }}</span>
      </div>
      <div class="nx-card-meta">
        <span v-if="metaDate">{{ metaDate }}</span>
        <span v-else-if="record.yearLabel">{{ record.yearLabel }}</span>
        <span
          v-if="record.assetType"
          class="nx-dot"
          :class="`nx-type-${record.assetType}`"
          :data-nx-tip="assetTypeTip"
          :data-nx-tip-tap="true"
          :data-nx-tip-label="record.assetTypeLabel"
        >{{ record.assetTypeLabel }}</span>
        <span
          v-for="soft in softwareTags"
          :key="`soft-${soft.key}`"
          class="nx-tag"
          :class="`nx-tag-soft-${soft.key}`"
          :data-nx-tip="soft.fullLabel"
          :data-nx-tip-tap="true"
          :data-nx-tip-label="soft.label"
        >{{ soft.label }}</span>
        <span
          v-for="tag in tagPills"
          :key="tag.key"
          class="nx-tag"
          :style="tag.style"
          :data-tag-tip="tag.key"
          :data-tag-label="tag.label"
        >{{ tag.label }}</span>
        <span
          v-for="tag in languageTags"
          :key="tag.key"
          :class="['nx-dot', `nx-dot-lang-${tag.key}`]"
        >{{ tag.label }}</span>
      </div>
      <NxRecordActions
        v-if="showActions && labSingleColumnCards"
        class="nx-card-actions"
        :record="record"
        :locale="locale"
        @open="emit('open', record)"
      />
    </div>
  </div>
</template>

<style scoped>
  .nx-card-shot-ph {
    position: absolute;
    inset: 0;
  }

  .nx-card-version {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 2px;
    font-family: var(--nx-mono);
    font-size: 10.5px;
    color: var(--nx-muted);
    white-space: nowrap;
    overflow: hidden;
  }

  .nx-card-version-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .nx-card-version.is-wrap-version {
    align-items: flex-start;
    flex-wrap: wrap;
    white-space: normal;
  }

  .nx-card-version.is-wrap-version .nx-card-version-text {
    overflow: visible;
    text-overflow: clip;
    white-space: normal;
  }

  /* The badge must survive a long version string: the text beside it ellipses
     instead of pushing it out of the clipped line. */
  .nx-card-version .nx-card-latest {
    flex: none;
  }

  .nx-card-author-row {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
  }

  .nx-card-author-row .nx-card-author {
    flex: 0 1 auto;
  }

  .nx-card-author-row .nx-dot {
    flex: none;
  }

  .nx-card-author-row .nx-dot-player {
    color: var(--nx-accent);
    border-color: var(--nx-accent-border);
    background: var(--nx-accent-soft);
  }
</style>
