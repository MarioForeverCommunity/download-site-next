<script setup>
// Mario Forever resource index — redesigned.
//
// Prose is the same markdown the legacy page renders (markdown/zh-hans/mf-index.md / markdown/en/mf-index.md), so
// wording never forks between designs. The container is full-width; only the
// text measure is capped, which lets the embedded record cards and carousels use
// the whole canvas.
import { ref, computed, watch, watchEffect } from "vue";
import NxDocPanels from "../../../components/next/NxDocPanels.vue";
import { applyLocale, getLocale } from "../../../i18n/index.js";
import { getMfDocLastUpdated } from "../../../util/next/docUpdated.js";
import { clearTabParam } from "../../../util/UrlParams.js";
import { navTop, setPageTitle } from "../../../config.js";
import { publishShell, publishShellHandlers } from "../../../util/next/shellStore.js";
import { discoverDocs, localeForLocales, pageTitleFor, pickDoc } from "../../../util/next/pageLocale.js";

// Any `mf-<locale>.md` file is picked up automatically; adding a language needs
// no page or shell change.
const docs = discoverDocs(import.meta.glob("../../../markdown/*/mf-index.md", {
  eager: true, import: "default",
}));
const locales = Object.keys(docs);

const pageId = "index";
const pageEntry = navTop.find((item) => item.id === pageId);

const locale = ref(localeForLocales(getLocale(), locales));

const title = computed(() => pageTitleFor(pageEntry, locale.value));

// `pickDoc` prefers the exact locale (markdown/zh-hant/mf-index.md / markdown/pl/mf-index.md) and falls back to
// the written language for locales without their own document.
const doc = computed(() => pickDoc(locale.value, docs));

// Each home-page document is tracked independently: the newest commit touching
// its own .md (or the shared original-MF data) is what its "Last updated" shows.
const lastUpdate = ref({ zh: null, "zh-Hant": null, en: null, pl: null });
getMfDocLastUpdated().then((value) => { lastUpdate.value = value; });

// Feed each document its own independently tracked date under the prop name it
// actually declares: the Polish write-up uses `lastUpdateEn`, the Traditional one
// uses `lastUpdateZh`, so both receive the stamp of *their own* .md file.
const docProps = computed(() => {
  switch (locale.value) {
    case "zh-Hant": return { lastUpdateZh: lastUpdate.value["zh-Hant"] };
    case "pl": return { lastUpdateEn: lastUpdate.value.pl };
    case "ja": return { lastUpdateEn: lastUpdate.value.ja };
    case "ko": return { lastUpdateEn: lastUpdate.value.ko };
    case "en": return { lastUpdateEn: lastUpdate.value.en };
    default: return { lastUpdateZh: lastUpdate.value.zh };
  }
});

function changeLocale(code) {
  locale.value = applyLocale(code);
}

// 首页的 tab 只存在于简体中文文档：切到其它语言、或直接以其它语言打开时，
// 清掉地址上遗留的 `?tab=`，避免分享链接把不属于该语言的参数带过去。
watch(locale, (code) => {
  if (code !== "zh-Hans") clearTabParam();
}, { immediate: true });

// The app shell is rendered once by the SPA root; this page only publishes
// the parts that differ (title, write-up, search model) plus its own controls.
// A watchEffect keeps the shell in sync when the language changes or the
// write-up's date arrives after the first render.
watchEffect(() => {
  setPageTitle(title.value, locale.value);
  publishShell({
    pageId: "index",
    title: title.value,
    locale: locale.value,
    locales,
  });
});
publishShellHandlers({
  changeLocale,
});
</script>

<template>

  <div class="nx-doc-wrap">
    <div class="nx-doc">
      <component
        :is="doc"
        v-bind="docProps"
      />
    </div>
  </div>
  <NxDocPanels :locale="locale" />
</template>
