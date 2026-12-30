# Agent 指南：download.marioforever.net

本文件面向在此仓库中工作的 **AI Agent**（Claude Code、Cursor、Copilot 等）与开发者，提供动手编码前必须了解的核心事实。请先通读全文；凡涉及**数据字段、下载链接或 JSON API（静态 v1 / 运行时 v2）**的任务，务必遵循第 2 节的「规则一致性」约束——这是本仓库最容易改出问题的地方。

## 1. 项目是什么

download.marioforever.net 是一个基于 **Vue 3 + Vite**、使用纯 JavaScript 构建的目录站，提供多语言界面，并带有 **Bun 运行时查询 API v2**。站点收录并展示：

- Mario Forever 原版与同人作品（MF）
- Super Mario Worker Project 关卡（SMWP / MW）
- Mario Worker Remake 关卡与作品（MWR）
- 创作资源（引擎、拓展、素材、特效、工具）
- 制作模板（引擎）导航页（Engines）
- Softendo / Buziol Games 游戏

它本质上是「**数据驱动的目录站**」：原始目录数据存放在独立的公开仓库 [`download-site-data`](https://github.com/MarioForeverCommunity/download-site-data)，网站仓库只保留前端、生成器和文档；页面运行时读取 YAML 和图片，发布时再把数据与代码组装成完整 release，并生成**静态 JSON API**。站点自身的更新履历（Changelog）仍在 `src/data/changelog.js`（见第 7 节）。

## 2. 数据流与「规则一致性」

```
mfdownload-data/data/        ← 唯一数据源（download-site-data 的本地 clone）
   │ 运行时读入（src/util/ReadList.js + 各 use*List.js）
   ▼
前端页面组件（GameCard、各 Entry 组件……）
   │ 构建时聚合（scripts/generate-api.js）
   ▼
dist/api/*.json              ← 静态 JSON API（发布产物）
```

`mfdownload-data/data/` 只保存可编辑的数据与媒体，不包含 `image-index.json` 或静态 API。开发服务器先在前台生成 `node_modules/.cache/mfdownload-data/generation-*/image-index.json`，完成后立即让页面可用；随后在独立子进程中把静态 API 写到同目录的 `api-staging/`，成功后才原子改名成 `api/`，并更新 `active-api.txt` 指针。`bun run dev:all` 的 API 服务通过 `MFD_API_POINTER` 读取该指针，因此不会重复生成。每次启动会清理旧的 `generation-*` 开发缓存，正常关闭时也会删除当前缓存。构建时始终由 `scripts/catalog-artifacts.js` 同步生成到候选或生产 release 的 `data/image-index.json` 与 `api/*.json`。

`server/api.js` 在运行时读取 release 内的 `api/` 静态目录并提供 `/api/v2/` 查询，不直接读取 YAML；因此数据发布仍以完整 release 为单位。

⚠️ **下载链接与字段规则优先复用可在 Node 与浏览器运行的无副作用模块**：

- 下载 URL、FileHub 解析与失效标记：`src/util/DownloadRules.js`
- MF 自动标签：`src/util/MfTagRules.js`
- MF 语言数组归一化、英语默认值与语言显示名：`src/util/Misc.js`（六种界面名称表在 `src/i18n/mfLanguageNames.js`）
- 图片元数据、文件名与图集规则：`src/util/CatalogImageRules.js`
- 平台 / 制作软件判定：`src/util/Misc.js`；资源 URL 编码：`src/util/ResourceUrl.js`；SMWP 运行环境：`src/util/SmwpCatalog.js`

`scripts/generate-api.js` 直接导入上述共享模块；前端 `GameUtil.js`、`records.js`、`OriginalMfTable.vue` 与各 `use*List.js` 也复用同一套规则。仍存在少量尚未抽出的镜像逻辑，例如 `useMfList.js` / 旧版 `MfGames.vue` / `generate-api.js` 中的 MF `old-versions` 拆分与部分 variant 归一化，以及 `generate-api.js` 对 `SoftendoUtil.js` 默认 software、年份范围和 Assets 变体继承的复制实现；修改这类规则时必须同时核对两侧，否则会出现「网页上能下载、API 里 404」或字段对不上的 bug。

**例外：MW 杯关卡（`list-mwcup.yaml`）**

1. 数据仓 `data/list-mwcup.yaml` **必须始终由脚本生成**：运行 `node scripts/generate-mwcup-list.js`，输入是 MW 杯官网 `levels/index.json` 与 `.docs/users.csv` 的作者英文名映射。**禁止人工修改 `list-mwcup.yaml` 本身**；要更正数据时改输入源或生成脚本，再重新生成。
2. MW 杯关卡数据**不进入静态 JSON API**：`scripts/generate-api.js` 不生成 `mwcup` 端点，API 不提供这份数据；站内前端直接读取 `list-mwcup.yaml`。

## 3. 硬性约束

| 类别 | 约束 |
| --- | --- |
| 包管理器 | **只用 bun**，禁止 npm / yarn / pnpm |
| 语言 | 纯 JavaScript（ES Modules），**无 TypeScript** |
| Vue | Composition API，`<script setup>` |
| 构建 | Vite 8 + Rolldown，target ES2022 |
| 样式 | CSS，`<style scoped>` + `@import "../assets/general.css"` |
| 产物 | 构建含 gzip/brotli 压缩（>5KB）；`BUILD_TIME` 只读全局 |
| 图标 | 统一用 **Font Awesome Free**（SVG 按需引入），在 `src/components/icons/iconMap.js` 登记；不再新增单图标组件或 emoji 图标 |
| 注意 | Vite 8 的 `manualChunks` 必须用**函数形式**，不能用对象形式 |

## 4. 常用命令

| 命令 | 作用 |
| --- | --- |
| `bun run dev` | 本地开发；从 `MFD_DATA_DIR`/`DATA_DIR` 或同级 `mfdownload-data/data` 读取数据并监听变更，图片索引完成后即可访问页面，静态 API 在后台生成 |
| `bun run dev:all` | 同时启动前端开发服务器与运行时 API；Vite 插件只生成一次索引与 API JSON，API 服务通过活动缓存指针自动跟随更新 |
| `bun run data:status` | 查看本地数据仓的分支、提交、上下游差距和未提交修改 |
| `bun run data:pull` | 仅在工作树干净时对数据仓执行 `git pull --ff-only` |
| `bun run build` | 生成完整候选发布：Vite 构建 → 复制数据 → 图片索引/API → 压缩 → API bundle → manifest |
| `bun run test` | 用 `bun test` 执行 `tests/` 下的纯逻辑测试（日期、存储与缓存、标签元数据、下载 / FileHub 规则等） |
| `bun run preview` | 预览生产构建 |
| `bun run lint`（可加 `-- <file>`） | ESLint 自动修复 |
| `bun run generate-images` | 单独生成图片索引到 `node_modules/.cache/mfdownload-data/image-index.json`（或 `--output`）；不得写入数据仓库 |
| `bun run generate-api` | 单独生成静态 JSON API 到 `node_modules/.cache/mfdownload-data/api/`（或 `--api-dir`）；不得写入数据仓库 |
| `bun run api:dev` | 从当前数据重建默认开发缓存中的图片索引与 API JSON，然后启动 Bun 运行时 API v2；可用 `API_HOST` / `API_PORT` 覆盖监听地址 |
| `bun run api` | 使用已有 `MFD_API_DIR` 启动 Bun 运行时 API v2；不自动生成 JSON |
| `bun run deploy` | 在本地构建候选 `dist/`；不会覆盖生产 webroot |

> 本地数据开发建议把远程 `download-site-data` 与网站仓并列克隆为 `mfdownload-data`，并设置 `MFD_DATA_DIR=../mfdownload-data/data`（同级目录存在时可省略）；未提交、已暂存和未跟踪的本地数据都会被 `dev` 使用。`dev` 监听数据变化、重新生成缓存并整页刷新；生产发布只导出网站仓与数据仓 `origin/main` 的精确提交，不读取本地工作树。

### 4.1 生产发布与分支

- 站点代码和文档先在 `next` 开发、提交；上线时将 `main` 快进到 `next`（如 `git merge --ff-only next`）并把两个分支推送到远端。生产脚本只跟踪网站仓与数据仓的 `origin/main`；数据更新完全在数据仓库完成，不需要提交网站仓。
- 生产统一根目录为 `/data/mfdownload/`，包含 `mfdownload-next/`、`mfdownload-data/`、`releases/`、`tmp/`、`state/` 与 `current`。`/root/deploy_mfdownload.sh` 每 3 分钟静默检查一次上游，只有检测到更新或需要修复时才写 `/root/deploy_mfdownload.log`；日志每周轮转、保留最近 5 份（单份超过 10M 会提前轮转）。发布成功只保留最近 3 份 release，当前版本永不清理。
- `/data/mfdownload/current` 和 `/data/wwwroot/download.marioforever.net` 都直接指向同一个真实 release，是两个独立的单层链接；Nginx 配置位于 `/etc/nginx/sites-available/download.marioforever.net.conf`，`sites-enabled` 中是指向它的符号链接。`mfdownload-api.service` 从 `current` 运行打包后的 Bun API。
- 数据变更而网站 SHA 未变时，部署脚本通过 `MFD_REUSE_SITE_FROM` 复用当前 release 的前端静态文件与 `server/api.js`，只重建数据、图片索引、静态 API 与 manifest；同时复用 `tooling/site` 中已安装的站点依赖，不再执行 `bun install` 或 Vite 构建。普通站点修改只切换工具目录的检出提交并完整构建，只有 `package.json` / `bun.lock` 指纹变化时才重新执行 `bun install`。此时页面的“构建于”保持原前端构建时间，“数据更新于”取自新的 `dataPublishedAt`。发布失败、构建失败或上游暂不可用时保留当前 release，不覆盖在线目录。
- `next` 的 Cloudflare Pages 自动部署已禁用并计划下线；当前不依赖 Cloudflare Pages 提供生产站点或数据交付。可视化预览使用本地 `bun run dev` / `bun run preview` 或服务器受控影子目录。

## 5. 目录结构

```
../mfdownload-data/data/      独立数据仓库（远程 download-site-data）中的 YAML、图片与描述；不含生成物
├── list-mf.yaml              MF 同人作品
├── list-mw.yaml              SMWP 关卡
├── list-mwcup.yaml           MW 杯关卡（生成物，禁止手改；不进 API）
├── list-mwr-db.yaml          MWR 关卡（MWDB 镜像，id 必需）
├── list-mwr-other.yaml       MWR 关卡（非 MWDB 来源，无 id）
├── list-assets.yaml          创作资源
├── list-softendo.yaml        Softendo 游戏
├── list-original-mf.yaml     原版 MF 版本
├── smwp-versions.yaml        SMWP 运行环境与下载版本
├── mf-games|mw-levels|mwcup-levels|mwr-levels|assets|original-mf|softendo/  各目录的图片等静态资料
└── mf-index|mw-index/        首页图库图片（原版 / MF Remake / MFCE、MW）
deploy/                       服务器发布脚本、systemd 与 logrotate 模板
scripts/
├── generate-api.js           静态 JSON API 生成，复用可在 Node 中直接导入的规则
├── generate-mwcup-list.js     MW 杯关卡列表生成（本地维护工具，未随 Git 仓库分发）
├── generate-image-index.js   图片索引生成
├── asset-image-index.js      创作资源图片目录索引
├── catalog-artifacts.js      统一生成图片索引与静态 JSON API（build 使用；dev 直接生成索引并后台调用 generate-api）
├── generate-monthly-report.js 社区目录月报生成（先刷新图片索引与静态 API）
├── build.js                  完整 release 构建入口
├── data-dev-plugin.js        开发期外部数据、索引缓存与整页刷新
├── data-paths.js             数据目录解析与有效性检查
├── data-git.js               本地数据仓状态与安全快进
└── compress-data.js          YAML 产物压缩
src/
├── assets/next/base.css      新版设计的全部令牌与样式（含深色主题）
├── boot/                     设计分支启动：entry / legacy / next / NxApp.vue
├── components/               页面组件（GameCard、ChangelogModal 等）
│   ├── icons/                图标：iconMap.js 名称表、Icon.vue（旧版）、fa.js（FA 配置）
│   └── next/                 新版外壳、筛选、列表、卡片、抽屉、文档条目（图标为 NxIcon）
├── data/                     站点自身静态数据（changelog.js 更新履历）
├── i18n/                     多语言核心：locale 注册表（index.js）、各语言文案（locales/*.js）、更新履历按需转换（convert.js）
├── markdown/<locale>/        各语言页面说明文档（zh-hans / zh-hant / en / pl / ja / ko；.md 经 unplugin-vue-markdown 按 Vue 组件编译渲染）
├── pages/                    各 HTML 入口的 main.js 与可用的旧版页面
│   └── next/                 每个入口的新版页面（只渲染内容，不包裹外壳）
├── util/                     跨页面工具与经典版辅助模块
│   ├── ReadList.js           YAML 读取、日期归一化、名称索引
│   ├── use*List.js           各目录的数据加载、缓存与字段归一化
│   ├── UrlParams.js          新旧版共享的 page / tab 查询参数
│   ├── TagUtil.js            标签文案、配色、三态筛选规则与胶囊分行（packChipRows）
│   ├── Misc.js               版本对象读取、MF 制作软件判定等纯工具
│   ├── DescriptionMarkdown.js 两套详情的 Markdown 渲染和外链处理
│   ├── usePagination.js      新旧版共用的分页状态（`usePaginationState` 支持 `options.pageSize` 覆盖）
│   ├── useCatalog.js         新版目录的搜索、筛选、排序及选中记录
│   └── next/                 新版路由、外壳状态、记录模型、文档语言和滚动锁
└── config.js                 站点配置（顶栏、导航、链接识别、页面标题）
server/                       Bun 运行时查询服务（API v2），从可配置 API 目录读取静态目录
tests/                        Bun 测试运行器下的纯逻辑测试
skills/mf-data-query/         查询目录数据的中英文使用指南
.github/                      网站自身的 bug / 翻译问题模板与模板配置（目录数据模板在数据仓库）
dist/                         本地候选 release；生产 release 位于部署根目录
DESIGN.md                     新版设计的布局、交互与交接说明（改 UI 前先读）
```

入口 HTML：`index.html`、`mf-games.html`、`mw-levels.html`、`mwr-levels.html`、`assets.html`、`engines.html`、`mario-worker.html`、`softendo.html`；`about.html`（仅新版）。

生成物位置：开发期为 `node_modules/.cache/mfdownload-data/generation-*/`，其中 `image-index.json` 先就绪，后台 API 完成后发布到同目录 `api/`；候选构建为 `dist/data/image-index.json` 与 `dist/api/*.json`，生产 release 则位于 `/data/mfdownload/current` 指向目录的 `data/image-index.json` 与 `api/*.json`。

## 6. 新版设计（next design）

站点同时提供两套界面：旧版（`legacy`，2.x 原样保留）与新版（`next`，目录工具风格的单页应用）。两套界面共用同一份 YAML 数据、同一份 Markdown 文案和同一套构建产物，只有启动路径、外壳与页面组件不同。布局、交互、设计原则与完整自查清单见 [DESIGN.md](DESIGN.md)；本节只列动手前必须知道的结构与约束。

### 6.1 设计选择与默认值

- 解析顺序：`?design=` URL 参数 → localStorage `design` 键 → `DEFAULT_DESIGN`（`src/util/Design.js`）。`?design=` 与 `?lang=` 是**隐式参数**：页面读取并应用后立即从地址栏清除，同时保留其他查询参数。只有用户在新版界面主动点击「切换到经典设计」才把旧版写入 localStorage；`?design=legacy` 只对本次访问生效、不写入存储（避免一次带 `?design=legacy` 的访问让访客之后被困在旧版）。`?design=next` 仍写回 localStorage，避免旧版的多页跳转丢失选择。
- 别名：`new` / `modern` / `beta` → `next`；`old` / `classic` → `legacy`。
- 默认值：`3.0.0` 起固定为新版设计（`DEFAULT_DESIGN = NEXT_DESIGN`），不再根据 `package.json` 版本号区分稳定版与预发布版。旧版仍可通过 `?design=legacy` 或界面内开关进入。
- 切换会整页重载，以重新执行入口 `main.js`；不要改成组件内热切换（两套界面的全局副作用如 `dark-mode.css` 的裸标签样式无法干净交接）。
- `navTop` 中标记 `show_legacy_en: false` 的页面（如 `mw-levels.html`）在旧版英文导航中隐藏。英文直达该页面时启动新版并保留原有设计偏好。中文仍可启动旧版。从非中文界面（英文、波兰语、日语、韩语）的 MW 关卡目录切回旧版时进入旧版首页。
- 入口：旧版「全局设置」弹窗的「界面设计」行；新版顶栏设置抽屉的「切换到经典设计」。控件统一为 `src/components/DesignSwitch.vue`（`chip` / `menu` / `row` 三种形态）。

### 6.2 启动链

```
src/pages/<entry>/main.js
  → startPage({ legacy, pageId })      src/boot/entry.js
      → bootNext({ pageId })           src/boot/next.js（动态 import）
      → bootLegacy(LegacyPage)         src/boot/legacy.js（动态 import）
```

- 两个 boot 模块必须**动态 import**：`legacy.js` 引入 `dark-mode.css`，它会直接给 `body` / `a` / `table` 等裸标签写样式，静态引入会污染新版。
- `about.html` 只存在于新版，`src/pages/about/main.js` 直接调用 `bootNext({ pageId: "about" })`，不走 `startPage`；从关于页切回旧版会落到旧版首页（见 `Design.js` 的 `hasLegacyPage` / `otherDesignHref`）。

### 6.3 新版是单页应用

- 9 个入口 HTML（含 `mwr-levels.html` 与 `about.html`）各自挂载同一个 `NxApp`（`src/boot/NxApp.vue`），它常驻渲染 `NxShell`（左导航 + 顶栏 + 抽屉），只有内容区 `.nx-page-body` 随路由切换。
- 路由在 `src/util/next/router.js`：`ROUTES` 把 pageId 映射到入口 URL 与懒加载组件；拦截同源且指向已知入口的 `<a>`，用 `history.pushState` 更新 URL；`popstate` 处理前进/后退；外链、`target`、`download`、修饰键点击与同文档锚点交给浏览器。
- 页面**不要自己渲染 `NxShell`**；在 `watchEffect` 中调用 `publishShell({ pageId, title, lan, doc, search, showAuthorSearch, showRandom })`（`src/util/next/shellStore.js`）发布外壳配置。未发布的字段会重置为默认值，避免上一页的搜索框或「目录说明」按钮残留。
- 页面切换由 `NxApp` 的 `:key="currentPageId"` 强制重建，页面内不要依赖跨页留存的状态。
- 新增入口需同时修改：`vite.config.js` 的 `build.rollupOptions.input`、`src/util/next/router.js` 的 `ROUTES`、`src/config.js` 的 `navTop`，并补 `src/pages/next/<page>/` 与 `src/pages/<page>/main.js`。

### 6.4 目录、详情与文档

- 经典版 `FullscreenModal` 与新版详情共用 `src/util/DateUtil.js` 格式化相对时间，显示在完整日期旁。Softendo 的发布年份范围仍按年份显示。
- 新版 MF 详情的下载版本胶囊始终把标记为最新的版本排在前面，组内沿用 YAML 顺序。新版详情的版本胶囊超过 10 个时默认显示排序后的前 10 个，并保留标记为最新、当前选中和卡片指定的版本，可展开其余版本或重新收起。
- 五个目录页共用 `src/util/useCatalog.js`（标题 / 作者双搜索、多选筛选、三态标签、年份或日期区间、排序、分页、`activeId`）与 `NxCatalog.vue`（筛选栏 + 结果栏 + 列表/卡片 + 详情抽屉 + 分页）。筛选胶囊由 `NxFilterPane.vue` 渲染为 `TagUtil.js` 的 `packChipRows` 预先分好的固定行（`.nx-chips > .nx-chip-row > .nx-chip`，行容器 `flex-wrap: nowrap` 且固定高 `22px`），行成员按各胶囊最宽状态排定且**点击切换三态不重排**：只让同行右侧胶囊横移，保证所有胶囊不跨行、纵向位置不变；桌面固定筛选栏（≥861px、无 `.is-filter-drawer` 且开启全局设置 `filterChipCap`（默认开启，类名 `.is-chip-capped`））的各胶囊面板限 `max-height: 300px` 可滚轮滚动，分行按面板自身 `clientWidth`（扣除滚动条）计算，详见 `DESIGN.md`。标题与作者搜索分两遍（`SearchUtil.searchWithFuzzyFallback`，新旧版共用同一阈值）：第一遍用 `normalizedIncludes` 做标点 / 空格不敏感的严格匹配，严格结果少于 10 条（`FUZZY_FALLBACK_THRESHOLD`）时才补第二遍 `fuzzyMatch` 的错字容错结果（至少 4 个字符才启用编辑距离）；文件名走 `exactFields`（`fileSearch` 字段）的精确归一化匹配，避免错字误命中无关构建。旧版目录页用 `src/util/usePagination.js`，两者都通过 `src/util/UrlParams.js` 把当前页码同步到 URL（`?page=`，第 1 页省略）。
- 记录模型在 `src/util/next/records.js`。MF 制作软件由 `src/util/Misc.js` 的 `getMfSoftware()` 统一判定，经典版、新版和静态 API 共用。平台自动检测与多数下载路径已收敛到共享规则模块；调整仍存在镜像实现的 `old-versions` 前缀、variant 拆分或 Softendo / Assets 归一化时，必须核对 `useMfList.js`、旧版 `MfGames.vue` 与 `scripts/generate-api.js` 等对应实现。
- 直达链接：`?id=<record id>`；版本级 `<record id>::<verKey>`；文档页「查看该作者的全部作品」用 `?author=`；新版顶部标题搜索实时写入 `?q=`（作者搜索写入 `?author=`），空值移除参数，刷新或复制地址栏即可还原搜索；旧版四个目录页的单个 Filter 搜索框与这组参数互通：打开链接时预填（优先 `q`，没有时用 `author`），在旧版编辑搜索后写入 `q` 并移除 `author`（`UrlParams.js` 的 `readLegacySearchParam` / `writeLegacySearchParam`）；分页页码用 `?page=<n>`（新旧版共用，第 1 页不写此参数）；旧版 `?game=` / `?asset=` 仍被识别。详情抽屉的分享按钮复制 `?design=next&id=...`，确保收件人打开新版目录并展开该记录。
- 文档页把 Markdown 中的 `<MfGamesEntry>` / `<AssetsEntry>` / `<SoftendoEntry>` 映射为 `NxEntry*` 单条预览；`<MwLevelsEntry :names="…">` 则映射为一个文档内嵌小目录（`NxEntryMw.vue`，names 为字符串或 `{name, author }` 消歧同名作品；标题 / 作者双搜索、名称 / 作者 / 日期排序（初始顺序跟随全局默认排序，**不提供数据顺序**）、列表 / 卡片切换（与目录页共享 `displayMode` 响应式状态，同页多个组件联动），点击展开详情，无筛选）。旧版同名组件接受同一 `names` prop，按**日期正序**平铺 GameCard（`card-container` 网格，不受全局排序设置影响）。条目可原地展开详情；`DesignMfTable.vue` 按当前设计切换原版 MF 下载表格。
- `<SoftendoEntry>` 的版本与下载参数配置新版卡片的下载按钮，`ver` / `default-ver` 同时指定新版详情打开时预选的版本。旧版全屏弹窗和新版详情面板均按原顺序保留全部版本与下载方式，详见 [DESIGN.md](DESIGN.md#softendo-文档卡片)。
- MW 资源页的 `<SmwpEntry>` 复用 Assets 卡片和详情组件，版本取自数据仓 `data/smwp-versions.yaml`，主下载选最新正式版，图集沿用 Markdown 的 `imagesSmwp` 顺序。版本表与卡片元数据不写入静态 API；MW 作品原有的运行环境链接由前端和 API 共用的 `SmwpCatalog.js` 生成。普通 `smwp_ver` 选同一主・次・修订号下的最新正式修复，无正式版时用该版本的最新测试版；明确指定后缀时精确匹配。
- 文档页里连续的 MF / Assets / Softendo 条目由 `wrapEntryRows`（`vite.config.js` 的 `markdownSetup` 钩子）在 Markdown 编译时包进 `div.entry-row`；两套设计分别用 `src/assets/entry-cards.css` 与 `src/assets/next/base.css` 的 `.entry-row` grid 按可用宽度自动分列（最小列宽旧版 320px / 新版 340px，≥1200px 固定三列，两张一组仍为两列），因此第四张起、任意张数与换行后的行尾间距都一致，不能再用卡片自身的相邻选择器推导宽度。旧版手机上的卡片与 `<MwLevelsEntry>` 的 `card-container` 都贴到屏幕两侧。改排布时包裹逻辑与两处样式要一起看。
- 「最后更新」由 `src/util/next/docUpdated.js` 在运行时查询 GitHub commits API：数据文件查询 `download-site-data` 的 `data/...`，站点文档仍查询 `download-site-next`；请求失败则隐藏该行，不是构建期注入。
- 新版侧边栏的「数据更新于」由 `src/util/next/releaseInfo.js` 读取运行时 `/manifest.json` 的 `dataPublishedAt`（缺失时回退 `createdAt`），表示当前实际部署的数据快照时间；本地开发没有生产 manifest 时隐藏。它不读取数据仓库的 Git 提交时间，也不等同于 `docUpdated.js` 查询的文档或数据「最后更新」，两者不可混用。
- **MWR 目录（`mwr-levels`）是五个目录页之一，规则与其它目录不同**：
  - 数据分两个文件：`list-mwr-db.yaml`（MWDB 镜像，`id` 必需）与 `list-mwr-other.yaml`（非 MWDB 来源，无 `id`）。`useMwrList.js` 按此顺序合并，图片索引、API、`docUpdated` 都必须用同一顺序，否则同名作品的 `_2`/`_3` 后缀会错位。
  - 记录 id 是 `mwr::<game>::<author>`，重名追加 `::2`、`::3`——**不含日期、不含 MWDB id**，因为非 MWDB 作品没有 id，url 参数不能依赖它。
  - 下载按钮有两组：由「作者 + 文件名」推导的资源站链接（`getMwrLevelFileUrl`，`/mario-worker/levels/<作者>/<文件>`，作为 primary）与 YAML 里的原始 MWDB/网盘链接。前端与 `generate-api.js` 的 `buildMwr()` 都直接复用 `DownloadRules.js` 的同一规则，不要另写一份镜像逻辑。
  - 详情抽屉的「浏览作者资源站目录」指向 `/mario-worker/levels/<作者>/`（`getMwrAuthorFolderUrl`），与下载链接同一棵目录树；作者名原样编码，即使源站数据是 mojibake 也不做修正。
  - 运行环境区的编辑器链接按版本映射（`MWR_EDITOR_URLS`）：3.0 指向 File Hub 的 MWR 3.03；2.5 指向 MF Remake (PAL) v3.7，2.1 与 2.0 均指向 MF Remake (PAL) v3.1；Android 与 MCM 指向各自的官方地址。
  - 运行要求使用 `has_bundled_mwr` / `has_bgm` → `bundled` / `hasBgm`（API 字段 `hasBundledMwr`；MW 目录仍用 `has_bundled_smwp` / `hasBundledSmwp`）。运行标记存放在独立的 `runtimeTags`，不混入内容 `tags`，因此不影响 MWR 三态标签筛选和「未标签」统计；列表与卡片中运行标记排在扩展名标签之前，自带 MW 时详情不再给出编辑器下载按钮。独立 MWR 页与实验室合并目录都使用 `runtimeFacetValue()` 生成运行要求筛选。
  - `mwr_ver` 除数字版本外还有 `Android` / `MCM` 两个命名版本，任何「加 v 前缀」或「加 MWR 前缀」的地方都要先判断是否为数字。

### 6.5 状态与共享层

- localStorage 键：`design`（设计）、`darkMode`（`1`/`0`）、`locale`（新版界面语言，如 `zh-Hans` / `zh-Hant` / `en` / `pl` / `ja` / `ko`）、`language`（旧版语言 `zh` / `en`，由新版同步写入，见第 9 节）、`displayMode`（列表/卡片；`GlobalSettingsUtil.js` 的 `getDisplayModeState()` 提供响应式共享状态，同页多个列表组件切换时联动）、`railCollapsed`（`1`/`0`，新版桌面端完整侧栏 / 64px 图标栏）、默认排序、`pageSize`（每页条数，`0` = 全部显示，仅旧版设置提供；新版设置只有 `25 / 50 / 100 / 200`，新版目录分页与新版设置选中态统一读取 `getNextPageSize()`，遇 `0` 按最大档 `200` 生效且不覆写存储值）、`expandAllVersions`（`true`/`false`，MF 目录展开所有版本；`GlobalSettingsUtil.js` 的 `getExpandAllVersions()` 提供共享 ref，新旧版读写同一个键）、`nextDownloadOptions`（下载链接偏好 JSON：`hideInvalid` / `hideSources` / `fileHubOnly`，状态与判定集中在 `GlobalSettingsUtil.js`，旧版设置弹框只暴露 `hideInvalid` 与 `fileHubOnly`）。新旧版共用，切换设计后保持。
- 新版设置抽屉的各项设置即时写入共享状态并立即生效，不等待关闭抽屉；`labMergedLevels` 仅新版读取，切换实验室合并目录时在 SPA 内更新内容或重定向，不整页重载，并从 `mwr-levels` 兼容入口保留查询参数。
- `src/util/Theme.js` 设置 `html[data-nx-theme]`，并同步 `body.dark` 以兼容旧版；密度不再由用户切换，列表固定紧凑、卡片固定舒适（`initDensity` / `setViewDensity`）。
- `src/util/next/scrollLock.js`：遮罩打开时锁滚动。**不要**改成 `position: fixed` 或根元素 `overflow: hidden`，那会移走文档滚动容器，导致 sticky 的左栏与顶栏跳位。
- `src/util/backGuard.js`：两套设计共用，Android 返回键先关闭最上层浮层（栈式，支持详情弹框上叠图片预览）；`src/util/useBackGuard.js` 把 Vue 的弹框开关状态接上守卫，旧版各弹框都通过它注册。它与 router 的 `history.replaceState` 配合，撤哨兵时不要调用 `history.back()`，否则会与路由导航竞争。

### 6.6 新版专属常见坑

- 旧版文件只做最小改动；新版样式必须限定在 `.nx-*` 或 `[data-nx-theme]` 之下，禁止引入作用到裸标签的全局样式。
- 移动端顶栏与结果栏是 sticky 的；新增浮层要检查层级，`nx-to-top` 等固定按钮在抽屉展开时应隐藏。
- 新版左导航在手机上（≤860px 且为手机设备）展开为覆盖整个视口的全屏面板，右上角有关闭按钮且与 Logo 和 Download Portal 文字垂直居中，关闭按钮必须复用详情面板的 `.nx-close` 描边白底样式，Logo 行必须真正贴住滚动容器顶部（`top: 0`），滚动时不能露出背后内容；菜单项取各语言的完整 `title` 文案，桌面侧栏与折叠图标栏仍用精简 `option` 标签。≤860px 的非手机设备用原来的 244px 普通抽屉，菜单项保持短标题、顶栏按视口宽度与手机端共用同一套短标题规则；861–1024px 仍是窄桌面内联侧栏。关闭时可从主内容区向右滑开，起点避开最左侧 32px 浏览器历史手势区；链接和按钮及标题栏搜索框都可作为起手点，但只有明确横向拖动才开面板，拖动后的合成点击会被吞掉；其它输入框、图库与可横向滚动区域不触发，纵向滚动仍交给浏览器。手势首次超过阈值时必须锁定单一轴：竖向或斜向移动只滚动，横向锁定后不再允许面板或页面竖向滚动，中途不得切换。打开后可从导航栏或拖动露出的遮罩向左滑动关闭；筛选抽屉打开期间禁用左侧面板的右滑开启；筛选抽屉自身及遮罩覆盖的抽屉外可见区域也允许向右滑动关闭，并与左侧导航使用同一判定：快速轻扫 24px 以上或超过抽屉宽度四分之一即关闭，否则回弹。真实手机的筛选面板也覆盖整个视口，标题栏有放大的 Filters 标题和同样描边白底的关闭按钮；≤860px 非手机仍用原来的 320px 右侧抽屉。勿让这组手势干扰 Android 返回键或滚动锁。
- 左导航打开时，纵向滚动只作用于导航自身；导航面板与其遮罩不应把滚动链传给目录，也不应在面板顶部误触浏览器下拉刷新。全屏导航面板与全屏筛选面板不移动隐藏页面的滚动位置，关闭时不会暴露跳回；只有详情、文档、设置等全屏 `.nx-drawer` 才会在确认覆盖视口后把隐藏页面归零，关闭时恢复。同时 `html.nx-locked` 下的 `.nx-drawer` / `.nx-drawer-body` / `.nx-pane` / `.nx-rail` 必须保持 `overscroll-behavior-y: auto`，否则页面在顶部时的原生下拉刷新会被面板自己的 overscroll 边界截断。长按时抑制文字选取/浏览器 callout，并在 `pointercancel`、`contextmenu`、窗口失焦或回到前台等中断路径清理拖动状态；新手势不可被上次中断遗留的状态卡住。
- 移动端视口跨入桌面断点（861px）时，`NxShell` 会关闭左栏抽屉并释放滚动锁 / 返回键守卫；`.nx-root` 始终使用两列网格，断点切换时第一列直接平滑过渡到目标侧栏宽度，主区域同步让位，避免先按 244px 再调整到 208px。桌面手动折叠是完整侧栏与 64px 图标栏间切换，隐藏站点 Logo、保留有图标的站内导航并移除底部分割线；折叠态 Links 图标打开外链菜单，展开态继续显示外链列表；手机全屏面板与 ≤860px 非手机抽屉不应用该图标栏样式。
- ≤860px 窄屏顶栏标题（按视口宽度 `isDrawer` 判断，不区分 User-Agent）在**任何非简体界面**（英文、波兰语、日语、韩语或繁中）都取侧栏短标签（`option_zh_hant` / `option_alt` / `option`），简体中文的 `softendo` 与 `mwr-levels` 同样取短标签；其余简体页面与宽桌面端用完整 `title`；引擎页与 MW 资源页的繁体完整标题过长，必须走这条分支。这个短标题只用于顶栏，真机全屏面板内的菜单项仍用完整 `title`，≤860px 非手机抽屉内的菜单项仍用精简标签。**窄桌面端（861–1024px）的目录页（`mf-games` / `mw-levels` / `mwr-levels` / `assets` / `softendo`）例外**：所有语言都取侧栏短标签（`optionLabel`），避免顶栏与双搜索挤在一行；宽桌面端与非目录页仍用完整 `title`。
- 详情 / 筛选 / 文档抽屉各自负责 `pushBackGuard` + `lockScroll`，卸载时必须释放，否则页面会永久锁滚动或吞掉返回键。
- `NxDetail` 灯箱翻页必须统一经过 `navigateLightbox()`，按**输入来源**而不是视口宽度决定表现：手指滑动（含平板）维持双图滑动条并允许连续横划，左右箭头与键盘方向键不分视口宽度立即换图；详情抽屉的图集（`NxGallery` 的 `activeStep`）随之同步——滑动时以同一方向滚动一页，箭头 / 方向键时即时落位；一指拖放大图用按帧合并的位置更新，惯性保留。zoom-in / shrink 的 WAAPI 动画必须由单一句柄拥有，切图、resize、接手手势、关闭和卸载时先采纳可见帧或明确重置，再取消动画；任何 `nextTick` 几何回调需验证操作代次及图片身份，避免旧图坐标写到新图。
- 任何 URL 写入都用 `replaceState` 并保留其他查询参数（尤其 `id` / `q` / `author` / `page`），否则分享链接、直达链接或搜索状态会丢失。`design` / `lang` 是隐式参数，只在进入页面时应用并被清除，不要长期保留在地址栏。
- `general.css` 对页面全局 `text-align: center` 的规则同样可能影响新版；新面板需显式声明 `text-align: left`。

### 6.7 图标（Font Awesome）

- 全站图标来自 **Font Awesome Free**，以 SVG 按需引入（`@fortawesome/free-solid-svg-icons` / `free-brands-svg-icons` + `@fortawesome/vue-fontawesome`）。名称表统一在 `src/components/icons/iconMap.js`，两套界面共用。
- 旧版用 `<Icon name="download" class="icon" />`（`src/components/icons/Icon.vue`），尺寸与颜色由调用处的 `.icon` 等作用域样式控制；新版用 `<NxIcon name="download" :size="14" />`（`src/components/next/NxIcon.vue`），`size` 是显式像素值。**新增图标先登记名称再用**，不要再建单图标 `.vue`。
- `src/components/icons/fa.js` 关闭了 FA 的自动 CSS 注入，避免 `.svg-inline--fa` 的全局规则污染旧版。代价是 FA 自带的 `overflow: visible` 也不会生成，因此 `Icon.vue` / `NxIcon.vue` 必须保留该样式：多个 FA 路径超出 `viewBox`，默认 `overflow: hidden` 会裁边并让图标看起来没有居中。
- 平台标识使用品牌图标：`android` / `apple` / `linux` / `windows` / `java` / `ios` / `flash`（FA Free 无独立 iOS 与 Flash 图标，分别用 App Store 标识与闪电图标区分）。旧版卡片与列表的平台角标由 `GameUtil.js` 的 `getMfPlatform()` 按**当前展示的版本**判定（规则与目录页的 `detectPlatform` 一致，切换版本后图标随之变化）；新版详情抽屉通过 `NxDetail.vue` 的 `PLATFORM_ICONS` 映射。平台判定同时识别 `iOS`（版本号 / 文件名含 `ios` / `ipados`，或 `.ipa` 安装包）与 `Flash`（`.swf`），目前尚无 iOS 作品，规则为后续收录预留。版本级 `platform` 字段可手动指定已知平台并强制覆盖自动检测，规则统一在 `src/util/Misc.js` 的 `detectPlatform()`。
- Font Awesome Free 图标为 CC BY 4.0：新版关于页技术栈与旧版页脚保留许可署名，不要删除。
- 构建时 `vite.config.js` 把 `@fortawesome` 单独拆成 `fontawesome` 可缓存 chunk；不要把图标重新并入页面 chunk。

### 6.8 验证要点

- 每处 UI 改动都要按影响范围在 `?design=next` 与 `?design=legacy` 下验证，并检查桌面端与手机端响应式。通用组件、导航、站点文案或响应式改动需覆盖所有受影响的已注册语言：新版当前为 `zh-Hans` / `zh-Hant` / `en` / `pl` / `ja` / `ko`，旧版仍仅 `zh` / `en`；局部页面至少验证简体、繁体与英文，以及该页面实际提供的其他语言。重点是：软路由切换不刷新文档、前进/后退同步、抽屉与 Android 返回键、分享与直达链接、分页与「随机游戏」跳页、回到顶部按钮。
- MWR 目录额外验证：两个 YAML 合并后的条目数；列表 / 卡片显示 `MW Remake v3.0` / `MW Android` / `MCM`，详情「MW 版本」显示完整产品名 `Mario Worker Remake v3.0` / `Mario Worker Android` / `Mario Constructor Master`，筛选胶囊仍是 `3.0` / `Android` / `MCM`；资源站与网盘按钮并存，以及 2.5 / 2.0 的「MFR vX.Y 附带」提示；`has_bundled_mwr` / `has_bgm` 的四种组合在独立目录与合并目录的「运行要求」筛选中表现一致，自带 MW 时隐藏编辑器下载按钮，BGM 不混入内容标签筛选；MWR 与合并目录显示「包含 BGM」及「本作品含自定义 BGM」，MW 独立目录与详情仍显示「需替换 BGM」及原说明。
- MW 目录额外验证：列表版本列 / 卡片 / 详情「信息 → MW 版本」把 MW 前缀写成全称——简体的 `MW 4.0` / `MW 4.4` 显示为 `Mario Worker 4.0` / `Mario Worker 4.4`（仍两个独立版本、不合并），非简体的 `MW 1.1` 显示为 `Mario Worker 1.1`，详情「运行环境」同样使用全称；筛选胶囊仍用简短源标签。Type 筛选是列表式（非胶囊）的五项：Level (mfl) / Level (smwl) / Scenario (mfs) / Scenario (smws) / Protected Scenario (smwp)；列表「类型」列（原标记列）在 BGM / 自带 MW 标记之后显示原始扩展名，详情「信息 → 类型」显示全称（多类型用 ` / ` 连接）；全部 433 条记录均需有合法 Type。
- 完整清单见 [DESIGN.md](DESIGN.md) 第 8 节。

## 7. 站点更新履历（changelog）

- 数据文件：`src/data/changelog.js`，按版本从新到旧记录**站点本身的改动**（不收录 data/list/yaml 数据更新）
- 每个条目含 `version`（tag 去掉 v 前缀）、`date`（tag 所在提交日期）与 `features` / `improvements` / `fixes` / `misc` 四类条目，另有对应的 `features_en` / `improvements_en` / `fixes_en` / `misc_en` 英文条目；英文缺失时前端回退显示中文
- 弹框组件为 `src/components/ChangelogModal.vue`，入口在页脚（`SiteFooter.vue`）；「当前版本 / Current」标记取自 `src/config.js` 的 `siteVersion`（派生自 package.json）
- 发布新版本时在 `changelog.js` 顶部**只追加**新条目（用户会持续手改中英文措辞，追加前先读文件最新内容）。履历面向普通用户，优先概括用户可感知的结果，不必覆盖所有技术细节；同一体验的一组相关改动应合并成完整条目，避免技术流水账或补丁式地反复改写、追加碎片句子。

## 8. 数据字段速查

完整字段表见数据仓库 [`download-site-data`](https://github.com/MarioForeverCommunity/download-site-data) 的 `README.zh-cn.md`「目录修改指南」与 `README.md`「Guide for Editing the Catalog」；这里只强调**真实在用、但容易遗漏**的字段，以及 API 中的对应命名。

### MF（list-mf.yaml）

| YAML 字段 | API 字段 | 说明 |
| --- | --- | --- |
| `tag` | `tags` | 字符串列表，作品标签（如 `Single Level`、`Horror`） |
| `homepage_zh` / `homepage_en` | `homepage.zh` / `homepage.en` | 主页链接 |
| `repo` | `homepage.repo` | 源码仓库 |
| 版本级 `current` | 版本级 `current` | 显式标记当前版本，支持多 current |
| 版本级 `platform` | 版本级 `platform` | 手动指定已知平台（`Windows` / `Linux` / `macOS` / `Android` / `iOS` / `J2ME` / `Flash`），强制覆盖扩展名和版本号自动检测；仅版本级，作品级无效 |
| 版本级 `code_alt` | `download.codeAlt` | 备用提取码 |
| 版本级 `data_code` | `dataDownload.code` | 数据包提取码 |

> 失效链接用半角 `~` 前缀标记（如 `~https://...`）；前端与 API 都会去掉 `~` 并置 `invalid` 标志。

### MW（list-mw.yaml）

| YAML 字段 | API 字段 | 说明 |
| --- | --- | --- |
| `alias` | `aliases` | 别名 |
| `author_alias` | —（仅影响链接与搜索） | 资源站路径中使用的作者名；也作为额外的作者搜索项，不参与显示 |
| `Type` | `levelTypes` | 关卡文件类型，写在 `smwp_ver` 下方；取值为 `mfl`/`smwl`/`mfs`/`smws`/`smwp`，单个类型写标量、多个类型写数组。全部 433 条记录均已填写 |
| `video` | — | 相关视频列表 |
| `homepage` | `homepage` | 主页链接 |
| `data_download_url` / `data_code` / `data_file_name` / `data_file_url` | `dataResource` | 数据包（如音乐）相关 |

> `file_name` 可以是**数组**（多文件 / 分卷）；`author` 为**数组**时视为合作作品，资源站归入「合作作品」目录。`author_alt` 提供英文作者名（字符串或与 `author` 逐位对应的数组）：新版 MW 目录的 `authorSearch` 把 `author` 与 `author_alt` 的每个作者分别作为搜索项（MF 目录同样如此），合作作品可按任一作者（中英文）检索；旧版 MW 页的 `filteredGames` 也显式 `matchText(getStrFromList(a.author_alt), query)`，因此两个设计的作者搜索都能用英文名检索。`author_alias`（资源站路径用的作者名）不参与显示，但也作为额外的作者搜索项：新版在 `authorSearch` 中加入它，旧版 MF / MW 页在标题搜索里也匹配 `getStrFromList(a.author_alias)`。
>
> **资源站 base 路径分中文 / 非中文两套**（`records.js` 只按界面语言选一套）：中文（简体与繁体）沿用 `https://file.marioforever.net/Mario Worker/`，并按版本与作者分「吧友作品/<作者>/」「Mario Worker 4.4 作品/<作者>/」「合作作品/」；非中文界面改用压平的 `https://file.marioforever.net/mario-worker/levels/<作者>/`（合作作品为 `…/levels/合作作品/`）。两套底层规则都在 `src/util/DownloadRules.js`，`GameUtil.js` 的 `getMwLevelFileUrl()` / `getMwLevelFileUrlEn()` 是兼容封装；作者名取 `author` 原文（不是 `author_alt`）。数据包的「社区资源站」按钮文案与链接也跟随该规则（`records.js` 依据 YAML 字段重建，不使用 `useMwList` 里固化的中文 URL 与文案）。

### MW 杯（list-mwcup.yaml）

| 项 | 约定 |
| --- | --- |
| 生成方式 | **只能由 `scripts/generate-mwcup-list.js` 生成**（输入 MW 杯官网 `levels/index.json` + `.docs/users.csv` 作者英文名映射）。**禁止人工编辑 `list-mwcup.yaml` 本身**；修正数据时改输入或脚本后重新生成 |
| API | **不进静态 JSON API**：`scripts/generate-api.js` 不生成 `mwcup` 端点；前端直接读取 YAML |
| `author_alt` | 优先取 `.docs/users.csv` 的 `author_alt`；未填写且作者名含中文时，回退到全英文的社区用户名或百度用户名 |
| `path` | MW 杯官网相对路径，用于拼接中英文资源站下载链接（`GameUtil.getMwCupLevelFileUrl`） |
| `download_url` / `code` | 各届网盘或比赛系统链接；E 盘年份带访问密码 |

### MWR（list-mwr-db.yaml / list-mwr-other.yaml）

| YAML 字段 | API 字段 | 说明 |
| --- | --- | --- |
| `id` | `id` | MWDB 上传编号，**仅 `list-mwr-db.yaml` 必需**，`list-mwr-other.yaml` 不写 |
| `game` / `author` / `date` | `name` / `author` / `date` | 关卡名、作者、发布日期（MWR 的 date 是发布日期，不是更新日期）。`author` 可写**字符串列表**表示合作作品，显示时用「、/ ,」连接，资源站目录与深链取首位作者 |
| `author_alt` | `authorAlt` | 英文作者名（字符串或与 `author` 逐位对应的列表）：非中文界面显示它、并作为额外的作者搜索项；`id`、`authorZh`、资源站目录与深链仍用 `author` |
| `mwr_ver` | `mwrVer` | 版本：数字（`3.0` / `2.5` / `2.0`）或命名版本（`Android` / `MCM`） |
| `type` | `type` | `Level` / `Scenario` / `Map`，可写数组（一个包内含多种格式） |
| `tags` | `tags` | 源站 tag（主题 / 难度 / 风格），不含版本与类型 |
| `has_bundled_mwr` | `hasBundledMwr` | 是否自带 MW；独立目录与合并目录均进入「自带 MW」，详情隐藏编辑器下载按钮 |
| `has_bgm` | `hasBgm` | 是否含自定义 BGM；MWR 独立目录与合并目录进入「包含 BGM」，MW 独立目录仍进入「需替换 BGM」 |
| `file_name` | `download.fileName` / `download.fileNames` | 实际下载文件名，**可为数组**（分卷 / 多文件） |
| `download_url` | `download.url` / `download.invalid` | 源站 `download.php` 或网盘原链；失效加 `~` 前缀 |
| `code` | `download.code` | 网盘提取码 / 密码；详情抽屉在下载按钮旁显示并支持点击复制，资源站按钮不带 |
| `source_url` | `source.url` | 源站详情页 |
| — | `resource[]` | **仅 API 生成**：由「作者 + 文件名」推导的资源站链接，无对应 YAML 字段 |

> `mwr_ver` 的两个命名版本不是 MWR 版本号：`Android` 指 Mario Worker Android，`MCM` 指 Mario Constructor Master。新版目录的列表 / 卡片显示为 `MW Remake v3.0`、`MW Android`、`MCM`；详情「信息 → MW 版本」改为完整产品名 `Mario Worker Remake v3.0`、`Mario Worker Android`、`Mario Constructor Master`；筛选胶囊仍保留源值 `3.0` / `Android` / `MCM`。详情「运行环境」与编辑器下载按钮继续使用各自的产品名（见 DESIGN.md）。

### Assets / Softendo / Original-MF

字段较多，见数据仓库 `README.zh-cn.md` 对应章节。要点：

- Assets 的 `variants` 用于多版本/多变体；`download_url`、`code`、`source_url` 可被变体继承
- `editor` 的资源站链接由前端和 API 共用的 `getAssetFileUrl` 生成。简繁中文用 `/Mario Worker/{path}/`，其他语言用 `/mario-worker/{path_alt}/`；只填一项时各语言使用该项对应的完整基址。
- Assets 的 `image` 以 `/` 结尾时指向数据仓 `data/assets/` 下的图集目录，图片索引和 API 使用同一套文件筛选及排序规则；API 的 `image` 是封面，目录条目另有 `images` 数组。
- Softendo 的 `portable` 可为字符串或 `{exe, swf, zip}` 对象，也支持数组
- Softendo 的 `language` 表示游戏语言（列表页可按语言 / 国旗标识筛选）
- Assets 的 `author_alt` / `variant_alt` / `description_alt` 提供英文界面下的英文显示
- 所有端点的 API 链接在生成时都**不做 URL 编码**（与 MF/MW 一致），含中文/空格的文件名原样拼接，由客户端处理

## 9. 多语言（i18n）

两套设计共用同一份 YAML 数据，但**只有新版做多语言**：旧版固定 `zh` / `en` 两种，不新增语言。新版目前注册 `zh-Hans` / `zh-Hant` / `en` / `pl` / `ja` / `ko` 六种界面语言；日语和韩语使用 `ja` / `ko` 界面与说明文档，作品数据、下载来源排序与更新履历沿用英文，切换旧版时回退英文。日语和韩语的导航文案位于 `util/next/pageLocale.js`，标签解释位于 `util/TagUtil.js`。日语不要求在英文名称与日文之间统一添加空格。

### 9.1 三个独立概念

| 概念 | 含义 | 取值来源 |
| --- | --- | --- |
| 界面语言（locale） | 按钮、表头、抽屉等 UI 文案 | `src/i18n/locales/*.js` 的 `messages` |
| 内容语言（`data`） | YAML 记录 / Markdown 说明 / 更新履历所用的书写语言 | 各 locale 的 `data` 字段（`zh` / `en`） |
| 旧版语言（`legacy`） | 进入旧版设计时使用的语言 | 各 locale 的 `legacy` 字段（`zh` / `en`） |
| 转换来源（`convert`，可选） | 唯一用途：更新履历的简→繁转换来源 | 仅 `zh-Hant` 声明 `"zh-Hans"` |

四者可以互不相同：繁体中文界面读简体数据（`data: "zh"`），但界面标签走 `zh-Hant` 文案表、导航 / 站点名用 `*_zh_hant` 字段、说明用 `markdown/zh-hant/<page>.md`，进入旧版时落回简体（`legacy: "zh"`）。波兰语、日语、韩语等非中文 locale 则使用 `data: "en"`、`legacy: "en"`、无 `convert`，沿用英文数据与英文链接规则。

链接（发布页 / 网盘 / 下载地址）的 alt 取用规则收敛在 `prefersAltLinks(code)`：**中文（简体与繁体）都优先主链接**，**所有非中文语言（包括英语、波兰语、日语、韩语及后续新增语言）优先 `_alt` 备用链接**。新增语言时不要再写 `locale === "en"` 之类的判断，用这个函数。

### 9.2 新增一种语言

只需两步，**不用改任何组件**：

1. 复制 `src/i18n/locales/en.js` 为 `src/i18n/locales/<code>.js`，翻译 `messages`（键集合必须与 `en` 一致），并填写：`code`、`name`（语言菜单里的自称）、`short`、`htmlLang`、`legacy`、`data`、`fields`、`fallbacks`、`aliases`（可选 `convert`）。
2. 在 `src/i18n/index.js` 顶部的 `LOCALES` 数组中登记该文件（数组顺序即语言菜单顺序）。

现成范例：`pl.js` 是非中文新语言的完整样板——`data: "en"`、`legacy: "en"`、`fields: ["_pl", "_alt", "_en", "", "_zh"]`、`fallbacks: ["en"]`，即完全按英文规则读数据与链接；`ja.js`、`ko.js` 沿用同一模式。

`fields` 决定从记录里取哪个字段（按顺序回退），例如 `zh-Hant` 为 `["_zh_hant", "_zh", "", "_alt", "_en"]`；给 YAML 补上 `_<code>` 字段后自动优先生效。`fallbacks` 决定文案回退链（`zh-Hant` → `zh-Hans` → `en`；`pl` → `en`）。`legacy` 不写时默认 `en`，即「除繁体中文外，其余新语言进入旧版一律为英文」。

### 9.2.1 opencc 的用途与范围

`src/i18n/convert.js` 的简→繁转换只用于**没有繁体原文、且在目录中直接展示**的有限字段，不做整页或作者文档的通用转换：

1. `ChangelogDrawer.vue` 中的 `src/data/changelog.js` 条目（`features_en` 等英文条目不参与转换）；
2. **MF 作品**：`buildMfRecords()` 的 `name`（标题）、`author` / `authors`（作者名）、版本号显示文字（`label` / `displayLabel`）、YAML `description` 与视频名称（`collectVideos()` 的 `title`；站点名走 `videoName` 表的 `desc_zh_hant`），以及 `NxDetail` 载入的作品级 `description_zh.md` 长文。文档页里的 `<MfGamesEntry>` 预览走同一个 `buildMfRecords()`，也一并转换。
3. **MW 关卡**：`buildMwRecords()` 的作品名（`name`）、作者名（`author` / `authors`）、版本显示文字（`versionLabel` / `smwpDisplayVersion`）、YAML `description` 与视频标题，以及 `NxDetail` 载入的关卡级 Markdown 长描述。列表 / 卡片 / 筛选 / 详情都用这些显示字段；`id`、`authorZh`、`smwpVersion`、`verKey` 和文件夹链接保持原文。
4. **Assets 资源**：`buildAssetRecords()` 的作品名（`name`）、YAML `description`、作者名（`author` / `authors`）、`variantLabel`（变体名）与 `versionLabel` / `label` / `displayLabel`（版本号）；`AssetsCard` 与详情抽屉共用这些字段，所以两处同时生效。文档页里的 `<AssetsEntry>` 预览走同一个构建器。

- 转换器是 `opencc-js/cn2t` 的**动态 import**（约 1MB 原始 / 455KB gzip）。转换方向用 `Converter({ from: "cn", to: "twp" })`（OpenCC `s2twp`），除字形外还换用台湾常用词（软件→軟體、网络→網路、发布→釋出、文件→檔案）；见 [opencc-js README-zh-CN](https://github.com/nk2028/opencc-js/blob/main/README-zh-CN.md)。
- 加载时机按需：履历抽屉首次打开时、MF / MW / Assets 目录页挂载或切换到繁中时、详情页载入 MF / MW 长描述时、MF 文档页解析条目时；`boot/next.js` 不预加载。`converter` 是 `shallowRef`，字典到位后相关目录重建显示字段与搜索索引；加载失败时 `convertText()` 是恒等函数，页面照常显示原文。
- **其余繁体文案一律是"写出来的"，不是转出来的**：界面字符串在 `locales/zh-hant.js`；导航 / 页面标题用 `option_zh_hant` / `title_zh_hant`；站点名用 `desc_zh_hant`；站点说明文档用 `markdown/zh-hant/<page>.md`（按目录自动发现）。`localizedField()` / `labelFrom()` 只按字段链取值，不调用 opencc。
- **转换不能动身份字段**：`verKey`、`id`、`authorZh` 全部保留原文。版本选择、深链、作者文件夹 URL（`NxDetail.authorFolderHref` 用 `authorZh`）因此不受影响；只有 `label` / `displayLabel` / `author` 等显示字段被转换。
- **搜索兼容两种字形（MF 与 MW 目录）**：`records.js` 的 `searchValues()` 保留原始标题 / 作者值，并在繁中界面追加 OpenCC 转换后的搜索项。因此繁中用户输入传统字形也能命中简体原文的 MF / MW 记录；简体关键词照常可用。其它语言的 `localizeText()` 是恒等函数，不新增转换搜索项，也不加载字典。Assets / Softendo 搜索不做字形转换。
- **下载按钮文案走 i18n，不走 opencc**：Assets 的 File Hub 按钮把 `tr(lan, "download.filehub")` 作为名称覆盖传给 `getAssetResourceURLs()`，繁中得到 `社群資源網站`（简体 `社区资源站`、英文 `Community File Hub`），字典未加载时也正确。
- **不转的内容**：Softendo 的作品名、作者名与描述，以及所有已按界面语言分别编写的站点 Markdown 文档；例如 MW 的目录说明分别使用人工编写的 `markdown/zh-hant/mw-levels.md`、`markdown/ja/mw-levels.md` 与 `markdown/ko/mw-levels.md`，只有记录字段和作品级长描述按上述范围转换。
- **网盘按钮的完整标签不要复用 GameUtil 的 `desc`**：`getDownloadInfo()` 对任何中文内容语言都打印 `desc_zh`，繁中会拿到简体名。`records.js` 的 `netdiskLabel()` 用 `desc_zh_hant` 重建「服务名 + 状态标记」；短标签走 `netdiskServiceName()`。同理，组件里调用 `sourceServiceName()` 必须传**界面 locale**，不能传 `contentLang`（`"zh"` 会归一化成 `zh-Hans`，`desc_zh_hant` 永不生效）。
- 若将来某种中文变体的履历也缺繁体原文，照抄 `zh-Hant` 的 `convert` 声明即可；但若只是新增界面文本，请写进对应 locale 文件，不要用 opencc 顶替。

### 9.3 用法

- 组件：`const { t, te } = useI18n(() => props.locale)`，模板里 `t("catalog.colName")`；`te(key)` 判断某条可选文案是否存在。
- 只在简体中文出现的文案（如详情抽屉的「游玩说明」`detail.playNotes.*`）：`te()` 会顺着回退链在繁中命中简体文案，所以**不能只用 `te()`**。判定要与「界面读的是简体原文」绑定，见 `NxDetail.vue` 的 `hasPlayNotes`（`dataLangOf === "zh" && !localeNeedsConversion`），繁中与其它语言一律隐藏。
- 取数据字段：`localizedField(entry, "homepage", locale)`（自动按 `fields` 回退），或 `labelFrom({ zh, en }, locale)` 取小字典。
- 站点自产的中文标签：`localizeText(text, locale)`（`zh-Hant` 转繁体，其它语言原样返回）。
- Markdown 说明正文：按 locale 选择已经写好该文件（`markdown/<locale>/<page>.md`），没有对应文件时回退到简体 / 英文；**不要**在渲染后遍历 DOM 做机器转换。
- **目录页的「目录说明」统一放在 `src/markdown/<locale>/<page>.md`**：目录名即 locale（`zh-hans` / `zh-hant` / `en` / `pl` / `ja` / `ko`），文件名是页面 id（`mf-index.md`、`mw-index.md`、`mf-games.md`、`engines.md`、`softendo.md`、`mw-levels.md`、`assets.md` 等）。`discoverDocs()` 从 glob 结果的父目录解析语言，`pickDoc()` 在没有对应文件时回退到同书写语言的文档。
- 各页文档现状：首页、MW 资源页、MF 作品、Softendo、MW 关卡（含 `mw-levels-lab`）与 MWR 目录都提供 `zh-hans` / `zh-hant` / `en` / `pl` / `ja` / `ko` 六种语言；引擎页 `engines.md` 提供 `zh-hant` / `en` / `pl` / `ja` / `ko`（无简体），创作资源 `assets.md` 仅有简体。`getMfDocLastUpdated()` / `getMwDocLastUpdated()` / `getEngineDocLastUpdated()` 按各自文档分别查询，页面把对应日期传给文档**实际声明**的 prop 名；某语言没有提交日期就隐藏该行，不借用其它语言的日期，也不要反过来改文档文件。旧版说明型页面（首页、引擎、MW 资源）的提交路径使用 URL 编码的新路径（`src%2Fmarkdown%2F…`）；**旧版三个作品目录（mf-games / mw-levels / assets）只检测各自的 YAML 数据文件**，文档提交时间不再计入它们的「最后更新」。
- 关于页的署名是**人工映射**，不是 opencc：`AboutNext.vue` 的 `ZH_HANT_NAMES` 按 `src/markdown/zh-hant/mf-games.md` 里的用户名写法（如「超級瑪莉迷01」「無視我233」「ChloePrime」）给出繁体显示名。新增贡献者时先在两份语言名单里都写好，再按需补映射。
- **「最后更新」统一由页面提供**：所有文档 md 只声明 `lastUpdate*` prop 并渲染 `.last-update` 行，不在 md 里发 GitHub API 请求。旧版 `Engines.vue` 与其它旧版文档页一样在页面内取 `markdown/en/engines.md` 的提交时间再传给 `<introEn :lastUpdate="…" />`（旧版没有波兰语，仍只用英文文档）。
- 链接 alt 规则：`prefersAltLinks(locale)`（中文 → 主链接优先，其它语言 → `_alt` 优先）。
- 页面：`pageLocale(pageId)` 给出该页面能呈现的 locale（单语言页面会自动落到对应语言的默认 locale），随后 `watchEffect` 里 `publishShell({ locale })` 发布给外壳；语言菜单的切换回调是 `publishShellHandlers({ changeLocale })`，页面在其中调用 `applyLocale(code)` 并重建记录。
- **语言菜单完全由页面实际拥有的文案决定**：每个文档页用 `src/util/next/pageLocale.js` 的 `discoverDocs(import.meta.glob(".../markdown/*/<page>.md", { eager: true, import: "default" }))` 得到 `{ localeCode: 组件 }`，把 `Object.keys(docs)` 作为 `locales` 发布到外壳；"关于页"没有 md，发布全部注册语言。`NxShell` 只在 `locales.length > 1` 时显示菜单——创作资源只有简体，菜单隐藏；引擎页为 `en` / `pl` / `zh-Hant` / `ja` / `ko`；其余主要目录页为六种语言。MW 关卡的旧版设计仍仅中文。**在某个语言目录里新增 `<page>.md` 即自动出现在页面与菜单里，无需改任何逻辑**；`localeForLocales()` 负责把访客的语言落到实际存在的文案上（精确匹配 → 同书写语言 → 基础语言回退）。
- 外壳的 `displayLocale` 以页面发布的 `locale` 为准（只有尚未发布时才回退到 `pageLocale()`）；因此页面切换语言后，繁体文案、导航显隐与文档选择不会互相打架。菜单可见时页面必须注册 `publishShellHandlers({ changeLocale })`，否则点击只会关闭菜单。
- 菜单选项按**规范语言代号**字典序排序（当前为 `en` → `ja` → `ko` → `pl` → `zh-Hans` → `zh-Hant`），不按语言全称或浏览器 collation 排序；`NxShell` 的 `byLocaleCode` 负责这一点。
- 品牌图按**界面语言**而非内容语言选择：只有简体中文用中文 logo（左栏 `logo_new.png`、占位图 `logo_hd.png`），其他所有已注册界面语言统一用 `logo2_hd.png`（MW 记录仍用 `marioworker.png`）。旧版 HeaderNav 没有繁中，保持原样。
- 左栏版权说明（`app.legal`）与状态页链接都由 `isSimplifiedUi` 判断：版权说明在简体界面隐藏、其他界面显示；状态页链接只在简体界面显示。

### 9.4 旧版联动

- `setLocale()` 同时写 `locale` 与 `language`（旧版用的 `zh` / `en`），因此切换设计后语言一致；它不再把语言写进地址栏（`lang` 是隐式参数）。
- `otherDesignHref()` 生成的设计切换链接携带 `design`，回到新版时再附带完整 locale 的 `lang`；目标页应用后会把这两个隐式参数从地址栏清除（只保留其余查询参数）。进入旧版时链接不带 `lang`，旧版语言仍由共享的 `language` 设置决定（各 locale 的 `legacy`：`zh-Hant` → `zh`，其他新语言 → `en`）。
- 旧版页面继续只用 `getLanguage()` / `setLanguageZh()` / `setLanguageEn()`，不要在新版调用它们。
- URL 支持 `?lang=<code>`（别名如 `zh-TW` 亦可，另接受 `locale=` 别名），应用后即从地址栏清除并保留其他查询参数；首次访问按 `?lang=` → `locale` → `language` → 浏览器语言 → `en` 的顺序解析。

### 9.5 其它约定

- 本地化字段后缀：`_zh` / `_en`（描述）、`_alt`（英文名 / 译名 / 备用链接）；`_zh_hant` 等新字段按语言追加即可
- `config.js` 里的导航与站点名表也支持逐语言指定：`navTop` 用 `option_zh_hant` / `title_zh_hant`（简体 / 英文在前，繁中其次，`_pl` 最后）；新版侧栏另外优先取新版专用名，如简体的 `option_zh_new`（「Mario Forever 作品目录」）与英文 / 波兰语的 `option_alt_new`（`option_alt` 对应的新版写法），旧版仍用 `option` / `option_alt` 等字段，`sourceName` / `downloadName` 用 `desc_zh_hant`，`topBar` 的侧栏名用 `name_zh_hant_new`。所有新版专用名字的命名格式是 `<base>_<后缀>_new`：`NxShell.newField()` 先按该语言实际读取的那个字段后缀查找（英文 / 波兰语读 `_alt`，因此写 `option_alt_new`；简体读 `_zh`，写 `option_zh_new`），再按 locale → 内容语言 → en → 裸 `<base>_new` 回退，`show_new` 是显隐开关、不参与此命名规则。未提供的条目按 `fields` 链回退到简体 / 英文原文（不转换），新增语言时可以只翻译高频条目，之后再逐条补齐。繁体中文不会因内容语言是 `zh` 而取到 `option_zh_new`，它保留自己的 `option_zh_hant` / `_new` 写法
- **固定取值集合要逐语言写明**：如 Softendo 游戏语言 `SoftendoUtil.js` 的 `LANGUAGE_LABELS`（`en` → Angielski，`pl` → Polski）。`labelFrom()` 的顺序是 `locale.code → data → en`，缺 `pl` 键就会回退英文，出现「Język: English」这种标签和值不同语言的情况。登记新语言时务必检查这类小字典
- 新版侧栏 / 站外链接显隐由 `show_zh`、`show_en`、`show_new`、`show_zh_hant` 四个开关决定，规则集中在 `src/util/next/pageLocale.js` 的 `isEntryVisible()`（`NxShell` 的目录与站外链接共用同一函数）；旧版语言可用性可用 `show_legacy_en: false` 单独收窄，避免新版新增英文内容影响旧版，由 `HeaderNav.vue` 处理。**繁体中文界面的 `navTop` 按非中文可见性判断**（`navContentLang = "en"`：显示引擎页与 MW 编辑器页，隐藏仅中文的 MW 关卡 / 创作资源目录），站外链接仍按内容语言与 `show_zh_hant` 判断，两者互不影响。`show_zh_hant: false` 只在新版繁体界面隐藏（仅面向大陆受众的账号入口），旧版 `HeaderNav` 不认这个字段
- 英文与其它非中文语言优先显示 `_alt` 字段，原始语言名可通过过滤检索
- 个别页面仅面向部分语言：创作资源目录仅简体中文；引擎页支持繁中、英文、波兰语、日语、韩语（无简体）；MW 关卡旧版仍仅中文。
- 所有通用功能必须在新版所有已注册界面语言下都可用；具体页面按 `discoverDocs()` 实际提供的 locale 工作，不要在共享组件中硬编码只适配中英文。

## 10. 常见任务流程

### 新增 / 修改一个 MF 作品

1. 将远程 `download-site-data` 在本机并列克隆为 `mfdownload-data`，编辑 `data/list-mf.yaml`：单版本字段写在作品级；多版本写在 `ver` 列表内
2. （可选）在 `data/mf-games/<作品名>/` 放置 `title.webp` / `logo.*` / `showcase_*` 与 `description*.md`
3. 用 `bun run data:status` 确认正在使用预期数据工作树，再运行 `bun run dev`；开发服务器会生成缓存并整页刷新
4. 数据提交和校验在数据仓库完成；生产发布不再需要修改网站仓库

### 修改下载链接 / 路径规则

1. 优先修改共享规则：下载路径与 FileHub 规则在 `src/util/DownloadRules.js`，资源链接在 `AssetUtil.js`，SMWP 运行环境在 `SmwpCatalog.js`，平台 / 制作软件规则在 `Misc.js`
2. 如果该规则仍属于两端镜像实现（如 Softendo 默认 software / 年份范围、Assets 变体继承、MF `old-versions` / variant 归一化），再同步核对 `src/util/*`、旧版组件与 `scripts/generate-api.js`
3. 运行 `bun run test` 覆盖已有纯规则测试，并用 `bun run build` 或开发模式核对候选 release 中的 `data/image-index.json` 与 `api/*.json`；不要手改生成物

### 新增 / 修改图标

1. 在 `src/components/icons/iconMap.js` 的 `ICONS` 中登记短名称 → FA 图标定义（按需 import）
2. 旧版用 `<Icon name="…" />`，新版用 `<NxIcon name="…" :size="…" />`；补上对应 CSS 尺寸，不要依赖 FA 自动样式
3. 重命名或删除名称前，先全局搜索两套界面的调用处；平台图标还需同步 `NxDetail.vue` 的 `PLATFORM_ICONS`

### 修改 API 结构

- 静态 JSON API v1：修改 `scripts/generate-api.js` 后重新生成；**不要手改 `api/` 生成产物**
- 运行时查询 API v2：修改 `server/api.js` / `server/catalog.js` 及对应 `API.md` / `API.zh-cn.md` 文档；同时开发前端与 API 用 `bun run dev:all`，仅启动 API 用 `bun run api:dev`，已有 `MFD_API_DIR` 时可用 `bun run api`，构建会打包到 release 的 `server/api.js`
- 字段命名与前端保持一致（camelCase），避免破坏现有消费者

### 发布新版本

1. 在 `src/data/changelog.js` 顶部追加新版本条目（中英文），只收录站点改动；提交前先读文件最新内容，用户会持续手改条目措辞
2. 运行 `bun run test` 与 `bun run lint`
3. 提交后由用户运行 `bun pm version patch` 升级版本号并打 `v*` tag（**不要手动改 package.json**，该命令会自动创建版本提交与 tag）
4. 按「生产发布与分支」流程将代码同步到 `main` 并部署，核对页脚「网站版本」、履历弹框「当前版本」与侧边栏「数据更新于」；本地 dev 改动 package.json 后需重启 dev server 才能读到新版本号

## 11. 常见坑

- YAML 键名**不要重复**（后者会覆盖前者）
- 所有日期用 `YYYY-MM-DD`（YAML 解析需 `YAML11_SCHEMA` 才会得到 Date）
- 所有端点的资源站链接都**不做 URL 编码**（含中文/空格，由客户端处理）；修改链接规则时优先改共享规则模块，只有仍存在的镜像逻辑才需要同时改 `src/util/*` 与 `scripts/generate-api.js`
- 是否手机游戏按平台判定（Android / iOS / J2ME，统一调用 `Misc.js` 的 `detectPlatform` / `isMobilePlatform`，版本级 `platform` 手动覆盖生效），统一走 `手机游戏/`（英文站 `mobile-fangames/`）下按作者分目录，不分国内外；平台与移动目录规则已共享，修改 `old-versions` 前缀时仍需核对 `useMfList.js`、旧版 `MfGames.vue` 与 `scripts/generate-api.js`。带 `repacker` 的非手机版本仍走重打包根目录（中文 `重打包作品/`、英文 `repackaged-fangames/`），并在其下按作品作者 `first_author` 分目录；这类版本不应用 `old-versions/` 归档前缀
- 国际作品旧版本会加 `old-versions/` 前缀（`useMfList.js` 与 API 脚本各自实现，规则必须一致）
- `manualChunks` 用函数形式（Rolldown）
- `scripts/` 运行在 Node.js 或 Bun 环境，`src/` 使用浏览器全局
- `general.css` 对页面全局 `text-align: center`，新的弹框 / 面板需显式声明 `text-align: left`
- 页脚与弹框相关：入口要用真 `<a>` 而不是 button 样式模拟；`dark-mode.css` 会给 `footer` 内任意 `span:not(:first-child)` 加竖线，因此弹框要渲染在 `<footer>` 之外
- 本地 dev 修改 package.json 版本号后需重启 dev server（Vite 对 JSON 导入有模块缓存），生产构建不受影响
- 不要给图标组件添加 `width` / `height` 属性来定尺寸：旧版尺寸来自 `.icon` 等 CSS；新版来自 `NxIcon` 的 `size`。同时不要移除图标的 `overflow: visible`，否则超出 `viewBox` 的 FA 路径会被裁掉

## 12. 代码风格

- 缩进 2 空格；优先 `const`；字符串用双引号；箭头函数
- 导入顺序：Vue → 第三方库 → 本地工具（`@/` 或相对路径）→ 组件
- 本地 JS 导入必须带 `.js` 扩展名；`@/` 指向 `src/`
- 组件：PascalCase；函数/变量：camelCase；CSS 类：kebab-case
- Props 用 `defineProps()` 置于 script 顶部，`defineEmits()` 声明事件
- 错误处理用 `try/catch`，返回空值前做 null 检查
- 完整 ESLint 规则见 `eslint.config.js`（`bun run lint` 自动修复）
- **文档与注释的段落不要手工换行**（避免截断换行），由编辑器软换行，保持源码整洁与 diff 清晰
- 图标只用 `Icon` / `NxIcon` + `iconMap.js`；不要在模板里写 emoji、内联 `<svg>` 或引入其他图标库

## 13. 提交与校验

- 提交前运行 `bun run test` 与 `bun run lint`
- 目录数据的 YAML、schema、Issue/PR 模板与 GitHub Actions 校验位于 `download-site-data`；数据变更在该仓库的 CI 校验。网站自身的 bug 与翻译问题模板位于本站 `.github/`
- commit message 使用英文（约定式格式，如 `feat(ui): ...`、`chore(data): ...`）
- 站点代码和文档在 `next` 分支开发、提交；上线时将 `main` 快进到 `next` 并把两者推送到远端，生产脚本只跟踪网站仓与数据仓的 `origin/main`。数据更新完全在数据仓库进行
- 版本号升级与 tag 由 `bun pm version patch` 完成（见第 7、10 节），不要手动改 package.json
- 仓库已有基于 `bun test` 的纯逻辑测试（`bun run test`；站点仓库目前没有 GitHub Actions 自动执行），但没有浏览器端自动化测试；页面布局、组件交互、真实多语言入口与响应式仍需按第 6.8 节对受影响范围手动验证。纯规则改动优先由自动化测试覆盖，不要重复执行无关的浏览器回归
