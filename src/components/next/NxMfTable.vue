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
import { getUseDirectLink } from "../../util/Language.js";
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

const rows = computed(() => versions.value.map((version) => {
  const marks = String(version.rating || "").replace(/[^★☆]/g, "");
  const filled = marks.split("").filter((c) => c === "★").length;
  // A trailing hollow mark is a half star, so "★★★☆" (3.5) must not collapse
  // into the same meter as "★★★" (3).
  const half = marks.includes("☆");
  return { ...version, filled, half };
}));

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
    <div class="nx-list">
      <div class="nx-mf-row nx-mf-head">
        <span>{{ t("mfTable.version") }}</span>
        <span>{{ t("mfTable.released") }}</span>
        <span>{{ t("mfTable.rating") }}</span>
        <span class="nx-mf-actions-head">{{ t("mfTable.download") }}</span>
      </div>

      <div
        v-for="version in rows"
        :key="version.ver"
        class="nx-mf-row"
      >
        <span class="nx-mf-ver">{{ version.ver }}</span>
        <span class="nx-mono nx-mf-date">{{ formatDate(version.date) }}</span>
        <span
          class="nx-mf-rating"
          :title="version.rating"
        >
          <span
            v-for="n in 5"
            :key="n"
            class="nx-mf-star"
            :class="{
              on: n <= version.filled,
              half: version.half && n === version.filled + 1
            }"
          >★</span>
        </span>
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

    <p class="nx-mf-note">
      <NxIcon name="warning" />
      <span>{{ t("mfTable.toolbarNote") }}</span>
    </p>
  </div>
</template>

<style scoped>
  .nx-mf-table {
    /* breathing room between the preceding paragraph and the version ledger */
    margin-top: 20px;
  }

  .nx-mf-row {
    display: grid;
    /* A fixed width shared by every row: each row is its own grid, so a
       content-sized track would make long versions push the following columns
       out of alignment. 132px fits the widest version string on one line. */
    grid-template-columns: 132px 100px 76px minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 7px 14px;
    border-bottom: 1px solid var(--nx-line-soft);
    font-size: 13px;
  }

  .nx-mf-row:last-child {
    border-bottom: 0;
  }

  .nx-mf-head {
    background: var(--nx-panel-2);
    border-bottom: 1px solid var(--nx-line);
    font-family: var(--nx-mono);
    font-size: 10.5px;
    letter-spacing: 0.05em;
    color: var(--nx-muted);
  }

  .nx-mf-actions-head {
    text-align: left;
  }

  .nx-mf-ver {
    font-family: var(--nx-mono);
    font-size: 12.5px;
    font-weight: 500;
    color: var(--nx-ink);
    /* a version is one token — "v7.02_31 Beta" must never break across lines */
    white-space: nowrap;
  }

  .nx-mf-date {
    color: var(--nx-muted);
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
    align-items: flex-start;
    gap: 6px;
    margin-top: 9px;
    font-size: 11.5px;
    color: var(--nx-muted);
    line-height: 1.5;
  }

  @media (max-width: 720px) {
    .nx-mf-row {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        "ver actions"
        "date actions"
        "rating actions";
      gap: 2px 10px;
      padding: 9px 12px;
    }

    .nx-mf-head {
      display: none;
    }

    .nx-mf-ver {
      grid-area: ver;
    }

    .nx-mf-date {
      grid-area: date;
    }

    .nx-mf-rating {
      grid-area: rating;
    }

    .nx-mf-actions {
      grid-area: actions;
      flex-direction: column;
      /* In the stacked layout this flex container is a column, so its cross
         axis is horizontal: align the buttons to the right edge of the cell. */
      align-items: flex-end;
    }
  }
</style>
