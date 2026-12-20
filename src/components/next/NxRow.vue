<script setup>
import { getDataSaver, pickDownloadLink, pickListLink } from "../../util/GlobalSettingsUtil.js";
// One catalog record in list density. The row is a button so the whole strip is
// a hit target; links inside stop propagation so they still open in a new tab.
import { computed } from "vue";
import NxIcon from "./NxIcon.vue";
import NxHighlight from "./NxHighlight.vue";
import NxNewBadge from "./NxNewBadge.vue";
import NxLogoPlaceholder from "./NxLogoPlaceholder.vue";
import { formatIsoDate, mwEditorVersionDisplay, sourceServiceName } from "../../util/next/records.js";
import { getMwCupTagPillColor, getTagPillColor } from "../../util/TagUtil.js";
import { getSourceIcon } from "../../util/SourceUtil.js";
import { getTheme } from "../../util/Theme.js";
import { dataLangOf, prefersAltLinks, useI18n } from "../../i18n/index.js";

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
  // Mirrors the catalog's column switches so the row drops the same columns the
  // header does; otherwise the trailing action column drifts left.
  showTags: {
    type: Boolean,
    default: true
  },
  // Desktop drawer mode: the freed pane column gives the tag column room to
  // list every tag, so the per-record `tagDisplayLimit` cap is lifted.
  showAllTags: {
    type: Boolean,
    default: false
  },
  showDate: {
    type: Boolean,
    default: true
  },
  showActions: {
    type: Boolean,
    default: true
  },
  // MF catalogs roll every version into one row, so the phone meta line would
  // repeat the newest build's version under every title; the page hides it until
  // "list every version separately" is on, when each row is its own version.
  // MW and assets always carry a meaningful version and never set this.
  hideVersion: {
    type: Boolean,
    default: false
  },
  // Current search needles. They only drive highlighting of the values printed
  // in this row (name, alternate name, author); searchable fields the row never
  // shows (aliases, file names) are not marked.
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

// Written-content language: decides whether the alternate (usually English)
// title is worth restating under the main one.
const contentLang = computed(() => dataLangOf(props.locale));

// Which link variant leads. Chinese (Simplified and Traditional alike) leads with
// the primary Chinese-community post; every other locale — English, Polish, and
// whatever is added next — leads with the alternate post, like English does.
const altLinksFirst = computed(() => prefersAltLinks(props.locale));

const theme = getTheme();
const dataSaver = getDataSaver();

const dateText = computed(() => formatIsoDate(props.record.date));

// Every tag is shown, not just the first two: the class column is how a visitor
// decides whether a record is relevant, so truncating it defeats the purpose.
// `getTagPillColor` also covers the runtime flags, so the card view agrees.
// Catalogs that let an uploader tick dozens of tags (MWDB) set
// `tagDisplayLimit`; the row then shows only the highest-ranked few, while the
// tag filter and the detail drawer still see the full list.
const showTags = computed(() => {
  const limit = props.showAllTags ? 0 : props.record.tagDisplayLimit;
  return limit ? props.record.tags.slice(0, limit) : props.record.tags;
});

const tagPills = computed(() => showTags.value.map((tag, index) => {
  const colors = props.record.kind === "mwcup"
    ? getMwCupTagPillColor(index, theme.value === "dark")
    : getTagPillColor(tag, theme.value === "dark");
  return { ...tag, style: { color: colors.text, borderColor: colors.border, background: colors.bg } };
}));

const runtimeTags = computed(() => (props.record.runtimeTags || []).map((tag) => {
  const colors = getTagPillColor(tag, theme.value === "dark");
  return { ...tag, style: { color: colors.text, borderColor: colors.border, background: colors.bg } };
}));

// Softendo games list their languages as separate pills in the type column
// (never a combined "both languages" pill).
// MWR works carry their level-file extensions (mfel / mfsc / mfem …). The row's
// type column shows the raw extension names only — like the MW catalog's
// "Type" column — and the detail drawer spells them out in full.
const mwrTypePills = computed(() => {
  if (props.record.kind !== "mwr") return [];
  return (props.record.mwrType || []).map((type) => String(type).toLowerCase());
});

const languageTags = computed(() => props.record.languageTags || []);

// Softendo games print the tool they were made with first in the type column,
// ahead of the genre tags (see buildSoftendoRecords).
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

const primaryDownload = computed(() => {
  const downloads = props.record.downloads || [];
  return pickDownloadLink(downloads);
});

