<script setup>
  import { ref, onMounted, watch } from 'vue'
  import { readTabParam, writeTabParam, clearTabParam } from "../../util/TabParam.js"
  import NxGallery from '../../components/next/NxGallery.vue'

  defineProps({
      lastUpdate: String
  })

  // 页面的四节内容各自成为一个 tab。用户点击后才把选择写入 URL 的 `?tab=`，
  // 直接打开本页（默认 tab）地址保持干净；带参数的地址在加载时自动切到对应
  // 一节，非法值在挂载后清掉。切到其它语言时由页面清除该参数（见 TabParam.js）。
  const tabs = [
    { id: "editor", label: "Mario Worker 编辑器" },
    { id: "smwp", label: "Super Mario Worker Project 优秀作品" },
    { id: "mw44", label: "Mario Worker 4.4 优秀作品" },
    { id: "mwcup", label: "Mario Worker 杯" },
    { id: "tools", label: "实用工具" }
  ]

  const DEFAULT_TAB = tabs[0].id
  const TAB_IDS = tabs.map(tab => tab.id)

  const currentTab = ref(readTabParam(TAB_IDS, DEFAULT_TAB))

  const selectTab = (tab) => {
    currentTab.value = tab
    writeTabParam(tab)
  }

  watch(currentTab, (tab) => writeTabParam(tab))

  onMounted(() => {
    const raw = new URLSearchParams(window.location.search).get("tab")
    if (raw !== null && !TAB_IDS.includes(raw)) clearTabParam()
  })

  // 优秀作品：顺序即展示顺序。名称与 list-mw.yaml 的 game 字段一致；
  // 同名作品用 { name, author } 指定作者（如两个 Old World）。
  const mw44Works = [
    "Shasdo Creative Album",
    "Shasdo Creative Album 2",
    "Shasdo World 1",
    "Shasdo World 2",
    "Shasdo World 3",
    "Fahlee-Album1",
    "Fahlee-Album2",
    "Fahlee-Album3",
    "Fahlee-Album4",
    "Fahlee-Album5",
    "New Adventure Worlds",
    "0世界",
    "Wonder Story Worlds",
    "Dream Worlds",
    { name: "Old World", author: "Fahlee" },
    { name: "Old World", author: "毒蘑菇vn" },
    "Great Adventure",
    "New Mario Forever 3",
    "N's Land",
    "Black Cloud Album 1 第二弹",
    "The Seasons",
    "The Seasons 2",
    "The Seasons 3",
    "The ghost track fans World 全集 V1.0",
    "Legend World V1.1",
    "iridi levels",
    "Mario Forever 复刻V1.0",
    "Night Mare 全集",
    "Kirby World",
    "Bostoncake's Return",
    "Wonderland",
    "Bowser's Empire",
    "The Adventures on the Islands V3.3",
    "Solitary Moon Chapter",
    "SAVE ZQH全集修正版V1.2",
    "Red Crystal Prelude"
  ]

  const smwpWorks = [
    "Welcome back to Marioworker Bar",
    "Brand New Experience V2.5",
    "Desert v1.03",
    "Wonderland Secret Worlds 全集",
    "Welcome back to Marioworker Bar 2019",
    "Mario Worker Conventional Worlds",
    "Oracle of Elements v1.5",
    "Match Makes Miracle",
    "Unfolding Album",
    "First Awakening of Love v3.0",
    "Program Rebirth",
    "10th Anniversary Album",
    "Welcome back to Marioworker Bar 2020",
    "lz Worlds - Classic EPIC",
    "Mario Worker Nature Adventure",
    "The Nether",
    "Tears of the Times（XFX Album）",
    "Aleph-0",
    "Nmnmoooh World 第一章节试玩版",
    "Nmnmoooh World 试玩关卡",
    "Harold's Old Map",
    "赤焰杯",
    "Æтᴴᴇꭆ",
    "Welcome back to Marioworker Bar 2021",
    "Terraria",
    "Fahlee-Album6修复版",
    "Mario Worker Hiraeth",
    "Fantastic Journey",
    "Mario Worker Awaken",
    "Mario Worker Outbreak",
    "Mario Worker - Heresy",
    "Mario Worker Random",
    "Godiac",
    "Mario Worker Pursue",
    "A Random Space",
    "N's Road",
    "lz Worlds - Universal Dilemma",
    "Mario Return to Neverland-Starcutter Map",
    "Welcome back to Marioworker Bar 2022",
    "All-inclusive",
    "New the Four Seasons World V3.2",
    "ARKana Album Vol. III -DETERMINATION-",
    "Make everyone acquaintance",
    "Welcome back to Marioworker Bar 2023",
    "I'mperfect",
    "Professor Road",
    "Someone's Diary-Volume 01",
    "Welcome back to Marioworker Bar 2024",
    "20XX",
    "Super Mario Worker Maker v2.0.0",
    "Welcome back to Marioworker Bar 2025",
    "Mldsdt Map Origin（完全翻新版）",
    "LongZongKuiYan World - Restart 残卷"
  ]

  const imagesSmwp = [
    "/data/mw-index/smwp-title.webp",
    "/data/mw-index/smwp-editor.webp",
    "/data/mw-index/smwp-blocks.webp",
    "/data/mw-index/smwp-musicselector.webp",
    "/data/mw-index/smwp-additional.webp",
    "/data/mw-index/smwp-decade.webp",
    "/data/mw-index/smwp-nightsand.webp",
    "/data/mw-index/smwp-classicepic.webp",
    "/data/mw-index/smwp-muitfaceted.webp",
  ]
