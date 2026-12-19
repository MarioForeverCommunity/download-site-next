<script setup>
// Click-to-load placeholder used by the data saver mode. It fills whatever
// frame its host provides, keeps the category's regular no-image mark, and
// loads the real image only when clicked.
import NxLogoPlaceholder from "./NxLogoPlaceholder.vue";

defineProps({
  label: {
    type: String,
    default: ""
  },
  // Interface locale, passed through to the category placeholder mark.
  locale: {
    type: String,
    default: "zh-Hans"
  },
  // Record kind and asset type pick the same no-image mark the category uses.
  kind: {
    type: String,
    default: ""
  },
  assetType: {
    type: String,
    default: ""
  },
  variant: {
    type: String,
    default: "cover"
  },
  // Softendo Mario Worker titles use the MW mark (see NxLogoPlaceholder).
  worker: {
    type: Boolean,
    default: false
  }
});

defineEmits(["load"]);
</script>

<template>
  <button
    type="button"
    class="nx-img-ph"
    :data-nx-tip="label"
    :aria-label="label"
    @click.stop="$emit('load')"
    @keydown.enter.stop
    @keydown.space.stop
  >
    <span class="nx-img-ph-logo">
      <NxLogoPlaceholder
        :locale="locale"
        :kind="kind"
        :asset-type="assetType"
        :variant="variant"
        :worker="worker"
      />
    </span>
    <span class="nx-img-ph-label">{{ label }}</span>
  </button>
</template>

<style scoped>
  .nx-img-ph {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: inherit;
    background: var(--nx-fill);
    color: var(--nx-muted);
    font: inherit;
    cursor: pointer;
    overflow: hidden;
  }

  .nx-img-ph-logo {
    position: absolute;
    inset: 0;
    display: block;
    transition: opacity 0.14s ease;
  }

  .nx-img-ph:hover .nx-img-ph-logo,
  .nx-img-ph:focus-visible .nx-img-ph-logo {
    opacity: 0.55;
  }

  .nx-img-ph:focus-visible {
    outline: 2px solid var(--nx-accent);
    outline-offset: -2px;
  }

  .nx-img-ph-label {
    position: absolute;
    left: 50%;
    bottom: 8px;
    transform: translateX(-50%);
    max-width: calc(100% - 12px);
    padding: 2px 8px;
    border: 1px solid var(--nx-line);
    border-radius: 999px;
    background: color-mix(in srgb, var(--nx-canvas) 88%, transparent);
    color: var(--nx-muted);
    font-size: 11px;
    line-height: 1.4;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
  }
</style>
