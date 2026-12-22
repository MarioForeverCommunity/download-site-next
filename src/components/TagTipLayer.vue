<script setup>
// 标签说明悬停提示层：新旧两版设计共用。
// 任何带 data-tag-tip（标签键）与可选 data-tag-label（当前显示名）的元素都会在
// 鼠标悬停时弹出对应说明；没有说明的标签（如 MW / MWR 标签）不会触发。
import { computed, ref, nextTick, onMounted, onBeforeUnmount, watch } from "vue";
import { useFloating, offset, flip, shift, autoUpdate } from "@floating-ui/vue";
import { getTagDescription, getTagPillColor } from "../util/TagUtil.js";
import { tFor } from "../i18n/index.js";
import InfoModal from "./InfoModal.vue";

const props = defineProps({
  // 新版界面语言代码（zh-Hans / en / pl …）或旧版 lan（zh / en）。
  locale: {
    type: String,
    required: true
  },
  // 关闭后不显示任何标签说明（例如 MWR 目录暂不提供标签说明）。
  enabled: {
    type: Boolean,
    default: true
  },
  // 旧版界面使用与旧版悬浮提示一致的大号字号。
  large: {
    type: Boolean,
    default: false
  }
});

const tip = ref(null);
const modal = ref(null);
const reference = ref(null);
const floating = ref(null);
const ready = ref(false);
let showSeq = 0;
let lastPointerType = "";
const closeLabel = computed(() => tFor(props.locale, "common.close"));

const { floatingStyles, update } = useFloating(reference, floating, {
  placement: "top",
  strategy: "fixed",
  middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })],
  whileElementsMounted: autoUpdate,
});

function hide() {
  showSeq += 1;
  reference.value = null;
  tip.value = null;
  ready.value = false;
}

function anchorOf(target) {
  return target && target.closest ? target.closest("[data-tag-tip]") : null;
}

function resolveTip(element) {
  const tag = element.getAttribute("data-tag-tip");
  if (!tag) return null;
  // 自带说明文本优先（例如 MW / MWR 的运行时标签），否则查标签词典。
  const explicitDescription = element.getAttribute("data-tag-tip-desc");
  const description = explicitDescription || getTagDescription(tag, props.locale);
  if (!description) return null;
  const label = element.getAttribute("data-tag-label") || tag;
  const tone = element.getAttribute("data-tag-tone") || undefined;
  const isDark = document.body.classList.contains("dark");
  const colors = getTagPillColor({ key: tag, tone }, isDark);
  return { tag, label, description, colors, anchorEl: element, explicitDescription };
}

function allowedFor(element, explicitDescription) {
  // 关闭标签说明时仅保留带显式说明的运行时标签（如 MW / MWR 的 BGM、自带 MW）；
  // 目录根节点标记了 is-no-tag-guide（MWR / 合并 MW）时，同样跳过词典说明。
  if (!props.enabled && !explicitDescription) return false;
  if (!explicitDescription && element.closest && element.closest(".is-no-tag-guide")) return false;
  return true;
}

function showFor(element) {
  const info = resolveTip(element);
  if (!info) return;
  const seq = ++showSeq;
  ready.value = false;
  reference.value = element;
  tip.value = info;
  nextTick(async () => {
    if (seq !== showSeq || !tip.value || !floating.value || !element.isConnected) return;
    await update();
    if (seq === showSeq && tip.value && element.isConnected) ready.value = true;
  });
}

function onPointerOver(event) {
  if (event.pointerType === "touch") return;
  const element = anchorOf(event.target);
  if (!element) return;
  const explicitDescription = element.getAttribute("data-tag-tip-desc");
  if (!allowedFor(element, explicitDescription)) return;
  if (tip.value && tip.value.anchorEl === element) return;
  showFor(element);
}

function isInteractive(element) {
  // 只检查标签元素自身是否为交互控件（如筛选按钮）；卡片根节点也带
  // role="button"，所以不能用 closest，否则卡片里的标签会被误判并直接打开卡片。
  return !!(element.matches
    && element.matches("button, a, input, textarea, select, [role='button']"));
}

