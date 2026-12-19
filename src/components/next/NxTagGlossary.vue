<script setup>
// 新版设计的标签说明抽屉：列出所有已定义说明的标签，并以各自固定的配色与边框展示。
import { computed, watch, onMounted, onBeforeUnmount } from "vue";
import NxIcon from "./NxIcon.vue";
import { getTheme } from "../../util/Theme.js";
import { lockScroll, releaseScroll } from "../../util/next/scrollLock.js";
import { pushBackGuard } from "../../util/backGuard.js";
import { dataLangOf, useI18n } from "../../i18n/index.js";
import { getTagColor, getTagDescription, getTagLabel, listTagGuideEntries } from "../../util/TagUtil.js";

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  // Interface locale (see src/i18n/locales/*).
  locale: {
    type: String,
    required: true
  },
  // 当前页面实际存在的标签键列表，用于隐藏本页不存在的标签。
  availableTags: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(["close"]);

const { t } = useI18n(() => props.locale);
const theme = getTheme();

const text = computed(() => ({
  title: t("tagGuide.title"),
  close: t("tagGuide.close"),
}));

const entries = computed(() => listTagGuideEntries(props.availableTags));

function labelFor(tag) {
  const slug = String(tag || "").toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (slug) {
    const key = `tag.${slug}`;
    const label = t(key);
    if (label !== key) return label;
  }
  return getTagLabel(tag, dataLangOf(props.locale));
}

function descFor(tag) {
  return getTagDescription(tag, props.locale);
}

function pillStyle(tag) {
  const colors = getTagColor(tag, theme.value === "dark");
  return { color: colors.text, borderColor: colors.border, background: colors.bg };
}

let releaseBack = null;

watch(() => props.show, (open) => {
  lockScroll(open);
  if (open) {
    releaseBack = pushBackGuard(() => emit("close"));
  } else if (releaseBack) {
    releaseBack();
    releaseBack = null;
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
  if (releaseBack) releaseBack();
  releaseScroll();
});
</script>

<template>
  <Teleport to="body">
    <Transition name="nx-fade">
      <button
        v-if="show"
        type="button"
        class="nx-scrim nx-tag-guide-scrim"
        :aria-label="text.close"
        @click="emit('close')"
      />
    </Transition>
    <Transition name="nx-slide">
      <aside
        v-if="show"
        class="nx-drawer nx-tag-guide-drawer"
        role="dialog"
        aria-modal="true"
        :aria-label="text.title"
        style="--nx-drawer-w: min(460px, 100vw);"
      >
        <div class="nx-drawer-head">
          <div style="flex:1; min-width:0;">
            <h2 class="nx-drawer-title">{{ text.title }}</h2>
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
          <ul class="nx-tag-guide-list">
            <li
              v-for="tag in entries"
              :key="tag"
              class="nx-tag-guide-item"
            >
              <span
                class="nx-tag nx-tag-guide-pill"
                :style="pillStyle(tag)"
              >{{ labelFor(tag) }}</span>
              <p class="nx-tag-guide-desc">{{ descFor(tag) }}</p>
            </li>
          </ul>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
  .nx-tag-guide-scrim {
    z-index: 96;
  }

  .nx-tag-guide-drawer {
    z-index: 97;
  }

  .nx-tag-guide-hint {
    margin: 4px 0 0;
    font-size: 12px;
    line-height: 1.45;
    color: var(--nx-muted);
  }

  .nx-tag-guide-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .nx-tag-guide-item {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--nx-line);
  }

  .nx-tag-guide-item:last-child {
    padding-bottom: 0;
    border-bottom: 0;
  }

  .nx-tag-guide-pill {
    height: auto;
    padding: 3px 8px;
    border-width: 1px;
    border-style: solid;
    font-size: 11px;
  }

  .nx-tag-guide-desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--nx-ink-2);
    overflow-wrap: break-word;
  }
</style>
