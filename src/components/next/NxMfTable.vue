<script setup>
import { getOriginalMfDownloadUrl, mfRatingScore, toResourceDirectUrl } from "../../util/GameUtil.js";
// Original Mario Forever version table, redesigned.
//
// Behaviour preserved from OriginalMfTable.vue: the toolbar-adware confirmation
// before opening an installer, the community-file-hub direct-link switch, and the
// distinction between installer and portable builds. Presentation changed: the
// rating becomes a five-mark meter, downloads are explicit inline actions instead
// of a modal, and the table reads as a data ledger rather than prose.
import { ref, computed, onMounted } from "vue";
import NxDetail from "./NxDetail.vue";
import NxIcon from "./NxIcon.vue";
import NxImagePlaceholder from "./NxImagePlaceholder.vue";
import NxMfRating from "./NxMfRating.vue";
import { readList } from "../../util/ReadList.js";
import { normalizeOriginalMfSoftendoEntry } from "../../util/SoftendoUtil.js";
import { buildSoftendoRecords } from "../../util/next/records.js";
import { getDataSaver, getDisplayModeState, getUseDirectLink, isImageRevealed, revealImage, setDisplayModeCard, setDisplayModeLine } from "../../util/GlobalSettingsUtil.js";
import { getLabSingleColumnCards } from "../../util/Lab.js";
import { useMediaQuery } from "../../util/useMediaQuery.js";
import { useI18n } from "../../i18n/index.js";
import { formatIsoDate as formatDate } from "../../util/DateUtil.js";

const props = defineProps({
  // Interface locale (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  }
});

const { t } = useI18n(() => props.locale);

const useDirectLink = getUseDirectLink();
const dataSaver = getDataSaver();
const versions = ref([]);
const selectedVersion = ref(null);
const cardView = computed(() => getDisplayModeState().value === "card");
const labSingleColumnCards = getLabSingleColumnCards();
const compactListLayout = useMediaQuery("(max-width: 1024px)");
const useCards = computed(() => cardView.value || (labSingleColumnCards.value && compactListLayout.value));
const viewLabel = computed(() => t(cardView.value ? "catalog.listView" : "catalog.cardView"));
const sort = ref(null);
const versionCollator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const sortFields = [
  { key: "ver", label: "mfTable.version" },
  { key: "date", label: "mfTable.released" },
  { key: "rating", label: "mfTable.rating" },
];

function toggleView() {
  if (cardView.value) setDisplayModeLine();
  else setDisplayModeCard();
}

function screenshotKey(version) {
  if (/^Advance\b/i.test(version)) return "AE";
  if (/^Kids\b/i.test(version)) return "Kids";
  if (version === "The Lost Map") return "LostMap";

  const build = version.split(" ")[0].slice(1);
  if (/^3\.5[01]$/.test(build)) return "3.5";
  if (build === "4.1") return "4.0";
  if (["5.01", "5.011", "5.013", "5.05"].includes(build)) return "5.0";
  if (build === "5.08b") return "5.08";
  if (build.startsWith("5.9")) return "5.9";
  if (["6.01", "6.000027"].includes(build)) return "6.0";
  if (build === "6.11") return "6.1";
  if (build === "7.011") return "7.01";
  if (build.startsWith("7.02")) return "7.02";
  return build;
}

function compareVersions(a, b) {
  const pattern = /\bv(\d+\.\d+)(?:_(\d+))?/i;
  const first = a.ver.match(pattern);
  const second = b.ver.match(pattern);
  const versionOrder = Number(first?.[1] ?? Infinity) - Number(second?.[1] ?? Infinity);
  const buildOrder = Number(first?.[2] ?? 0) - Number(second?.[2] ?? 0);
  const editionOrder = Number(first?.index > 0) - Number(second?.index > 0);
  return versionOrder || buildOrder || editionOrder || versionCollator.compare(a.ver, b.ver);
}

function toggleSort(key) {
  const firstDirection = key === "rating" ? -1 : 1;
  if (sort.value?.key !== key) sort.value = { key, direction: firstDirection };
  else if (sort.value.direction === firstDirection) sort.value = { key, direction: -firstDirection };
  else sort.value = null;
}

function sortArrow(key) {
  if (sort.value?.key !== key) return "";
  return sort.value.direction === 1 ? "▲" : "▼";
}

const rows = computed(() => versions.value.map((version) => {
  const screenshot = `${import.meta.env.BASE_URL}data/original-mf/MF_TitleScreen_${screenshotKey(version.ver)}.webp`;
  return { ...version, screenshot };
}));

const sortedRows = computed(() => {
  if (!sort.value) return rows.value;
  const { key, direction } = sort.value;
  return [...rows.value].sort((a, b) => {
    const dateOrder = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (key === "date") return direction * dateOrder;
    if (key === "ver") return direction * compareVersions(a, b);
    const ratingOrder = mfRatingScore(a.rating) - mfRatingScore(b.rating);
    return direction * ratingOrder || dateOrder;
  });
});

