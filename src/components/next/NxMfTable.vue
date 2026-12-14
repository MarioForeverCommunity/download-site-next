<script setup>
import { encodeResourceUrl } from "../../util/ResourceUrl.js";
// Original Mario Forever version table, redesigned.
//
// Behaviour preserved from OriginalMfTable.vue: the toolbar-adware confirmation
// before opening an installer, the community-file-hub direct-link switch, and the
// distinction between installer and portable builds. Presentation changed: the
// rating becomes a five-mark meter, downloads are explicit inline actions instead
// of a modal, and the table reads as a data ledger rather than prose.
import { ref, computed, onMounted } from "vue";
import NxIcon from "./NxIcon.vue";
import { readList } from "../../util/ReadList.js";
import { toResourceDirectUrl } from "../../util/GameUtil.js";
import { getDisplayModeState, getUseDirectLink, setDisplayModeCard, setDisplayModeLine } from "../../util/Language.js";
import { dataLangOf, useI18n } from "../../i18n/index.js";

const props = defineProps({
  // Interface locale (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  }
});

const { t } = useI18n(() => props.locale);

// The download folders on the File Hub are named in the content language, so the
// base URLs follow that rather than the interface language: a Traditional Chinese
// page still downloads from the Chinese folder tree.
const contentLang = computed(() => dataLangOf(props.locale));

const BASE_URLS = {
  zh: {
    installer: "https://file.marioforever.net/Mario Forever/Mario Forever 全版本下载/安装版/",
    portable: "https://file.marioforever.net/Mario Forever/Mario Forever 全版本下载/绿色版/",
    nsmf_installer: "https://file.marioforever.net/Mario Forever/New Super Mario Forever 下载/安装版/",
  },
  en: {
    installer: "https://file.marioforever.net/mario-forever/games/original-mf/installer/",
    portable: "https://file.marioforever.net/mario-forever/games/original-mf/portable/",
    nsmf_installer: "https://file.marioforever.net/mario-forever/games/softendo/installer/",
  },
};

const useDirectLink = getUseDirectLink();
const versions = ref([]);
const cardView = computed(() => getDisplayModeState().value === "card");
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
  const marks = String(version.rating || "").replace(/[^★☆]/g, "");
  const filled = marks.split("").filter((c) => c === "★").length;
  // A trailing hollow mark is a half star, so "★★★☆" (3.5) must not collapse
  // into the same meter as "★★★" (3).
  const half = marks.includes("☆");
  const screenshot = `${import.meta.env.BASE_URL}data/original-mf/MF_TitleScreen_${screenshotKey(version.ver)}.webp`;
  return { ...version, filled, half, screenshot };
}));

const sortedRows = computed(() => {
  if (!sort.value) return rows.value;
  const { key, direction } = sort.value;
  return [...rows.value].sort((a, b) => {
    const dateOrder = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (key === "date") return direction * dateOrder;
    if (key === "ver") return direction * compareVersions(a, b);
    const ratingOrder = (a.filled + Number(a.half) / 2) - (b.filled + Number(b.half) / 2);
    return direction * ratingOrder || dateOrder;
  });
});

function formatDate(value) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function urlFor(version, type) {
  const urls = BASE_URLS[contentLang.value] || BASE_URLS.en;
  if (type === "installer" && version.installer) {
    const base = version.nsmf ? urls.nsmf_installer : urls.installer;
    return encodeResourceUrl(`${base}${version.installer}`);
  }
  if (type === "portable" && version.portable) {
    return encodeResourceUrl(`${urls.portable}${version.portable}`);
  }
  return null;
}

