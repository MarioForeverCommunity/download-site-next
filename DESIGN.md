# 新版设计（next design）

本站同时提供一套全新的界面设计，并**完整保留旧版设计**。浏览者可以随时在两者之间切换；两套界面共用同一份数据、同一份文案与同一套构建产物。

## 1. 如何切换

| 位置 | 入口 | 说明 |
| --- | --- | --- |
| 旧版界面 | 「全局设置」弹窗 →「界面设计」→ 切换到新版设计 | 与默认排序、直链开关同级 |
| 新版界面 | 顶栏设置抽屉（四点图标）→「切换到经典设计」 | 与默认排序、每页条数、直链开关同级 |

URL 参数可直接指定当前这次访问的设计与语言。`design` 与 `lang` 是**隐式参数**：页面读取并应用后立即用 `history.replaceState` 将它们从地址栏清除，其余查询参数（`id`、`q`、`author`、`page` 等）原样保留。

```
/mf-games.html?design=next&id=...     # 新版并展开记录，随后地址栏只剩 ?id=...
/mf-games.html?design=legacy          # 旧版，随后地址栏无设计参数
/mf-games.html?lang=zh-Hant&q=...     # 繁体中文并搜索，随后地址栏只剩 ?q=...
```

只有用户在新版界面主动点击「切换到经典设计」时，旧版才会写入浏览器本地存储（`design` 键）；仅靠 `?design=legacy` 打开旧版（分享链接、书签或验收访问）不会写入存储，下次不带参数访问时仍默认进入新版。`?design=next` 仍会写入存储，避免旧版的多页跳转丢失选择。

别名：`new` / `modern` / `beta` → 新版，`old` / `classic` → 旧版。切换为整页重载，保证两套界面的全局副作用（如 `dark-mode.css` 的裸标签样式）互不残留。

由于 `design` / `lang` 会被清除，**任何写入 URL 的代码都必须用 `history.replaceState` 并保留其他查询参数**（如 `id`、`q`、`author`、`page`），否则分享链接、直达链接或搜索状态会丢失；不要把 `design` / `lang` 写回长期地址栏。

`about.html` 只存在于新版；从关于页切回旧版时会落到旧版首页（`src/util/Design.js` 的 `hasLegacyPage` / `otherDesignHref`）。

`navTop` 中标记 `show_legacy_en: false` 的页面（如 `mw-levels.html`）在旧版英文导航中隐藏。英文直达该页面时，即使指定 `?design=legacy` 也会启动新版，并保留原有设计偏好。中文 MW 关卡目录仍可使用旧版；从英文或波兰语 MW 关卡目录切回旧版会进入旧版首页。

## 2. 默认设计

`src/util/Design.js` 的 `DEFAULT_DESIGN` 决定未指定时的默认界面。3.0.0 正式发布后新版设计即为默认设计，`DEFAULT_DESIGN` 固定为 `next`，不再根据 `package.json` 版本号区分稳定版与预发布版。旧版仍完整保留，可通过 `?design=legacy` 或界面内开关进入。

## 3. 界面结构

```
┌──────────┬────────────────────────────────────────────────────┐
│ 左导航    │ 顶栏：页面标题 | 标题搜索 | 作者搜索  说明 语言 深色 设置 │
│ (244px)  ├────────────────────────────────────────────────────┤
│ 目录      │ ┌────────────┬──────────────────────────────────┐ │
│ 站外      │ │ 筛选面板    │ 结果栏：计数 排序 药丸 骰子 视图   │ │
│          │ │ (浅灰,      │ ┌──────────────────────────────┐ │ │
│ 更新履历  │ │  常驻展开)  │ │ 记录行 / 卡片（每页 pageSize） │ │ │
│ 源码      │ │            │ └──────────────────────────────┘ │ │
│ 状态      │ │            │ 分页                              │ │
│ 版本号    │ └────────────┴──────────────────────────────────┘ │
└──────────┴────────────────────────────────────────────────────┘
   右侧滑出：详情抽屉 / 更新履历抽屉 / 文档侧板
   右下角：回到顶部
```

