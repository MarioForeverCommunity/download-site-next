<script setup>
// Legacy design version of NxHighlight: renders a displayed name / author with
// the active search query marked. The segmentation is shared (SearchUtil), so
// only the styling differs between the two designs.
import { computed } from "vue";
import { highlightSegments } from "../util/SearchUtil.js";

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
      class="search-hl"
      :class="{ 'search-hl-fuzzy': segment.fuzzy }"
    >{{ segment.text }}</mark>
  </template>
</template>

<style scoped>
  /* Solid tint with its own ink, so a match stays legible on the card face.
     Amber marks the characters only reached through the typo-tolerant pass;
     they also get a dotted underline so the two states differ in shape too. */
  .search-hl {
    background-color: #93c9ff;
    color: #04203a;
    border-radius: 2px;
    padding: 0 1px;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }

  .search-hl-fuzzy {
    background-color: #ffc247;
    color: #3a2200;
    text-decoration: underline dotted #7a4200;
    text-decoration-thickness: 1px;
    text-underline-offset: 2px;
  }

  /* Dark mode brightens the tint instead of dimming it: on the #333 card the
     light values would be the only thing below comfortable contrast. */
  body.dark .search-hl {
    background-color: #7dbdfa;
    color: #05192c;
  }

  body.dark .search-hl-fuzzy {
    background-color: #ffc857;
    color: #2e1c00;
    text-decoration-color: #664000;
  }
</style>
