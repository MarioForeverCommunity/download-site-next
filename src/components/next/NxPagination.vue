<script setup>
import { computed, ref, watch } from "vue";
import NxIcon from "./NxIcon.vue";

const props = defineProps({
  page: {
    type: Number,
    required: true
  },
  pageCount: {
    type: Number,
    required: true
  },
  labels: {
    type: Object,
    required: true
  }
});

const emit = defineEmits(["change"]);

// First and last are always reachable, with a window around the current page
// and an ellipsis where the sequence skips.
const pageItems = computed(() => {
  const total = props.pageCount;
  const current = props.page;
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const start = Math.max(2, Math.min(current - 1, total - 4));
  const end = Math.min(total - 1, Math.max(current + 1, 5));
  const items = [1];
  if (start > 2) items.push("…");
  for (let value = start; value <= end; value++) items.push(value);
  if (end < total - 1) items.push("…");
  items.push(total);
  return items;
});

const pageJump = ref("");
watch(() => props.page, (value) => {
  pageJump.value = String(value);
}, { immediate: true });

function goPage(value) {
  if (Number.isFinite(value)) emit("change", value);
}

function onPageJumpInput(event) {
  const digits = String(event.target.value).replace(/\D/g, "").slice(0, 3);
  pageJump.value = digits;
  if (event.target.value !== digits) event.target.value = digits;
}

function submitPageJump() {
  const value = Math.round(Number(pageJump.value));
  if (!Number.isFinite(value) || !pageJump.value) {
    pageJump.value = String(props.page);
    return;
  }
  const clamped = Math.min(Math.max(1, value), props.pageCount || 1);
  pageJump.value = String(clamped);
  if (clamped !== props.page) goPage(clamped);
}
</script>

<template>
  <nav
    class="nx-pages"
    :aria-label="labels.pages"
  >
    <button
      type="button"
      class="nx-page-btn"
      :disabled="page === 1"
      :aria-label="labels.prevPage"
      @click="goPage(page - 1)"
    >
      <NxIcon
        name="chevronLeft"
        :size="13"
      />
    </button>

    <template
      v-for="(item, index) in pageItems"
      :key="`page-${index}-${item}`"
    >
      <span
        v-if="item === '…'"
        class="nx-page-gap"
        aria-hidden="true"
      >…</span>
      <button
        v-else
        type="button"
        class="nx-page-btn nx-num"
        :class="{ on: item === page }"
        :aria-current="item === page ? 'page' : undefined"
        @click="goPage(item)"
      >{{ item }}</button>
    </template>

    <button
      type="button"
      class="nx-page-btn"
      :disabled="page === pageCount"
      :aria-label="labels.nextPage"
      @click="goPage(page + 1)"
    >
      <NxIcon
        name="chevronRight"
        :size="13"
      />
    </button>

    <label class="nx-page-jump">
      <span>{{ labels.pageJump }}</span>
      <input
        :value="pageJump"
        class="nx-page-input nx-num"
        type="text"
        inputmode="numeric"
        maxlength="3"
        pattern="[0-9]*"
        :aria-label="labels.pageJump"
        @input="onPageJumpInput"
        @keydown.enter.prevent="submitPageJump"
      >
      <span>{{ labels.pageTotal(pageCount) }}</span>
    </label>
  </nav>
</template>
