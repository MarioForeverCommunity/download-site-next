<script setup>
// 移动端点击标签或标识时显示的居中说明弹窗，新旧两版设计共用。
// 点击遮罩空白处或右上角关闭按钮关闭。
import { onMounted, onBeforeUnmount } from "vue";
import NxIcon from "./next/NxIcon.vue";

defineProps({
  show: {
    type: Boolean,
    default: false
  },
  label: {
    type: String,
    default: ""
  },
  description: {
    type: String,
    default: ""
  },
  colors: {
    type: Object,
    default: null
  },
  tone: {
    type: String,
    default: ""
  },
  closeLabel: {
    type: String,
    default: "Close"
  }
});

const emit = defineEmits(["close"]);

function onKeydown(event) {
  if (event.key === "Escape") emit("close");
}

onMounted(() => {
  document.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="info-modal-fade">
      <div
        v-if="show"
        class="info-modal"
        role="dialog"
        aria-modal="true"
        @click.self="emit('close')"
      >
        <div class="info-modal-card">
          <button
            type="button"
            class="info-modal-close"
            :aria-label="closeLabel"
            @click="emit('close')"
          >
            <NxIcon
              name="close"
              :size="14"
            />
          </button>
          <div class="info-modal-body">
            <span
              v-if="label"
              class="info-modal-pill"
              :class="tone ? `is-${tone}` : ''"
              :style="colors
                ? { color: colors.text, borderColor: colors.border, background: colors.bg }
                : undefined"
            >{{ label }}</span>
            <p class="info-modal-desc">{{ description }}</p>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
  .info-modal {
    position: fixed;
    inset: 0;
    z-index: 10080;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    box-sizing: border-box;
    background: rgba(15, 17, 20, 0.45);
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
    text-align: left;
  }

  .info-modal-card {
    position: relative;
    box-sizing: border-box;
    width: min(320px, calc(100vw - 40px));
    padding: 16px;
    border: 1px solid #e6e4df;
    border-radius: 12px;
    background: #ffffff;
    box-shadow: 0 16px 40px rgba(23, 24, 26, 0.24);
    color: #17181a;
    font-size: 14px;
    line-height: 1.55;
  }

  .info-modal-close {
    position: absolute;
    top: 8px;
    right: 8px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: #6b6f75;
    cursor: pointer;
  }

  .info-modal-close:hover {
    background: rgba(23, 24, 26, 0.08);
    color: #17181a;
  }

  .info-modal-body {
    padding-right: 20px;
  }

  .info-modal-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border: 1px solid #e6e4df;
    border-radius: 4px;
    background: #f3f2ef;
    color: #3c3f42;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    white-space: nowrap;
  }

  .info-modal-pill.is-new {
    border-color: var(--nx-accent-border, #b8d4ff);
    background: var(--nx-accent-soft, #eaf4ff);
    color: var(--nx-accent-hover, #006bc4);
  }

  .info-modal-pill.is-updated {
    border-color: #e8a877;
    background: #fff0e2;
    color: #c2410c;
  }

  .info-modal-desc {
    margin: 8px 0 0;
    color: #3c3f42;
    white-space: normal;
    overflow-wrap: break-word;
  }

  body.dark .info-modal-card {
    border-color: rgba(255, 255, 255, 0.12);
    background: rgba(22, 23, 26, 0.98);
    color: #fff;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.38);
  }

  body.dark .info-modal-close {
    color: #c7c9cc;
  }

  body.dark .info-modal-close:hover {
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }

  body.dark .info-modal-desc {
    color: #f0f1f3;
  }

  body.dark .info-modal-pill {
    border-color: rgba(255, 255, 255, 0.16);
    background: #2b2d31;
    color: #f0f1f3;
  }

  body.dark .info-modal-pill.is-new {
    border-color: var(--nx-accent-border, #2a4f7a);
    background: var(--nx-accent-soft, #15263a);
    color: var(--nx-accent-hover, #6bb6ff);
  }

  body.dark .info-modal-pill.is-updated {
    border-color: #8a4b26;
    background: #2d1a10;
    color: #ff9a5c;
  }

  .info-modal-fade-enter-active,
  .info-modal-fade-leave-active {
    transition: opacity 0.18s ease;
  }

  .info-modal-fade-enter-active .info-modal-card,
  .info-modal-fade-leave-active .info-modal-card {
    transition: opacity 0.18s ease, transform 0.18s ease;
  }

  .info-modal-fade-enter-from,
  .info-modal-fade-leave-to {
    opacity: 0;
  }

  .info-modal-fade-enter-from .info-modal-card,
  .info-modal-fade-leave-to .info-modal-card {
    opacity: 0;
    transform: translateY(6px) scale(0.98);
  }

  @media (prefers-reduced-motion: reduce) {
    .info-modal-fade-enter-active,
    .info-modal-fade-leave-active,
    .info-modal-fade-enter-active .info-modal-card,
    .info-modal-fade-leave-active .info-modal-card {
      transition: none;
    }
  }
</style>
