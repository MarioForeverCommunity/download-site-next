<script setup>
// 新版通用悬浮提示层：替换浏览器原生 title 提示。
// 带 data-nx-tip 属性的元素在鼠标悬停时显示自定义样式的提示气泡。
import { ref, nextTick, onMounted, onBeforeUnmount } from "vue";
import { useFloating, offset, flip, shift, autoUpdate } from "@floating-ui/vue";
import { getLocale, tFor } from "../../i18n/index.js";
import InfoModal from "../InfoModal.vue";

const tip = ref(null);
const modal = ref(null);
const reference = ref(null);
const floating = ref(null);
const ready = ref(false);
let showSeq = 0;
let lastPointerType = "";

const { floatingStyles, update } = useFloating(reference, floating, {
  placement: "top",
  strategy: "fixed",
  middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })],
  whileElementsMounted: autoUpdate,
});

function anchorOf(target) {
  return target && target.closest ? target.closest("[data-nx-tip]") : null;
}

function hide() {
  showSeq += 1;
  reference.value = null;
  tip.value = null;
  ready.value = false;
}

function showFor(element) {
  const text = element.getAttribute("data-nx-tip");
  if (!text) return;
  const seq = ++showSeq;
  ready.value = false;
  reference.value = element;
  tip.value = { text, anchorEl: element };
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
  if (tip.value && tip.value.anchorEl === element) return;
  showFor(element);
}

function onPointerOut(event) {
  const element = anchorOf(event.target);
  if (!element) return;
  const related = event.relatedTarget;
  if (related && related.closest && related.closest("[data-nx-tip]") === element) return;
  if (tip.value && tip.value.anchorEl === element) hide();
}

function onKeydown(event) {
  if (event.key === "Escape") hide();
}

function onPointerDown(event) {
  lastPointerType = event.pointerType || "";
  hide();
}

// Read the badge's current theme colors so the modal pill matches the tapped
// label (region dot, asset type, software tag, NEW/UPD badge, …).
function readElementColors(element) {
  if (typeof window === "undefined" || !window.getComputedStyle) return null;
  const style = window.getComputedStyle(element);
  if (!style) return null;
  const colors = {};
  if (style.color) colors.text = style.color;
  if (style.borderColor) colors.border = style.borderColor;
  if (style.backgroundColor && !/transparent|rgba\(0, 0, 0, 0\)/.test(style.backgroundColor)) {
    colors.bg = style.backgroundColor;
  }
  return Object.keys(colors).length ? colors : null;
}

// 移动端点击带 data-nx-tip-tap 的标识（NEW / UPD 及各信息标签）弹出居中说明弹窗，并阻止触发所在列表行。
function onClick(event) {
  if (lastPointerType !== "touch" && lastPointerType !== "pen") return;
  const target = event.target;
  const element = target && target.closest ? target.closest("[data-nx-tip-tap]") : null;
  lastPointerType = "";
  if (!element) return;
  const text = element.getAttribute("data-nx-tip");
  if (!text) return;
  event.preventDefault();
  event.stopPropagation();
  modal.value = {
    label: element.getAttribute("data-nx-tip-label") || text,
    description: text,
    tone: element.getAttribute("data-nx-tip-tone") || "",
    colors: readElementColors(element),
    closeLabel: tFor(getLocale(), "common.close"),
  };
}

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
      class="nx-tip-layer"
      role="tooltip"
      :style="[
        floatingStyles,
        {
          visibility: ready ? 'visible' : 'hidden',
          opacity: ready ? 1 : 0,
        },
      ]"
    >{{ tip.text }}</div>
  </Teleport>
  <InfoModal
    :show="!!modal"
    :label="modal?.label || ''"
    :description="modal?.description || ''"
    :tone="modal?.tone || ''"
    :colors="modal?.colors || null"
    :close-label="modal?.closeLabel || ''"
    @close="modal = null"
  />
</template>

<style scoped>
  .nx-tip-layer {
    position: fixed;
    z-index: 10055;
    box-sizing: border-box;
    max-width: min(280px, calc(100vw - 16px));
    padding: 5px 8px;
    border: 1px solid #e6e4df;
    border-radius: 6px;
    background: #ffffff;
    box-shadow: 0 6px 18px rgba(23, 24, 26, 0.14);
    color: #17181a;
    font-family: var(--nx-sans);
    font-size: 12px;
    line-height: 1.45;
    text-align: left;
    white-space: normal;
    overflow-wrap: break-word;
    pointer-events: none;
    transition: opacity 0.12s ease;
  }

  body.dark .nx-tip-layer {
    border-color: rgba(255, 255, 255, 0.12);
    background: rgba(22, 23, 26, 0.96);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
    color: #f0f1f3;
  }

  @media (prefers-reduced-motion: reduce) {
    .nx-tip-layer {
      transition: none;
    }
  }
</style>
