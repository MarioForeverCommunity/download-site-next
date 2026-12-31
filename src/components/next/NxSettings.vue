<script setup>
import { computed } from "vue";
import { downloadOptions, getDefaultSort, setDefaultSort, getUseDirectLink, getShowFileSize, getNextPageSize, setPageSize, getGalleryAutoplay, setGalleryAutoplay, getDataSaverPreference, getFilterDrawer, getFilterChipCap } from "../../util/GlobalSettingsUtil.js";
import {
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  PAGE_SIZE_PRESETS,
  PAGE_SIZE_STEP,
  normalizePageSize,
} from "../../util/PageSizeRules.js";
import { NEXT_DESIGN } from "../../util/Design.js";
import {
  getLabMergedLevels,
  setLabMergedLevels,
  getLabSingleColumnCards,
  setLabSingleColumnCards,
} from "../../util/Lab.js";
import DesignSwitch from "../DesignSwitch.vue";
import NxIcon from "./NxIcon.vue";
import { useNxOverlay } from "../../util/next/useNxOverlay.js";
import { useI18n } from "../../i18n/index.js";

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  // Interface locale (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  }
});

const emit = defineEmits(["close"]);

const { t } = useI18n(() => props.locale);

const GALLERY_AUTOPLAY_VALUES = [0, 3000, 5000, 8000];

const text = computed(() => ({
  title: t("settings.title"),
  subtitle: t("settings.subtitle"),
  sort: t("settings.sort"),
  pageSize: t("settings.pageSize"),
  pageSizeHint: t("settings.pageSizeHint"),
  pageSizes: PAGE_SIZE_PRESETS.map((value) => ({
    value,
    label: t("settings.pageSizeUnit", { n: value }),
  })),
  filter: t("settings.filter"),
  filterDrawerText: t("settings.filterDrawerText"),
  filterDrawerHint: t("settings.filterDrawerHint"),
  filterChipCapText: t("settings.filterChipCapText"),
  filterChipCapHint: t("settings.filterChipCapHint"),
  galleryAutoplay: t("settings.galleryAutoplay"),
  galleryAutoplayHint: t("settings.galleryAutoplayHint"),
  galleryAutoplays: GALLERY_AUTOPLAY_VALUES.map((value) => ({
    value,
    label: value === 0 ? t("settings.galleryAutoplayOff") : t("settings.galleryAutoplaySec", { n: value / 1000 }),
  })),
  dataSaver: t("settings.dataSaver"),
  dataSaverText: t("settings.dataSaverText"),
  dataSaverHint: t("settings.dataSaverHint"),
  downloads: t("settings.downloads"),
  downloadToggles: ["hideInvalid", "hideSources", "fileHubOnly"].map((key) => ({
    key,
    label: t(`settings.${key}`),
  })),
  directText: t("settings.directText"),
  directHint: t("settings.directHint"),
  fileSizeText: t("settings.fileSizeText"),
  fileSizeHint: t("settings.fileSizeHint"),
  lab: t("lab.settings"),
  labDescription: t("lab.description"),
  labToggle: t("lab.toggle"),
  labHint: t("lab.hint"),
  labSingleColumnToggle: t("lab.singleColumnToggle"),
  labSingleColumnHint: t("lab.singleColumnHint"),
  design: t("settings.design"),
  legacy: t("settings.legacy"),
  close: t("settings.close"),
  sorts: [
    { value: "name_asc", label: t("settings.sortNameAsc") },
    { value: "name_desc", label: t("settings.sortNameDesc") },
    { value: "author_asc", label: t("settings.sortAuthorAsc") },
    { value: "author_desc", label: t("settings.sortAuthorDesc") },
    { value: "date_asc", label: t("settings.sortDateAsc") },
    { value: "date_desc", label: t("settings.sortDateDesc") },
  ],
}));

const defaultSort = getDefaultSort();
const useDirectLink = getUseDirectLink();
const showFileSize = getShowFileSize();
const pageSize = getNextPageSize();
const galleryAutoplay = getGalleryAutoplay();
const dataSaverPreference = getDataSaverPreference();
const filterDrawer = getFilterDrawer();
const filterChipCap = getFilterChipCap();
const labMergedLevels = getLabMergedLevels();
const labSingleColumnCards = getLabSingleColumnCards();
const pageSizeProgress = computed(() => {
  const ratio = (pageSize.value - MIN_PAGE_SIZE) / (MAX_PAGE_SIZE - MIN_PAGE_SIZE);
  return `${Math.min(1, Math.max(0, ratio)) * 100}%`;
});