function directUrl(version, type) {
  const url = urlFor(version, type);
  return useDirectLink.value ? toResourceDirectUrl(url) : url;
}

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
  <div class="nx-mf-table">
    <div class="nx-results-bar nx-mf-view" :class="{ 'nx-mf-card-view': cardView }">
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
              :title="viewLabel"
              @click="toggleView"
            >
              <NxIcon :name="cardView ? 'list' : 'grid'" :size="14" />
            </button>
          </div>
        </div>
      </div>
    </div>
    <div :class="cardView ? 'nx-cards' : 'nx-list'">
      <div v-if="!cardView" class="nx-mf-row nx-row-head nx-mf-head">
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
        :class="cardView ? 'nx-card' : 'nx-mf-row'"
      >
        <div :class="cardView ? 'nx-card-shot' : 'nx-thumb'">
          <img
            :src="version.screenshot"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>
        <div :class="cardView ? 'nx-card-body' : 'nx-mf-row-content'">
          <span :class="cardView ? 'nx-card-name' : 'nx-row-name nx-mf-ver'">{{ version.ver }}</span>
          <div :class="cardView ? 'nx-card-meta' : 'nx-mf-row-content'">
            <span :class="cardView ? undefined : 'nx-cell nx-num nx-mf-date'">{{ formatDate(version.date) }}</span>
            <span
              class="nx-mf-rating"
              role="img"
              :aria-label="`${t('mfTable.rating')} ${version.rating}`"
              :title="`${t('mfTable.rating')} ${version.rating}`"
            >
              <span
                v-for="n in 5"
                :key="n"
                class="nx-mf-star"
                aria-hidden="true"
                :class="{
                  on: n <= version.filled,
                  half: version.half && n === version.filled + 1
                }"
              >★</span>
            </span>
          </div>
          <span class="nx-mf-actions">
            <a
              v-if="urlFor(version, 'installer')"
              class="nx-dl nx-dl-sm nx-dl-installer"
              :class="{ 'is-warn': version.toolbar }"
              :href="directUrl(version, 'installer')"
              target="_blank"
              rel="noopener"
              :title="version.toolbar ? t('mfTable.toolbarAdware') : undefined"
              @click="confirmToolbar(version, $event)"
            >
              <NxIcon name="download" :size="12" />
              {{ t("mfTable.installer") }}
            </a>
            <a
              v-if="urlFor(version, 'portable')"
              class="nx-dl nx-dl-sm nx-dl-portable"
              :href="directUrl(version, 'portable')"
              target="_blank"
              rel="noopener"
            >
              <NxIcon name="download" :size="12" />
              {{ t("mfTable.portable") }}
            </a>
          </span>
        </div>
      </div>
    </div>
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

  .nx-mf-table .nx-card {
    cursor: default;
  }

  .nx-mf-table .nx-card:hover .nx-card-name {
    color: inherit;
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

  .nx-mf-ver {
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .nx-mf-rating {
    display: inline-flex;
    gap: 1px;
    font-size: 10.5px;
    line-height: 1;
    color: var(--nx-line);
  }

  .nx-mf-star.on {
    color: var(--nx-accent);
  }

  /* Half star: the accent at reduced strength, so 3.5 reads as one step lighter
     than a full star without looking like an empty one. */
  .nx-mf-star.half {
    color: var(--nx-accent);
    opacity: 0.35;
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

  .nx-dl-sm {
    /* min-height rather than height: a fixed height inside a grid row with a
       taller line box let the bottom border be cut off */
    height: auto;
    min-height: 24px;
    padding: 0 7px;
    font-size: 11.5px;
    line-height: 22px;
    flex: none;
  }

  /* An installer that bundles the toolbar is the one row that deserves a loud
     colour: a warning orange, clearly apart from the plain installer's blue. */
  .nx-dl.is-warn {
    border-color: color-mix(in srgb, #f76707 55%, var(--nx-line));
    color: #c2410c;
  }

  .nx-dl.is-warn:hover {
    border-color: #f76707;
    color: #9a3412;
    background: color-mix(in srgb, #f76707 19%, var(--nx-canvas));
  }

  :root[data-nx-theme="dark"] .nx-dl.is-warn {
    border-color: color-mix(in srgb, #ff922b 52%, var(--nx-line));
    color: #ffa94d;
  }

  :root[data-nx-theme="dark"] .nx-dl.is-warn:hover {
    border-color: #ff922b;
    background: color-mix(in srgb, #ff922b 18%, var(--nx-canvas));
  }

  /* A plain installer is blue, a portable build green: on a dense ledger the
     colour is the quickest way to tell the two apart. An installer that bundles
     the toolbar keeps its warning colour, so that case is excluded. */
  .nx-dl-installer:not(.is-warn) {
    border-color: color-mix(in srgb, #1f6fd0 42%, var(--nx-line));
    color: #1f6fd0;
  }

  .nx-dl-installer:not(.is-warn):hover {
    border-color: #1f6fd0;
    color: #17539b;
    background: color-mix(in srgb, #1f6fd0 10%, var(--nx-canvas));
  }

  /* The doubled class is deliberate: this table lives inside a document, where
     `.nx-doc .nx-dl` resets the text to neutral ink at the same specificity as a
     single class, so a plain `.nx-dl-portable` would lose the green in the light
     theme. Same trick as the tone classes in base.css. */
  .nx-dl.nx-dl-portable {
    border-color: color-mix(in srgb, #00a83c 42%, var(--nx-line));
    color: #007a2b;
  }

  .nx-dl.nx-dl-portable:hover {
    border-color: #00a83c;
    color: #005e21;
    background: color-mix(in srgb, #00a83c 10%, var(--nx-canvas));
  }

  :root[data-nx-theme="dark"] .nx-dl-installer:not(.is-warn) {
    border-color: color-mix(in srgb, #7cb0ea 45%, var(--nx-line));
    color: #7cb0ea;
  }

  :root[data-nx-theme="dark"] .nx-dl-installer:not(.is-warn):hover {
    background: color-mix(in srgb, #7cb0ea 15%, var(--nx-canvas));
  }

  :root[data-nx-theme="dark"] .nx-dl.nx-dl-portable {
    border-color: color-mix(in srgb, #63c295 45%, var(--nx-line));
    color: #63c295;
  }

  :root[data-nx-theme="dark"] .nx-dl.nx-dl-portable:hover {
    background: color-mix(in srgb, #63c295 15%, var(--nx-canvas));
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

    .nx-mf-rating {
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
