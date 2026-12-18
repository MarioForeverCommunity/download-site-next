<script setup>
// The screenshots block on the legacy index / mario-worker pages used to be a
// vue3-carousel instance declared inside the markdown documents. Those documents
// are now shared by both designs, so the original component lives here and is
// loaded lazily: only the legacy design pulls in vue3-carousel and its CSS.
//
// The `:deep` rules below keep the look of the markdown it replaced: dots 12px
// wide, 24px under the picture, arrows inset by 8px. The pagination row is taken
// out of the carousel's layout box so the arrows centre on the picture itself.
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { Carousel, Slide, Pagination, Navigation } from "vue3-carousel";
import "vue3-carousel/dist/carousel.css";
import { getGalleryAutoplay } from "../../util/GlobalSettingsUtil.js";

// The original markdown showed two 4:3 slides side by side from 800px up and a
// single full-width slide on phones; keep that switch.
const isMobile = ref(window.innerWidth <= 800);

function updateIsMobile() {
  isMobile.value = window.innerWidth <= 800;
}

onMounted(() => {
  window.addEventListener("resize", updateIsMobile);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updateIsMobile);
});

const props = defineProps({
  images: {
    type: Array,
    default: () => []
  },
  alt: {
    type: String,
    default: ""
  },
  autoplay: {
    type: Number,
    default: 0
  },
  showPagination: { type: Boolean, default: true }
});

// The visitor's global interval sets the speed in both designs; the `autoplay`
// prop stays a plain on/off switch, so a caller can still hold the carousel.
const galleryAutoplay = getGalleryAutoplay();
const autoplayMs = computed(() => (props.autoplay ? galleryAutoplay.value : 0));
</script>

<template>
  <div class="nx-legacy-gallery" :class="{ 'has-pagination': showPagination, 'is-wide': !isMobile }">
    <Carousel
      :autoplay="autoplayMs"
      :wrap-around="true"
      :items-to-show="isMobile ? 1 : 2"
    >
      <Slide
        v-for="image in images"
        :key="image"
      >
        <img
          :src="image"
          :alt="alt"
          loading="lazy"
          decoding="async"
        />
      </Slide>
      <template #addons>
        <Navigation />
        <Pagination v-if="showPagination" />
      </template>
    </Carousel>
  </div>
</template>

<style scoped>
  .nx-legacy-gallery.is-wide :deep(.carousel__slide) {
    aspect-ratio: 4 / 3;
  }

  .nx-legacy-gallery img {
    display: block;
    width: 100%;
    height: auto;
  }

  .nx-legacy-gallery.is-wide img {
    height: 100%;
  }

  .nx-legacy-gallery.has-pagination {
    /* Reserves the 24px gap plus the 4px pagination row that now sits below the
       carousel box, so the dots never overlap the text that follows. */
    padding-bottom: 28px;
  }

  /* vue3-carousel's stylesheet sets `.carousel { z-index: 1 }`, which lifts the
     gallery above the legacy design's fixed buttons (back to top / dark mode /
     settings) in the bottom-right corner. Drop the stacking layer so those
     buttons keep painting on top of the carousel. */
  :deep(.carousel) {
    z-index: auto;
  }

  /* The dots stay under the picture, but out of the carousel's layout box. The
     old markdown overrode them to `position: relative`, which made `.carousel`
     taller by the pagination row; the prev/next arrows are positioned at 50% of
     `.carousel`, so they ended up centred on picture + dots instead of the
     picture alone. */
  :deep(.carousel__pagination) {
    top: 100%;
    bottom: auto;
    margin-top: 16px;
  }

  :deep(.carousel__pagination-button) {
    width: 12px;
  }

  :deep(.carousel__prev) {
    margin-left: 8px;
  }

  :deep(.carousel__next) {
    margin-right: 8px;
  }
</style>
