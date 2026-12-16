<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from "vue";
import { downloadOptions } from "../../util/next/downloadOptions.js";
import { getDefaultSort, setDefaultSort, getUseDirectLink, getShowFileSize, getPageSize, setPageSize, getGalleryAutoplay, setGalleryAutoplay } from "../../util/Language.js";
import { NEXT_DESIGN } from "../../util/Design.js";
import { getLabMergedLevels, setLabMergedLevels } from "../../util/Lab.js";
import DesignSwitch from "../DesignSwitch.vue";
import NxIcon from "./NxIcon.vue";
import { lockScroll, releaseScroll } from "../../util/next/scrollLock.js";
import { pushBackGuard } from "../../util/backGuard.js";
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

const PAGE_SIZE_VALUES = [25, 50, 100, 200, 0];
const GALLERY_AUTOPLAY_VALUES = [0, 3000, 5000, 8000];

const text = computed(() => ({
  title: t("settings.title"),
  subtitle: t("settings.subtitle"),
  sort: t("settings.sort"),
  pageSize: t("settings.pageSize"),
  pageSizeHint: t("settings.pageSizeHint"),
  pageSizes: PAGE_SIZE_VALUES.map((value) => ({
    value,
    label: value === 0 ? t("settings.pageSizeAll") : t("settings.pageSizeUnit", { n: value }),
  })),
  galleryAutoplay: t("settings.galleryAutoplay"),
  galleryAutoplayHint: t("settings.galleryAutoplayHint"),
  galleryAutoplays: GALLERY_AUTOPLAY_VALUES.map((value) => ({
    value,
    label: value === 0 ? t("settings.galleryAutoplayOff") : t("settings.galleryAutoplaySec", { n: value / 1000 }),
  })),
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
  labToggle: t("lab.toggle"),
  labHint: t("lab.hint"),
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
const pageSize = getPageSize();
const galleryAutoplay = getGalleryAutoplay();
const labMergedLevels = getLabMergedLevels();

// Edited in the drawer, committed on close — same model as the legacy dialog.
const tempSort = ref("date_desc");
const tempDownloads = reactive({ ...downloadOptions });
const tempDirect = ref(false);
const tempShowFileSize = ref(true);
const tempPageSize = ref(50);
const tempGalleryAutoplay = ref(3000);
const tempLabMergedLevels = ref(false);

// The Android back button closes the drawer instead of leaving the page.
let releaseBack = null;

watch(() => props.show, (open) => {
  lockScroll(open);
  if (open) {
    releaseBack = pushBackGuard(() => emit("close"));
  } else if (releaseBack) {
    releaseBack();
    releaseBack = null;
  }
  if (open) {
    tempSort.value = defaultSort.value;
    Object.assign(tempDownloads, downloadOptions);
    tempDirect.value = useDirectLink.value;
    tempShowFileSize.value = showFileSize.value;
    tempPageSize.value = pageSize.value;
    tempGalleryAutoplay.value = galleryAutoplay.value;
    tempLabMergedLevels.value = labMergedLevels.value;
  } else {
    // commit on close
    const labChanged = tempLabMergedLevels.value !== labMergedLevels.value;
    setDefaultSort(tempSort.value);
    Object.assign(downloadOptions, tempDownloads);
    useDirectLink.value = tempDirect.value;
    showFileSize.value = tempShowFileSize.value;
    setPageSize(tempPageSize.value);
    setGalleryAutoplay(tempGalleryAutoplay.value);
    setLabMergedLevels(tempLabMergedLevels.value);
    if (labChanged) {
      // Other settings persist through watchers; let their writes flush before
      // reloading so the new page sees the complete saved state.
      setTimeout(() => window.location.reload(), 0);
    }
  }
});

function onKeydown(event) {
  if (event.key === "Escape" && props.show) emit("close");
}

onMounted(() => {
  document.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKeydown);
  releaseScroll();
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
                :class="{ on: tempSort === option.value }"
                role="radio"
                :aria-checked="tempSort === option.value"
                @click="tempSort = option.value"
              >
                <span
                  class="nx-radio"
                  :class="{ on: tempSort === option.value }"
                />
                <span>{{ option.label }}</span>
              </button>
            </div>
          </section>

          <section class="nx-section">
            <div class="nx-section-label">{{ text.pageSize }}</div>
            <div
              class="nx-checks"
              role="radiogroup"
              :aria-label="text.pageSize"
            >
              <button
                v-for="option in text.pageSizes"
                :key="option.value"
                type="button"
                class="nx-check"
                :class="{ on: tempPageSize === option.value }"
                role="radio"
                :aria-checked="tempPageSize === option.value"
                @click="tempPageSize = option.value"
              >
                <span
                  class="nx-radio"
                  :class="{ on: tempPageSize === option.value }"
                />
                <span>{{ option.label }}</span>
              </button>
            </div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;">
              {{ text.pageSizeHint }}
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
                :class="{ on: tempGalleryAutoplay === option.value }"
                role="radio"
                :aria-checked="tempGalleryAutoplay === option.value"
                @click="tempGalleryAutoplay = option.value"
              >
                <span
                  class="nx-radio"
                  :class="{ on: tempGalleryAutoplay === option.value }"
                />
                <span>{{ option.label }}</span>
              </button>
            </div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;">
              {{ text.galleryAutoplayHint }}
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
                :class="{ on: tempDownloads[option.key] }"
                :aria-pressed="tempDownloads[option.key]"
                @click="tempDownloads[option.key] = !tempDownloads[option.key]"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="tempDownloads[option.key]" name="check" :size="10" />
                </span>
                <span>{{ option.label }}</span>
              </button>
              <button
                type="button"
                class="nx-check"
                :class="{ on: tempDirect }"
                :aria-pressed="tempDirect"
                :title="text.directHint"
                @click="tempDirect = !tempDirect"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="tempDirect" name="check" :size="10" />
                </span>
                <span>{{ text.directText }}</span>
              </button>
              <button
                type="button"
                class="nx-check"
                :class="{ on: tempShowFileSize }"
                :aria-pressed="tempShowFileSize"
                :title="text.fileSizeHint"
                @click="tempShowFileSize = !tempShowFileSize"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="tempShowFileSize" name="check" :size="10" />
                </span>
                <span>{{ text.fileSizeText }}</span>
              </button>
            </div>
          </section>

          <section class="nx-section">
            <div class="nx-section-label">{{ text.lab }}</div>
            <div class="nx-checks">
              <button
                type="button"
                class="nx-check"
                :class="{ on: tempLabMergedLevels }"
                :aria-pressed="tempLabMergedLevels"
                @click="tempLabMergedLevels = !tempLabMergedLevels"
              >
                <span class="nx-check-box">
                  <NxIcon v-if="tempLabMergedLevels" name="check" :size="10" />
                </span>
                <span>{{ text.labToggle }}</span>
              </button>
            </div>
            <p style="font-size:11.5px;color:var(--nx-muted);margin-top:6px;line-height:1.5;">
              {{ text.labHint }}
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