- **底色区分**：左导航 `#f5f4f1`、筛选面板 `#faf9f7`、主区域纯白。
- **顶栏**：页面标题 + 双搜索 + 动作区，整条 sticky。动作区顺序为说明（页面有文档时）→ 语言 → 深色模式 → 全局设置（四点图标）。侧栏按钮按断点切换：桌面端切换完整侧栏 / 图标栏，移动端打开 / 关闭全屏面板。
- **语言菜单**：选项由页面实际拥有的 Markdown 文件决定：说明文档统一放在 `src/markdown/<locale>/<page>.md`（目录名即 locale），`util/next/pageLocale.js` 的 `discoverDocs()` 用 `import.meta.glob("markdown/*/<page>.md")` 按目录收集语言，页面把语言码发布到外壳，**只有一个语言时菜单隐藏**。因此创作资源只有简体（不显示菜单）；MW 关卡、MWR 目录与 MW 资源页提供简体 / 繁體 / English / Polski 四种（MW 关卡的旧版设计仍仅中文）；引擎页目前是 English / Polski / 繁體中文，其余文档页是四种语言；以后在某个语言目录里新增 `<page>.md` 即自动出现在页面和菜单里，无需改逻辑。菜单按语言代号排序（`en` → `pl` → `zh-Hans` → `zh-Hant`），不按语言全称。繁体中文的界面文案、站点名与站点说明正文都由 `*_zh_hant` 字段 / `markdown/zh-hant/<page>.md` 提供；`opencc-js` 按需用于更新履历、MF 与 MW 记录的指定显示字段 / 描述（含作品级长描述）、Assets 的作品名 / 描述 / 作者名 / 变体名 / 版本号；`id`、`verKey`、原始版本值、`authorZh` 和作者文件夹 URL 保持原文。MF 与 MW 搜索索引在繁中下追加转换后的标题 / 作者变体（原值保留，两种字形都可搜）；其它目录不加载转换器。Assets 下载按钮的「社群資源網站」来自 i18n 而非转换器。
- **左栏**：目录、站外链接，以及页脚（更新履历、源码、版本号、构建时间与提交、当前部署 release 清单中的 `dataPublishedAt`「数据更新于」，仅当部署的 `data/` 内容树变化时更新；简体中文另在最下面一行以小字链接给出「网站状态」）。条目的显隐由 `config.js` 的 `show_zh` / `show_en` / `show_new` / `show_zh_hant` 控制（规则见 `util/next/pageLocale.js`）；繁中界面的站内目录与英文 / 波兰语显示同一组页面，站外链接仍按中文规则显示（并隐去 `show_zh_hant: false` 的大陆专属入口），标签可逐语言用 `name_zh_hant_new` 覆盖。桌面端 244px，861–1024px 收为 208px；桌面端顶栏最左侧的侧边栏按钮（与移动端相同的 `menu` 图标）可将左栏切换为 64px 的**图标导航栏**：保留带图标的站内导航（含关于、履历与源码），并增加 Links 图标按钮弹出外链菜单；菜单图标居中为 18px，标签以提示和无障碍名称保留；站点 Logo、无图标的站外链接、页脚和底部分割线隐藏。展开态仍直接显示 Links 列表，移动端全屏面板不受影响。再次点击恢复完整侧栏，状态写入 localStorage `railCollapsed`；手机在 860px 及以下展开为覆盖整个视口的全屏面板，面板右上角提供关闭按钮且 Logo 行在滚动时吸顶、不露出背后内容，关闭按钮与 Logo 和 Download Portal 文字垂直居中，并采用与详情面板关闭按钮相同的描边白底样式，菜单项显示各语言的完整 `title` 文案；同为 860px 以下的平板或窄桌面窗口改用原来的 244px 普通抽屉，菜单项用精简标签、顶栏按视口宽度与手机端共用同一套短标题规则；861–1024px 仍保持窄桌面端的 208px 内联侧栏与目录页短标题规则，桌面图标栏状态不影响这三类窄屏。面板关闭时，主内容区可向右滑动打开（起点避开最左侧 32px 浏览器历史手势区；链接、按钮及标题栏搜索框也可作为起手点，只有明确横向拖动才开抽屉且会吞掉拖动后的合成点击；其它输入框、图库与可横向滚动区域不触发）；面板打开时，可在导航栏或拖动露出的遮罩上向左滑动关闭，垂直手势仍交给页面滚动；筛选抽屉打开期间禁用左侧面板的右滑开启；筛选抽屉自身及遮罩覆盖的抽屉外可见区域均可向右滑动关闭，判定与左侧导航一致：快速轻扫 24px 以上或超过抽屉宽度四分之一即关闭，不足时回弹。真实手机的筛选面板同样覆盖整个视口并在标题栏提供关闭按钮与放大的 Filters 标题，关闭按钮沿用详情面板的描边白底样式；它和全屏导航面板一样不移动隐藏页面的滚动位置，关闭时不会出现跳回；页面本来就在顶部时仍可下拉刷新。≤860px 非手机仍用原来的右侧抽屉。视口由移动端跨入桌面端时，面板自动关闭并释放滚动锁 / 返回键守卫；左栏与主区域共用两列网格，断点切换时占位列从 0 平滑过渡到当前桌面断点的侧栏宽度，主区域同步一次性让位，不再先按 244px 侧栏重排、再扩展到 208px 侧栏对应的宽度。
- **双搜索**：第一个匹配标题 / 别名 / 文件名，第二个只匹配作者，互不干扰；两者实时同步到地址栏（`?q=` / `?author=`），加载时读回，清空时移除参数，因此搜索页面可直接分享或刷新还原。旧版目录的单个 Filter 搜索框与这组参数互通：打开带 `?q=` 或 `?author=` 的链接时预填搜索框（优先 `q`），在旧版修改搜索后写入 `?q=` 并移除 `?author=`。Softendo 目录没有真实作者，隐藏第二个搜索框（`showAuthorSearch: false`）。
- **筛选常驻**：地区、平台 / 制作软件、MW 版本等均为**多选**（同一组内为「或」关系）；MW 版本以胶囊形式呈现。新版 MF 目录另有独立的语言胶囊筛选，采用 OR / AND / NOT 三态；经典版使用与其它旧版筛选一致的单选下拉，选中一种语言即匹配所有支持该语言的作品。`language` 是短 locale 数组，未声明时按英语计入，但只要目录中所有作品都未显式声明该字段，两套界面的语言筛选都隐藏；筛选项只来自字段中显式出现过的语言，不会因为英语默认值而单独生成英语选项。`src/i18n/mfLanguageNames.js` 为 18 个常见语言码显式维护简体中文、繁体中文、英语、波兰语、日语和韩语六种名称，并与数据仓库 schema 的枚举保持一致；未来新增语言时两处一起扩展。MWR 目录的版本组标题是「MWR 版本」，胶囊值为 `v3.0` / `v2.5` / `v2.0` 加两个命名版本 `MCM` / `Android`（命名版本不加 `v`）；作品类型组是「单关 / 多关 / 地图」加「未指定」。每组标题右侧有折叠箭头（`chevronDown`，收起时旋转为 `chevronRight` 方向），点击标题行即可折叠该组；折叠状态只存在于当前页面，不写入 localStorage，也不影响「重置」按钮的显隐。
- **实验室关卡合并目录**：全局设置中的“实验室功能”默认关闭。开启后，新版 `mw-levels.html` 改为合并 MW、MW Cup 与 MWR 的单一列表，并使用独立的四语言 `mw-levels-lab.md`；`mwr-levels.html` 保留兼容入口并跳转至 `mw-levels.html`，保留查询参数。版本筛选合并为一组“MW 版本”胶囊，SMWP 版本只按主・次版本归并（记录与详情仍显示精确版本）；简体按 SMWP、MW 4.4/4.0、MWR 排序，其他语言按 MWR、MW 1.1、SMWP 排序，命名版本显示为 `MW Android` / `MCM`。作品类型用 `mw:` / `mwr:` 命名空间区分两种 `mfs`，合并时中文标签为 `mfs (MW 4.4 / SMWP v0.2)`（繁体为 MW 1.1）与 `mfs (MWR)`，未合并的标准目录仍显示裸 `mfs`；合并选项按当前显示文案统一字母排序。标签筛选只覆盖 MWR 内容标签，MW Cup 标签与 MW / MWR 的运行标记不进入筛选；MW 与 MWR 共用运行要求筛选，可选择「自带 MW」「需下载 MW」；涉及 BGM 时，独立 MW 页显示「需替换 BGM」，MWR 与合并目录显示「包含 BGM」。数据源和 `mw.json` / `mwr.json` API 保持独立；旧版 MW 页面不读取该设置。
- **实验室单列与移动端列表优化**：新版全局设置另有默认关闭的「优化单列与窄屏列表排布」开关，写入 localStorage `labSingleColumnCards` 并立即生效。开启后，卡片网格在实际只剩一列时（容器宽度不足 436px，或现有 ≤560px 的强制单列布局）改为图片在左、信息在右，并在信息列下方显示与 Row 模式相同的下载 / 发布页 / 源码 / Wiki / 主页按钮；卡片四周使用更紧凑的统一内边距，左侧缩略图沿用列表视图的圆角、描边与留白并放大一档，右侧信息整体相对缩略图顶部下移 2px，且与缩略图之间仅保留 8px 间隔，操作按钮底端与缩略图底端对齐；原版 MF 卡片的星级改到日期下一行，行间距 4px。卡片视图（含桌面多列网格及每行有多张卡片的容器）保持原样；开启开关后，当视口进入窄桌面端及移动端布局（≤1024px）时，Row／列表视图才复用同一套卡片内容、条目内边距与排布，列表模块自身去掉外围留白，条目去掉卡框与卡片间距，并以作品间底部分割线分隔；宽桌面端（>1024px）仍显示原 Row 表格。不改动 `NxRow.vue`，关闭开关或越过 1024px 断点后恢复原 Row 渲染。按钮共用 `NxRecordActions.vue` 与下载链接偏好，经典设计不读取该设置。
- **标签三态**：OR（主题色，含任一）→ AND（绿，`+`，含全部）→ NOT（红，`−`，排除）；颜色与符号双重编码，灰阶下仍可辨。
- **筛选计数**：选中任意筛选条件后，列表式单选和复选选项显示「当前结果中符合该选项的条数 / 目录中符合该选项的总条数」。「全部」显示当前结果数与目录总数。版本和年份胶囊按其他条件下的匹配数计数，忽略本组已选项。普通标签显示当前匹配数，NOT 标签显示保留其他条件时由该标签排除的条数。计数为 0 的胶囊仍显示并可点击，清空筛选后各选项恢复显示总数。
- **筛选胶囊排布稳定性**：胶囊本身保持自然动态宽度（`+` / `−` 仍按需出现、不预留内部符号或数字空槽），同行胶囊间距恒为 4px；允许点击时同行右侧胶囊横向微移，但**任何胶囊都不能跨行或改变纵向位置**。为此 `.nx-chips` 内按固定行容器 `.nx-chip-row`（`flex-wrap: nowrap`、固定 `22px` 行高、`gap: 4px`）分层，行成员由 `TagUtil.js` 的 `packChipRows` 按各胶囊**最宽状态**（带 `+`、计数取该选项总条数最大位数的 `8` 串，离屏真实样式测量）预先贪心分包；行容量按最宽状态预留，因此多颗胶囊同时处于 AND/NOT 也不会撑出侧栏右边界。行重算只发生在选项文案 / 标签搜索词变化、界面语言切换、侧栏宽度变化（`ResizeObserver`）或字体加载完成时，**点击切换三态不触发测量或重排**。不要改回简单的 `flex-wrap: wrap`，也不要恢复胶囊内部固定槽或隐形格子占位（两者均因留白不美观被否）。
- **筛选胶囊面板滚动与边框**：全局设置 `filterChipCap`（localStorage 键同名，默认开启，开关位于全局设置「筛选面板」分区，控制 `.nx-content.is-chip-capped` 类）开启时，桌面固定筛选栏（`min-width: 861px` 且外层无 `.is-filter-drawer`）的各胶囊面板（标签、年份及 `as: "chips"` 分类组）设 `max-height: 300px` 与 `overflow-y: auto`，超出后可用滚轮纵向滚动（滚到顶/底后按浏览器默认滚动链传给外层筛选栏）；关闭该开关、处于抽屉模式或 ≤860px 窄屏抽屉时均不限高。分行宽度读取各面板自身 `clientWidth`（已扣除滚动条宽度）并通过 `ResizeObserver` 监听面板宽度变化。最后一个可见分区的底部分割线用 `.nx-pane-section:last-of-type { border-bottom: 0 }` 清除，避免 `<aside>` 末尾的辅助节点（如 `.nx-chip-measure`）破坏 `:last-child` 匹配。
- **发布时间筛选**：「年份」多选与「日期区间」二选一；日期区间可精确到日（含起止），并提供今年 / 去年 / 近 30 天快捷项。Softendo 只提供年份多选，选项取自记录的首发年和版本年份，排除 Kliktopia 重打包版本。命中任一已选年份即显示作品。新旧版 Softendo 从其他列切到年份时均先升序，按首发年从早到晚排列。降序按末年从新到旧排列，末年相同则首发较早的在前。
- **密度**：列表固定为紧凑、卡片固定为舒适，不再提供手动切换——密度由当前视图决定（`Theme.js` 的 `setViewDensity`）。
- **全局设置**：新版设置抽屉中的默认排序、每页条数、图集自动播放、下载选项和实验室功能都会即时写入共享状态并立即应用，无需关闭抽屉；旧版「全局设置」也提供「禁用无效链接」与「仅保留社区资源站下载链接」两项，并与新版共用持久化状态（localStorage `nextDownloadOptions`）。旧版的设置弹框仍采用确认 / 取消提交，其余旧版设置行为不变；切换界面设计仍按独立流程整页重载。
- **下载链接偏好**：三项开关（`hideInvalid` 禁用无效链接、`hideSources` 详情隐藏发布页、`fileHubOnly` 仅保留社区资源站下载链接）的状态与判定全部集中在 `src/util/GlobalSettingsUtil.js`，页面与组件不要各写一份过滤规则。`showDownloadLink()` / `filterDownloadEntries()` / `pickDownloadLink()` 用于**下载**入口（旧版各页面与 Entry 卡片的下载弹框、全屏详情、新版列表与详情），`showSourceLink()` / `pickListLink()` 用于**非下载**入口（发布页等），后者只受「禁用无效链接」控制。旧版不提供 `hideSources`。
- **分页**：结果下方显示分页；新版全局设置的每页条数为 25 / 50 / 100 / 200，旧版「全局设置」另保留「全部显示」（localStorage `pageSize` 中 `0`，列表与卡片共用同一存储键）。旧版设为「全部显示」时，新版通过 `getNextPageSize()` 回落到最大档 200 条分页、设置抽屉中也高亮 200，且不覆写存储值（切回旧版仍为全部显示）；在新版另选档位则写回共享设置并同步到旧版。筛选、搜索或排序变化回到第一页；通过分享链接或「随机游戏」打开的记录会自动翻到其所在页。当前页码写入 URL（`?page=`，第 1 页时省略），刷新或复制链接后回到同一页。
- **详情抽屉**：可逐条对比、含标题图 + showcase 轮播（单张全宽、分页在轨道下方、多图每 3 秒自动播放）、版本切换（`current` 缺失时按日期最新标注「最新」）、提取码一键复制、右上角分享按钮（复制目录内直达链接）、`?id=` 直达链接。信息区会显示作品支持的语言；多种语言使用半角逗号分隔（`, `）。全屏图集支持点击/滚轮放大、触摸捏合与平移；翻页按输入来源区分：手指滑动（不分视口宽度，平板与手机一致）以相邻图片组成滑动条、连续左右划动可连续翻页，左右箭头与键盘方向键不分视口宽度立即换图。放大图平移按显示帧更新，保留已有惯性手感。
- **合并目录切换**：实验室开关变化后不重载整个文档；新版在当前单页应用内重挂 MW 目录内容，从 MWR 页开启时以 `replace` 路由进入合并目录并保留查询参数，兼容入口直达也不再触发第二次文档加载。
- **MWR 详情抽屉的差异**：信息区用「MW 版本」标签显示完整产品名 `Mario Worker Remake v3.0` / `Mario Worker Android` / `Mario Constructor Master`，日期行标签为「发布日期」（不是「更新日期」）；「版本与下载」不重复版本号，也不显示日期，只列文件名 + 文件大小，文件名按名称去重（同一文件既有资源站链接又有网盘链接时只出现一次）；下载区先给资源站按钮（primary），再给原始 MWDB / 网盘按钮；作者一行的「浏览作者资源站目录」指向资源站上该作者的 MWR 目录；`author` 为列表时显示为多位作者，资源站目录与深链取首位作者。底部「运行环境」写明所需编辑器并提供对应下载按钮：3.0 → MWR 3.03；2.5 / 2.0 显示「（MFR v3.7 附带）/（MFR v3.1 附带）」并链到 MF Remake (PAL) 对应版本；Android / MCM 分别链接各自官方发布。YAML 的 `has_bundled_mwr` / `has_bgm` 为真时在列表和卡片显示「自带 MW」「BGM」标记；自带 MW 时运行环境不再提供编辑器下载按钮，有自定义 BGM 时显示「本作品含自定义 BGM」。独立 MWR 目录与合并目录的筛选显示「包含 BGM」，MW 独立目录保留「需替换 BGM」提示。
- **文档页**：容器不限宽（仅正文行宽控制在约 78 字符，尾注不受限），嵌入的作品条目支持**原地展开详情**，同一段里连续的卡片按可用宽度自动排成等宽的 1/2/3 列（手机竖屏单列、平板或横屏两列、宽屏三列），卡片之间、每行末尾与上下两行之间的间距一致，不按固定断点强制每行一张；旧版卡片与 MwLevelsEntry 的作品网格在手机上贴到屏幕两侧。轮播与 title 截图完整保留。轮播轨道高度固定取第一张截图的比例（切换图片不改变高度）；条目卡片的轮播最高 480px，容器宽度不足时整图按比例缩小而不裁切。文档页不显示搜索框与「目录说明」按钮。首页说明按界面语言分别提供简体 / 繁體 / English / Polski 四份 Markdown，MW 关卡、MWR 目录、MW 资源页与 Softendo 目录说明提供四份，引擎页提供 English / Polski / 繁體中文三份；MF 目录页用 glob 自动发现 `mf-games-<locale>.md`，新增文件即生效、缺文件回退简体 / 英文。「最后更新」按各自文件单独检测并由页面传给文档（旧版引擎页同样在页面内取英文文档的提交时间）。MW 资源页的 `<MwLevelsEntry :names="…">` 是文档内嵌小目录（`NxEntryMw.vue`）：标题 / 作者双搜索、名称 / 作者 / 日期排序（初始顺序跟随全局默认排序，不提供数据顺序）、列表 / 卡片切换（与目录页共享 `displayMode` 状态，同页多组件联动），点击展开详情抽屉，无筛选；旧版同一组件接受同一 `names` prop，固定按日期正序平铺 GameCard。
- **列表列**：作品（约 400px，含 variant 名）→ 作者 → 版本 → 日期 → 分类（全部标签换行显示）→ 动作（下载 / 发布页 / 源码 / Wiki / 主页，固定最右）。MWR 目录的版本列标题复用 MW 的「MW 版本」文案，值形如 `MW Remake v3.0`（数字版本加 `MW Remake v`），命名版本显示为 `MW Android` / `MCM`；筛选胶囊仍用源值 `3.0` / `Android` / `MCM`。MW 关卡目录的列表版本列、卡片与详情「信息 → MW 版本」把 MW 前缀写成全称（`records.js` 的 `mwVersionDisplay()`，仅显示层）：简体中文的 `MW 4.0` / `MW 4.4` 显示为 `Mario Worker 4.0` / `Mario Worker 4.4`（仍两个独立版本、不合并），非简体中文把 `MW 4.0` / `MW 4.4` 合并为 `MW 1.1` 并显示 `Mario Worker 1.1`；详情的运行环境处同样使用全称；筛选胶囊仍用简短源标签。版本列宽度足以容纳这些全称而不省略。MW 关卡另有列表式（非胶囊）的「类型」筛选，五项为 Level (mfl) / Level (smwl) / Scenario (mfs) / Scenario (smws) / Protected Scenario (smwp)；MW 与 MWR 的列表和卡片都在 BGM / 自带 MW 标记之后显示扩展名，MWR 的详情「信息 → 类型」显示对应全称，多类型以 ` / ` 连接。
- **创作资源**：默认每个 variant 单独成行，不提供合并选项；同名变体各自成记录，可分别打开。`image` 以 `/` 结尾时从图片索引加载该目录的图集，列表和卡片用首张作封面，详情展示全部图片。
- **强调色**：沿用旧版品牌蓝 `#008cff`；实心按钮使用同色系深一档（`#0068c4`）以保证白字达到 WCAG AA；深色主题提亮为 `#4da3ff`。
- **移动端吸顶**：顶栏与结果栏在页面滚动时保持可见，结果栏紧贴顶栏下方、互不重叠。
- **回到顶部**：右下角按钮，滚动超过 300px 后出现；抽屉或遮罩打开时隐藏，避免遮挡。
- **浏览器标题**：统一为「页面名称 | 站点名称」，站点名称按界面语言取自 `src/i18n/locales/*` 的 `app.siteName`（`src/config.js` 的 `setPageTitle`）。

