<script setup>
import { ref, getCurrentInstance, watch } from 'vue'
import axios from 'axios'
import DownloadHeader from '../../components/HeaderNav.vue'
import { getLanguage, setLanguageZh, setLanguageEn } from "../../util/GlobalSettingsUtil.js"
import introZh from '../../markdown/zh-hans/mw-index.md'
import introEn from '../../markdown/en/mw-index.md'
import { navTop, setPageTitle } from "../../config.js"
import ButtonBackToTop from '../../components/ButtonBackToTop.vue'
import ButtonDarkMode from '../../components/ButtonDarkMode.vue'
import GlobalSettings from '../../components/GlobalSettings.vue'
import SiteFooter from '../../components/SiteFooter.vue'
import MwLevelsEntry from '../../components/MwLevelsEntry.vue'
import AssetsEntry from '../../components/AssetsEntry.vue'
import SmwpEntry from '../../components/SmwpEntry.vue'
import SoftendoEntry from '../../components/SoftendoEntry.vue'
import { clearTabParam } from '../../util/UrlParams.js'

// MW 杯关卡列表仅新版展示；旧版共享同一篇 markdown，这里给一个空实现避免
// Vue 解析警告，同时保证旧版页面不出现该区块。
const MwCupLevelsEntry = { render: () => null }

const instance = getCurrentInstance()
if (instance) {
  instance.appContext.components.MwLevelsEntry = MwLevelsEntry
  instance.appContext.components.MwCupLevelsEntry = MwCupLevelsEntry
  instance.appContext.components.AssetsEntry = AssetsEntry
  instance.appContext.components.SmwpEntry = SmwpEntry
  instance.appContext.components.SoftendoEntry = SoftendoEntry
}

const lan = ref(getLanguage())

const pageId = "mario-worker"

const titleZh = navTop.find(item => item.id === pageId).title
const titleEn = navTop.find(item => item.id === pageId).title_alt

setPageTitle(lan.value == "zh" ? titleZh : titleEn, lan.value)

function pageSetLanguageZh() {
  lan.value = setLanguageZh()
  setPageTitle(titleZh, "zh")
}

function pageSetLanguageEn() {
  lan.value = setLanguageEn()
  setPageTitle(titleEn, "en")
}

// The tab strip only exists in the Simplified Chinese write-up, so switching to
// English (or opening the page in English) drops any `?tab=` the URL still has.
watch(lan, (code) => {
  if (code !== "zh") clearTabParam()
}, { immediate: true })

const lastUpdateZh = ref(null)
const lastUpdateEn = ref(null)
const mdUpdateDateZh = ref(null)
const mdUpdateDateEn = ref(null)

const formatDate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

const getLatestDate = (mdDate) => {
  if (!mdDate.value) return null
  return formatDate(new Date(mdDate.value))
}

const updateLastUpdate = () => {
  lastUpdateZh.value = getLatestDate(mdUpdateDateZh)
  lastUpdateEn.value = getLatestDate(mdUpdateDateEn)
}

const fetchMdUpdateZh = () => {
  return axios.get("https://api.github.com/repos/MarioForeverCommunity/download-site-next/commits?path=src%2Fmarkdown%2Fzh-hans%2Fmw-index.md&page=1&per_page=1").then((response) => {
    mdUpdateDateZh.value = response.data[0] ? response.data[0].commit.committer.date : null
  })
}

const fetchMdUpdateEn = () => {
  return axios.get("https://api.github.com/repos/MarioForeverCommunity/download-site-next/commits?path=src%2Fmarkdown%2Fen%2Fmw-index.md&page=1&per_page=1").then((response) => {
    mdUpdateDateEn.value = response.data[0] ? response.data[0].commit.committer.date : null
  })
}

Promise.all([fetchMdUpdateZh(), fetchMdUpdateEn()]).then(() => {
  updateLastUpdate()
})
</script>

<template>
  <DownloadHeader
    :pageId="pageId"
    :lan-var="lan"
    @change-lan-zh="pageSetLanguageZh()"
    @change-lan-en="pageSetLanguageEn()"
  />

  <div class="md-container">
    <h1>{{ lan == "zh" ? titleZh : titleEn }}</h1>
    <introZh v-if="lan == 'zh'" :lastUpdate="lastUpdateZh" />
    <introEn v-else :lastUpdate="lastUpdateEn" />
  </div>

  <ButtonBackToTop />
  <ButtonDarkMode />
  <GlobalSettings />

  <SiteFooter />
</template>

<style>
  .md-container {
    width: 100vw;
    box-sizing: border-box;
    background-color: white;
    padding: 10px 20px;
    margin: 20px auto;
    border: 1px solid #eaeaea;
    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, .1);
    font-family: Inter, Helvetica, Arial, "Microsoft YaHei", "PingFang SC", "WenQuanYi Micro Hei", Tahoma, sans-serif;
    font-feature-settings: normal;
    font-kerning: auto;
    font-optical-sizing: auto;
    font-size-adjust: none;
    font-stretch: 100%;
    font-style: normal;
    font-variant-alternates: normal;
    font-variant-caps: normal;
    font-variant-east-asian: normal;
    font-variant-ligatures: normal;
    font-variant-numeric: normal;
    font-variant-position: normal;
    font-variation-settings: normal;
    margin-bottom: 0;
  }

  @media (max-width: 800px) {
    .md-container {
      padding: 10px 1em;
    }
  }

  @media (max-width: 1333px) and (min-width: 800px) {
    .md-container {
      width: 90vw;
      border-radius: 2px;
    }
  }

  @media (min-width: 1333px) {
    .md-container {
      width: 1200px;
      border-radius: 2px;
    }
  }

  a {
    color: #008cff;
    text-decoration: none;
    font-weight: normal;
  }

  a:hover {
    color: #006eff;
    text-decoration: underline;
  }

  table {
    width: 100%;
    max-width: 100vw;
    white-space: nowrap;
  }

  .table-container {
    overflow-x: auto;
    width: 100%;
  }

  p {
    margin: .5em 0;
  }

  ul {
    margin: .5em 0;
    padding-left: 30px;
  }

  h1 {
    font-size: 30px;
    margin-top: 12px;
  }

  p, ol, ul, h5, h6, table, button {
    border: 0;
    font-size: 100%;
    font: inherit;
    vertical-align: baseline;
    line-height: 1.5em;
  }

  h4 {
    font-size: 17px;
    margin-top: 1em;
    margin-bottom: 0.5em;
    font-weight: bold;
  }

  table {
    border-collapse: collapse;
    border-spacing: 0;
  }

  table thead {
    text-align: left;
  }

  table thead tr:first-child {
    border-top: 0 !important;
  }

  table tr {
    border-top: solid 1px #eee;
  }

  table td {
    padding: 0.5em 1em 0.5em 1em;
  }

  table th {
    padding: 0.5em 1em 0.5em 1em;
  }

  .md-button {
    color: white;
    cursor: pointer;
    background-color: #008cff;
    padding: .5em;
    border-radius: .5em;
    margin-right: .5em;
    margin: .25em;
    display: inline-block;
  }

  .md-button:hover, .md-button:focus {
    background-color: #30acff;
    text-decoration: none;
  }

  .md-button:active {
    background-color: #007cdf;
  }

  .md-button:hover {
    color: white;
  }

  .foot-note ol {
    padding-left: 30px;
  }
</style>
