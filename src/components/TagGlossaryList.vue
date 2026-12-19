<script setup>
// 旧版设计的标签说明列表：嵌入在标签筛选弹窗内，与新版共用 TagUtil.js 的定义。
import { computed } from "vue";
import { getTagColor, getTagDescription, getTagLabel, listTagGuideEntries } from "../util/TagUtil.js";

const props = defineProps({
  // 旧版界面语言：zh / en。
  lan: {
    type: String,
    required: true
  },
  // 当前页面实际存在的标签键列表，用于隐藏本页不存在的标签。
  availableTags: {
    type: Array,
    default: () => []
  }
});

const entries = computed(() => listTagGuideEntries(props.availableTags));

function tagVars(tag) {
  const light = getTagColor(tag, false);
  const dark = getTagColor(tag, true);
  return {
    "--tag-bg": light.bg,
    "--tag-border": light.border,
    "--tag-text": light.text,
    "--tag-bg-dark": dark.bg,
    "--tag-border-dark": dark.border,
    "--tag-text-dark": dark.text,
  };
}
</script>

<template>
  <div class="tag-glossary-list">
    <div
      v-for="tag in entries"
      :key="tag"
      class="tag-glossary-item"
    >
      <span
        class="tag-glossary-pill"
        :style="tagVars(tag)"
      >{{ getTagLabel(tag, lan) }}</span>
      <p class="tag-glossary-desc">{{ getTagDescription(tag, lan) }}</p>
    </div>
  </div>
</template>

<style scoped>
  .tag-glossary-item {
    padding: 0.65em 0;
    border-bottom: 1px solid #eee;
  }

  .tag-glossary-item:last-child {
    border-bottom: 0;
    padding-bottom: 0;
  }

  .tag-glossary-pill {
    display: inline-block;
    padding: 0.2em 0.7em;
    border: 1.5px solid var(--tag-border);
    border-radius: 999px;
    background-color: var(--tag-bg);
    color: var(--tag-text);
    font-size: 0.85em;
    font-weight: 500;
    line-height: 1.4;
    white-space: nowrap;
  }

  .tag-glossary-desc {
    margin: 0.4em 0 0;
    font-size: 0.88em;
    line-height: 1.5;
    color: #444;
    overflow-wrap: break-word;
  }

  body.dark .tag-glossary-item {
    border-bottom-color: #444;
  }

  body.dark .tag-glossary-pill {
    border-color: var(--tag-border-dark);
    background-color: var(--tag-bg-dark);
    color: var(--tag-text-dark);
  }

  body.dark .tag-glossary-desc {
    color: #ccc;
  }
</style>