// 移动端点击标签弹出居中说明弹窗，同时阻止触发其所在的列表行或卡片。
// hover-only 标签只保留桌面端悬停提示，不拦截触控点击。
function onClick(event) {
  if (lastPointerType !== "touch" && lastPointerType !== "pen") return;
  const element = anchorOf(event.target);
  lastPointerType = "";
  if (!element || isInteractive(element)
    || element.getAttribute("data-tag-tip-hover-only") === "true") return;
  const info = resolveTip(element);
  if (!info || !allowedFor(element, info.explicitDescription)) return;
  event.preventDefault();
  event.stopPropagation();
  hide();
  modal.value = {
    label: info.label,
    description: info.description,
    colors: info.colors,
  };
}

function onPointerOut(event) {
  const element = anchorOf(event.target);
  if (!element) return;
  const related = event.relatedTarget;
  if (related && related.closest && related.closest("[data-tag-tip]") === element) return;
  if (tip.value && tip.value.anchorEl === element) hide();
}

function onKeydown(event) {
  if (event.key === "Escape") hide();
}

function onPointerDown(event) {
  lastPointerType = event.pointerType || "";
  hide();
}

watch(() => props.locale, () => {
  hide();
  modal.value = null;
});
watch(() => props.enabled, (enabled) => {
  if (!enabled) hide();
});

onMounted(() => {
  document.addEventListener("pointerover", onPointerOver, true);
  document.addEventListener("pointerout", onPointerOut, true);
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("click", onClick, true);
  document.addEventListener("scroll", hide, true);
  document.addEventListener("keydown", onKeydown);
  window.addEventListener("resize", hide);
});

onBeforeUnmount(() => {
  document.removeEventListener("pointerover", onPointerOver, true);
  document.removeEventListener("pointerout", onPointerOut, true);
  document.removeEventListener("pointerdown", onPointerDown, true);
  document.removeEventListener("click", onClick, true);
  document.removeEventListener("scroll", hide, true);
  document.removeEventListener("keydown", onKeydown);
  window.removeEventListener("resize", hide);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="tip"
      ref="floating"
      class="tag-tip-layer"
      :class="{ 'is-large': large }"
      role="tooltip"
      :style="[
        floatingStyles,
        {
          visibility: ready ? 'visible' : 'hidden',
          opacity: ready ? 1 : 0,
        },
      ]"
    >
      <span
        class="tag-tip-pill"
        :style="{
          color: tip.colors.text,
          borderColor: tip.colors.border,
          background: tip.colors.bg,
        }"
      >{{ tip.label }}</span>
      <p class="tag-tip-desc">{{ tip.description }}</p>
    </div>
  </Teleport>
  <InfoModal
    :show="!!modal"
    :label="modal?.label || ''"
    :description="modal?.description || ''"
    :colors="modal?.colors || null"
    :close-label="closeLabel"
    @close="modal = null"
  />
</template>

<style scoped>
  .tag-tip-layer {
    position: fixed;
    z-index: 10060;
    box-sizing: border-box;
    max-width: min(300px, calc(100vw - 16px));
    padding: 8px 10px;
    border: 1px solid #e6e4df;
    border-radius: 8px;
    background: #ffffff;
    box-shadow: 0 8px 24px rgba(23, 24, 26, 0.16);
    color: #17181a;
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
    font-size: 12px;
    line-height: 1.45;
    text-align: left;
    pointer-events: none;
    transition: opacity 0.12s ease;
  }

  .tag-tip-pill {
    display: inline-flex;
    align-items: center;
    padding: 1px 7px;
    border: 1px solid;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.5;
    white-space: nowrap;
  }

  .tag-tip-desc {
    margin: 6px 0 0;
    color: #3c3f42;
    white-space: normal;
    overflow-wrap: break-word;
  }

  .tag-tip-layer.is-large {
    font-size: 16px;
  }

  .tag-tip-layer.is-large .tag-tip-pill {
    font-size: 14px;
  }

  body.dark .tag-tip-layer {
    border-color: rgba(255, 255, 255, 0.12);
    background: rgba(22, 23, 26, 0.96);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
    color: #fff;
  }

  body.dark .tag-tip-desc {
    color: #f0f1f3;
  }

  @media (prefers-reduced-motion: reduce) {
    .tag-tip-layer {
      transition: none;
    }
  }
</style>
