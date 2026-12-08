<script setup>
// Renders a displayed name / author with the current search query marked.
//
// The segment work lives in SearchUtil.highlightSegments; this component only
// maps it to spans so both catalog designs share one implementation. A strict
// match and the exact characters inside a fuzzy (typo-tolerant) match use the
// `nx-hl` style; characters that only matched through an edit use
// `nx-hl-fuzzy`, which is dashed/tinted differently.
import { computed } from "vue";
import { highlightSegments } from "../../util/SearchUtil.js";

const props = defineProps({
  text: {
    type: String,
    default: ""
  },
  query: {
    type: String,
    default: ""
  }
});

const segments = computed(() => highlightSegments(props.text, props.query));
</script>

<template>
  <template
    v-for="(segment, index) in segments"
    :key="index"
  >
    <span v-if="!segment.matched">{{ segment.text }}</span>
    <mark
      v-else
      class="nx-hl"
      :class="{ 'nx-hl-fuzzy': segment.fuzzy }"
    >{{ segment.text }}</mark>
  </template>
</template>