function updatePageSizeFromSlider(event) {
  const next = normalizePageSize(event.target.value);
  if (next != null) setPageSize(next);
}

useNxOverlay({
  open: () => props.show,
  onClose: () => emit("close"),
});
</script>

<template>
  <Teleport to="body">
    <Transition name="nx-fade">
      <button
        v-if="show"
        class="nx-scrim"
        type="button"
        :aria-label="text.close"
        @click="emit('close')"
      />
    </Transition>
    <Transition name="nx-slide">
      <aside
        v-if="show"
        class="nx-drawer"
        role="dialog"
        aria-modal="true"
        :aria-label="text.title"
        style="--nx-drawer-w: min(420px, 100vw);"
      >
        <div class="nx-drawer-head">
          <div style="flex:1; min-width:0;">
            <h2 class="nx-drawer-title">{{ text.title }}</h2>
            <p class="nx-drawer-sub">{{ text.subtitle }}</p>
          </div>
          <button
            class="nx-close"
            type="button"
            :aria-label="text.close"
            @click="emit('close')"
          >
            <NxIcon
              name="close"
              :size="15"
            />
          </button>
        </div>

        <div class="nx-drawer-body">
          <section class="nx-section">
            <div class="nx-section-label">{{ text.sort }}</div>
            <div
              class="nx-checks"
              role="radiogroup"
              :aria-label="text.sort"
            >
              <button
                v-for="option in text.sorts"
                :key="option.value"
                type="button"
                class="nx-check"
                :class="{ on: defaultSort === option.value }"
                role="radio"
                :aria-checked="defaultSort === option.value"
                @click="setDefaultSort(option.value)"
              >
                <span
                  class="nx-radio"
                  :class="{ on: defaultSort === option.value }"
                />
                <span>{{ option.label }}</span>
              </button>
            </div>
          </section>

          <section class="nx-section">
            <div class="nx-page-size-heading">
              <div class="nx-section-label">{{ text.pageSize }}</div>
              <output
                for="nx-page-size-slider"
                class="nx-page-size-value"
              >
                {{ t("settings.pageSizeUnit", { n: pageSize }) }}
              </output>
            </div>
            <div class="nx-page-size-slider-wrap">
              <div
                class="nx-page-size-track"
                aria-hidden="true"
              >
                <span
                  class="nx-page-size-fill"
                  :style="{ width: pageSizeProgress }"
                />
              </div>
              <input
                id="nx-page-size-slider"
                class="nx-page-size-slider"
                type="range"
                :min="MIN_PAGE_SIZE"
                :max="MAX_PAGE_SIZE"
                :step="PAGE_SIZE_STEP"
                :value="pageSize"
                :aria-label="text.pageSize"
                :aria-valuetext="t('settings.pageSizeUnit', { n: pageSize })"
                aria-describedby="nx-page-size-hint"
                @input="updatePageSizeFromSlider"
              >
            </div>
            <div
              class="nx-page-size-scale"
              aria-hidden="true"
            >
              <span>{{ MIN_PAGE_SIZE }}</span>
              <span>{{ MAX_PAGE_SIZE }}</span>
            </div>
            <div
              class="nx-page-size-presets"
              role="group"
              :aria-label="text.pageSize"
            >
              <button
                v-for="option in text.pageSizes"
                :key="option.value"
                type="button"
                class="nx-chip"
                :class="{ 'on-or': pageSize === option.value }"
                :aria-pressed="pageSize === option.value"
                @click="setPageSize(option.value)"
              >
                <span>{{ option.label }}</span>
              </button>
            </div>
            <p
              id="nx-page-size-hint"
              style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;"
            >
              {{ text.pageSizeHint }}
            </p>
          </section>

          <section class="nx-section">
            <div class="nx-section-label">{{ text.filter }}</div>
            <div class="nx-checks">
              <button
                type="button"
                class="nx-check"
                :class="{ on: filterDrawer }"
                :aria-pressed="filterDrawer"
                @click="filterDrawer = !filterDrawer"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="filterDrawer" name="check" :size="10" />
                </span>
                <span>{{ text.filterDrawerText }}</span>
              </button>
            </div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;">
              {{ text.filterDrawerHint }}
            </p>
            <div
              class="nx-checks"
              style="margin-top:8px;"
            >
              <button
                type="button"
                class="nx-check"
                :class="{ on: filterChipCap }"
                :aria-pressed="filterChipCap"
                @click="filterChipCap = !filterChipCap"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="filterChipCap" name="check" :size="10" />
                </span>
                <span>{{ text.filterChipCapText }}</span>
              </button>
            </div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;">
              {{ text.filterChipCapHint }}
            </p>
          </section>

          <section class="nx-section">
            <div class="nx-section-label">{{ text.galleryAutoplay }}</div>
            <div
              class="nx-checks"
              role="radiogroup"
              :aria-label="text.galleryAutoplay"
            >
              <button
                v-for="option in text.galleryAutoplays"
                :key="option.value"
                type="button"
                class="nx-check"
                :class="{ on: galleryAutoplay === option.value }"
                role="radio"
                :aria-checked="galleryAutoplay === option.value"
                @click="setGalleryAutoplay(option.value)"
              >
                <span
                  class="nx-radio"
                  :class="{ on: galleryAutoplay === option.value }"
                />
                <span>{{ option.label }}</span>
              </button>
            </div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;">
              {{ text.galleryAutoplayHint }}
            </p>
          </section>

          <section class="nx-section">
            <div class="nx-section-label">{{ text.dataSaver }}</div>
            <div class="nx-checks">
              <button
                type="button"
                class="nx-check"
                :class="{ on: dataSaverPreference }"
                :aria-pressed="dataSaverPreference"
                @click="dataSaverPreference = !dataSaverPreference"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="dataSaverPreference" name="check" :size="10" />
                </span>
                <span>{{ text.dataSaverText }}</span>
              </button>
            </div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;">
              {{ text.dataSaverHint }}
            </p>
          </section>

          <section class="nx-section">
            <div class="nx-section-label">{{ text.downloads }}</div>
            <div class="nx-checks">
              <button
                v-for="option in text.downloadToggles"
                :key="option.key"
                type="button"
                class="nx-check"
                :class="{ on: downloadOptions[option.key] }"
                :aria-pressed="downloadOptions[option.key]"
                @click="downloadOptions[option.key] = !downloadOptions[option.key]"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="downloadOptions[option.key]" name="check" :size="10" />
                </span>
                <span>{{ option.label }}</span>
              </button>
              <div>
                <button
                  type="button"
                  class="nx-check"
                  :class="{ on: useDirectLink }"
                  :aria-pressed="useDirectLink"
                  aria-describedby="nx-setting-direct-hint"
                  @click="useDirectLink = !useDirectLink"
                >
                  <span class="nx-check-box">
                    <NxIcon v-if="useDirectLink" name="check" :size="10" />
                  </span>
                  <span>{{ text.directText }}</span>
                </button>
                <p
                  id="nx-setting-direct-hint"
                  style="font-size:11.5px;color:var(--nx-muted);margin:6px 0 8px;line-height:1.5;"
                >
                  {{ text.directHint }}
                </p>
              </div>
              <div>
                <button
                  type="button"
                  class="nx-check"
                  :class="{ on: showFileSize }"
                  :aria-pressed="showFileSize"
                  aria-describedby="nx-setting-file-size-hint"
                  @click="showFileSize = !showFileSize"
                >
                  <span class="nx-check-box">
                    <NxIcon v-if="showFileSize" name="check" :size="10" />
                  </span>
                  <span>{{ text.fileSizeText }}</span>
                </button>
                <p
                  id="nx-setting-file-size-hint"
                  style="font-size:11.5px;color:var(--nx-muted);margin:6px 0 0;line-height:1.5;"
                >
                  {{ text.fileSizeHint }}
                </p>
              </div>
            </div>
          </section>

          <section class="nx-section">
            <div class="nx-section-label">{{ text.lab }}</div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin:0 0 10px;line-height:1.5;">
              {{ text.labDescription }}
            </p>
            <div class="nx-checks">
              <button
                type="button"
                class="nx-check"
                :class="{ on: labMergedLevels }"
                :aria-pressed="labMergedLevels"
                @click="setLabMergedLevels(!labMergedLevels)"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="labMergedLevels" name="check" :size="10" />
                </span>
                <span>{{ text.labToggle }}</span>
              </button>
            </div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;">
              {{ text.labHint }}
            </p>
            <div
              class="nx-checks"
              style="margin-top:10px;"
            >
              <button
                type="button"
                class="nx-check"
                :class="{ on: labSingleColumnCards }"
                :aria-pressed="labSingleColumnCards"
                @click="setLabSingleColumnCards(!labSingleColumnCards)"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="labSingleColumnCards" name="check" :size="10" />
                </span>
                <span>{{ text.labSingleColumnToggle }}</span>
              </button>
            </div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;">
              {{ text.labSingleColumnHint }}
            </p>
          </section>

          <section class="nx-section">
            <div class="nx-section-label">{{ text.design }}</div>
            <DesignSwitch
              :current="NEXT_DESIGN"
              variant="menu"
              :label="text.legacy"
            />
          </section>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>