日语（`ja`）与韩语（`ko`）在新版拥有独立的界面、导航及页面说明，包括创作资源页；目录数据、下载来源优先级和更新履历仍沿用英文，切换到旧版时回退英文。首页、编辑器与引擎页的「最后更新」分别跟踪对应语言的文档。日语正文中的英文名称与日文之间不强制插入空格。

## 4. 代码结构

```
src/i18n/index.js                多语言核心：locale 注册表、t()/useI18n()、字段回退、旧版语言映射、alt 链接规则
src/i18n/convert.js              简→繁转换（opencc-js 按需懒加载：更新履历 + MF / MW / Assets 指定显示字段与描述）
src/i18n/locales/*.js            各语言文案与元数据（新增语言只需加一个文件 + 登记）
src/util/next/pageLocale.js      页面可呈现的 locale、Markdown 发现与语言选择、语言菜单条目
src/util/Design.js               设计选择状态（URL → localStorage → 默认）
src/util/Theme.js                明暗主题与密度（localStorage，同步 body.dark）
src/util/ReadList.js             YAML 读取、日期归一化、名称索引
src/util/UrlParams.js            新旧版共用 page / tab 查询参数，新版顶部搜索的 q / author 参数
src/util/TagUtil.js              标签文案、配色、三态切换、筛选匹配与筛选胶囊分行（packChipRows）
src/util/Misc.js                 版本对象读取、MF 制作软件判定等纯工具
src/util/DescriptionMarkdown.js  两套详情共用的 Markdown 渲染和外链处理
src/util/GameUtil.js             游戏数据工具与发布来源匹配
src/util/useCatalog.js           目录状态：双搜索 / 筛选 / 三态标签 / 日期区间 / 排序 / 分页
src/util/usePagination.js        新旧版共用的分页状态（支持 options.pageSize 覆盖）与经典版分页入口
src/util/useMwList.js            MW 目录加载、名称索引与文档条目同名消歧
src/util/useMwList.js            MW 目录加载、名称索引与文档条目同名消歧
src/util/useMwList.js            MW 目录加载、名称索引与文档条目同名消歧
src/boot/entry.js                按设计分发到 bootLegacy / bootNext（两者动态加载）
src/boot/legacy.js               旧版启动：dark-mode.css + 滚动锁
src/boot/next.js                 新版启动：base.css、主题、文档组件、路由
src/boot/NxApp.vue               SPA 根组件：常驻外壳 + 内容区过渡
src/util/next/router.js          前端软路由（pushState / popstate / 链接拦截）
src/util/next/shellStore.js      页面 → 外壳的配置发布（标题 / 语言 / 说明 / 搜索模型）
src/util/useMwrList.js           MWR 目录数据源：合并 list-mwr-db.yaml + list-mwr-other.yaml
src/util/next/records.js         统一记录模型（与旧版页面、API 脚本规则一致）
src/util/next/useNamedRecord.js  文档页按名称解析单条记录
src/util/next/docComponents.js   Markdown 条目组件 → 新版预览组件的映射
src/util/next/docUpdated.js      运行时查询 GitHub commits API 的「最后更新」
src/util/next/releaseInfo.js     读取当前部署 manifest，提供实际数据发布时间
src/util/next/scrollLock.js      共享滚动锁（保留文档滚动容器）
src/util/backGuard.js            两套界面共用的 Android 返回键守卫（history 哨兵）
src/util/useBackGuard.js         将 Vue 浮层状态接到返回键守卫

src/assets/next/base.css         新版全部令牌与样式（含深色主题、轮播修复）
src/components/DesignSwitch.vue  切换控件（chip / menu / row 三种形态）
src/components/DesignMfTable.vue 按设计切换原版 MF 下载表格
src/components/GlobalSettings.vue 旧版全局设置（新增界面设计行）

src/components/icons/iconMap.js  全站图标名称表（Font Awesome Free，新旧版共用）
src/components/icons/Icon.vue    旧版图标渲染组件（尺寸/颜色由调用处 .icon 样式决定）
src/components/icons/fa.js       FA 配置：关闭自动 CSS 注入（避免污染旧版）

src/components/next/             外壳 NxShell、筛选 NxFilterPane、结果 NxCatalog、
                                 列表 NxRow、卡片 NxCard、详情 NxDetail、图库 NxGallery、
                                 设置 NxSettings、更新履历 ChangelogDrawer、
                                 目录说明 NxDocDrawer / NxDocPanels、文档条目 NxEntry*、
                                 原版表格 NxMfTable、占位图 NxLogoPlaceholder、
                                 图标 NxIcon（读取 iconMap.js，size 为显式像素）
src/pages/next/<page>/           9 个页面的新版实现（只渲染内容，不再包裹外壳）
```