function urlFor(version, type) {
  return getOriginalMfDownloadUrl(version, type, props.locale);
}

function directUrl(version, type) {
  const url = urlFor(version, type);
  return useDirectLink.value ? toResourceDirectUrl(url) : url;
}

const originalMfRecord = computed(() => {
  const entry = normalizeOriginalMfSoftendoEntry(versions.value, props.locale);
  return entry ? buildSoftendoRecords([entry], props.locale)[0] : null;
});

function confirmToolbar(version, event) {
  if (!version.toolbar) return;
  if (!window.confirm(t("mfTable.toolbarConfirm"))) event.preventDefault();
}

onMounted(async () => {
  try {
    versions.value = await readList("list-original-mf.yaml");
  } catch (error) {
    console.error("Failed to load original MF versions:", error);
  }
});
</script>

<template>
  <div
    class="nx-mf-table"
    :class="{ 'is-no-thumb': dataSaver && !useCards }"
  >
    <div class="nx-results-bar nx-mf-view" :class="{ 'nx-mf-card-view': useCards }">
      <p class="nx-mf-note">
        <NxIcon name="warning" :size="14" />
        <span>{{ t("mfTable.toolbarNote") }}</span>
      </p>
      <div class="nx-count-sort nx-mf-controls">
        <span class="nx-results-count" v-html="t('catalog.count', { n: rows.length })" />
        <div class="nx-mf-view-controls">
          <div class="nx-sort-field nx-mf-sort">
            <button
              v-for="field in sortFields"
              :key="field.key"
              type="button"
              class="nx-sort-btn"
              :class="{ on: sort?.key === field.key }"
              @click="toggleSort(field.key)"
            >
              {{ t(field.label) }} <span v-if="sortArrow(field.key)" class="nx-mf-sort-arrow">{{ sortArrow(field.key) }}</span>
            </button>
          </div>
          <div class="nx-results-actions">
            <button
              type="button"
              class="nx-icon-btn"
              :aria-label="viewLabel"
              :data-nx-tip="viewLabel"
              @click="toggleView"
            >
              <NxIcon :name="cardView ? 'list' : 'grid'" :size="14" />
            </button>
          </div>
        </div>
      </div>
    </div>
    <div :class="useCards ? ['nx-cards', { 'nx-cards-row-view': !cardView }] : 'nx-list'">
      <div v-if="!useCards" class="nx-mf-row nx-row-head nx-mf-head">
        <button
          v-for="field in sortFields"
          :key="field.key"
          type="button"
          class="nx-th"
          :class="{ on: sort?.key === field.key }"
          @click="toggleSort(field.key)"
        >
          {{ t(field.label) }} <span v-if="sortArrow(field.key)" class="nx-th-arrow">{{ sortArrow(field.key) }}</span>
        </button>
        <span>{{ t("mfTable.download") }}</span>
      </div>

      <div
        v-for="version in sortedRows"
        :key="version.ver"
        :class="[useCards ? 'nx-card' : 'nx-row nx-mf-row', { 'is-active': selectedVersion?.ver === version.ver }]"
        role="button"
        tabindex="0"
        aria-haspopup="dialog"
        :aria-label="`${t('entry.details')} · Mario Forever ${version.ver}`"
        @click="selectedVersion = version"
        @keydown.enter.self.prevent="selectedVersion = version"
        @keydown.space.self.prevent="selectedVersion = version"
      >
        <div
          v-if="useCards"
          class="nx-card-shot"
        >
          <div
            v-if="dataSaver && !isImageRevealed(version.screenshot)"
            class="nx-mf-shot-ph"
          >
            <NxImagePlaceholder
              :label="t('common.loadImage')"
              :locale="locale"
              variant="cover"
              @load="revealImage(version.screenshot)"
            />
          </div>
          <img
            v-else
            :src="version.screenshot"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>
        <div
          v-else-if="!dataSaver"
          class="nx-thumb"
        >
          <img
            :src="version.screenshot"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>
        <div :class="useCards ? 'nx-card-body' : 'nx-mf-row-content'">
          <span :class="useCards ? 'nx-card-name' : 'nx-row-name nx-mf-ver'">{{ version.ver }}</span>
          <div :class="useCards ? 'nx-card-meta' : 'nx-mf-row-content'">
            <span :class="useCards ? undefined : 'nx-cell nx-num nx-mf-date'">{{ formatDate(version.date) }}</span>
            <NxMfRating class="nx-mf-table-rating" :rating="version.rating" :label="t('mfTable.rating')" />
          </div>
          <span class="nx-mf-actions">
            <a
              v-if="urlFor(version, 'installer')"
              class="nx-dl"
              :class="version.toolbar ? 'is-tone-toolbar is-warn' : 'is-tone-installer'"
              :href="directUrl(version, 'installer')"
              target="_blank"
              rel="noopener"
              :data-nx-tip="version.toolbar ? t('mfTable.toolbarAdware') : undefined"
              @click.stop="confirmToolbar(version, $event)"
            >
              <NxIcon name="download" :size="12" />
              {{ t("mfTable.installer") }}
            </a>
            <a
              v-if="urlFor(version, 'portable')"
              class="nx-dl is-tone-archive"
              :href="directUrl(version, 'portable')"
              target="_blank"
              rel="noopener"
              @click.stop
            >
              <NxIcon name="download" :size="12" />
              {{ t("mfTable.portable") }}
            </a>
          </span>
        </div>
      </div>
    </div>
    <NxDetail
      :record="selectedVersion ? originalMfRecord : null"
      :version-key="selectedVersion?.ver"
      :locale="locale"
      @close="selectedVersion = null"
    />
  </div>
