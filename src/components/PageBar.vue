<script setup>
// Pager for the legacy catalog pages.
//
// The page size itself is a global setting (see usePagination), so this
// component only renders the controls and reports the requested page.
import { computed, ref, watch } from "vue";
import Icon from "./icons/Icon.vue";

const props = defineProps({
  page: {
    type: Number,
    required: true
  },
  pageCount: {
    type: Number,
    required: true
  },
  lan: {
    type: String,
    default: "zh"
  }
});

const emit = defineEmits(["change"]);

const text = computed(() => (props.lan === "zh"
  ? { nav: "分页", prev: "上一页", next: "下一页", jump: "跳转至", total: (n) => `共 ${n} 页` }
  : { nav: "Pagination", prev: "Previous", next: "Next", jump: "Go to", total: (n) => `of ${n}` }));

// First and last are always reachable, with a window around the current page
// and an ellipsis where the sequence skips.
const items = computed(() => {
  const total = props.pageCount;
  const current = props.page;
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const start = Math.max(2, Math.min(current - 1, total - 4));
  const end = Math.min(total - 1, Math.max(current + 1, 5));
  const list = [1];
  if (start > 2) list.push("…");
  for (let value = start; value <= end; value++) list.push(value);
  if (end < total - 1) list.push("…");
  list.push(total);
  return list;
});

function go(value) {
  if (!Number.isFinite(value) || value === props.page) return;
  emit("change", value);
  // The controls sit under the list, so a new page would otherwise open below
  // the fold with the previous page's last rows in view.
  if (typeof window !== "undefined") window.scrollTo({ top: 0 });
}

// "Jump to page": the field mirrors the current page and only a deliberate Enter
// moves the reader, so a typo is corrected instead of ignored. Leaving the field
// changes nothing — neither the page nor the typed digits.
const jumpValue = ref(String(props.page));
watch(() => props.page, (value) => { jumpValue.value = String(value); });

// Only digits, at most three of them: anything else (letters, signs, pasted
// punctuation) is dropped, and the field is rewritten so the visible text always
// matches the value that will be committed.
function onJumpInput(event) {
  const digits = String(event.target.value).replace(/\D/g, "").slice(0, 3);
  jumpValue.value = digits;
  if (event.target.value !== digits) event.target.value = digits;
}

function submitJump() {
  const value = Math.round(Number(jumpValue.value));
  if (!Number.isFinite(value) || !jumpValue.value) {
    jumpValue.value = String(props.page);
    return;
  }
  const clamped = Math.min(Math.max(1, value), props.pageCount);
  jumpValue.value = String(clamped);
  if (clamped !== props.page) go(clamped);
}
</script>

<template>
  <nav
    v-if="pageCount > 1"
    class="page-bar"
    :aria-label="text.nav"
  >
    <button
      type="button"
      class="page-btn page-arrow"
      :disabled="page <= 1"
      :aria-label="text.prev"
      @click="go(page - 1)"
    >
      <Icon
        name="chevronLeft"
        class="icon"
      />
    </button>

    <template
      v-for="(item, index) in items"
      :key="`page-${index}-${item}`"
    >
      <span
        v-if="item === '…'"
        class="page-gap"
        aria-hidden="true"
      >…</span>
      <button
        v-else
        type="button"
        class="page-btn"
        :class="{ on: item === page }"
        :aria-current="item === page ? 'page' : undefined"
        @click="go(item)"
      >{{ item }}</button>
    </template>

    <button
      type="button"
      class="page-btn page-arrow"
      :disabled="page >= pageCount"
      :aria-label="text.next"
      @click="go(page + 1)"
    >
      <Icon
        name="chevronRight"
        class="icon"
      />
    </button>

    <label class="page-jump">
      <span>{{ text.jump }}</span>
      <input
        :value="jumpValue"
        class="page-input"
        type="text"
        inputmode="numeric"
        maxlength="3"
        pattern="[0-9]*"
        :aria-label="text.jump"
        @input="onJumpInput"
        @keydown.enter.prevent="submitJump"
      >
      <span>{{ text.total(pageCount) }}</span>
    </label>
  </nav>
</template>

<style scoped>
  .page-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: .4em;
    margin: 1.5em 0;
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
  }

  /* Same shape and colours as the legacy toolbar's .visible-button (the "Tags"
     button in the filter bar), so the pager reads as part of the old design.
     The height is stated explicitly rather than left to the line box: an arrow
     button holds only an icon, so the two kinds of button would otherwise size
     themselves from different content and end up different heights. */
  .page-btn {
    box-sizing: border-box;
    height: 2em;
    padding: 0 .6em;
    border: 1px solid rgba(0, 0, 0, 0.15);
    border-radius: .25em;
    background: #fff;
    color: inherit;
    font: inherit;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.25s ease, box-shadow 0.25s ease;
  }

  .page-btn:hover:not(:disabled):not(.on) {
    box-shadow: rgba(0, 0, 0, 0.1) 2px 2px 6px;
  }

  .page-btn:disabled {
    opacity: .45;
    cursor: default;
  }

  .page-btn.on {
    background: #008cff;
    border-color: #008cff;
    color: #fff;
    font-weight: 600;
  }

  /* Arrow buttons carry an icon instead of a word, so the width is pinned to the
     same 2em as the shared height to keep the button square. */
  .page-arrow {
    width: 2em;
    padding: 0;
  }

  .page-arrow .icon {
    width: 12px;
    height: 12px;
  }

  .page-gap {
    padding: 0 .2em;
    opacity: .6;
  }

  /* Jump straight to a page: a bare number field in the same metrics as the
     buttons, so the pager still reads as one row of controls. */
  .page-jump {
    display: inline-flex;
    align-items: center;
    gap: .35em;
    margin-left: .4em;
    color: #666;
    font-size: .9em;
  }

  /* Wide enough for three digits (页数最多三位), no wider. The height is the
     buttons' 2em converted out of this field's own .9em font-size (inherited
     from .page-jump), so the field lines up with them instead of sitting short. */
  .page-input {
    box-sizing: border-box;
    width: 3em;
    height: calc(2em / .9);
    border: 1px solid rgba(0, 0, 0, 0.15);
    border-radius: .25em;
    background: #fff;
    color: inherit;
    padding: 0 .3em;
    font: inherit;
    text-align: center;
  }

  .page-input:hover {
    border-color: rgba(0, 0, 0, 0.3);
  }

  .page-input:focus {
    outline: none;
    border-color: #008cff;
  }

  body.dark .page-jump {
    color: #999;
  }

  body.dark .page-input {
    background: #222222;
    border-color: #444;
    color: #ddd;
  }

  body.dark .page-input:hover {
    border-color: #666;
  }

  body.dark .page-btn {
    background: #222222;
    border-color: #444;
    color: #ddd;
  }

  body.dark .page-btn:hover:not(:disabled):not(.on) {
    background: #333333;
    border-color: #555;
  }

  body.dark .page-btn.on {
    background: #bbbbbb;
    border-color: #bbbbbb;
    color: #222;
  }
</style>