### 新版是单页应用

9 个入口 HTML（`index`、`mf-games`、`mw-levels`、`mwr-levels`、`assets`、`engines`、`mario-worker`、`softendo`、`about`）各自挂载同一个 `NxApp`，它常驻渲染 `NxShell`（导航栏 + 顶栏 + 抽屉），只有顶栏以下的内容区随路由切换：

- **路由**：`router.js` 拦截站内指向已知入口的 `<a>`，用 `history.pushState` 更新 URL 并切换页面组件；`popstate` 处理前进/后退。外链、`target`、`download`、修饰键点击和同文档锚点一律交给浏览器。
- **页面 → 外壳**：页面不再渲染 `NxShell`，而是在 `watchEffect` 里调用 `publishShell()` 发布 `pageId / title / locale / doc / search / showAuthorSearch / showRandom`。发布时会先重置为默认值，因此文档页不会残留上一页的搜索框或「目录说明」按钮。语言切换由 `publishShellHandlers({ changeLocale })` 交回页面处理（页面调用 `applyLocale` 并重建记录）。
- **过渡**：只有内容区（`.nx-page-body`）做 160ms 交叉淡入，导航栏与顶栏全程不动；`:key="currentPageId"` 保证每个页面都是新实例。
- **滚动锁**：任何抽屉展开时阻止滚轮、触摸与键盘滚动，并补偿滚动条宽度；**不**固定 body、**不**给根元素加 `overflow: hidden`，否则 sticky 的左栏与顶栏会跳位。
- **返回键**：抽屉打开时向 history 压入一个哨兵条目，Android 返回键先被它吸收并关闭抽屉；从 UI 关闭时必须撤掉哨兵，且不能用 `history.back()` 与路由导航竞争（详见 `backGuard.js` 的 `abandonBackGuard`）。

