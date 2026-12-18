<script setup>
import { getDataSaver, isImageRevealed, pickDownloadLink, revealImage } from "../../util/GlobalSettingsUtil.js";
// Inline record preview used inside the documentation pages.
//
// Two things matter here and were missing from the first iteration:
//  1. the title image and the full showcase slider come back, paginated in
//     normal flow so the dots never sit on top of the image;
//  2. "查看详情" opens the record's detail drawer *in place* — the visitor stays
//     on the doc page instead of being bounced to the catalog.
import { ref, computed } from "vue";
import NxIcon from "./NxIcon.vue";
import NxDetail from "./NxDetail.vue";
import NxGallery from "./NxGallery.vue";
import NxImagePlaceholder from "./NxImagePlaceholder.vue";
import { formatIsoDate, assetTypeLabel } from "../../util/next/records.js";
import { navigateTo } from "../../util/next/router.js";
import { abandonBackGuard } from "../../util/backGuard.js";
import { useI18n } from "../../i18n/index.js";

const props = defineProps({
  record: {
    type: Object,
    default: null
  },
  // Interface locale (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  },
  loading: {
    type: Boolean,
    default: false
  },
  notFoundLabel: {
    type: String,
    default: ""
  },
  embeddedOnly: { type: Boolean, default: false }
});

const { t } = useI18n(() => props.locale);

const text = computed(() => ({
  download: t("entry.download"),
  source: t("entry.source"),
  details: t("entry.details"),
  loading: t("entry.loading"),
  notFound: t("common.notFound"),
  loadImage: t("common.loadImage"),
}));

const gallery = computed(() => (props.record && props.record.images ? props.record.images : []));

const dataSaver = getDataSaver();
const mediaKey = computed(() => gallery.value.join("\n"));
const showMediaPlaceholder = computed(() => dataSaver.value
  && gallery.value.length > 0
  && !isImageRevealed(mediaKey.value));

function revealMedia() {
  revealImage(mediaKey.value);
}

const subtitle = computed(() => {
  const record = props.record;
  if (!record) return "";
  if (record.kind === "asset") {
    // Assets are catalogued per variant, so the variant name and its version are
    // the identifying facts; without them several cards look identical.
    const parts = [assetTypeLabel(record.assetType, props.locale), record.author];
    if (record.variantLabel) parts.push(record.variantLabel);
    if (record.versionLabel && record.versionLabel !== record.variantLabel) parts.push(record.versionLabel);
    return parts.filter(Boolean).join(" · ");
  }
  if (record.kind === "softendo") return `${record.author} · ${record.yearLabel}`;
  // The engine is shown in the details drawer; the card keeps author and date so
  // the subtitle stays one short line.
  const date = formatIsoDate(record.date);
  return [record.author, date].filter(Boolean).join(" · ");
});

const primary = computed(() => {
  if (!props.record) return null;
  if (props.record.buttonDownloads) {
    return pickDownloadLink(props.record.buttonDownloads);
  }
  // Prefer the record's own resolved download list: when the markdown pins a
  // version (`ver="..."`), that list already points at the pinned build, while
  // `versions[0]` could be a different (newer) entry.
  const list = (props.record.downloads && props.record.downloads.length)
    ? props.record.downloads
    : (props.record.versions && props.record.versions[0] ? props.record.versions[0].downloads : null);
  if (!list) return null;
  return pickDownloadLink(list);
});

// ── in-place detail drawer ───────────────────────────────────
const detailOpen = ref(false);

// A documentation page embeds this preview without a catalog, so the drawer's
// "View all their works" has nothing to filter in place. It hands the author to
// the catalog that owns the record instead, which picks the name up from the
// query string (see NxCatalog.readDeepLink).
//
// The drawer's back-guard sentinel must be abandoned rather than unwound: the
// router replaces that entry with the new page, and calling `history.back()`
// here would race the navigation and bounce the visitor back (the same hazard
// the rail's cross-page links handle).
function searchAuthor(name) {
  if (!name) return;
  const pageId = props.record && props.record.kind === "mw" ? "mw-levels" : "mf-games";
  abandonBackGuard();
  navigateTo(pageId, { query: { author: name } });
}

// Assets with a repository get a source-code button on the card itself; MF and
// MW cards keep their existing actions.
const repoUrl = computed(() => {
  const record = props.record;
  if (!record || record.kind !== "asset") return null;
  return (record.links && record.links.repo) || null;
});

</script>

