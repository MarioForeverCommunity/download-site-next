<script setup>
// Design switcher.
//
// Three placements: a floating chip (legacy), a settings-menu row (new
// interface), and a filled button inside the legacy Global Settings dialog.
// It stays a real link so it can be copied and opened in a new tab; the click
// handler only upgrades it to an in-place swap.
import { computed } from "vue";
import { NEXT_DESIGN, LEGACY_DESIGN, otherDesignHref, setDesign, getDesignRef } from "../util/Design.js";
import NxIcon from "./next/NxIcon.vue";

const props = defineProps({
  current: {
    type: String,
    default: "next"
  },
  // "chip" (legacy floating control) | "menu" (new settings menu row)
  // | "row" (legacy global-settings button) | "label" (legacy topbar text link)
  variant: {
    type: String,
    default: "menu"
  },
  label: {
    type: String,
    default: ""
  }
});

const designRef = getDesignRef();

const target = computed(() => (props.current === LEGACY_DESIGN ? NEXT_DESIGN : LEGACY_DESIGN));
const href = computed(() => otherDesignHref(target.value));

const text = computed(() => {
  const toNew = props.current === LEGACY_DESIGN;
  if (props.label) return props.label;
  if (props.variant === "chip") return toNew ? "新版界面" : "经典界面";
  return toNew ? "切换到新版设计" : "切换到经典设计";
});

// The tooltip and the accessible name reuse the visible label, which both call
// sites fill from the i18n catalogue. A hard-coded bilingual string here ignored
// the reader's language and duplicated the label in two scripts.

function swap(event) {
  // Let modified clicks (new tab, middle click) behave natively.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  setDesign(target.value);
  // The two designs are separate page components, so a reload is the only
  // reliable hand-off: it re-runs the entry main.js with the new design.
  window.location.assign(href.value);
}

const effectiveCurrent = computed(() => {
  void designRef.value;
  return props.current;
});

const SWAP_ICON = ["M4 8h13", "M14 5l3 3-3 3", "M20 16H7", "M10 13l-3 3 3 3"];
</script>

<template>
  <a
    :href="href"
    :title="variant === 'menu' ? undefined : text"
    :data-nx-tip="variant === 'menu' ? text : undefined"
    :aria-label="text"
    :class="['design-switch', `is-${variant}`]"
    :data-current="effectiveCurrent"
    @click="swap"
  >
    <template v-if="variant === 'menu'">
      <NxIcon
        name="swap"
        :size="14"
      />
      <span>{{ text }}</span>
    </template>
    <template v-else>
      <svg
        v-if="variant !== 'label'"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          v-for="(d, i) in SWAP_ICON"
          :key="i"
          :d="d"
        />
      </svg>
      <span>{{ text }}</span>
    </template>
  </a>
</template>

<style scoped>
  .design-switch {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    text-decoration: none;
    cursor: pointer;
    font-family: "Inter", -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    white-space: nowrap;
  }

  /* settings-menu row: inherits the menu item styling */
  .design-switch.is-menu {
    width: 100%;
    padding: 7px 9px;
    border-radius: 4px;
    font-size: 12.5px;
    color: var(--nx-ink-2);
    text-align: left;
  }

  .design-switch.is-menu:hover {
    background: var(--nx-fill);
    color: var(--nx-ink);
    text-decoration: none;
  }

  /* Topbar text link in the legacy design: keeps the default link blue so it
     stands out from the grey topbar links, without the underline. */
  .design-switch.is-label {
    color: #008cff;
    font-size: 13px;
    line-height: inherit;
    text-decoration: none;
  }

  .design-switch.is-label:hover,
  .design-switch.is-label:focus {
    color: #006eff;
    text-decoration: none;
  }

  :global(body.dark) .design-switch.is-label {
    color: #4da3ff;
  }

  :global(body.dark) .design-switch.is-label:hover,
  :global(body.dark) .design-switch.is-label:focus {
    color: #30acff;
  }

  /* Inside the legacy Global Settings dialog: follows that dialog's own button
     language (`.md-button`) — accent fill, white label, same radius and
     padding — so it reads as part of the legacy UI rather than a new control. */
  .design-switch.is-row {
    width: auto;
    justify-content: center;
    height: auto;
    padding: 5.5px 13.7px;
    border: 0;
    /* Fixed values rather than em: this element sets a smaller font-size, so an
       em-based radius would not match the dialog's own buttons. */
    border-radius: 7.2px;
    background-color: #008cff;
    color: #ffffff;
    font-size: 12.6px;
    margin: 0;
    gap: .35em;
    transition: background-color .15s ease;
  }

  .design-switch.is-row:hover,
  .design-switch.is-row:focus {
    background-color: #30acff;
    color: #ffffff;
    text-decoration: none;
  }

  .design-switch.is-row:active {
    background-color: #007cdf;
  }

  :global(body.dark) .design-switch.is-row {
    background-color: #008cff;
    color: #ffffff;
  }

  :global(body.dark) .design-switch.is-row:hover {
    background-color: #30acff;
    color: #ffffff;
  }
</style>