### 关键约束

- **旧版文件只做最小改动**：全局设置新增一行、页脚/changelog 原样保留；旧版不加载路由，仍是每页真实跳转。若新版页面开放的语言多于旧版，用 `show_legacy_en: false` 约束旧版语言切换，不改变新版语言菜单。
- **两套 CSS 隔离**：`dark-mode.css` 仅在 legacy 启动路径动态加载；新版样式全部限定在 `.nx-*` 或 `[data-nx-theme]` 之下。
- **Markdown 是文案唯一来源**：`markdown/<locale>/mf-index.md` 仅把版本表换成设计感知的 `DesignMfTable`，条目组件由 `docComponents.js` 映射到新版预览。
- **字体只用 Inter**（旧版已随 `assets/fonts.css` 加载），不再引入任何新字体；小号数字用 tabular-nums 而非等宽字体。
- **图标统一走 Font Awesome**：名称在 `iconMap.js` 登记，旧版 `<Icon>`、新版 `<NxIcon>` 渲染。`fa.js` 关闭了 FA 自动 CSS，因此尺寸与 `overflow: visible` 必须由组件自身保证；不要新增单图标组件、内联 `<svg>` 或 emoji 图标。
- **hover 不加下划线**：界面内链接靠颜色与背景区分，正文链接同样默认无下划线，仅 hover 时出现。
- **记录模型**：MF 制作软件由 `Misc.js` 的 `getMfSoftware()` 统一判定，经典版、新版和静态 API 共用。调整平台、`old-versions` 或 variant 拆分规则时，核对 `records.js`、`MfGames.vue` 与 `scripts/generate-api.js` 的对应行为。
- **构建期常量**：`BUILD_TIME` / `COMMIT_HASH` 由 `vite.config.js` 注入，用于左栏页脚与源码链接。
- **「最后更新」在运行时查询**：`docUpdated.js` 向 GitHub commits API 取每个数据 / 文档文件的最后提交日期；数据文件查询独立仓库 `download-site-data` 的 `data/...`，站点文档查询原网站仓库。请求失败则隐藏该行，与旧版行为一致。

