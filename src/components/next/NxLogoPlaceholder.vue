<script setup>
// Placeholder shown wherever a record has no images.
//
// A grey box reads as "broken"; the site's own logo at 60% opacity reads as
// "this record simply has no screenshot yet", which is the actual situation for
// a large share of the archive.
import { computed } from "vue";
import { dataLangOf, localeNeedsConversion } from "../../i18n/index.js";

const props = defineProps({
  // Interface locale; only its content language matters here.
  locale: {
    type: String,
    default: "zh-Hans"
  },
  // Record kind ("mf" | "mw" | …) and, for assets, the asset type. Mario Worker
  // levels, MW tools, and editors get their own mark, since a Mario Forever logo on them
  // reads as the wrong product.
  kind: {
    type: String,
    default: ""
  },
  assetType: {
    type: String,
    default: ""
  },
  // "thumb" | "cover" — controls how much of the box the logo fills
  variant: {
    type: String,
    default: "cover"
  },
  // Softendo titles that are Mario Worker games (see SoftendoWorkerUrl.js)
  // use the MW mark instead of the Mario Forever one.
  worker: {
    type: Boolean,
    default: false
  }
});

const isWorkerMark = computed(() => props.kind === "mw"
  || props.worker
  || (props.kind === "asset" && ["mwtool", "editor"].includes(props.assetType)));

// MWR (Mario Worker Remake) records are a different product from both Mario
// Forever and classic Mario Worker, and many MWDB uploads ship no screenshot;
// they get their own mark so the tile does not read as the wrong game.
const isRemakeMark = computed(() => props.kind === "mwr");

// MW 杯关卡同样没有截图，使用赛事自己的标识，避免显示成普通 MW 作品。
const isMwCupMark = computed(() => props.kind === "mwcup");

// Two brand marks ship with the site: the Chinese logo and the international
// one. Simplified Chinese uses the Chinese mark; Traditional Chinese uses the
// international one, like English and Polish.
const src = computed(() => {
  if (isMwCupMark.value) return "./images/mwcup.png";
  if (isRemakeMark.value) return "./images/mwremake.png";
  if (isWorkerMark.value) return "./images/marioworker.png";
  if (localeNeedsConversion(props.locale)) return "./images/logo2_hd.png";
  return dataLangOf(props.locale) === "zh" ? "./images/logo_hd.png" : "./images/logo2_hd.png";
});
</script>

<template>
  <div
    class="nx-logo-ph"
    :class="[`is-${variant}`, { 'is-mw': isWorkerMark, 'is-mwr': isRemakeMark, 'is-mwcup': isMwCupMark }]"
  >
    <img
      :src="src"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
    />
  </div>
</template>

<style scoped>
  .nx-logo-ph {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    background: var(--nx-fill);
    overflow: hidden;
  }

  .nx-logo-ph img {
    opacity: 0.6;
    object-fit: contain;
    display: block;
  }

  /* small row thumbnail: the logo is the whole tile */
  .nx-logo-ph.is-thumb img {
    width: 80%;
    height: auto;
  }

  /* card / gallery tile */
  .nx-logo-ph.is-cover img {
    width: 68%;
    max-width: 220px;
    height: auto;
  }

  /* The Mario Worker mark is a wide wordmark: at the generic logo share of the
     tile it collapsed into a hairline, so it fills more of the box. */
  .nx-logo-ph.is-mw.is-thumb img {
    width: 90%;
  }

  .nx-logo-ph.is-mw.is-cover img {
    width: 80%;
  }

  /* The Remake mark is a wide wordmark as well. */
  .nx-logo-ph.is-mwr.is-thumb img {
    width: 90%;
  }

  .nx-logo-ph.is-mwr.is-cover img {
    width: 78%;
  }

  /* MW 杯标识与 Remake 标识同为偏宽的横幅，沿用其显示比例。 */
  .nx-logo-ph.is-mwcup.is-thumb img {
    width: 90%;
  }

  .nx-logo-ph.is-mwcup.is-cover img {
    width: 78%;
  }
</style>