</template>

<style scoped>
  .nx-mf-table {
    margin: 14px 0 4px;
    border: 1px solid var(--nx-line);
    border-radius: var(--nx-r-lg);
    background: var(--nx-canvas);
    overflow: hidden;
    text-align: left;
  }

  .nx-mf-view {
    position: static;
    background: var(--nx-pane);
    padding: 5px 12px;
  }

  .nx-mf-controls {
    margin-left: auto;
    max-width: 100%;
    flex-wrap: wrap;
    row-gap: 0;
  }

  .nx-mf-view-controls {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-left: auto;
  }

  .nx-mf-view .nx-mf-sort {
    display: none;
  }

  .nx-mf-card-view .nx-mf-sort {
    display: flex;
  }

  .nx-mf-sort .nx-sort-btn {
    white-space: nowrap;
  }

  .nx-mf-sort-arrow {
    font-size: 8px;
    color: inherit;
  }

  .nx-mf-row-content {
    display: contents;
  }

  .nx-mf-table .nx-cards {
    padding: 12px;
  }

  .nx-mf-shot-ph {
    position: absolute;
    inset: 0;
  }

  .nx-card-body .nx-mf-actions {
    flex-flow: row wrap;
  }

  .nx-mf-row {
    display: grid;
    /* A fixed width shared by every row: each row is its own grid, so a
       content-sized track would make long versions push the following columns
       out of alignment. 132px fits the widest version string on one line. */
    grid-template-columns: 48px 132px 100px 76px minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 7px 14px;
    border-bottom: 1px solid var(--nx-line);
    font-size: 13px;
  }

  .nx-mf-row:last-child {
    border-bottom: 0;
  }

  .nx-mf-row.nx-mf-head {
    position: static;
    padding-block: 5px;
    border-bottom: 1px solid var(--nx-line);
    font-size: 11px;
    line-height: 1.3;
  }

  .nx-mf-head > .nx-th:first-child {
    grid-column: span 2;
  }

  .nx-mf-table.is-no-thumb .nx-mf-row {
    grid-template-columns: 132px 100px 76px minmax(0, 1fr);
  }

  .nx-mf-table.is-no-thumb .nx-mf-head > .nx-th:first-child {
    grid-column: auto;
  }

  .nx-mf-ver {
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .nx-mf-actions {
    display: flex;
    gap: 5px;
    justify-content: flex-start;
    /* the buttons must not be squeezed by the grid row's line box, which was
       clipping their bottom border */
    align-items: center;
    min-height: 24px;
  }

  .nx-mf-note {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1 1 16rem;
    min-width: 0;
    margin: 0;
    font-size: 11.5px;
    color: var(--nx-muted);
    line-height: 1.5;
  }

  .nx-mf-note > svg {
    flex: none;
  }

  @media (max-width: 720px) {
    .nx-mf-note {
      flex-basis: 100%;
    }

    .nx-mf-controls {
      display: flex;
      flex-basis: 100%;
      flex-wrap: nowrap;
    }

    .nx-mf-view-controls {
      display: contents;
    }

    .nx-mf-view .nx-mf-sort {
      display: flex;
    }

    .nx-mf-row {
      grid-template-columns: 64px minmax(0, 1fr) auto;
      grid-template-areas:
        "thumb ver actions"
        "thumb date actions"
        "thumb rating actions";
      gap: 0 10px;
      padding: 9px 12px;
    }

    .nx-mf-row.nx-mf-head {
      display: none;
    }

    .nx-mf-table.is-no-thumb .nx-mf-row {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        "ver actions"
        "date actions"
        "rating actions";
    }

    .nx-mf-row .nx-thumb {
      grid-area: thumb;
      width: 64px;
      height: 48px;
    }

    .nx-mf-ver {
      grid-area: ver;
      line-height: 1.25;
    }

    .nx-mf-date {
      grid-area: date;
      line-height: 1.25;
    }

    .nx-mf-table-rating {
      grid-area: rating;
    }

    .nx-mf-row .nx-mf-actions {
      grid-area: actions;
      min-height: 53px;
      flex-direction: column;
      justify-content: center;
      /* In the stacked layout this flex container is a column, so its cross
         axis is horizontal: align the buttons to the right edge of the cell. */
      align-items: flex-end;
    }
  }
</style>