新版首页的原版 MF 版本表沿用 MW 文档条目的交互，点击整行或整张卡片打开与 Softendo 目录共用的原版 MF 详情抽屉，并预选点击的版本。两处抽屉均可切换版本，推荐度随所选版本更新。表格内的下载按钮独立操作。

新版 MF 详情的下载版本胶囊在收起和展开时都把最新版排在前面，多个最新版和其余版本各自沿用 YAML 顺序。新版详情默认显示排序后的前 10 个胶囊，最新版、当前选中版本和卡片指定版本始终可见。其余版本可展开或重新收起。

经典版 `FullscreenModal` 与新版详情共用 `src/util/DateUtil.js`，在完整的发布或更新日期旁显示「几天前」等相对时间。Softendo 的发布年份范围沿用原有格式。

旧版文档中的 `<AssetsEntry>` 多图卡片使用轮播，单图卡片直接展示图片。旧版 SMWP 卡片的下载按钮打开本体和数据包弹窗。新版 SMWP 详情在下载区显示所选版本对应的数据包。

### Softendo 文档卡片

`<SoftendoEntry>` 的 `ver` 使用 YAML 版本键锁定新版卡片下载按钮的版本，`default-ver` 优先选择指定版本。`download="installer"` 选择安装包，`download="portable"` 选择便携版。`portable-branch` 使用 `portable` 的键名，可单独指定。按钮链接到第一个匹配的文件，无匹配时隐藏。旧版全屏弹窗和新版详情面板均按原顺序保留全部版本及下载方式。新版详情每次打开时按 `ver`、`default-ver` 的优先顺序预选版本，版本键缺失或无匹配时沿用原有默认选项。