<template>
  <div class="nx-entry">
    <div
      v-if="loading"
      class="nx-entry-loading"
    >
      {{ text.loading }}
    </div>
    <div
      v-else-if="!record"
      class="nx-entry-loading"
    >
      {{ notFoundLabel || text.notFound }}
    </div>
    <template v-else>
      <div class="nx-entry-head">
        <div class="nx-entry-heading">
          <button
            type="button"
            class="nx-entry-title"
            @click="detailOpen = true"
          >{{ record.name }}</button>
          <div class="nx-entry-desc">{{ subtitle }}</div>
        </div>
        <div class="nx-entry-actions">
          <a
            v-if="primary"
            class="nx-dl"
            :class="primary.invalid ? 'is-invalid' : 'is-primary'"
            :href="primary.url"
            target="_blank"
            rel="noopener"
          >
            <NxIcon
              name="download"
              :size="12"
            />
            {{ text.download }}<template v-if="primary.invalid"> ({{ t('detail.sourceInvalid') }})</template>
          </a>
          <a
            v-if="repoUrl"
            class="nx-dl"
            :class="{ 'is-primary': !primary }"
            :href="repoUrl"
            target="_blank"
            rel="noopener"
          >
            <NxIcon
              name="github"
              :size="12"
            />
            {{ text.source }}
          </a>
          <button
            type="button"
            class="nx-dl"
            style="cursor:pointer;"
            @click="detailOpen = true"
          >
            <NxIcon
              name="info"
              :size="12"
            />
            {{ text.details }}
          </button>
        </div>
      </div>

      <!-- Description and image are independent. They used to share one
           v-if / v-else-if chain, so any record with a description stopped at
           the text branch and never rendered its image — which is why only the
           entries that happen to have no description showed image. -->
      <div
        v-if="record.description"
        class="nx-entry-text"
      >{{ record.description }}</div>

      <!-- no image: no image block at all. A placeholder logo inside a card
           reads as a broken image; the catalog keeps its logo placeholder, but a
           card simply omits the media area. -->
      <div
        v-if="gallery.length === 1"
        class="nx-entry-media is-single"
      >
        <div
          v-if="showMediaPlaceholder"
          class="nx-entry-media-ph"
        >
          <NxImagePlaceholder
            :label="text.loadImage"
            :locale="locale"
            :kind="record.kind"
            :asset-type="record.assetType"
            :worker="!!record.isMwGame"
            variant="cover"
            @load="revealMedia"
          />
        </div>
        <img
          v-else
          :src="gallery[0]"
          :alt="record.name"
          loading="lazy"
          decoding="async"
        />
      </div>

      <!-- several images: the shared gallery, so the entry card, the docs and
           the drawer cannot drift apart in sizing or pagination -->
      <div
        v-else-if="gallery.length > 1"
        class="nx-entry-gallery"
      >
        <div
          v-if="showMediaPlaceholder"
          class="nx-entry-media-ph"
        >
          <NxImagePlaceholder
            :label="text.loadImage"
            :locale="locale"
            :kind="record.kind"
            :asset-type="record.assetType"
            :worker="!!record.isMwGame"
            variant="cover"
            @load="revealMedia"
          />
        </div>
        <NxGallery
          v-else
          :images="gallery"
          :alt="record.name"
          :locale="locale"
          fit="contain"
          aspect-ratio="4 / 3"
          :max-height="480"
          prefer-max-height
          :autoplay="3000"
        />
      </div>

    </template>
    <NxDetail
      hide-new-badge
      :record="detailOpen ? props.record : null"
      :embedded-only="embeddedOnly"
      :version-key="props.record?.detailVersionKey"
      :locale="locale"
      @close="detailOpen = false"
      @search-author="searchAuthor"
    />
  </div>
</template>

<style scoped>
  /* The multi-image slider is NxGallery; the single-image preview mirrors its
     frame: same top margin, same filler background (so transparent or
     letterboxed image does not sit on the bare card), and the same 480px cap
     on the picture itself — the card around it stays uncapped. */
  .nx-entry-media.is-single {
    margin-top: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    max-height: 480px;
    overflow: hidden;
    border-radius: 4px;
    background: var(--nx-fill);
  }

  .nx-entry-media.is-single img {
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: 480px;
    object-fit: contain;
    object-position: center;
    display: block;
    background: var(--nx-fill);
  }

  .nx-entry-gallery {
    margin-top: 10px;
  }

  /* One placeholder box for both the single picture and the slider, so the two
     card layouts keep the same media height before the pictures are loaded. */
  .nx-entry-media-ph {
    width: 100%;
    aspect-ratio: 4 / 3;
    max-height: 320px;
    border-radius: 4px;
    overflow: hidden;
    background: var(--nx-fill);
  }
</style>