</script>

本页面汇集了 Mario Worker 编辑器、实用工具和部分优秀作品的下载链接。如有链接失效，请到 [社区反馈专帖](https://www.marioforever.net/thread-1635-1-1.html) 进行反馈。

本页面所有资源均免费提供，不得倒卖或用于营利，违者必究！

欢迎加入 Mario Forever 玩家交流 · 游戏资源群，群号：832497462

<p v-if="lastUpdate" class="last-update" style="font-weight: bold;">Last updated: {{ lastUpdate }}</p>

<div class="radio-inputs">
  <a
    v-for="tab in tabs"
    :key="tab.id"
    class="radio"
    :class="{ 'checked': currentTab === tab.id }"
    @click="selectTab(tab.id)"
  >
    <span class="radio-text">
      {{ tab.label }}
    </span>
  </a>
</div>

<div v-if="currentTab === 'editor'">

## Mario Worker 编辑器

Mario Worker 是一款由波兰人 Michael Gdaniec 制作的马里奥同人关卡编辑器。

### 官方版本

- <span style="color:red">（Mario Worker 1.0，2004）</span>作者于 2004 年前后发布的使用了 Multimedia Fusion 1.5 制作的最早的 Mario Worker 版本，实质为弱化的 Mario Forever 编辑器。该版本附带有源代码，被网友们改造成为制作模板（引擎）。该版 Mario Worker 与以下版本均不兼容。
- <span style="color:red">（Mario Worker 4.0，2006）</span>作者于 2006 年 8 月 16 日随 Mario Forever 4.0 一同发布的使用了 GameMaker 制作的 Mario Worker 版本，是 Mario Worker 1.1 系的首个版本。该版本 bug 较多。
- <span style="color:red">（Mario Worker 4.1，2008）</span>作者随 Mario Forever 4.1 一同发布的版本。较 Mario Worker 4.0 修复了一些 bug。
- <span style="color:red">（Mario Worker 4.4，2009）</span>作者于 2009 年发布的版本。该版本是 GameMaker 版首次独立发布的版本，也是迄今为止官方发布的最后一版 Mario Worker。因同期作者也发布了 Mario Forever 4.4，故国内习惯上称该版本的 Mario Worker 为 4.4 版本。

<a class="md-button" target="_blank" href="https://file.marioforever.net/Mario%20Worker/%E5%8E%9F%E7%89%88%20Mario%20Worker%20%E4%B8%8B%E8%BD%BD/Mario%20Worker%201.0.zip">下载 Mario Worker 1.0</a><a class="md-button" target="_blank" href="https://file.marioforever.net/Mario%20Worker/%E5%8E%9F%E7%89%88%20Mario%20Worker%20%E4%B8%8B%E8%BD%BD/Mario%20Worker%204.4%20(2011).zip">下载 Mario Worker 4.4</a>

### 非官方兼容版本

- <span style="color:red">（Mario Worker Village，简称 MWV，2009～2012）</span>由网友 _AgOH 针对 Mario Worker 4.4 制作的 Mario Worker 辅助制作程序。在代码调整与 mfs 编辑上较原版 Mario Worker 更易使用。
- <span style="color:red">（Super Mario Worker Project，简称 SMWP，2016～）</span>由 Innovation Leap 基于 Mario Worker 4.1 制作的版本。目前分为一期工程（版本号为 0.x.x）和二期工程（版本号为 1.x.x）。一期工程着重于修复原来的 Mario Worker 所具有的 bug，二期工程在一期工程的基础上增加了许多新的素材，新的功能，新的玩法。Super Mario Worker Project 向下兼容Mario Worker 4.0、4.1 和 4.4，是目前国内主流的 Mario Worker 版本。最新版 Super Mario Worker Project 现已开源。

<a class="md-button" target="_blank" href="https://file.marioforever.net/smwp">下载 Super Mario Worker Project</a><a class="md-button" target="_blank" href="https://smwp.marioforever.net/">Super Mario Worker Project 官网</a><a class="md-button" target="_blank" href="https://github.com/InnovationLeap/Super-Mario-Worker-Project-GM82">SMWP 源代码仓库</a>

### 非官方不兼容版本

- <span style="color:red">（Mario Worker 2，简称 MW2，2014～2015）</span>由法国玩家 Rubis et Cie 自制的 Mario Worker。手感与 Mario Worker 4.4 和 Mario Forever 均有差异，且有许多的 bug。Mario Worker 2 与其他版本的 Mario Worker 不兼容。
- <span style="color:red">（Mario Worker Remake，简称 MWR，2014～）</span>由国外玩家 TheMarioVariable 等基于 Mario Worker 1.0 重制的版本，主要面向国外无法正常使用 Clickteam Fusion 制作 Mario Forever 关卡的玩家。该版本与 Mario Worker 4.0、4.1、4.4 以及 Super Mario Worker Project 不兼容。由于制作方向与使用 Clickteam Fusion 制作 Mario Forever 关卡基本重合，但功能不如 Clickteam Fusion 丰富，目前国内基本没有人使用、讨论。

<a class="md-button" target="_blank" href="https://file.marioforever.net/mario-worker/mario-worker-remake/MWRemake%20v3.03.rar">下载 Mario Worker Remake v3.03</a><a class="md-button" target="_blank" href="https://www.themariovariable.org/mario-forever/mario-worker-remake/">Mario Worker Remake 官网</a>

### 文献教程

有关 Super Mario Worker Project 和 Mario Worker 4.4 的创作教程、理论、技巧、技术文献等，可在社区导航帖中找到它们的链接。

<a class="md-button" target="_blank" href="https://www.marioforever.net/forum.php?mod=redirect&goto=findpost&ptid=141&pid=1441">Mario Worker 相关文献教程</a>

### 截图
<NxGallery :key="currentTab" :images="imagesSmwp" alt="Mario Worker" :max-height="480" :autoplay="3000" />

</div>

<div v-if="currentTab === 'smwp'">

## Super Mario Worker Project 优秀作品

<a class="md-button" href="mw-levels.html">获取更多作品</a>

<MwLevelsEntry :names="smwpWorks" />

</div>

<div v-if="currentTab === 'mw44'">

## Mario Worker 4.4 优秀作品

<a class="md-button" href="mw-levels.html">获取更多作品</a>

<MwLevelsEntry :names="mw44Works" />

</div>

<div v-if="currentTab === 'mwcup'">

## Mario Worker 杯

Mario Worker 杯，一般简称 MW 杯，是以百度 Marioworker 吧和 Mario Forever 社区为平台、由 MW 杯组委会主办的一项 Mario Worker 关卡制作大赛，代表了 Mario Worker 关卡制作的最高水平。

第一届 MW 杯举办于 2012 年。自 2013 年第二届 MW 杯改制以来，每一届 MW 杯均取得了巨大的成功，是每一年寒暑假 Marioworker 吧和 Mario Forever 社区的盛大活动。

<a class="md-button" target="_blank" href="https://mwcup.marioforever.net/">Mario Worker 杯官网</a><a class="md-button" target="_blank" href="https://mwcup.marioforever.net/levels">Mario Worker 杯关卡列表</a><a class="md-button" target="_blank" href="https://mwcup.ysepan.com/">Mario Worker 杯总网盘</a><a class="md-button" target="_blank" href="https://www.marioforever.net/thread-361-1-1.html">历届 MW 杯贴子汇总</a>

</div>

<div v-if="currentTab === 'tools'">

## 实用工具

以下为 Mario Worker 4.4 和 Super Mario Worker Project 的实用工具，主要为代码机器。
<AssetsEntry name="MW吧12周年机器大礼包" /><AssetsEntry name="真强悍的智能实心机器" /><AssetsEntry name="MW全图机器" /><AssetsEntry name="MW文本提取器" />

</div>

<style scoped>
  .radio-inputs {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    border-radius: 0.5rem;
    background-color: #EEE;
    box-sizing: border-box;
    box-shadow: 1px 1px 5px rgba(0, 0, 0, 0.1);
    font-size: 14px;
    border: 1px solid #ddd;
    margin-top: 20px;
    margin-bottom: 20px;
    line-height: 1.2em;
  }

  .radio-inputs .radio {
    flex: 1 1 auto;
    text-align: center;
    border-radius: 0.35rem;
    margin: 0.2rem;
  }

  .radio-inputs .radio-text {
    display: flex;
    cursor: pointer;
    align-items: center;
    justify-content: center;
    border: none;
    padding: .5rem;
    color: rgba(51, 65, 85, 1);
    display: inline-block;
  }

  .radio-inputs .radio.checked {
    background-color: #fff;
    font-weight: 600;
  }

  .radio-inputs .radio:hover {
    background-color: #f7f7f7;
  }

  body.dark .radio-inputs {
    background-color: #3a3a3a;
    border-color: #444;
    box-shadow: 1px 1px 5px rgba(0, 0, 0, 0.3);
  }

  body.dark .radio-inputs .radio-text {
    color: rgba(220, 220, 220, 1);
  }

  body.dark .radio-inputs .radio.checked {
    background-color: #4a4a4a;
  }

  body.dark .radio-inputs .radio:hover {
    background-color: #555;
  }
</style>