```html
<SoftendoEntry name="Mario Forever Flash" ver="2009" download="installer" />
<SoftendoEntry name="Mario Forever Flash" ver="2009" download="portable" />
<SoftendoEntry name="Mario Forever Flash" ver="2009" portable-branch="swf" />
```

MW 资源页的 `<SmwpEntry>` 复用 Assets 卡片和详情布局。默认下载取数据仓 `data/smwp-versions.yaml` 中最新的正式版本，详情保留全部已收录版本及发布日期。新版按发布日期排列版本切换胶囊，下载区版本标题旁显示 LTS 标签。图集直接使用 Markdown 传入的图片顺序。

## 5. 兼容性与直达链接

- `?id=<record id>` 为新版直达链接；`?id=<record id>::<verKey>` 会额外选中该版本。
- 旧版 `?game=` / `?asset=` slug 仍被识别，任一界面复制的链接在另一界面也能打开。
- `?author=<name>` 供文档页「查看该作者的全部作品」跳转到目录时预填作者搜索，也实时记录新版顶部的作者搜索。
- `?q=<text>` 实时记录新版顶部的标题搜索，也对应旧版目录的 Filter 搜索框（旧版读取时优先 `q`，没有时回退到 `author`；在旧版编辑后写入 `q` 并移除 `author`），刷新或复制地址栏即可还原搜索（与 `?author=` 同样在清空搜索时移除参数）。
- `?page=<n>` 记录目录当前页码，新旧版共用同一参数（`src/util/UrlParams.js`）；第 1 页不写参数，进入目录的其他入口或筛选变化会回到内置的第一页并移除该参数。
- 详情抽屉的分享按钮复制 `?design=next&id=...`：收件人即使原本停留在旧版，也会打开新版目录并展开该记录；`design=next` 是隐式参数，应用后会从收件人的地址栏移除，`id` 保留。
- 下载链接规则、直链开关、文件大小查询全部沿用 `src/util/*`，两套界面共用，未做分叉。
- 分页在两个设计中共用 localStorage `pageSize`，但「全部显示」（`0`）仅旧版可选；旧版设为全部显示时新版按最大档 200 条分页，其余档位行为一致。

## 6. 设计原则

- 强调色只有一个：品牌蓝 `#008cff`（实心按钮 `#0068c4`，深色主题 `#4da3ff`），用于主操作、当前导航与选中行；彩色只承载数据含义。
- 一个字族（Inter）承担全部层次；标题用紧凑字距，数据列用等宽数字。
- 动效克制：只有抽屉、弹层与页面内容区有过渡，导航栏与顶栏从不参与动画，并尊重 `prefers-reduced-motion`。
- 对比度：正文、次要文字、按钮在明暗两套主题下均达到 WCAG AA（≥4.5:1）。

## 7. 交接要点

