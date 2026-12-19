<script setup>
import { computed } from "vue";
import { mfRatingScore } from "../../util/OriginalMfUtil.js";

const props = defineProps({
  rating: { type: String, default: "" },
  label: { type: String, required: true },
});

const score = computed(() => mfRatingScore(props.rating));
</script>

<template>
  <span
    class="nx-mf-rating"
    role="img"
    :aria-label="`${label} ${rating}`"
    :data-nx-tip="`${label} ${rating}`"
  >
    <span
      v-for="n in 5"
      :key="n"
      aria-hidden="true"
      :class="{ on: n <= score, half: n - score === 0.5 }"
    >★</span>
  </span>
</template>

<style scoped>
.nx-mf-rating {
  display: inline-flex;
  gap: 1px;
  font-size: 10.5px;
  line-height: 1;
  color: var(--nx-line);
}

.nx-mf-rating .on {
  color: var(--nx-accent);
}

.nx-mf-rating .half {
  color: var(--nx-accent);
  opacity: 0.35;
}
</style>