// One link is one click. When the entry is really several resource-site files
// (split archives) or also ships a data package, the action opens the detail
// drawer instead, where every file can be picked — sending the visitor to an
// arbitrary "first" file hid the rest of the download.
const downloadChoice = computed(() => props.record.downloadChoice === true && !!primaryDownload.value);

// Prefer a usable release post, with the reader's language breaking ties.
const sourceLink = computed(() => {
  const links = props.record.links;
  if (!links) return null;
  // MW 杯关卡不提供发布页按钮；发布来源筛选仍读取记录的 source 数据。
  if (props.record.kind === "mwcup") return null;
  const primary = { url: links.source, invalid: links.sourceInvalid };
  const alt = { url: links.sourceAlt, invalid: links.sourceAltInvalid };
  return pickListLink(altLinksFirst.value ? [alt, primary] : [primary, alt]);
});

// Known release sites get their own brand mark (YouTube, Bilibili, …); the rest
// keep the generic link icon.
const sourceIconName = computed(() => getSourceIcon(sourceLink.value?.url) || "link");
const downloadActionLabel = computed(() => actionLabel(t("common.download"), primaryDownload.value));
const sourceActionLabel = computed(() => {
  const link = sourceLink.value;
  if (!link) return "";
  const service = sourceServiceName(link.url, props.locale);
  const detail = [service, link.invalid ? t("detail.sourceInvalid") : null].filter(Boolean).join(", ");
  const label = t("detail.source");
  return detail ? `${label} (${detail})` : label;
});

function actionLabel(label, link) {
  return link?.invalid ? `${label} (${t("detail.sourceInvalid")})` : label;
}

// Only meaningful when the catalog is expanded per version; on a collapsed
// multi-version row every version is "the record" and a badge would be noise.
const isLatest = computed(() => props.record.isLatestVersion === true);

// One author per line in list view; a comma-joined string hid collaborators.
const displayAuthors = computed(() => {
  // A record may supply its own list label (MW collaborations read 合作作品);
  // the details drawer keeps printing every author instead.
  if (props.record.displayAuthor) return [props.record.displayAuthor];
  const authors = props.record.authors;
  if (Array.isArray(authors) && authors.length > 0) return authors;
  return props.record.author ? [props.record.author] : [];
});

// Assets show the variant name only when the entry really has several variants.
// An entry that merely specifies `ver` without `variant` keeps its version in
// the version column and must not have it repeated beside the title.
const showVariant = computed(() => props.record.kind === "asset" && !!props.record.variantLabel);

// The alternate name is an aid for the English view (a transliteration or an
// English title); in Chinese it only repeats information the reader already has.
const showNameAlt = computed(() => contentLang.value !== "zh"
  && props.record.nameAlt && props.record.nameAlt !== props.record.name);

// The list drops its metadata columns on a phone, so the same values are
// reprinted as one small line under the title. MW records name the editor the
// level requires ("SMWP 1.7.12"), matching the card view.
function formatVersionLabel(raw) {
  const kind = props.record.kind;
  const text = raw == null ? "" : String(raw);
  if (!text) return "";
  if (kind === "mw" || kind === "mwcup") return mwEditorVersionDisplay(text);
  // MWR shows the editor and the version: "MW Remake v3.0". The named builds
  // read "MW Android" and the full "Mario Constructor Master" product name.
  if (kind === "mwr") {
    if (text === "Android") return "MW Android";
    if (text === "MCM") return "Mario Constructor Master";
    if (/^[\d.]+$/.test(text)) return `MW Remake v${text}`;
    return text;
  }
  return text;
}

const versionText = computed(() => {
  const r = props.record;
  if (r.kind === "softendo") return r.yearLabel || "";
  return formatVersionLabel(r.versionLabel);
});
const wrapVersion = computed(() => ["mw", "mwcup", "mwr"].includes(props.record.kind));

// A work can keep several builds current at once (parallel release lines), so the
// Latest column prints each of them on its own line instead of hiding all but one.
// Past three lines the row would grow taller than the list can afford, so the rest
// is counted in a hint line.
const VERSION_LINES_MAX = 3;

const currentVersions = computed(() => {
  const labels = props.record.versionLabels;
  return Array.isArray(labels) && labels.length > 1
    ? labels.map(formatVersionLabel).filter(Boolean)
    : null;
});

const versionLines = computed(() => (currentVersions.value
  ? currentVersions.value.slice(0, VERSION_LINES_MAX)
  : null));

const hiddenVersions = computed(() => Math.max(0,
  (currentVersions.value ? currentVersions.value.length : 0) - VERSION_LINES_MAX));