- **默认是新版**：`DEFAULT_DESIGN` 固定为 `next`；验收新版直接打开默认地址，验收旧版用 `?design=legacy` 或界面内开关。
- **任何共享改动都要双向验证**：数据加载、下载链接、直链开关、语言、排序、分页等都在 `src/util/*`，改动后必须同时检查 `?design=legacy` 与 `?design=next`。
- **新增页面**：`vite.config.js` 的 `input` → `src/util/next/router.js` 的 `ROUTES` → `src/config.js` 的 `navTop` → `src/pages/next/<page>/` 与 `src/pages/<page>/main.js`；新版页面只渲染内容并 `publishShell`。
- **URL 与 history**：写 URL 一律 `replaceState` 且保留其他参数；抽屉的哨兵条目与路由导航必须按 `backGuard.js` 的约定配合，不要额外 `history.back()`。
- **已知取舍**：密度不可手动切换；年份与日期区间互斥；Softendo 的搜索只按标题，时间筛选以年为单位；创作资源 variant 不合并；关于页仅新版。
- **文档同步**：修改布局、交互或新增共享文件后，更新本文件与 `AGENTS.md` 第 6 节；发布新版本时按 `AGENTS.md` 的约定追加 `src/data/changelog.js`。

## 8. 自查清单

MWR v2.1 的「运行环境」下载按钮沿用 v2.0 的附带文案格式，两者均链接到 MF Remake (PAL) v3.1。

1. `bun run lint`；`bun run build` 后 `bun run preview` 逐页检查 `?design=next` 与 `?design=legacy`
2. 切换 `zh-Hans` / `zh-Hant` / `en` / `pl` 后列表、抽屉、文档条目与筛选药丸跟随变化；`?lang=zh-Hant` 下界面与导航/页面标题为繁体、作品数据仍为简体，进入旧版落到简体中文；`?lang=pl` 下 UI 为波兰语、数据与链接规则同英文，进入旧版落到英文
3. 360 / 768 / 1440 / 1920px 无横向滚动
4. 深色模式下标签、下拉、抽屉、文档表格与分页按钮对比度
5. 年份 / 日期区间二选一的行为与快捷项
6. 新版：点击导航栏切换页面不刷新文档，URL 与前进/后退同步；内容区有过渡而导航栏、顶栏不动
7. 新版：进入文档页后搜索框与「目录说明」按钮消失，返回目录页后恢复
8. 移动端：手机上左侧导航与右侧筛选均展开为全屏面板（≤860px 非手机的筛选仍为右侧抽屉），展开时页面锁定滚动、遮罩拦截点击，关闭时不会发生滚动位置跳变（导航与筛选面板不改写隐藏页面位置）；左导航可从非边缘主内容区右滑打开、在导航栏或遮罩上左滑关闭；链接、按钮和标题栏搜索框支持以明显横拖开抽屉且不触发其点击，其它输入框、图库、横向滚动与浏览器左边缘历史手势不被抢占；手势首次超过阈值后锁定主导轴，斜向与往复划不会串轴，横向滑动期间面板与页面都不会跟着竖向滚动；左导航内滚动不可传递到底层目录，长按/切应用中断后后续拖动仍能正常工作；筛选抽屉本身及外侧遮罩均支持右滑关闭，判定与左侧导航一致（快速轻扫 24px 以上或超过宽度四分之一），不足时回弹；Android 返回键先关闭抽屉
9. 目录页「最后更新」在结果栏中可见：512px 以上结果栏按桌面端顺序排布（计数 → 排序 → 最后更新 → 筛选胶囊 → 视图按钮，仅在放不下时换行）；512px 以内与筛选 / 随机 / 视图按钮同一行并左对齐，筛选胶囊独占一行、位于排序之后、最后更新之前；结果栏横跨筛选栏上方
10. Softendo 的「系列」列可排序；卡片视图显示 variant / 版本 / SMWP 版本
11. 分页：新版 25 / 50 / 100 / 200 逐项切换，列表与卡片一致；旧版保留「全部显示」，旧版设为全部显示后新版按 200 条分页且设置高亮 200（存储值仍为 `0`）；筛选变化回到第一页；URL 出现 `?page=`，刷新后仍停在该页
12. 分享 / 直达链接：从详情抽屉复制链接，新标签页打开后展开同一条记录；版本行复制的链接选中对应版本
13. 回到顶部：滚动后出现，抽屉或遮罩打开时隐藏
14. 浏览器标题为「页面名称 | 站点名称」，中英文后缀正确
15. MWR 目录：版本胶囊为 `v3.0` / `v2.5` / `v2.0` / `MCM` / `Android`（命名版本无 `v`），列表版本列为「MW 版本」且值形如 `MW Remake v3.0`；详情「信息」用「MW 版本」+ 完整产品名 `Mario Worker Remake v3.0` / `Mario Worker Android` / `Mario Constructor Master`，日期行为「发布日期」；「版本与下载」无日期、文件名不重复；资源站按钮与原始网盘按钮并存；「运行环境」对 2.5 / 2.0 显示「MFR vX.Y 附带」并链到 MF Remake 对应版本，Android / MCM 链到各自官方发布；「自带 MW」「包含 BGM」筛选及标记在独立与合并目录行为一致，自带 MW 时隐藏编辑器下载按钮；MW 独立目录和详情的替换提示保持不变
16. 新版灯箱：桌面端用箭头 / 方向键切图时立即换图；手机适配尺寸可连续左右滑动、动画后正确同步主图和轮播；放大后拖动平移应跟手且惯性与现有手感一致；在放大/缩小动画中切图、连续滑动、旋转或关闭时不残留旧图变换、不跳位、不误触发后续翻页

## 9. 版本与提交

- 站点代码与文档改动提交到 `next` 分支（`main` 为线上稳定分支）；数据更新在独立的 `download-site-data` 仓库进行。
- 站点改动需要追加 `src/data/changelog.js`（只追加、不复写既有条目），并在提交前运行 `bun run lint`。
- 版本号与 tag 由 `bun pm version` 完成，不要手动改 `package.json`。