// The list drops its metadata columns on a phone, so the same values are
// reprinted as one small line under the title. The author is kept separate from
// the rest so it can carry the author-search highlight; the version/date half
// is never a search target and always renders plain.
const mobileMeta = computed(() => {
  const rest = [];
  // One line on a phone, so several current builds read as "4.4 / 4.5".
  if (!props.hideVersion) {
    if (currentVersions.value) rest.push(currentVersions.value.join(" / "));
    else if (versionText.value) rest.push(versionText.value);
  }
  if (props.record.kind !== "softendo" && dateText.value) rest.push(dateText.value);
  return {
    authors: displayAuthors.value.join(", "),
    rest: rest.join(" \u00b7 "),
  };
});

function openLinks(event) {
  event.stopPropagation();
}
</script>

<template>
  <div
    class="nx-row"
    :class="{
      'is-active': active,
      'is-softendo': record.kind === 'softendo' || !showDate,
      'is-no-tags': !showTags,
      'is-no-actions': !showActions,
    }"
    role="button"
    tabindex="0"
    @click="emit('open', record)"
    @keydown.enter.prevent="emit('open', record)"
    @keydown.space.prevent="emit('open', record)"
  >
    <div class="nx-row-title">
      <div
        v-if="!dataSaver"
        class="nx-thumb"
        :class="{ 'is-empty': !record.image }"
      >
        <img
          v-if="record.image"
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
          variant="thumb"
        />
      </div>
      <div class="nx-row-text">
        <div class="nx-row-name">
          <NxHighlight :text="record.name" :query="query" /><span
            v-if="showVariant"
            class="nx-row-variant"
          > ({{ record.variantLabel }})</span>
          <NxNewBadge
            v-if="!hideNewBadge"
            :date="record.releaseDate"
            :updated-date="record.updatedDate"
            :kind="record.kind"
            :locale="locale"
          />
        </div>
        <div
          v-if="showNameAlt"
          class="nx-row-sub"
        ><NxHighlight :text="record.nameAlt" :query="query" /></div>
        <div
          v-if="mobileMeta.authors || mobileMeta.rest"
          class="nx-row-sub nx-row-meta"
        >
          <span v-if="mobileMeta.authors"><NxHighlight
            :text="mobileMeta.authors"
            :query="authorQuery"
          /></span>
          <span v-if="mobileMeta.authors && mobileMeta.rest"> · </span>
          <span v-if="mobileMeta.rest">{{ mobileMeta.rest }}</span>
        </div>
      </div>
    </div>

    <div
      v-if="displayAuthors.length > 1"
      class="nx-cell nx-cell-authors"
    >
      <span
        v-for="(name, index) in displayAuthors"
        :key="name + index"
      ><NxHighlight
        :text="name"
        :query="authorQuery"
      /></span>
    </div>
    <div
      v-else
      class="nx-cell"
    >
      <!-- Softendo's "series" column is really its type, marked the way the
           legacy catalog did: a tinted dot carrying the name. -->
      <span
        v-if="record.kind === 'softendo' && record.softendoType"
        class="nx-dot"
        :class="`nx-type-${record.softendoType}`"
        :data-nx-tip="record.seriesFullLabel"
        :data-nx-tip-tap="true"
        :data-nx-tip-label="displayAuthors[0]"
      ><NxHighlight
        :text="displayAuthors[0]"
        :query="authorQuery"
      /></span>
      <NxHighlight
        v-else-if="displayAuthors[0]"
        :text="displayAuthors[0]"
        :query="authorQuery"
      />
      <template v-else>—</template>
    </div>

    <div
      class="nx-cell nx-num"
      :class="{
        'nx-cell-lines': versionLines,
        'nx-cell-wrap-version': wrapVersion,
      }"
    >
      <template v-if="record.kind === 'softendo'">{{ record.yearLabel || "—" }}</template>
      <template v-else-if="versionLines">
        <span
          v-for="label in versionLines"
          :key="label"
          class="nx-cell-line"
        >{{ label }}</span>
        <span
          v-if="hiddenVersions"
          class="nx-cell-line nx-cell-more"
          :data-nx-tip="currentVersions.join(' / ')"
          :data-nx-tip-tap="true"
          :data-nx-tip-label="t('unit.moreVersions', { n: hiddenVersions })"
        >{{ t("unit.moreVersions", { n: hiddenVersions }) }}</span>
      </template>
      <template v-else>{{ versionText || "—" }}</template>
    </div>

    <div
      v-if="record.kind !== 'softendo'"
      class="nx-cell nx-num"
    >
      {{ dateText || "—" }}
    </div>

    <div
      v-if="showTags"
      class="nx-row-tags nx-row-tags-col"
    >
      <!-- The tool a Softendo game was made with comes before every other tag. -->
      <span
        v-for="soft in softwareTags"
        :key="`soft-${soft.key}`"
        class="nx-tag"
        :class="`nx-tag-soft-${soft.key}`"
        :data-nx-tip="soft.fullLabel"
        :data-nx-tip-tap="true"
        :data-nx-tip-label="soft.label"
      >{{ soft.label }}</span>
      <!-- Asset catalogs fill this column with the record's type, marked the way
           the legacy design did it: a tinted dot carrying the type name. MW
           levels show the raw level-file extensions here; the detail drawer
           spells the same values out in full. -->
      <span
        v-if="record.assetType"
        class="nx-dot"
        :class="`nx-type-${record.assetType}`"
        :data-nx-tip="assetTypeTip"
        :data-nx-tip-tap="true"
        :data-nx-tip-label="record.assetTypeLabel"
      >{{ record.assetTypeLabel }}</span>
      <span
        v-if="isLatest"
        class="nx-dot nx-dot-cur"
        :data-nx-tip="t('badge.latestHint')"
        :data-nx-tip-tap="true"
        :data-nx-tip-label="t('badge.latest')"
      >{{ t("badge.latest") }}</span>
      <span
        v-if="regionLabel"
        class="nx-dot"
        :class="record.region === 'chinese' ? 'nx-dot-cn' : 'nx-dot-intl'"
        :data-nx-tip="regionTip"
        :data-nx-tip-tap="true"
        :data-nx-tip-label="regionLabel"
      >{{ regionLabel }}</span>
      <!-- MW and MWR runtime flags lead the extension and content tags. -->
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
      <!-- MWR level-format classification follows the runtime flags. -->
      <span
        v-for="type in mwrTypePills"
        :key="`type-${type}`"
        class="nx-tag nx-tag-type"
      >{{ type }}</span>
      <span
        v-for="tag in tagPills"
        :key="tag.key"
        class="nx-tag"
        :style="tag.style"
        :data-tag-tip="tag.key"
        :data-tag-label="tag.label"
      >{{ tag.label }}</span>
      <!-- MW level-file extensions come after the runtime badges. -->
      <span
        v-for="levelType in record.levelTypes || []"
        :key="levelType"
        class="nx-tag"
      >{{ levelType }}</span>
      <span
        v-for="tag in languageTags"
        :key="tag.key"
        :class="['nx-dot', `nx-dot-lang-${tag.key}`]"
      >{{ tag.label }}</span>
      <span
        v-if="record.versionCount > 1"
        class="nx-tag"
      >{{ t("unit.versions", { n: record.versionCount }) }}</span>
    </div>

    <div
      v-if="showActions"
      class="nx-row-actions"
    >
      <button
        v-if="primaryDownload && downloadChoice"
        type="button"
        :data-nx-tip="downloadActionLabel"
        :aria-label="downloadActionLabel"
        @click.stop="emit('open', record)"
      >
        <NxIcon name="download" :size="14" />
      </button>
      <a
        v-else-if="primaryDownload"
        :href="primaryDownload.url"
        target="_blank"
        rel="noopener"
        :data-nx-tip="downloadActionLabel"
        :aria-label="downloadActionLabel"
        @click="openLinks"
      >
        <NxIcon name="download" :size="14" />
      </a>
      <a
        v-if="sourceLink"
        :href="sourceLink.url"
        target="_blank"
        rel="noopener"
        :data-nx-tip="sourceActionLabel"
        :aria-label="sourceActionLabel"
        @click="openLinks"
      >
        <NxIcon :name="sourceIconName" :size="14" />
      </a>
      <a
        v-if="record.links && record.links.repo"
        :href="record.links.repo"
        target="_blank"
        rel="noopener"
        :data-nx-tip="t('detail.repo')"
        :aria-label="t('detail.repo')"
        @click="openLinks"
      >
        <NxIcon name="github" :size="14" />
      </a>
      <a
        v-if="record.links && record.links.wiki"
        :href="record.links.wiki"
        target="_blank"
        rel="noopener"
        :data-nx-tip="t('detail.wiki')"
        :aria-label="t('detail.wiki')"
        @click="openLinks"
      >
        <NxIcon name="wiki" :size="14" />
      </a>
      <a
        v-if="record.links && record.links.home"
        :href="record.links.home"
        target="_blank"
        rel="noopener"
        :data-nx-tip="t('detail.homepage')"
        :aria-label="t('detail.homepage')"
        @click="openLinks"
      >
        <NxIcon name="home" :size="14" />
      </a>
    </div>
  </div>
</template>
