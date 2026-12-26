// 站点更新履历（中英双语）
// - version：站点版本号（对应 git tag，去掉 v 前缀）；date 为该 tag 所在提交的日期
// - features / improvements / fixes / misc：新功能 / 优化 / 修复 / 其他，按版本从新到旧排列
// - features_en / improvements_en / fixes_en / misc_en：对应英文条目；缺失时前端回退显示中文
// - 条目仅收录站点本身的改动，不收录数据（data / list / yaml）更新记录
export const changelog = [
  {
    version: "3.0.0",
    date: "2026-12-26",
    features: [
      "Mario Forever 社区下载门户 3.0 正式版发布"
    ],
    features_en: [
      "Mario Forever Download Portal version 3.0 officially released"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "3.0.0-rc.12",
    date: "2026-12-25",
    features: [
      "MF 作品目录新增语言筛选与详情语言信息：新版支持「或 / 与 / 非」三态胶囊，经典版支持单选下拉；静态 API 与 API v2 同步返回 `language` 并支持语言筛选"
    ],
    features_en: [
      "MF fangames now support language filters and language information in details. The redesigned catalog offers OR / AND / NOT language pills, while the classic catalog uses a single-select dropdown. The static API and API v2 expose `language` and support language filtering"
    ],
    improvements: [
      "新版全局设置的「实验室功能」新增「优化单列与窄屏列表排布」：开启后，卡片视图每行只有一张卡片时改为图片在左、信息在右，并在信息下方显示与列表模式相同的操作按钮；图片采用圆角描边样式并适当放大。窄桌面端与移动端（≤1024px）的列表视图复用相同内容与条目内边距，但移除列表模块外围留白、卡片外框和卡片间距，以作品间分割线分隔。宽桌面端多列卡片与列表保持不变",
      "新版桌面固定筛选栏略微加宽，筛选项显示更舒展；胶囊筛选组增加最大高度，超出部分可用滚轮上下滚动",
      "新版详情抽屉点击「查看该作者的全部作品」时，自动清除先前已选的关键词、分类与标签等筛选条件，只按该作者筛选全部作品",
      "新版窄桌面端（861–1024px）的目录页顶栏在所有语言下改用简短标题，避免与搜索框互相挤压"
    ],
    improvements_en: [
      "The redesigned global settings add Optimize single-column and narrow-screen list layouts under Labs: when a card grid has one card per row, card view places the image on the left and details on the right, with action buttons below the details. Images use the rounded, bordered treatment of thumbnails at a larger size. On narrow desktops and mobile screens (1024px wide or narrower), list view reuses the same content and item padding, but removes the list module's outer spacing, card borders, and spacing between cards, separating items with dividers. Wide-desktop multi-column cards and the wide-desktop list remain unchanged",
      "The redesigned desktop fixed filter sidebar is slightly wider for more breathing room, and its filter pill groups now have a maximum height and can be scrolled with the mouse wheel",
      "Clicking View all their works in the redesigned detail drawer now clears previously selected search keywords, facets and tag filters before searching the author, so all of their works are listed",
      "Catalog pages on narrow desktops (861–1024px) now use short topbar titles in all languages so the title and search boxes have enough room"
    ],
    fixes: [
      "新版筛选胶囊切换「或 / 与 / 非」状态时不再上下跳动或挤到其他行，连续点击更顺手",
      "修复新版深色模式下 Mario Forever、Mario Worker 导航文档的 tab 栏底色不透明的问题",
      "修复新版深色模式下 Softendo 详情抽屉部分下载按钮显示为实心强调色的问题，并优化 Softendo 与原版 Mario Forever 各类下载按钮在深色模式下的配色和对比度"
    ],
    fixes_en: [
      "Filter pills in the redesigned interface no longer jump vertically or wrap onto other rows when cycling through OR / AND / NOT, making repeated clicks easier",
      "Fixed the non-transparent tab strip background in dark mode on the redesigned Mario Forever and Mario Worker resource pages",
      "Fixed some Softendo detail download buttons turning solid accent blue in dark mode, and improved the colors and contrast of Softendo and original Mario Forever download buttons in dark mode"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "3.0.0-rc.11",
    date: "2026-12-21",
    features: [
      "新版界面新增日语和韩语，翻译导航、筛选、设置、标签说明与各页面说明；作品数据和下载来源沿用英文版规则",
      "目录数据与网站代码正式拆分：作品列表、图片和描述迁移到独立的公开数据仓库维护，数据更新不再需要网站代码提交；构建时会按固定数据版本生成图片索引和静态 API，并以完整版本包原子发布，失败时保留上一版本并可回滚"
    ],
    features_en: [
      "The redesigned interface now supports Japanese and Korean, including navigation, filters, settings, tag guides and page write-ups; catalog data and download-source preferences follow the English rules",
      "Catalog data is now fully separated from the website codebase: game lists, images and descriptions live in a dedicated public data repository, so data updates no longer require website code commits. Builds generate the image index and static API from a pinned data revision and publish complete immutable releases with safe rollback"
    ],
    improvements: [
      "新版全局设置新增「筛选栏」选项：开启后，桌面端的筛选栏会移入右侧抽屉，点击结果栏的筛选按钮即可展开，让列表和卡片占满整行宽度",
      "新版 MF、MW 与 MWR 目录的「发布来源」筛选，以及 MF 作品目录的引擎筛选、MW 关卡目录（含合并目录）的 MW 版本与作品类型筛选支持在「或」「与」「非」状态间切换；新版创作资源目录的「类型」和 Softendo 目录的「系列」筛选改为胶囊样式",
      "深色模式下 MW 与 BGM 运行标签改用更柔和的深色配色",
      "旧版目录的搜索框会把关键词实时同步到地址栏（`?q=`），刷新页面或分享链接即可还原搜索；旧版与新版搜索参数互通，打开带 `?q=` 或 `?author=` 的链接会预填搜索框（优先 `q`，其次 `author`），在旧版修改搜索后写入 `q` 并移除 `author`",
      "新版侧边栏新增「数据更新于」提示，显示当前实际部署的数据时间；旧版页面的数据最后更新日期和目录问题入口也改为使用独立数据仓库",
      "新版与经典版的标签名称和说明进一步统一，同一标签在两个界面中保持一致",
      "目录分页、文档内嵌作品列表以及详情、设置和更新履历面板的操作更加一致；目录数据临时加载失败后也可以重新尝试加载"
    ],
    improvements_en: [
      "Global settings in the redesigned interface adds a Filter pane option: on desktop the filters can move into a right-hand drawer opened from the results bar, giving lists and cards the full width",
      "The release source filter in the redesigned MF, MW and MWR catalogs, along with the engine filter in the MF catalog and the MW version and Type filters in the MW levels catalog (including the merged catalog), can now cycle through OR, AND and NOT states; the Type filter in the redesigned Assets catalog and the Series filter in the Softendo catalog now use compact pills",
      "MW and BGM runtime tag pills now use softer colors in dark mode",
      "The legacy catalogs' search box now mirrors its keyword in the address bar (`?q=`) as you type, so reloading or sharing the link restores the search. Legacy and redesigned search parameters are interchangeable: opening a link with `?q=` or `?author=` prefills the search box (preferring `q`, falling back to `author`), and editing it writes `q` and removes `author`",
      "The redesigned navigation rail now shows when the currently deployed data was published. Legacy catalog update dates and catalog issue links also point to the dedicated data repository",
      "Tag names and explanations now match more consistently between the classic and redesigned interfaces",
      "Pagination, embedded game lists in documentation, and detail, settings, and changelog panels now behave more consistently; catalog data that fails to load temporarily can also be loaded again"
    ],
    fixes: [],
    fixes_en: [],
    misc: [
      "说明页补充并修正 Mario Worker 关卡格式索引，简体中文 MW 关卡说明新增完整索引",
      "作品目录的字段说明、贡献指南与校验迁移至数据仓库的中英文 README；新增翻译问题反馈模板"
    ],
    misc_en: [
      "The documentation adds and corrects the Mario Worker level format index; the Simplified Chinese MW levels page gains the full index",
      "Catalog field references, contribution guidance and validation move to the data repository's English and Chinese READMEs, and a translation issue form is added"
    ]
  },
  {
    version: "3.0.0-rc.10",
    date: "2026-12-19",
    features: [
      "旧版全局设置新增「禁用无效链接」与「仅保留社区资源站下载链接」两项选择，并与新版共用设置。旧版列表、详情、页面与 Entry 卡片的下载弹框都会按这两项隐藏对应链接",
      "新版全局设置新增「省流量模式」。开启后列表不显示缩略图，卡片、详情截图、图集与文档条目卡片默认显示占位符，点击图片位后才加载图片；开启将在下次加载页面时生效，关闭立即生效",
      "新版筛选侧栏和旧版标签筛选弹窗支持搜索标签，可按中文或英文标签名快速筛选",
      "新版目录的标题搜索和作者搜索会同步到地址栏（`?q=` / `?author=`），刷新页面或把链接发给他人即可还原同一搜索结果；`design` 与 `lang` 改为隐式参数，进入页面时应用后立即从地址栏移除，其余查询参数保持不变",
      "MF 作品目录新增 Flash 平台，支持在版本中手动指定已知平台（Windows、Linux、macOS、Android、iOS、J2ME、Flash），手动指定的平台会覆盖自动检测；静态 API 与 API v2 同步提供该字段并支持按平台筛选",
      "新版界面统一改用自定义样式的悬浮提示，并新增标签说明：新版筛选栏与旧版标签筛选窗口均可查看标签说明，悬停标签会显示带标签配色的说明气泡；同时新增 Story、Arcade、Find the Differences 标签",
      "新版 MF 目录新增橙色「更新」标识：多版本作品的最新版本在 30 天内更新时显示，可与「新作」并存",
      "API v2 新增动态时间筛选 `recent` 与 `new`，可指定最近 1–30 天（`true` 等同 30 天，`false`/`0` 反向排除最近 30 天）；MF 的 `new` 按最早版本发布日期判断，MW、MWR 等目录的 `new` 等同于 `recent`。MF 的自动标签 `Inactive` 也会在 API v2 的筛选、统计与返回结果中动态包含；自动 `Demo` 标签已写入静态 API 的 MF 记录 `tags`，已有同名标签时不重复添加"
    ],
    features_en: [
      "Legacy global settings now offer Hide invalid links and Keep only Community File Hub downloads, sharing their saved values with the redesigned interface. Lists, details and the download dialogs of legacy pages and entry cards all follow both options",
      "The redesigned global settings adds a Data saver mode. When on, lists hide thumbnails, while cards, detail screenshots, galleries and documentation entry cards show placeholders until you click an image slot to load it; turning it on takes effect the next time the page loads, and turning it off takes effect immediately",
      "Tag filters now include a search box to quickly find tags by their names",
      "Title and author searches in the redesigned catalogs stay in the address bar (`?q=` / `?author=`), so a reload or a shared link restores the same results. `design` and `lang` are now implicit parameters: they are applied when a page opens and removed from the address bar right away, leaving other query parameters untouched",
      "MF catalog adds a Flash platform, and can set a known platform manually per version (Windows, Linux, macOS, Android, iOS, J2ME, Flash), overriding automatic detection; the static API and API v2 expose the field and support filtering by platform",
      "The redesigned interface now uses custom-styled tooltips and adds tag descriptions: tag descriptions are available in both the redesigned filter pane and the legacy tag filter window, and hovering over a tag shows an explanation tooltip colored for that tag; Story, Arcade and Find the Differences tags have also been added",
      "The redesigned MF catalog adds an orange Updated badge for multi-version games whose latest version was updated within 30 days",
      "API v2 adds dynamic date filters `recent` and `new`, accepting the last 1–30 days (`true` equals 30 days; `false`/`0` exclude the last 30 days). For MF, `new` checks the earliest version's release date; in MW, MWR and other catalogs `new` is an alias of `recent`. API v2 also dynamically includes the MF Inactive tag in filters, facets and returned results, while the automatic Demo tag is now written into MF records' `tags` in the static API without duplicating an existing same-named tag"
    ],
    improvements: [
      "新版标签筛选在「或」状态下保持其他标签的原数字，仅在存在「与」状态标签时改为统计同时符合的标签数量",
      "新版 MF 作品目录的引擎筛选改为可搜索的标签列表",
      "新版列表的发布页按钮提示会标明对应来源网站（如百度贴吧、YouTube）"
    ],
    improvements_en: [
      "In the redesigned tag filter, tags in the OR state no longer narrow the counts of other tags; only when a tag is in the AND state do other tags show counts that match all AND tags together",
      "The MF catalog engine filter in the redesigned interface is now a searchable chip list",
      "The source link button tooltip in the redesigned list now names the source site (such as Baidu Tieba or YouTube)"
    ],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "3.0.0-rc.9",
    date: "2026-12-17",
    features: [
      "新版 MF、MW、MWR 和创作资源目录会在列表、卡片和详情标题旁标出发布不到 30 天的条目。MF 按最早收录版本的发布日期计算，创作资源按各变体的发布日期计算",
      "创作资源新增「编辑器」分类。资源卡片和详情支持多图浏览，新版目录也可以筛选单图或多图项目",
      "Mario Worker 资源页用编辑器卡片集中展示截图和下载。SMWP 卡片默认下载最新正式版，详情可按发布日期浏览全部已收录版本，新版会标出长期支持版本",
      "新版首页的原版 Mario Forever 下载区可直接打开与 Softendo 目录共用的详情面板。点击版本行或卡片会预选对应版本，切换版本时也会更新推荐度",
      "MF 作品目录可按引擎筛选，详情会显示所选版本使用的制作模板，支持多个引擎，未指定时显示「其他」。静态 API 提供作品和版本的引擎字段，API v2 支持按引擎查询和统计",
      "新版全局设置新增「合并 Mario Worker 关卡目录」实验功能。开启后可在同一个目录搜索和筛选 MW 1.1、SMWP 与 MWR 作品，原 MWR 目录链接会跳转至合并目录",
      "API v2 的结果会附带资源站文件大小：搜索结果、单条记录和随机抽取中的每个资源站下载链接都带 size（字节，取不到时为 null），也可用 /api/v2/filesize 按路径单独查询，传 filesize=0 可跳过。搜索与随机结果默认返回 10 条"
    ],
    features_en: [
      "The redesigned MF, MW, MWR and Assets catalogs show a New badge next to titles in lists, cards and details for releases less than 30 days old. MF uses the earliest recorded release date, and Assets uses each variant’s release date",
      "Assets Catalog adds an Editors category. Asset cards and details support galleries, and the redesigned catalog can filter entries with one image or multiple images",
      "The Mario Worker page brings screenshots and downloads together in editor cards. The SMWP card downloads the latest stable release by default, and its details list all recorded releases by date. The redesigned details mark long-term support releases",
      "The original Mario Forever downloads on the redesigned homepage open the same detail panel as the Softendo catalog. Selecting a row or card preselects that release, and its recommendation rating updates when you switch versions",
      "MF catalog can filter by engine. Details show the game templates used by the selected version, including multiple engines where listed, or Other when unspecified. The static API provides engine values for games and versions, and API v2 supports engine filters and counts",
      "Global settings in the redesigned interface adds an optional Merged Mario Worker Levels Catalog under Labs. It brings MW 1.1, SMWP and MWR levels into one searchable, filterable catalog and redirects existing MWR catalog links there",
      "API v2 results include File Hub file sizes: every File Hub download link in search results, single records and random picks carries size (bytes, null when unavailable), and /api/v2/filesize looks up one path directly. Pass filesize=0 to skip sizes. Search and random results now return 10 items by default"
    ],
    improvements: [
      "两套界面的 Softendo 目录统一原版 Mario Forever 的版本下载，并在简体中文界面显示已有的中文游戏名",
      "创作资源可按界面语言优先打开对应的发布页，只有一个可用发布链接时各语言均可使用",
      "新版详情的下载区会折叠第 10 个之后的版本，并始终保留最新版、当前选中版本和卡片指定的版本。其余版本可一键展开，MF 作品的最新版始终排在最前面",
      "经典版全屏详情在发布和更新日期旁显示相对时间，例如「10 天前」。新版 MF 作品的所有版本同日发布时，信息区只显示「发布日期」",
      "新版选中筛选条件后，单选框和复选框会同时显示当前结果中的匹配数和该选项的总数，方便查看还剩多少作品",
      "download.marioforever.net 的文件大小改由站点同源后端向本机资源站查询，不再由浏览器跨域请求资源站，后端不可用时回退到资源站直连；关于页的 API 说明补充了文件大小字段与查询接口",
      "详情弹窗中的多个文件大小改为各自获取完成后立即显示，不再等待所有链接全部返回",
      "新版全局设置新增「下载选项」，可隐藏列表和详情中的无效链接、隐藏详情中的来源链接，或将详情的下载链接限制为资源站链接。资源站直链和文件大小开关也集中在此，悬停开关可查看说明。关闭文件大小后会停止请求大小并隐藏「获取中……」提示",
      "新版全局设置的选项现在即时生效，无需关闭设置抽屉；开启或关闭「合并 Mario Worker 关卡目录」时也不再重载整个页面，MW 目录会在原页面内切换，MWR 链接会直接进入合并目录并保留查询参数"
    ],
    improvements_en: [
      "Both Softendo designs use the same original Mario Forever downloads, and display Chinese game titles where available in the Simplified Chinese interface",
      "Assets prefers release pages that match the interface language. When only one release link is available, every language can use it",
      "Redesigned download panels collapse versions after the first ten while keeping the latest, selected and card-specified versions visible. The remaining versions can be expanded with one click, and MF details always list current versions first",
      "Classic full-screen details show relative time next to release and update dates, such as “10 days ago”. Redesigned MF details show a single Released date when all versions share the same date",
      "When filters are active in the redesigned catalogs, radio buttons and checkboxes show how many current results match each option and how many match across the whole catalog",
      "On download.marioforever.net, file sizes are now looked up by the site's same-origin backend instead of cross-origin requests from the browser to the File Hub, falling back to direct File Hub requests when the backend is unavailable. The About page API reference now covers the file size field and lookup endpoint",
      "File sizes in detail panels now appear as each file resolves instead of waiting for every link to finish",
      "Global settings in the redesigned interface adds Download options. You can hide invalid links in lists and details, hide source links in details, or limit downloads in details to File Hub links. The File Hub direct-link and file size switches are in the same section, with explanations on hover. Turning off file sizes stops size requests and hides loading hints",
      "Preferences in the redesigned global settings now take effect immediately without closing the drawer. Enabling or disabling the Merged Mario Worker Levels Catalog also no longer reloads the document: the MW catalog updates in place, and MWR links open the merged catalog while preserving the query string"
    ],
    fixes: [
      "MW 作品的 SMWP 下载会选用指定版本的最新修复包。作品明确要求某个测试版时，下载会保留该版本",
      "从新版目录说明点击站内页面链接后，说明抽屉会自动收起",
      "修复经典版卡片和独立图集加载后偏移半张图的问题，当前图片从首屏起就居中显示",
      "新版设计的版本与数据包文件列表在大小尚未返回时也会显示「获取中……」，与 Softendo 下载按钮保持一致",
      "修复个别 Android 浏览器上新版作品目录的详情面板按返回键会连同上级页面一起退回的问题：目录不再在返回键事件处理期间改写地址栏，返回键只收起抽屉"
    ],
    fixes_en: [
      "SMWP downloads for Mario Worker levels now use the latest fix for the specified release. Levels that explicitly require a particular beta still link to that exact build",
      "The redesigned catalog notes drawer closes automatically when you follow an internal page link",
      "Fixed a half-slide offset when legacy card and standalone galleries load. The active image is centered from the first render",
      "File lists in the redesigned details now show a fetching hint while sizes load, matching the Softendo download buttons",
      "Fixed the redesigned catalog's detail drawer leaving for the previous page along with closing on the back button in some Android browsers: the catalog no longer rewrites the address bar while the back press is being handled, so the back button only dismisses the drawer"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "3.0.0-rc.8",
    date: "2026-12-14",
    features: [
      "新版原版 Mario Forever 下载区可在列表和卡片之间切换，两种视图均显示各版本的标题画面截图，并支持按版本号、发布日期或推荐度排序",
      "新版 Softendo 目录支持多选年份筛选，旧版 Softendo 和创作资源目录新增年份下拉；Softendo 按有记录的首发年份和版本年份筛选",
      "新版 Softendo 详情面板的下载按钮会在括号内显示文件大小",
      "说明页中的 Softendo 游戏卡片可以直接提供指定版本的安装包或便携版下载，打开新版详情时会预选卡片指定的版本",
      "新增 API v2，第三方工具和 Discord 机器人可跨目录搜索、筛选、随机抽取作品、查询详情和统计数据，按页获取摘要或指定字段。原有静态 API 地址不变，两版 API 的资源站、图片和简介文件链接均可直接使用，无需拼接域名或再次编码"
    ],
    features_en: [
      "The original Mario Forever downloads in the new design offer list and card views. Both show title-screen screenshots and let you sort by version number, release date or recommendation rating",
      "The redesigned Softendo catalog adds a year filter with multiple selections. The legacy Softendo and Creative Assets catalogs gain a year dropdown. Softendo matches recorded first-release and version years",
      "Download buttons in the redesigned Softendo details show the file size in parentheses",
      "Softendo game cards in write-ups can link directly to an installer or portable download for a specific version, and opening the redesigned details preselects the version specified by the card",
      "API v2 lets third-party tools and Discord bots search and filter across catalogs, pick random games, look up details and statistics, and fetch pages of summaries or selected fields. Static API endpoints remain unchanged. Both APIs now return ready-to-use File Hub, image and description file URLs, with no need to add a domain or encode them again"
    ],
    improvements: [
      "新版手机界面的导航与筛选面板改为全屏，导航菜单显示完整页面名称：侧滑收起面板更顺手，竖向滚动时也更少误触",
      "新旧版 Softendo 目录统一年份排序：升序按首发年从早到晚排列，降序按末年从新到旧排列，末年相同则首发较早的在前"
    ],
    improvements_en: [
      "On phones, the redesigned navigation and filter panels now fill the screen, and the navigation shows full page names; the panels are easier to swipe closed, with fewer accidental swipes while scrolling vertically",
      "Both Softendo designs now sort years the same way: Ascending starts with the earliest first release. Descending starts with the most recent version year, with earlier first releases first when that year is shared"
    ],
    fixes: [
      "旧版目录打开时会显示默认排序的箭头，连续点击默认排序列时每次都会切换方向",
      "新版再次点击侧栏中的当前目录，会清除搜索和筛选并回到第一页",
      "新版图片灯箱翻页后，详情里的图集会同步到同一张图片",
      "新旧版作品简介中的外部链接会在新标签页打开"
    ],
    fixes_en: [
      "Legacy catalogs show the default sort arrow as soon as they open. Each click on the default sort column reverses the order",
      "Selecting the current catalog again in the redesigned sidebar clears search and filters and returns to the first page",
      "The gallery in the redesigned details stays on the same image as you page through the lightbox",
      "External links in game descriptions open in a new tab in both designs"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "3.0.0-rc.7",
    date: "2026-12-09",
    features: [
      "作品目录的搜索会高亮命中的关键词：作品名与作者名中匹配的部分直接标出，靠错字容错匹配到的字符用另一种样式区分",
      "新增简体中文 Mario Worker 资源导航：收录 Mario Worker 编辑器介绍、MW 4.4 与 Super Mario Worker Project 优秀作品列表和实用工具；新版设计的作品列表支持按标题 / 作者搜索、按名称 / 作者 / 日期排序、切换列表与卡片视图，点击作品即可查看详情，旧版按日期顺序平铺作品卡片",
      "Mario Worker 关卡目录新增对 Mario Worker 杯关卡的支持"
    ],
    features_en: [
      "Search results now highlight the matched keywords: the matching part of a game's name or author is marked, characters reached only through typo tolerance use a different style",
      "The Mario Worker page gains a Simplified Chinese write-up: introductions to each Mario Worker editors, recommended MW 1.1 and Super Mario Worker Project levels, and tools. In the redesigned UI the game list is a small catalog — title/author search, sorting by name, author or date, list and card views, and a detail drawer per game — while the legacy page lays the levels out as cards in date order",
      "The MW 1.1 and SMWP level catalog now includes Mario Worker Cup contest levels"
    ],
    fixes: [
      "文档页里并排的作品卡片不再从第四张起错位：旧版与新版都会按可用宽度自动排成等宽的列，无论一组有多少张，卡片之间、每行末尾以及上下两行之间的间距都保持一致；手机上 Mario Worker 作品列表也与其他卡片一样铺到屏幕两侧，宽度足够时卡片自动并排，不再强制每行只放一张"
    ],
    fixes_en: [
      "Entry cards in the write-ups no longer fall out of line past the third card: both designs tile any number of MF, Assets and Softendo cards into equal-width columns based on the available width, with consistent gaps between cards, at the end of each row and between rows. On phones the Mario Worker level list reaches the screen edges like the other cards, and cards share a row whenever there is room instead of being forced one per line"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "3.0.0-rc.6",
    date: "2026-12-07",
    features: [
      "新版详情抽屉会展示作品 logo：作品图片目录中有 logo 时，它作为标志单独居中显示在简介上方",
      "「发布来源」贯穿目录与详情：新版 MF、MW、MWR 作品目录可按发布页所在站点筛选，只列出目录中实际用到的站点，并单列「无发布页」；详情抽屉会列出该作品发布页所属的站点，多版本作品汇总全部来源并去重，单独列出某个版本时只显示它的来源，站点无法识别时直接显示域名",
      "新版 MW 关卡目录新增关卡类型（mfl / smwl / mfs / smws / smwp），可筛选，并在列表「类型」列、卡片与详情中显示",
      "全局设置新增「图集自动播放」：可选关闭、3 秒、5 秒或 8 秒，统一决定图片轮播的切换间隔",
      "图片灯箱可完整浏览图集：左右箭头与键盘方向键翻页，并与抽屉内的轮播保持同步；鼠标滚轮和点击都能以指针位置为中心放大，放大后可拖动查看局部，手机支持双指缩放与双击放大/还原，整图状态下还可单指上下滑动把图片推走以关闭灯箱；平移到边缘时图片边框留在屏幕内（最多 64px 内距），整张图放得下时自动居中并锁定，缩小与归位均平滑过渡，灯箱打开期间轮播暂停",
      "新版 MF 作品、MW 关卡与 MWR 作品目录的图片筛选改为单选组：除全部作品外，还可只看有图片、只有一张图片、有多张图片或没有图片的作品，每项标出对应的作品数，数量为 0 或等于全部作品的选项不再显示，整组没有可选项时也一并隐藏；logo 作为作品标志不计入图片数，旧版 MF 作品页仍用「仅显示有多张图片的作品」勾选项",
      "新版与旧版目录的分页条都支持手动跳转页码",
      "新版 MF 作品目录的「最新版本」列会列出作品所有最新版本，按日期从新到旧每行一个；超过三个时只列前三个，并提示还有多少个版本，完整列表见该提示的悬停说明",
      "新版 MF 作品目录新增「版本数」排序，位于作者与日期之间；版本数相同的作品按当前默认排序排列",
      "旧版作品详情的图片预览支持键盘左右方向键切换，并首尾循环（最后一张继续往后回到第一张）",
      "手机上的抽屉手势更顺手：左导航可从页面右滑打开、在导航栏或遮罩上左滑收起；筛选抽屉可从抽屉内或外部右滑收起，滑动不足时回弹；搜索输入、图库与横向可滚动区域不会被误当作打开手势",
      "新版 Softendo 目录的「类型」列与卡片会标出作品的制作软件",
      "新版 Softendo 目录新增「版本数」排序，与 MF 作品目录的规则一致，版本数相同的作品一律按标题字母顺序排列"
    ],
    features_en: [
      "The detail drawer now shows a game's logo: when its image folder ships one, the logo is displayed centred above the description as artwork of its own",
      "Release source now runs through both the catalogs and the drawer: the redesigned MF, MW and MWR catalogs can be narrowed by the site hosting each release link, listing only the sites actually in use with a separate No source bucket, while the drawer names the sites a game was released on — every version's source for a multi-version game (de-duplicated), only that build's source when versions are listed separately, and the bare domain when a site is unknown",
      "The redesigned MW catalog gains a level type (mfl / smwl / mfs / smws / smwp) with a filter, shown in the Type column, on cards and in the drawer",
      "The global settings gain a Gallery autoplay interval — Off, 3 s, 5 s or 8 s — applied to every carousel",
      "The image lightbox browses the whole set: arrows and the left/right arrow keys page through it and stay in step with the carousel above. The mouse wheel and a click both zoom around the pointer, the enlarged shot drags to reveal the rest, phones pinch or double-tap, and a whole picture can be pushed away with one finger to close the lightbox. Panning keeps the picture's edge on screen (up to a 64 px inset), a shot that fits is centred and held, shrinking and settling glide instead of jumping, and the carousel pauses while the lightbox is open",
      "The redesigned MF, MW and MWR catalogs turn their image switches into a single-choice group: all entries, entries with images, exactly one image, several images or no images, each showing how many games it keeps, while an answer that keeps nothing or everything is hidden and the whole group disappears when no answer is left. The logo is a game's mark and is not counted as a picture; the legacy MF page keeps its \"entries with multiple images\" checkbox",
      "Pagination in both designs can jump to a page by number",
      "The Latest column of the redesigned MF catalog now lists every current version of a game, newest first and one per line; past three lines the rest is counted in a hint line whose tooltip carries the full list",
      "The redesigned MF catalog adds a version-count sort between Author and Date; games with the same count keep the current default order",
      "The legacy fullscreen modal image preview pages with the left and right arrow keys and wraps around, so the last picture leads back to the first",
      "Drawer gestures on phones are handier: the left rail opens with a right swipe on the page and closes with a left swipe on the rail or scrim, and the filter drawer closes with a right swipe from inside or outside it, snapping back when the swipe is too short; search fields, galleries and horizontally scrollable areas are never mistaken for an opening gesture",
      "The redesigned Softendo catalog now names the tool each game was made with in its Type column and on cards",
      "The redesigned Softendo catalog adds a version-count sort that works like the MF catalog's, and games with the same count are always ordered by title"
    ],
    improvements: [
      "新版目录列表的下载按钮改为按需打开详情：条目对应多个资源站文件（如分卷压缩包）或还附带数据包时，点击打开详情抽屉逐个选择，只有一个文件时仍直接打开资源站链接",
      "优化搜索：标题与作者搜索优先给出忽略标点、空格与大小写的直接匹配，没有结果时才回退到容许少量错字的模糊匹配；文件名仍按精确规则匹配",
      "详情抽屉的日期信息更完整：多版本作品在「更新日期」下方补上「最初发布于」（与更新日期相同时不显示），单版本作品直接标为「发布日期」；每条日期后还附上自然语言的时间推算",
      "MF 作品目录新增自动标签「不活跃」与「Demo」：两年以上没有更新的作品标为不活跃，标题或最新版本名含 Demo / 试玩 / 预览 / Trial / Preview 的标为 Demo；标签按作品派生，不写入数据，参与标签筛选",
      "新版目录「发布时间」的快捷项改为 30 天内、90 天内、近半年、近 1 年与近 2 年，按月回退并正确处理月末",
      "新版 MWR 作品目录在列表与卡片中显示关卡分类（关卡 / 场景 / 地图，可同时出现多个），与筛选栏的类型选项一致",
      "新版图集的左右箭头按视口宽度分三档（手机、窄桌面、宽桌面）逐级加大；灯箱箭头改为深色圆盘配浅色描边，在亮色图片上同样清晰",
      "新版详情抽屉的下载区标题改为「下载（x 个版本）」，直接标出作品的版本数量",
      "英文与波兰语界面中的「平台」「发布来源」会随数量使用单复数",
      "单选的筛选组（如地区、语言）最上方补上「全部」",
      "多个当前版本的 MF 作品，列表的下载按钮也改为打开详情抽屉",
      "新版灯箱翻页和平移更跟手：桌面端切图即时显示，手机可连续滑动浏览图集，放大图片拖动时更流畅",
      "发布页链接改为按来源显示品牌图标"
    ],
    improvements_en: [
      "The download button in the redesigned catalog rows now opens the detail drawer when an entry is really several File Hub files or also ships a data package, so every file can be picked there; entries with a single file still open the File Hub link directly",
      "Optimized search: title and author matches that ignore punctuation, spaces and case come first, and typo-tolerant fuzzy matching is only used when nothing matches directly; file names stay exact",
      "Dates in the drawer are more complete: a multi-version game gains a First released line below Updated (hidden when both are the same), a single-version game labels its date Released, and every date is followed by its age in plain words",
      "The MF catalog derives two more tags: Inactive for games without an update in over two years, and Demo for games whose title or newest build reads Demo / Trial / Preview. They are computed per game, not stored in the data, and take part in the tag filter like the others",
      "The redesigned catalogs' date shortcuts are now 30 days, 90 days, 6 months, 1 year and 2 years, stepping back by calendar months and handling month ends correctly",
      "The redesigned MWR catalog shows each game's level format (Level / Scenario / Map, several at once when the package holds more than one) in both list rows and cards, matching the type filter",
      "The carousel arrows in the redesigned UI grow in three steps with the viewport — phones, narrow desktop windows and wide ones — and the lightbox arrows now sit on a dark disc with a light rim so they stay visible over bright images",
      "The download section of the redesigned detail drawer is titled Downloads (N versions), so the number of builds is visible at a glance",
      "In English and Polish the Platform and Release source labels now follow the count: singular for one entry and plural for several (Platforms / Release sources)",
      "Single-choice facets such as Region and Language gain an All row at the top",
      "A game with several current builds now opens the detail drawer from its row's download button too",
      "The redesigned lightbox feels more responsive when paging and panning: desktop image changes are immediate, phones can swipe continuously through the gallery, and enlarged pictures pan more smoothly",
      "Source link's icons now carry the brand mark of their site"
    ],
    fixes: [
      "图片灯箱不再因点击图片本身而关闭（该点击改为放大/还原），只有点击图片外的遮罩才关闭，Esc 与返回键照常可用；抽屉中可点击的图片补上了手型指针",
      "移动端灯箱的捏合缩放不再抖动，贴边时也不再晃动：手势期间不再实时夹紧图片，位置调整统一在松手后平滑完成；缩到最小尺寸后继续双指捏合也不会再拖动图片",
      "面板、抽屉或手机左导航打开时恢复移动端下拉刷新：只要页面回到顶部，在浮层上继续下拉就能刷出刷新；全屏抽屉会把背后的页面停在顶部，因此即使打开前已经向下滚动，也能第一下拉出刷新，关闭后回到原来的阅读位置",
      "手机左导航不再被长按卡住：长按唤出菜单、选区或应用切到后台拿走手指后，下一次手势不会再被上一次未完成的拖动拦住；导航面板及其遮罩上也不会再选中文字或弹出浏览器的长按菜单",
      "深色模式下刷新或首次打开页面不再先闪一下白屏：页面底色与主题在样式加载前就已按保存的设置绘制好"
    ],
    fixes_en: [
      "The lightbox no longer closes when the picture itself is clicked — that click now zooms — only the backdrop around it does, while Esc and the back button keep working; clickable images in the drawer show a pointer cursor",
      "Pinch-zooming the lightbox on a phone no longer trembles, and a pinch against a locked edge no longer wobbles: the gesture no longer clamps the picture frame by frame and the placement is settled smoothly once the fingers lift; pinching at the smallest size no longer drags the picture at all",
      "Pull-to-refresh works again while a panel, drawer or the phone's navigation rail is open: as soon as the page is at its top, a pull on the overlay refreshes; a full-window drawer keeps the page behind it at the top, so a pull refreshes even when the page was scrolled before it opened, and the reading position returns on close",
      "The phone's navigation rail no longer gets stuck after a long press: when the browser takes the finger away for its context menu or a selection handle, or the app goes to the background, the unfinished drag is dropped so the next swipe still opens or closes the drawer; the rail and its scrim no longer start a text selection or the browser's long-press callout",
      "Reloading in dark mode no longer flashes a white page first: the background and theme are painted from the saved setting before any stylesheet loads"
    ],
    misc: [
      "简体中文站点名改为「社区下载门户」，与其他语言统一"
    ],
    misc_en: [
      "The site name in Simplified Chinese is now Community Download Portal (社区下载门户) to align with other languages"
    ],
  },
  {
    version: "3.0.0-rc.5",
    date: "2026-12-02",
    features: [
      "新版新增「Mario Worker Remake 作品目录」（`mwr-levels.html`），收录 Mario Worker Database 的 MWR 作品。该目录只在新版界面存在，旧版导航不显示入口",
      "静态 JSON API 新增 `mwr.json` 端点"
    ],
    features_en: [
      "The redesigned UI gains a Mario Worker Remake catalog (`mwr-levels.html`) for MWR levels mirrored from the Mario Worker Database. The catalog exists only in the redesigned UI, so the legacy navigation hides it and opening the page boots the new design directly",
      "The static JSON API gains an `mwr.json` endpoint"
    ],
    improvements: [
      "新版手机端的左栏抽屉支持左滑收起：拖动时面板跟随手指、遮罩同步变淡，松手后按位移或甩动速度决定收起还是回弹；垂直滑动仍用于滚动抽屉",
      "网盘与下载服务的识别补充 Box、Google Drive 与 Mail.ru Cloud，Yandex 同时识别 `disk.yandex.ru` / `disk.yandex.com`",
      "新版 MW 关卡目录新增繁体中文、英文与波兰语：说明与界面全部按语言提供，繁中按 MF 目录的范围转换作品名、作者名、版本、描述与视频标题；非简体界面把 MW 4.0 / MW 4.4 统一显示为 MW 1.1、资源站改用压平的英文路径（含数据包按钮），简体中文保持原样。为免与新的 MWR 目录混淆，该目录在侧栏与页面标题中改称「MW 1.1 & SMWP 作品目录」",
      "左栏「Level Editors」改用立方体图标",
      "MW 与 MWR 目录共用加宽的版本列，MW 关卡在列表、卡片与详情中把 MW 前缀写成全称（简体为 `Mario Worker 4.0` / `Mario Worker 4.4`，仍按两个版本列出；其它语言为 `Mario Worker 1.1`），MWR 则使用完整产品名（`Mario Worker Remake v3.0`、`Mario Worker Android`、`Mario Constructor Master`）；筛选胶囊仍保留简短标签",
      "mw-levels 顶栏标题在窄桌面端（861–1024px）的非简体界面改用侧栏短标签，避免过长标题挤占顶栏",
      "作者搜索支持 YAML 中的英文作者名：新版 MF / MW 目录把 `author`、`author_alt` 与资源站用的 `author_alias` 分别作为搜索项，合作作品可按任一作者（中英文均可）检索，旧版 MW 页同样匹配 `author_alt`"
    ],
    improvements_en: [
      "The redesigned phone drawer can be swiped left to dismiss: the panel follows the finger while the scrim fades with it, and releasing either closes it (past a quarter of its width, or a quick flick) or lets it snap back; vertical gestures still scroll the rail",
      "Download-service detection now covers Box, Google Drive and Mail.ru Cloud, and Yandex is recognised on `disk.yandex.ru` / `disk.yandex.com` as well",
      "The redesigned MW catalog now offers Traditional Chinese, English and Polish: write-ups and interface text come in each language, Traditional Chinese converts level names, authors, versions, descriptions and video titles with the same field scope as MF, and non-Simplified interfaces show MW 4.0 / MW 4.4 as MW 1.1 and use the flat English File Hub path (data package included), while Simplified Chinese is unchanged. To keep it apart from the new MWR catalog it is called \"MW 1.1 & SMWP Catalog\" in the rail and page titles",
      "The rail's Level Editors entry is now a cube icon",
      "MW and MWR share a wider version column, MW levels spell the editor prefix out in rows, cards and the drawer (Simplified Chinese shows `Mario Worker 4.0` / `Mario Worker 4.4` as two versions; other languages show `Mario Worker 1.1`), and MWR uses full product names (`Mario Worker Remake v3.0`, `Mario Worker Android`, `Mario Constructor Master`); filter pills keep their compact labels",
      "The mw-levels topbar title uses the compact sidebar label on narrow desktops (861–1024px) in non-Simplified interfaces, so an overlong title no longer crowds the bar",
      "Author search understands the English names in the data: the redesigned MF and MW catalogs index `author`, `author_alt` and the File Hub spelling `author_alias` separately, so a multi-author game is found by any of its authors in either language, and the legacy MW page matches `author_alt` too"
    ],
    misc: [
      "YAML 校验（CI）从 MF / MW 扩展到 MWR 的两份列表、创作资源与 Softendo：补齐对应的 JSON Schema，修改这些文件时同样触发校验"
    ],
    misc_en: [
      "YAML validation (CI) now covers the two MWR lists, the asset list and the Softendo list in addition to MF and MW, with matching JSON Schemas and the same trigger on edits"
    ]
  },
  {
    version: "3.0.0-rc.4",
    date: "2026-11-29",
    features: [
      "桌面端左栏可收起为 64px 图标导航栏：隐藏站点 Logo，以 18px 居中显示带图标的站内导航，隐藏无图标外链、页脚和底部分割线，并增加 Links 图标按钮以浮层列出站外链接（展开态仍直接显示列表）；折叠状态写入 localStorage `railCollapsed`，再次点击按钮恢复完整侧栏",
      "新版目录筛选栏的每个分组标题都可点击折叠，标题右侧的箭头指示当前状态；「标签」标题旁会显示已选标签的个数，折叠状态只在当前页面有效",
      "静态 JSON API 与前端规则对齐并补齐缺失字段：MF 图片新增 `cover`（站点卡片与详情实际展示的封面）与 `versionTitle`，MW 新增网盘数据包链接 `dataDownload`，Assets 的变体继承条目级网盘 / 发布链接并新增 `urlAlt` / `codeAlt` / `invalidAlt`，Softendo 新增 `language`"
    ],
    features_en: [
      "The desktop rail folds into a 64px icon-based sidebar: the site logo, text-only external links, footer details and bottom divider are hidden, icon-bearing internal destinations are centred at 18px, and a Links button opens the external links in a flyout (the expanded rail still lists them inline). The state is stored in localStorage `railCollapsed`, a second click restores the full sidebar",
      "Every filter group in the redesigned catalog can be folded from its header, with a caret showing the state; the tags header also shows how many tags are selected. Folding applies to the current page only",
      "The static JSON API now matches the frontend rules and exposes fields the site already rendered: MF images gain `cover` (the image the cards and detail drawer actually show) and `versionTitle`, MW gains the netdisk data package `dataDownload`, asset variants inherit the entry-level netdisk / release links and gain `urlAlt` / `codeAlt` / `invalidAlt`, and Softendo gains `language`"
    ],
    improvements: [
      "新版全局设置抽屉中的「默认排序」与「每页条数」改为单选样式",
      "MF 作品目录（新版与旧版）移除「仅显示有图片」筛选项：所有作品都已有图片，该筛选项已无意义；MW 关卡目录保留该选项"
    ],
    improvements_en: [
      "The default sort and page size in the redesigned settings drawer now use radio styling",
      "Removed the \"only with images\" filter from both MF catalogs, since every game ships images now, while the MW catalog keeps it"
    ],
    fixes: [
      "修复新版结果栏的标签药丸点击后只在 OR / AND / NOT 之间循环、无法直接取消的问题：现在点击即移除该标签",
      "修复视口从移动端跨入窄桌面端时，主区域先按 244px 侧栏宽度重排、再扩展至 208px 侧栏对应宽度的问题；改为侧栏占位列从 0 平滑过渡到目标宽度、主区域同步一次性让位，并在切换时关闭抽屉、释放滚动锁与返回键守卫"
    ],
    fixes_en: [
      "Fixed the tag pills in the redesigned results bar only cycling through OR / AND / NOT instead of clearing: a click now removes the tag",
      "Fixed the main area reflowing first for a 244px rail and then expanding to the 208px narrow-desktop width; the rail's grid track now transitions smoothly from zero to the target width while the main area yields in sync, and the drawer closes with its scroll lock and back-button guard released"
    ],
    misc: [
      "升级 Vue、terser 等依赖；修复月度报告生成脚本对保留字符的转义"
    ],
    misc_en: [
      "Updated dependencies (Vue, terser, …) and fixed reserved-character escaping in the monthly report script"
    ]
  },
  {
    version: "3.0.0-rc.3",
    date: "2026-11-20",
    features: [
      "旧版设计的各类弹框与窗口支持 Android 返回键：设置、更新履历、更新历史、详情窗口及其图片预览、下载 / 数据包 / 视频 / 贴吧 / SMWP 弹框、标签与类型筛选弹框都会先关闭，不再直接离开页面；详情窗口上的图片预览会逐层关闭",
      "说明文档改为按语言分目录存放：`src/markdown/<locale>/<page>.md`（`zh-hans` / `zh-hant` / `en` / `pl`），文件名不再带语言后缀，首页与 MW 资源页的文档更名为 `mf-index.md` / `mw-index.md`；语言菜单、文档选择与「最后更新」全部按目录识别，往某个语言目录放入文件即自动生效",
      "新版目录搜索接入模糊匹配：忽略标点与空格差异，并对 4 个字符以上的查询容忍少量错字（相邻字符交换算一次编辑），文件名仍按精确规则匹配"
    ],
    features_en: [
      "Every legacy dialog now responds to the Android back button — settings, changelog, update history, the detail window and its image preview, the download / data / video / tieba / SMWP modals, and the tag and genre filter modals close one layer at a time instead of leaving the page; the image preview inside the detail window closes first",
      "Write-ups now live under per-language folders: `src/markdown/<locale>/<page>.md` (`zh-hans` / `zh-hant` / `en` / `pl`) with no language suffix in the file name; the home and Mario Worker documents became `mf-index.md` / `mw-index.md`. The language menu, document choice and \"Last updated\" all follow the folder, so dropping a file into a locale folder is enough",
      "The redesigned catalog search adopts the fuzzy matcher: punctuation and spaces are ignored, and queries of four or more characters tolerate a few typos (an adjacent swap counts as one edit), while file names keep exact matching"
    ],
    improvements: [
      "新版图集的左右箭头默认不再显示底色与边框，仅在悬停时出现；未悬停时图标改为白色并带柔和暗色描边，在浅色与深色图片上都清晰可见",
      "新版目录顶栏的两个搜索框在桌面端占用更多宽度，与右侧操作按钮之间的空档明显收窄；移动端两个搜索框始终并排同一行，不再在较宽的移动视口下一个在上一个在下",
      "新版目录结果栏的「最后更新」紧跟排序按钮：桌面端与 512px 以上的手机保持同样顺序（计数 → 排序 → 最后更新 → 筛选胶囊 → 视图按钮，放不下时才换行），512px 以内与筛选 / 随机 / 视图按钮位于同一行并左对齐，筛选胶囊独占一行"
    ],
    improvements_en: [
      "Gallery arrows in the redesigned UI no longer draw a background or border until hovered; the idle glyph is now white with a soft dark halo, so it stays legible on bright and dark images alike",
      "The two search fields in the redesigned catalog topbar now claim more width on desktop, leaving a noticeably narrower gap before the action buttons; on mobile the pair always shares one row instead of splitting up on wider viewports",
      "The \"last updated\" stamp in the redesigned results bar now sits right after the sort buttons: desktop and phones above 512px keep the same order (count → sort → last updated → filter pills → view controls, wrapping only when they run out of room), while at 512px and below the stamp shares one left-aligned row with the filter / random / view buttons and the filter pills take a line of their own"
    ],
    fixes: [
      "修复默认排序正好为降序时（如默认日期倒序），点击当前排序所在的排序按钮没有任何反应的问题：现在每次点击都会切换方向或回到默认排序",
      "修复旧版设计中的图片轮播（首页与 Mario Worker 说明、MF 与 MW 条目卡片）盖住右下角返回顶部、深色模式与设置按钮的问题"
    ],
    fixes_en: [
      "Fixed the sort button doing nothing when the current order already matched a descending default (such as date_desc); each click now changes the direction or returns to the default order",
      "Fixed carousels in the legacy design (home and Mario Worker write-ups, MF and MW entry cards) painting over the back-to-top, dark-mode and settings buttons in the bottom-right corner"
    ]
  },
  {
    version: "3.0.0-rc.2",
    date: "2026-11-19",
    features: [
      "旧版 MF 作品卡片与列表新增 Linux、macOS 与 J2ME（Java）平台角标"
    ],
    features_en: [
      "Legacy MF cards and rows now show Linux, macOS and J2ME (Java) platform badges"
    ],
    improvements: [
      "新版文档页的条目卡片轮播尽量占满可用高度：中间图片最高 480px，卡片宽度不足时整图按比例缩小而不裁切；轮播高度以第一张图片的比例为准，切换图片时不再改变高度",
      "新版 MF 作品详情抽屉在未展开全部版本时，轮播会列出所有版本的标题图片（从新到旧）以及共享的 showcase 图片；展开全部版本后，每个版本仍只显示自己的图片",
      "新版与旧版界面统一改用 Font Awesome 图标，小尺寸下更清晰：旧版原有的 24 个独立图标组件合并为一个，新旧版共用同一份图标映射，图标代码拆分为独立缓存块，并补充许可署名",
      "新版详情抽屉「版本与下载」的操作系统标识改为品牌图标（Windows、Linux、macOS、Android、J2ME）并移除图标外框",
      "新版目录列表右侧的下载、来源、仓库等操作按钮图标略微提亮，更容易辨认"
    ],
    improvements_en: [
      "Documentation entry cards in the redesigned UI let the active image use the available height (up to 480px) and scale the whole picture down (never cropped) when the card is narrower. The carousel height now follows the first image, so switching images no longer resizes it",
      "The redesigned MF detail drawer now lists every build's title screens (newest to oldest) plus the shared showcase shots when versions are not expanded; expanded version rows still show only their own images",
      "Both interfaces now use Font Awesome Free icons, which stay legible at the small sizes the catalogs rely on: the legacy design's 24 per-icon components collapse into one shared with the redesigned UI, the icon code is split into its own cacheable chunk, and the licence is credited",
      "In the redesigned detail drawer the OS badge under versions & downloads is now a brand icon (Windows, Linux, macOS, Android, J2ME) without its outer frame",
      "The download, source and repository buttons at the right of catalog rows are slightly brighter"
    ],
    fixes: [
      "修复新版详情抽屉与文档页条目卡片的 description 区域中长链接不换行、撑宽容器的问题",
      "修复旧版设计中首页与 Mario Worker 页面的图片轮播丢失原有样式（下方指示器不可见、箭头居中偏移）的问题：旧版重新渲染原 vue3-carousel 组件，恢复左右箭头、指示器、自动播放与宽屏双图布局",
      "修复新版 Softendo 游戏目录缺少「随机游戏」按钮的问题"
    ],
    fixes_en: [
      "Fixed long links in the redesigned detail drawer and documentation entry cards not wrapping and widening their container",
      "Fixed the carousels on the legacy index and Mario Worker pages losing their original styling (invisible pagination dots, off-centre arrows): the legacy design renders the original vue3-carousel again, restoring the arrows, dots, autoplay and the two-up layout on wide screens",
      "Fixed the missing random-game button on the redesigned Softendo catalog"
    ]
  },
  {
    version: "3.0.0-rc.1",
    date: "2026-11-19",
    features: [
      "新版设计支持繁体中文与波兰语：语言菜单按语言代号排序，只列出该页面实际拥有的语言；首页、Softendo、引擎页与 MW 资源页提供对应语言的 Markdown 说明只有一个语言的页面不再显示语言菜单",
      "繁体中文页面的侧栏导航、站外链接、版权说明、Logo 与占位图均有繁体写法；仅面向简体受众的站外入口在繁体中文隐藏，其余部分与英文 / 波兰语保持一致",
      "繁体中文搜索支持繁体字：MF 作品标题与作者名的搜索索引在原简体值之外追加繁体变体，两种字形均可命中，搜索字段本身仍保持原文"
    ],
    features_en: [
      "The redesigned UI gains Traditional Chinese and Polish: the language menu is sorted by locale code and lists only the languages a page actually has. The home, Softendo, engines and Mario Worker pages ship per-language Markdown write-ups, while single-language pages hide the menu",
      "Traditional Chinese pages have their own rail labels, external-link names, legal notice, logo and placeholders; mainland-only external links are hidden there, and everything else matches the English / Polish presentation",
      "Traditional Chinese search accepts Traditional characters: MF title and author indexes keep the original Simplified values and append converted variants, so either script finds the same records"
    ],
    improvements: [
      "简繁转换采用 OpenCC（`s2twp`），除字形外还转换繁体常用词，字典只在繁体界面用到时按需加载；界面与文档文案均为人工编写，新增语言无需修改页面逻辑——语言菜单、文档选择与页面语言都由实际存在的文档决定",
      "MF 作品与创作资源的作品名、作者名、版本号和描述在繁体中文显示繁体，而版本键、深链与搜索原值保持原文，切换语言不影响版本选择、分享链接与筛选",
      "更新履历、首页、引擎页与 MW 资源页的「最后更新」按各自语言文档分别检测，缺失日期时不再借用其它语言的日期"
    ],
    improvements_en: [
      "Conversion uses OpenCC (`s2twp`), which swaps in Traditional Chinese wording besides the characters, and the dictionary is only fetched when a Traditional interface needs it; all interface text and write-ups are authored, so adding a language needs no page logic — the menu, document choice and page language all follow the files that exist",
      "MF games and assets show Traditional Chinese titles, authors, version labels and descriptions, while version keys, deep links and search values stay in their original script, so selection, sharing and filtering are unchanged by a language switch",
      "The last-updated date on the changelog, home, engines and Mario Worker pages is tracked per document and locale, and never borrows another language's date"
    ],
    fixes: [
      "修复繁体中文下载按钮与卡片仍显示简体站点名 / 中文 Logo，以及侧栏缺少版权说明的问题",
      "修复波兰语 Softendo 详情面板「Język」的值仍显示英文的问题，并为波兰语文档配置独立的「最后更新」检测",
      "修复引擎页与 MW 资源页没有语言菜单、切换语言不生效的问题",
      "修复繁体中文界面的「发布来源」「作品目录」等标签仍为简体的问题，导航项与筛选文案改用逐语言字段"
    ],
    fixes_en: [
      "Fixed Traditional Chinese download buttons and cards still showing the Simplified site name / Chinese logo, and the missing legal notice in the rail",
      "Fixed Polish Softendo detail panels showing English values under \"Język\", and gave Polish write-ups their own last-updated detection",
      "Fixed the engines and Mario Worker pages having no language menu and no effect when switching language",
      "Fixed Traditional Chinese pages still showing Simplified labels for the source filter and catalog navigation, which now use per-locale fields"
    ]
  },
  {
    version: "3.0.0-rc.0",
    date: "2026-11-17",
    features: [
      "新版 MF 作品与 MW 作品目录新增「发布来源」筛选：以多选框列出发布页所在站点并显示数量，未收录的站点统一归入「其他」",
      "发布页与下载链接更可靠：列表的发布页按钮在两个发布页都失效或缺失时隐藏，只失效一个时自动指向仍可用的那个；详情抽屉为贴吧发布页提供「发布页 (贴吧备份)」按钮，失效的下载链接也仍可点击查看链接内容"
    ],
    features_en: [
      "The redesigned MF and MW catalogs gain a release-source filter: a checkbox list of the sites hosting source links with per-site counts, with unknown sites grouped into Other",
      "Release links and download links behave more reliably: the list's source button hides when both links are dead or missing and points at the remaining valid one when only one is usable; the drawer offers a Source (Tieba Archive) button next to the regular Tieba link, and dead download links stay clickable so the URL can still be inspected"
    ],
    improvements: [
      "旧版弹窗改用原生滚动锁定：打开时锁住背景滚动并补偿滚动条宽度，深色模式滚动条跟随系统配色，页面不再加载第三方滚动条库",
      "旧版卡片与列表的发布页图标在链接失效时，悬停提示会标注「(站点, 已失效)」",
      "新版英文界面的地区标记由 CN / INT 改为全称 Chinese / International",
      "月报生成脚本的发布来源名称优先使用站点简称（如「B 站」「MF 社区」）"
    ],
    improvements_en: [
      "Legacy modals now use native scroll locking: the background is held still with its scrollbar width compensated, dark-mode scrollbars follow the system colours, and pages no longer load a third-party scrollbar library",
      "Legacy cards and list rows annotate an invalid source link in the source tooltip as \"(site, Invalid)\"",
      "The redesigned English interface spells out the region badges as Chinese / International instead of CN / INT",
      "The monthly-report generator prefers the short site names for release sources"
    ],
    fixes: [
      "修复旧版多类弹窗打开时背景仍可滚动的问题（Softendo 目录的标签筛选与详情、原版 Mario Forever 下载弹框）",
      "修复新版界面中失效链接与失效发布页缺乏提示的问题：失效链接显示删除线但仍可点击查看，失效的发布页标注「(站点, 已失效)」，失效的贴吧发布页也不再生成备份按钮",
      "修复旧版 MF 作品目录勾选「展开全部版本」后「有图片」筛选失效的问题"
    ],
    fixes_en: [
      "Fixed the page scrolling behind several legacy modals (the Softendo genre filter and record detail, and the original Mario Forever download modal)",
      "Fixed dead links in the redesigned UI carrying no indication: invalid links are struck through but stay clickable, a dead source link reads \"(site, Invalid)\", and an invalid Tieba link no longer offers an archive button",
      "Fixed the legacy MF catalog ignoring the \"With images\" filter after \"Expand all versions\" was enabled"
    ]
  },
  {
    version: "3.0.0-beta.3",
    date: "2026-11-17",
    features: [
      "新版作品详情面板右上角新增分享按钮（位于关闭按钮左侧）：点击即复制该作品在所属目录中的链接，并在页面底部弹出「作品链接已复制」提示",
      "新版与旧版的作品目录（MF、MW、创作资源、Softendo）新增分页：每页可选 25 / 50 / 100 / 200 条或全部显示，列表与卡片共用，选择会被记住；当前页码同步到地址栏，刷新或分享链接后回到同一页，通过分享链接或「随机游戏」打开的记录会自动翻到所在页"
    ],
    features_en: [
      "A share button at the top right of the redesigned record drawer, just left of close: it copies the record's link in its own catalog and shows a \"Link copied\" popup at the bottom of the page",
      "The catalogs (MF, MW, assets, Softendo) are paginated in both designs — 25 / 50 / 100 / 200 per page or all, shared by the list and card views and remembered. The current page is kept in the address bar so a reload or a shared link returns to it, and records opened from a link or the random button jump to their page"
    ],
    improvements: [
      "分页按钮配色统一：新版当前页使用主题色填充，旧版页码按钮与该版筛选栏的「标签筛选」按钮一致（浅色白底、深色深灰底）",
      "所有页面的浏览器标题统一为「页面名称 | 站点名称」：中文后缀为「Mario Forever 作品目录站」，英文后缀为「Mario Forever Download Portal」",
      "预加载中文界面新版侧栏的 Logo（logo_new.png），侧栏 Logo 出现时不再闪空"
    ],
    improvements_en: [
      "Pagination colours are unified: the redesigned catalogs fill the current page with the theme colour, while the legacy pager matches the legacy filter bar's Tags button (white in the light theme, dark grey in the dark theme)",
      "Every page's browser title now reads \"page name | site name\", with \"Mario Forever 作品目录站\" in Chinese and \"Mario Forever Download Portal\" in English",
      "The Chinese interface's new rail logo (logo_new.png) is preloaded, so the rail no longer flashes empty before the mark appears"
    ],
    fixes: [
      "修复打开带版本参数的作品链接时无法展开对应版本面板的问题：从某个版本行分享出去的链接现在会打开该作品，并自动选中链接中的版本",
      "修复创作资源目录中同名变体被合并为同一条记录、无法分别打开的问题",
      "修复图片轮播的两处问题：作品卡片与详情中的多图轮播不自动播放（现每 3 秒切换，手动翻页后重新计时），以及打开带轮播的详情时会先播放一次「最后一张滑到第一张」的入场动画（现改为瞬时定位，只有手动翻页与自动播放带动画）",
      "修复勾选「每个版本单独列出」后平台与制作软件筛选未精确到版本的问题：筛选 Windows 不再带出同一作品的 Linux 版本，版本级的制作软件也单独生效"
    ],
    fixes_en: [
      "Fixed version-scoped record links opening without expanding the matching build: a link shared from a version row now opens the record with that version selected",
      "Fixed same-named asset variants being merged into one record and unable to open individually",
      "Fixed two carousel issues: multi-image sliders in entry cards and the drawer did not autoplay (they now advance every three seconds, restarting after a manual change), and opening a record with a slider played a last-to-first entrance animation (the strip now positions itself instantly, animating only deliberate changes)",
      "Fixed the platform and made-with filters matching every build of a game once versions were listed separately: filtering Windows no longer brings up the Linux build, and a version-level engine filters on its own"
    ],
    misc: [
      "补齐了大部分 Mario Forever 和 Mario Worker 作品的图片和介绍"
    ],
    misc_en: [
      "Added images and descriptions for most Mario Forever and Mario Worker works"
    ]
  },
  {
    version: "3.0.0-beta.2",
    date: "2026-11-15",
    improvements: [
      "移动端顶栏与作品目录的结果栏改为随页面滚动固定：浏览长列表时搜索框、排序与视图切换始终可用；结果栏紧贴顶栏下方，两者互不重叠",
      "界面设计与全局设置改为浏览器本地存储：设计模式、语言、列表 / 卡片视图、默认排序与资源站直链开关在关闭浏览器后依然保持，站点更新改变默认值时也不会覆盖访客已做的选择",
      "MF 作品列表未展开全部版本时，移动端标题下的小字不再显示版本号；勾选「每个版本单独列出」后恢复显示",
      "作品目录的列表与卡片标题在悬停时改用主题色，提示整行 / 整张卡片都可以打开详情",
      "旧版界面的作品目录（MF、MW、创作资源、Softendo）卡片与文档页作品卡片改用图片懒加载，列表模式下的悬停预览图也只在悬停时请求：封面随滚动进入可视区域或悬停时才加载，长目录不再一次性加载全部图片"
    ],
    improvements_en: [
      "On phones the topbar and the catalog's results bar stay pinned while the page scrolls, so the searches, sorting and the view switch remain reachable through long lists; the results bar sits directly under the topbar without overlapping it",
      "The interface design and global settings now live in local storage: design, language, list/card view, default sort and the File Hub direct-link switch survive browser restarts, and a later release that changes a default no longer overrides a choice a visitor already made",
      "With MF versions collapsed, the small line under a phone row no longer repeats the version number; it returns once \"list every version separately\" is on",
      "Catalog list and card titles take the accent colour on hover, signalling that the whole row or card opens the record",
      "The legacy design's catalog cards (MF, MW, assets, Softendo), documentation entry cards and the list view's hover preview now lazy-load their images: covers are requested as they scroll into view or when the tooltip opens, so long catalogs no longer fetch every image at once"
    ],
    fixes: [
      "修复桌面端窄屏下侧栏长链接换行后行高未随之增加、与相邻条目上下间距过紧的问题"
    ],
    fixes_en: [
      "Fixed long rail labels wrapping onto a second line on narrow desktops without the row growing, which left the text cramped against the rows above and below"
    ],
    misc: [
      "补齐了绝大部分 Mario Forever 作品的图片"
    ],
    misc_en: [
      "Added images for the vast majority of Mario Forever fangames"
    ]
  },
  {
    version: "3.0.0-beta.1",
    date: "2026-11-15",
    features: [
      "新版界面新增右下角「回到顶部」按钮：页面滚动后出现，点击平滑回到顶部，遮罩与抽屉打开时不干扰操作"
    ],
    features_en: [
      "A back-to-top button in the bottom-right corner of the redesigned UI: it appears once the page is scrolled and returns smoothly to the top, staying out of the way while overlays are open"
    ],
    improvements: [
      "抽屉与侧栏改用动态视口高度并留出底部安全间距，浏览器底栏不再遮住内容；抽屉内滚动不再带动主区域",
      "列表与卡片更紧凑：中文界面不再显示英文副标题，手机端把作者、版本与日期合并为标题下的小字；图片统一 4:3，卡片轮播支持触控滑动并完整显示当前图片；列表 / 卡片的选择会被记住，切换目录、刷新或更换界面后保持",
      "侧栏加宽（桌面 244px、861–1024px 为 208px），换用新版 Logo 并显示「作品目录站 / Download Portal」，较窄时缩小 Logo 而不挤压文字；底部新增「关于本站」页面",
      "原版 MF 下载表格的推荐度改用主题色，安装版 / 绿色版按钮增加悬停底色",
      "全局设置中的默认排序与资源站直链开关改为即时生效，无需刷新页面",
      "分类标识统一配色：MW 关卡恢复「标记」列，卡片与详情中的「自带 MW / BGM」与列表一致；创作资源恢复「类型」列并以彩色标识区分引擎 / 拓展 / 特效 / 素材 / 工具；Softendo 的「系列」列改用彩色标识，详情显示系列正式名称；Softendo 目录另新增「制作软件」筛选，可与系列、语言筛选叠加",
      "详情抽屉的「版本与下载」中：与「数据包」合并为同一外框并逐个标注文件大小；发布页移入其中并随版本切换，按语言优先主发布页或备用发布页；勾选「每个版本单独列出」时只显示该版本的下载与发布页，同时优先使用该版本的标题图片、顶部显示版本号、日期改称「发布日期」",
      "MW 目录恢复发布页、MW 下载、音乐包与数据包按钮，多作者关卡在详情中标为「合作作品」；运行环境里的 SMWP 版本改为按钮、BGM 提示移到按钮下方、版本信息行只显示数值；「MW 版本」前加注 SMWP（MW 4.0 / 4.4 除外），不再单列标签",
      "详情作者区新增「查看该作者的全部作品」（按第一作者筛选），有资源站目录的作品另提供「浏览作者资源站目录」，MW 多作者关卡则改为筛选「合作作品」；MW 作者搜索也接受输入「合作作品」一次筛出全部多作者关卡",
      "MF 作品详情（中文）恢复旧版下载弹框的「游玩说明」：按安装程序 / .exe / .apk / macOS / Linux / 压缩包给出运行提示，手机端另有说明"
    ],
    improvements_en: [
      "Drawers and the rail size to the dynamic viewport and reserve bottom safe-area space, so a browser's bottom bar no longer covers content; scrolling inside a drawer no longer moves the page behind it",
      "List and cards are tighter: the Chinese interface drops the English secondary title, phones fold the author, version and date into one small line, images are 4:3 with a swipeable card slider that keeps the current picture whole, and the chosen list/card view survives catalog changes, reloads and design switches",
      "The rail is wider (244px on desktop, 208px between 861 and 1024px), carries the new logo with the Download Portal wording, shrinks the mark instead of squeezing text when narrow, and gains an About & Contact page at the bottom",
      "The original MF download table's rating uses the site accent colour, and the installer and portable buttons gain a hover tint",
      "The default sort and the File Hub direct-link switch in Global settings apply immediately, without reloading the page",
      "Column markers share one colour language: MW levels show their Mark column again and the bundled-MW / BGM pills match the list; assets show their Type column with a coloured marker per type; Softendo's Series column uses coloured markers and the drawer shows the formal series name, plus a new Made with filter that stacks with series and language",
      "Versions & downloads is one block again: the data package shares its frame and every file carries its own size; the source link moved inside and follows the selected version, leading with the primary or alternate link according to the language; with every version listed separately the drawer shows only that build's downloads and source, prefers its title image, prints the version at the top and labels the date Released",
      "The MW catalog regains its source link, MW download, music pack and data package buttons, and multi-author levels are labelled a collaboration in the drawer; in Runtime the SMWP download is a button, the BGM note follows it and the version line shows values only; the MW version is prefixed with SMWP (MW 4.0 / 4.4 excepted) and the Tags section is gone",
      "Detail drawers offer View all their games by the first author, plus Open the author's folder for games with a File Hub folder, while multi-author MW levels filter the collaboration label instead; the MW author search accepts 合作作品 to list every multi-author level at once",
      "The Chinese MF drawer restores the legacy download modal's play instructions, with notes for installers, .exe, .apk, macOS, Linux and archives plus a phone-specific hint"
    ],
    fixes: [
      "修复有简介的作品在文档页不显示图片的问题：简介与图片原先互斥，带简介的条目只剩文字",
      "修复手机侧栏抽屉打开时切换页面偶尔被弹回原页面、以及关闭详情后地址栏仍残留 ?id= 的问题：抽屉的历史记录与路由跳转不再互相撤销",
      "修复新版各页「最后更新」在数据单独更新后不刷新的问题：改为运行时查询最新提交，与旧版一致",
      "修复原版 MF 下载表格把 3.5 星显示成 3 星的问题：末尾半星以较淡的主题色单独显示",
      "修复作品详情中下载按钮重复显示提取码的问题，并在徽标前标注「提取码 / Code」",
      "修复桌面端详情抽屉打开时页面滚动条仍可见、可拖动从而滚动背后列表的问题：抽屉展开期间隐藏滚动条并保留等宽留白，布局不位移",
      "修复带 ?id= 的分享链接打开时不展开作品详情的问题：页面启动时不再丢弃查询参数，只有真正切换页面时才清理",
      "修复 MW 详情「版本与下载」上方出现空白、以及「运行要求」筛选漏掉同时自带 MW 与需替换 BGM 的作品的问题",
      "修复 MW 工具类创作资源与无图 MW 作品的占位图：统一改用 MarioWorker Logo",
      "修复标题搜索无法匹配下载文件名的问题：文件名按单个文件加入索引，多文件 / 分卷版本同样可搜",
      "修复 Softendo 详情的两处显示问题：自定义颜色的下载按钮没有悬停反馈，同时使用多个制作软件时显示原始标识（现显示软件全称）"
    ],
    fixes_en: [
      "Fixed documentation entry cards with a description showing no image: the description and the image were mutually exclusive, leaving such entries with text only",
      "Fixed two history races: switching pages from the phone rail drawer could bounce back to the page being left, and closing a record's drawer left ?id= in the address bar",
      "Fixed the redesigned pages showing a stale Last updated date after data-only deployments: the newest commit is now queried at runtime, like the legacy design",
      "Fixed the original MF download table rendering a 3.5-star rating as 3 stars: the trailing half star is drawn in a lighter shade of the accent colour",
      "Fixed download buttons in the drawer showing the extraction code twice, and labelled the code badge",
      "Fixed the page scrollbar staying visible beside an open drawer on desktop, where dragging its thumb scrolled the catalog behind; the scrollbar is hidden while an overlay is open, with its width reserved so the layout does not shift",
      "Fixed shared ?id= links opening without the record's drawer: the router's startup normalisation no longer drops the query string unless the page really changes",
      "Fixed the empty strip above the downloads in MW details, and the Runtime filter missing levels that both bundle their MW and need a custom BGM",
      "Fixed the placeholder images for MW-tool assets and for MW records without a picture: both now use the MarioWorker logo",
      "Fixed the title search ignoring download file names: each file is indexed on its own, including multi-file and multi-volume builds",
      "Fixed two Softendo drawer problems: tone-coloured download buttons had no hover feedback, and games with several makers showed raw slugs instead of full names"
    ],
    misc: [
      "英文版侧栏的站点名称补全为完整称呼（如 Mario Forever Community File Hub、Cloud Lounge Discord Server），中文版 B 站 / 抖音条目改用 Mario Forever 全称"
    ],
    misc_en: [
      "Full names in the English rail labels (e.g. Mario Forever Community File Hub, Cloud Lounge Discord Server)"
    ]
  },
  {
    version: "3.0.0-beta.0",
    date: "2026-11-14",
    features: [
      "全新界面设计：白色主区域 + 灰色导航栏与常驻筛选面板，紧凑列表 / 卡片双视图，深浅色模式",
      "搜索拆分为标题（含别名、文件名）与作者两栏，各自独立匹配",
      "新增「发布时间」筛选：按年份多选或按日期区间（精确到日）二选一，附今年 / 去年 / 近 30 天快捷项",
      "地区、平台、制作软件、年份、MW 版本等筛选均为多选；标签支持任一 / 同时 / 排除三态",
      "作品详情改为右侧抽屉，可逐条对比而不离开列表；文档页中的作品条目可原地展开",
      "页面标题显示在顶栏，页脚移入左侧导航栏；全局设置可在新旧两套界面间切换",
      "新版界面改为单页应用：切换页面不再刷新文档，URL 与浏览器前进 / 后退保持同步，内容区有淡入过渡而导航栏与顶栏保持不动",
      "各作品目录页新增「目录说明」抽屉，页面原有的说明文档可从顶栏按钮展开阅读，其中的致谢、音乐包放置说明等内容原地展开为卡片",
      "移动端筛选面板与导航栏均改为抽屉，选择导航项后自动收起；抽屉、全屏弹窗与图片预览支持 Android 返回键关闭",
      "目录页显示数据「最后更新」，结果栏横跨筛选栏上方；Softendo 目录的「系列」列支持排序"
    ],
    features_en: [
      "A completely new interface: white content canvas with a grey navigation rail and a persistent filter sidebar, list/card views and dark mode",
      "The search splits into two independent fields — titles (aliases and filenames included) and authors",
      "A new Release date filter: multiple years or an exact date range down to the day, with this year / last year / last 30 days shortcuts",
      "Region, platform, software, year and MW version filters are multi-select; tags support any / all / exclude states",
      "Game details open in a right-side drawer so records can be compared without leaving the list; embedded previews in the documentation expand in place",
      "The page title sits in the topbar and the footer moved into the left rail; global settings switch between the two designs",
      "The new interface is a single-page app: switching pages no longer reloads the document, the URL stays in sync with the back/forward buttons, and the content area fades while the rail and topbar stay still",
      "Each catalog page gains an About drawer where the page's own write-up opens from a topbar button, and blocks it links to (credits, the data-package note) expand in place as cards",
      "On phones the filter pane and the navigation rail both became drawers that close after choosing an entry; drawers, full-screen dialogs and the image viewer close on the Android back button",
      "Catalog pages show when their data was last updated, and the results bar spans the full width above the filter pane; the Softendo catalog's Series column is sortable"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "J2ME 版本的作品现在能正确识别",
      "下载提示补充 Java、Linux、macOS 版本的说明，Java 版不再显示无关的压缩包提示",
      "新增「AI 辅助创作」「移植」两个标签",
      "MW 4.0 作品的作者链接改用 Mario Worker 4.4 的资源站目录"
    ],
    fixes_en: [
      "J2ME builds are now detected correctly",
      "Download tooltips explain the Java, Linux and macOS builds; Java versions no longer show an unrelated archive hint",
      "Added the AI Generated and Port tags",
      "Mario Worker 4.0 author links now point at the Mario Worker 4.4 File Hub folder"
    ],
    misc: [
      "移除 123 网盘链接，「备用地址」统一改称「备用链接」",
      "移动端中文版 Softendo 页使用侧栏短标题"
    ],
    misc_en: [
      "Removed 123pan links and renamed the secondary-address wording to secondary link throughout",
      "The Chinese Softendo page uses the short sidebar title on phones"
    ]
  },
  {
    version: "2.5.3",
    date: "2026-10-07",
    features: [
      "全站启用 Inter 字体",
      "非彩色文本外链右侧显示 ↗ 图标，便于区分外部链接",
      "Softendo 页的类型筛选与卡片圆点提示中，MFF 类型显示全称「Mario Forever Flash」"
    ],
    features_en: [
      "Applied the Inter font across the whole site",
      "External links shown as plain text now display a ↗ icon, making them easier to tell apart",
      "Added a Source Code link to the top bar",
      "The MFF type in the type filter and card dot tooltip on the Softendo page now shows its full name, Mario Forever Flash"
    ],
    improvements: [
      "筛选栏中的排序控件换行时作为整体显示，不再被拆分到多行",
      "统一各页面图标按钮间距，工具栏按钮组换行到行首时自动省去左侧边距",
      "列表视图中 MW 版本下载按钮增加左边距",
      "更新中英文说明文档的内容与措辞"
    ],
    improvements_en: [
      "Sort controls in the filter bars now wrap as a whole unit instead of being split across lines",
      "Unified icon button spacing; the toolbar button group now sits flush with the line start when wrapped",
      "Added a left margin to the MW version download button in the list view",
      "Updated the content and wording of the Chinese and English documentation"
    ],
    fixes: [
      "修复 MW 4.0 作品的资源站路径与显示，现与 MW 4.4 同等处理"
    ],
    fixes_en: [
      "Fixed the File Hub path and display for Mario Worker 4.0 levels, now treated the same as Mario Worker 4.4"
    ],
    misc: [
      "新增月报专栏生成脚本，支持输出 Markdown 与 Discuz BBCode 格式",
      "新增英文版 API 文档"
    ],
    misc_en: [
      "Added a monthly report generator script that outputs both Markdown and Discuz BBCode",
      "Added the English API documentation"
    ]
  },
  {
    version: "2.5.2",
    date: "2026-09-09",
    features: [
      "新增「更新履历」：页脚提供入口，弹窗展示自新版作品目录站设立以来的更新记录",
      "新增随机作品按钮，可随机打开一部作品的详情弹窗",
      "新增引擎页面（仅英文版）",
      "创作资源支持英文名称、作者与描述显示，英文界面下载链接名称改用英文名"
    ],
    features_en: [
      "Added Changelog: accessible from the footer, showing the site's update history since the launch of the new version of this site",
      "Added a random game button that opens a random game's details modal",
      "Added the MF Engines page (English only)",
      "Assets now support English names, authors and descriptions; download link names on the English UI now use the English names"
    ],
    improvements: [
      "作品详情弹窗的下载列表中，最新版本始终排在最前"
    ],
    improvements_en: [
      "In the game details modal, the latest version is now always sorted first in the download list"
    ],
    fixes: [
      "修复 SMWP 版本排序中预发布后缀的比较错误（beta.2 现在正确排在 beta.1 之前）",
      "修复页面工具栏提示框的显示位置"
    ],
    fixes_en: [
      "Fixed prerelease suffix comparison in SMWP version sorting, so beta.2 now sorts above beta.1",
      "Fixed the tooltip position in the page toolbar"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.5.1",
    date: "2026-08-31",
    features: [
      "Softendo 页新增语言字段，可按游戏支持的语言筛选",
      "创作资源链接（社区资源站）支持中英双语",
      "作品说明支持 txt 文件格式",
      "作品详情弹窗的下载条目自动标注最新版本",
      "新增全局默认排序设置",
      "新增 MW 4.0 版本选项，统一 MW 版本名称显示"
    ],
    features_en: [
      "Added a language field to the Softendo page so games can be filtered by the languages they support",
      "Asset links (File Hub) now support both Chinese and English",
      "Game descriptions now support .txt files",
      "The download entries in the game details modal are now automatically badged with the latest version",
      "Global Settings: Added default sort setting",
      "Added the MW 4.0 version option and unified MW version name display"
    ],
    improvements: [
      "下线 CDN 源下载渠道",
      "创作资源页类型筛选改为下拉菜单",
      "语言切换后保持排序等交互优化"
    ],
    improvements_en: [
      "Removed the CDN download mirror",
      "The type filter on the Assets page is now a dropdown menu",
      "Interaction improvements such as keeping the current sort order after switching languages"
    ],
    fixes: [
      "修复深色模式下返回顶部按钮的箭头颜色"
    ],
    fixes_en: [
      "Fixed the back-to-top button arrow color in dark mode"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.5.0",
    date: "2026-08-12",
    features: [
      "新增静态 JSON API，提供作品与下载数据接口",
      "新增全局设置，可切换资源站直链下载",
      "Softendo 页支持自解压与 Kliktopia 重打包下载类型",
      "SMWP 下载弹窗新增数据包下载按钮"
    ],
    features_en: [
      "Added a static JSON API providing game and download data endpoints",
      "Added Global Settings with a File Hub direct link toggle",
      "The Softendo page now supports self-extracting and Kliktopia repacked download types",
      "Added a data package download button to the SMWP download modal"
    ],
    improvements: [
      "SMWP 程序下载项显示文件大小"
    ],
    improvements_en: [
      "SMWP downloads now show file sizes"
    ],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "2.4.3",
    date: "2026-08-03",
    features: [
      "支持 CDN 源下载",
      "新增模糊搜索，字母拼错也能搜到所需结果",
      "标签与类型筛选支持三态组合（或 / 且 / 排除）",
      "新增「已取消」标签与「仅看有图」筛选选项"
    ],
    features_en: [
      "Added CDN mirror downloads",
      "Added fuzzy search that finds results even with misspelled letters",
      "Tag and genre filters now support tri-state combinations (OR / AND / NOT)",
      "Added the \"Cancelled\" tag and a \"with images\" filter option"
    ],
    improvements: [
      "搜索匹配优化与界面细节调整"
    ],
    improvements_en: [
      "Search matching improvements and minor UI tweaks"
    ],
    fixes: [
      "修复多位作者顺序被打乱的问题",
      "修复 SMWP 四位版本号的匹配",
      "修复 Softendo 部分游戏的下载链接"
    ],
    fixes_en: [
      "Fixed the shuffled order of multiple authors",
      "Fixed matching of four-digit SMWP version numbers",
      "Fixed download URLs for some Softendo games"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.4.2",
    date: "2026-07-16",
    features: [
      "MF 作品页新增标签系统与标签筛选，支持「未分类」选项",
      "Softendo 页新增类型筛选与页面介绍",
      "MF 作品弹窗展示游戏类型，并支持版本级软件类型筛选"
    ],
    features_en: [
      "Added a tag system with tag filtering to the MF fangames page, including an \"Untagged\" option",
      "Added genre filtering and page introductions to the Softendo page",
      "The MF game details modal now shows genres and supports version-level software filtering"
    ],
    improvements: [
      "优化标签弹窗动效与滚动锁定等交互细节，移除筛选全选按钮",
      "资源导航布局优化：中文页新增标签页分类导航"
    ],
    improvements_en: [
      "Polished tag modal transitions, scroll locking and other interactions; removed the select-all filter button",
      "Added tab-based category navigation to the Chinese MF index page"
    ],
    fixes: [
      "修复年份筛选逻辑错误"
    ],
    fixes_en: [
      "Fixed a year filter logic error"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.4.1",
    date: "2026-07-14",
    features: [
      "Softendo 页新增图文介绍，支持多软件标签显示",
      "筛选收起时仍可按操作系统筛选",
      "支持按版本加载作品图片"
    ],
    features_en: [
      "The Softendo page gained illustrated introductions and multi-software label display",
      "Operating system filters now remain available while the filter panel is collapsed",
      "Showcase images can now be loaded per version"
    ],
    improvements: [
      "Softendo 列表与详情页重构",
      "部分页面名称由「汇总」改为「目录」",
      "列表数量统计与排序界面调整"
    ],
    improvements_en: [
      "Refactored the Softendo page",
      "Adjusted the entry count statistics and sorting UI"
    ],
    fixes: [
      "修复 MW 索引页切换标签时轮播图未重置的问题",
      "修复 Softendo 作品弹窗发布信息显示"
    ],
    fixes_en: [
      "Fixed the MW index page carousel not resetting when switching tabs",
      "Fixed release info display in the Softendo game modal"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.4.0",
    date: "2026-07-12",
    features: [
      "新增 Softendo 游戏目录页",
      "中文版首页新增 Mario Forever 发展历史介绍弹窗"
    ],
    features_en: [
      "Added the Softendo Games Catalog page",
      "Added a Mario Forever history intro modal to the Chinese MF index page"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复下拉菜单被遮挡的层级问题",
      "修复作品详情弹窗对部分旧版国外作品的处理"
    ],
    fixes_en: [
      "Fixed dropdown menus being covered by other elements",
      "Fixed the details modal handling of some old versions of international fangames"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.3.5",
    date: "2026-07-02",
    features: [
      "MF 作品、MW 关卡与创作资源页支持显示文件大小",
      "作品列表新增「软件类型」字段与筛选"
    ],
    features_en: [
      "MF fangames, MW levels and Assets now show download file sizes",
      "Added a \"software\" filter to the fangames list"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复日期解析问题，兼容 YAML 1.1 日期格式"
    ],
    fixes_en: [
      "Fixed date parsing to stay compatible with YAML 1.1 dates"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.3.4",
    date: "2026-06-14",
    features: [
      "作品列表新增平台筛选与主题（节日）筛选"
    ],
    features_en: [
      "Added platform and theme (festival) filters to the fangames list"
    ],
    improvements: [
      "预加载站点 Logo，优化轮播控件样式",
      "构建优化：改进分包逻辑并迁移至 bun 包管理器"
    ],
    improvements_en: [
      "Preloaded the site logo and polished carousel controls",
      "Build optimizations: improved chunk splitting and migrated to the bun package manager"
    ],
    fixes: [
      "修复英文页面国内作品的下载链接显示"
    ],
    fixes_en: [
      "Fixed download link display for Chinese fangames on English pages"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.3.3",
    date: "2026-04-20",
    features: [
      "MW 关卡页新增 SMWP 音乐包存放说明弹窗"
    ],
    features_en: [
      "Added a modal to the MW levels page explaining where SMWP music data are stored"
    ],
    improvements: [
      "移动端适配优化：导航栏与容器内边距、组件全屏宽度显示、防止导航文本换行"
    ],
    improvements_en: [
      "Mobile adaptation improvements: navbar and container padding, full-width components on small screens, and no more navbar text wrapping"
    ],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "2.3.2",
    date: "2026-04-19",
    features: [
      "创作资源页新增详情弹窗",
      "MW 关卡汇总页更新：新增对 Mario Worker 4.4 关卡的支持，关卡年份筛选范围扩充至 2010 年"
    ],
    features_en: [
      "Added a details modal to the Assets page",
      "MW Level Downloads page update: added support for Mario Worker 1.1 levels and extended the year filter back to 2010"
    ],
    improvements: [
      "资源弹窗改为异步加载，打开更流畅",
      "永硕网盘提取码统一改称「密码」"
    ],
    improvements_en: [
      "The assets details modal now loads asynchronously for smoother opening"
    ],
    fixes: [
      "修复作品详情弹窗中单版本与多版本的发布、更新时间显示逻辑"
    ],
    fixes_en: [
      "Fixed release/update date display logic for single- and multi-version games in the details modal"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.3.1",
    date: "2026-04-05",
    features: [
      "创作资源页支持工具类资源及无日期条目",
      "MF 作品页支持版本级别源代码仓库"
    ],
    features_en: [
      "The Assets page now supports tool-type resources and entries without dates",
      "MF fangames now support version-level source repositories"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复资源条目未指定变体时名称显示错误",
      "修复资源弹窗显示问题",
      "修复锚点跳转被顶部导航遮挡等问题"
    ],
    fixes_en: [
      "Fixed incorrect names for asset entries without a specified variant",
      "Fixed assets modal display issues",
      "Fixed anchor jumps being hidden behind the top navbar and similar issues"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.3.0",
    date: "2026-04-02",
    features: [
      "MF 资源导航（仅中文版）正式上线：首页新增作品、关卡、创作资源等入口卡片"
    ],
    features_en: [
      "Introducing a new version of the MF index page (Chinese only): the MF index page now has entry cards for fangames, levels, assets and more"
    ],
    improvements: [
      "图片加载优化：新增缓存与懒加载"
    ],
    improvements_en: [
      "Image loading improvements: added caching and lazy loading"
    ],
    fixes: [
      "修复同名作品图片与介绍映射错误",
      "修复 MW 索引页默认截图标签及样式问题"
    ],
    fixes_en: [
      "Fixed image/description mapping errors between games with identical names",
      "Fixed the default screenshot tab and styling issues on the MW index page"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.2.0",
    date: "2026-03-18",
    features: [
      "新增 Mario Worker（MW）索引页（仅英文版）"
    ],
    features_en: [
      "Added the Mario Worker (MW) index page (English only)"
    ],
    improvements: [
      "页脚显示站点构建时间",
      "构建优化：构建后压缩数据文件并优化打包配置"
    ],
    improvements_en: [
      "The footer now shows the site build time",
      "Build optimizations: data files are compressed after building and the bundling config was improved"
    ],
    fixes: [
      "修复作品详情弹窗中链接过长不换行的问题",
      "修复卡片列表最后一行间距等样式问题"
    ],
    fixes_en: [
      "Fixed long links not wrapping in the game details modal",
      "Fixed spacing of the last row in card lists and similar style issues"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.1.2",
    date: "2026-03-12",
    features: [],
    features_en: [],
    improvements: [
      "多项深色模式细节优化（复选框配色、按钮状态等）",
      "优化悬停效果与页面过渡动画",
      "视频链接改为列表样式",
      "更新部分图标",
      "合并 Nextcloud 下载源的域名标注"
    ],
    improvements_en: [
      "Many dark mode refinements (checkbox colors, button states, etc.)",
      "Improved hover effects and page transition animations",
      "Video links are now displayed as a list",
      "Updated some icons",
      "Merged domain labels for Nextcloud download sources"
    ],
    fixes: [
      "修复按钮垂直位移问题",
      "修复深色模式下按钮激活状态的可见性"
    ],
    fixes_en: [
      "Fixed buttons shifting vertically",
      "Fixed active button visibility in dark mode"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.1.1",
    date: "2026-03-10",
    features: [
      "首页图集支持切换原版 / Mario Forever Remake / Mario Forever Community Edition 多个图库",
      "打开详情弹窗时同步更新页面标题"
    ],
    features_en: [
      "The MF index page gallery now switches between the Original / Mario Forever Remake / Mario Forever Community Edition galleries",
      "The page title now updates when the details modal opens"
    ],
    improvements: [
      "优化首页图库切换标签与简介引用块样式",
      "简介中的链接自动识别为可点击链接"
    ],
    improvements_en: [
      "Polished MF index page gallery tabs and description blockquote styles",
      "Links in descriptions are now auto-detected and clickable"
    ],
    fixes: [
      "修复 D3D9 版本号的识别与处理",
      "统一提取码冒号为半角字符",
      "修复下载按钮行高"
    ],
    fixes_en: [
      "Fixed recognition and handling of D3D9 version numbers",
      "Fixed download button line height"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.1.0",
    date: "2026-03-10",
    features: [
      "支持通过 URL 参数直接打开作品详情弹窗，方便分享作品链接"
    ],
    features_en: [
      "Game details modals can now be opened directly via URL parameters, making game links shareable"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复带 D3D9 标识的版本号识别"
    ],
    fixes_en: [
      "Fixed recognition of version numbers with D3D9 tags"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.1.0-beta.3",
    date: "2026-03-10",
    features: [
      "详情弹窗支持展示作者主页链接与作品 Logo 图片"
    ],
    features_en: [
      "The details modal now shows author homepage links and game logo images"
    ],
    improvements: [
      "重构游戏数据的下载与展示逻辑"
    ],
    improvements_en: [
      "Refactored game data download and display logic"
    ],
    fixes: [
      "修复 MW 关卡搜索的 bug"
    ],
    fixes_en: [
      "Fixed MW level search bug"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.1.0-beta.2",
    date: "2026-03-09",
    features: [
      "详情弹窗图片支持左右切换浏览"
    ],
    features_en: [
      "Details modal images can now be browsed with prev/next navigation"
    ],
    improvements: [
      "移动端「展开全部版本」按钮更易点选",
      "优化详情弹窗按钮样式"
    ],
    improvements_en: [
      "The \"Expand all versions\" button is easier to tap on mobile",
      "Polished details modal button styles"
    ],
    fixes: [
      "修复简介中 Markdown 换行显示异常",
      "修复图集图片未按编号排序的问题"
    ],
    fixes_en: [
      "Fixed broken Markdown line breaks in descriptions",
      "Fixed showcase images not being sorted by number"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.1.0-beta.1",
    date: "2026-03-09",
    features: [
      "详情弹窗为重打包版本添加标识标签"
    ],
    features_en: [
      "The details modal now tags repackaged versions"
    ],
    improvements: [
      "统一卡片版本号显示样式与全站组件字体",
      "优化游戏卡片布局"
    ],
    improvements_en: [
      "Unified card version number styling and site-wide component fonts",
      "Improved game card layout"
    ],
    fixes: [
      "修复自带 MW 作品的标注显示",
      "修复游戏卡片圆点分隔间距"
    ],
    fixes_en: [
      "Fixed the badge display for games that bundle Mario Worker",
      "Fixed dot separator spacing on game cards"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.1.0-beta.0",
    date: "2026-03-09",
    features: [
      "新增作品详情弹窗，点击作品名称即可查看，弹窗内支持跳转作品源码仓库"
    ],
    features_en: [
      "Added a game details modal - click a game's name to view it, with links to the game's source repository inside"
    ],
    improvements: [
      "作品简介与详细描述分离展示",
      "优化「最近更新」时间的统计方式与游戏图片的解析加载逻辑"
    ],
    improvements_en: [
      "Short descriptions and full descriptions are now displayed separately",
      "Improved \"last update\" time calculation and the game image resolver/loading logic"
    ],
    fixes: [
      "修复弹窗背景遮罩层级问题",
      "统一「重打包」字样表述"
    ],
    fixes_en: [
      "Fixed modal backdrop stacking order",
      "Unified the \"repackaged\" wording"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.0.1",
    date: "2026-03-06",
    features: [
      "顶部导航栏滚动时自动固定在页面顶部"
    ],
    features_en: [
      "The top navbar now sticks to the top of the page when scrolling"
    ],
    improvements: [
      "优化顶部导航与整体字体样式、深色模式阴影效果"
    ],
    improvements_en: [
      "Polished the top navbar, site-wide typography and dark mode shadows"
    ],
    fixes: [
      "修复创作资源页标题错误",
      "修复创作资源页语言切换行为与控制台警告"
    ],
    fixes_en: [
      "Fixed a wrong page title on the Assets page",
      "Fixed language switching behavior and console warnings on the Assets page"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.0.0",
    date: "2026-03-05",
    features: [
      "2.0 正式版发布"
    ],
    features_en: [
      "Version 2.0 released"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "2.0.0-beta.3",
    date: "2026-03-05",
    features: [
      "创作资源页支持同一资源包含多个下载文件",
      "新增 GitHub 下载源支持",
      "创作资源下载弹窗显示版本号"
    ],
    features_en: [
      "The Assets page now supports multiple download files per asset",
      "Added GitHub as a download source",
      "The assets download modal now shows version numbers"
    ],
    improvements: [
      "资源类型「引擎」更名为「制作模板（引擎）」，并优化筛选选项文案"
    ],
    improvements_en: [
      "Improved filter wording"
    ],
    fixes: [
      "修复拓展资源的下载链接错误"
    ],
    fixes_en: [
      "Fixed addon download links"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.0.0-beta.2",
    date: "2026-03-05",
    features: [
      "作品与关卡列表的显示模式切换现在会被记住"
    ],
    features_en: [
      "The list/card display mode of the fangames and level lists is now remembered"
    ],
    improvements: [
      "优化导航栏间距与创作资源页英文顶部提示的细节显示"
    ],
    improvements_en: [
      "Improved navbar spacing and details of the English top banner on the Assets page"
    ],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "2.0.0-beta.1",
    date: "2026-03-05",
    features: [
      "创作资源汇总新增「素材」类型",
      "创作资源卡片新增作者信息弹窗与源码仓库链接",
      "支持展示没有日期的资源条目"
    ],
    features_en: [
      "Added the Sprite type to the Assets hub",
      "Asset cards gained an author info modal and source repository links",
      "Asset entries without dates are now supported"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复部分资源变体的下载链接错误"
    ],
    fixes_en: [
      "Fixed download links for some asset variants"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "2.0.0-beta.0",
    date: "2026-03-05",
    features: [
      "全新创作资源汇总页面（仅中文版）上线",
      "备用下载链接支持显示网盘提取码，并新增夸克网盘识别"
    ],
    features_en: [
      "Launched the brand-new Assets catalog page (Chinese only)",
      "Alternate download links can now show YSEpan extraction codes, with Quark drive recognition added"
    ],
    improvements: [
      "导航栏在移动端改为下拉菜单，优化头部与卡片样式并完善深色模式"
    ],
    improvements_en: [
      "The header nav becomes a dropdown on mobile; header and card styles were refined and dark mode improved"
    ],
    fixes: [
      "修复游戏介绍页失效的 123 云盘链接"
    ],
    fixes_en: [
      "Fixed broken 123pan links on game description pages"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.7.1",
    date: "2026-02-12",
    features: [
      "下载捆绑工具栏的安装包时会显示警示提醒"
    ],
    features_en: [
      "A warning now appears when downloading installers bundled with the toolbar"
    ],
    improvements: [
      "游戏卡片外部链接改为在新标签页打开"
    ],
    improvements_en: [
      "External links on game cards now open in new tabs"
    ],
    fixes: [
      "修复重打包作品下载链接错误的问题"
    ],
    fixes_en: [
      "Fixed repackaged game download links"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.7.0",
    date: "2026-01-19",
    features: [
      "支持为同一作品同时显示多个下载链接",
      "游戏卡片新增 SMWP 下载链接",
      "MW 作品支持作者文件夹链接"
    ],
    features_en: [
      "Games can now have multiple download links displayed simultaneously",
      "Game cards now include SMWP download links",
      "MW games now support author folder links"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复提取码复制按钮的语言判断错误"
    ],
    fixes_en: [
      "Fixed a language detection error in the copy-code button"
    ],
    misc: [
      "修复 CI 数据校验配置"
    ],
    misc_en: [
      "Fixed the CI data validation configuration"
    ]
  },
  {
    version: "1.6.5",
    date: "2026-01-15",
    features: [
      "为国外 MF 作品新增作者文件夹链接功能",
      "搜索框添加清除按钮"
    ],
    features_en: [
      "Added author folder links for international MF fangames",
      "Added a clear button to the search box"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复部分安卓作品下载链接错误的问题"
    ],
    fixes_en: [
      "Fixed download links for some Android games"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.6.3",
    date: "2026-01-10",
    features: [],
    features_en: [],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复安卓版同人游戏下载链接缺少作者名的问题"
    ],
    fixes_en: [
      "Fixed Android fangame download links missing the author name"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.6.2",
    date: "2025-12-28",
    features: [],
    features_en: [],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复复制按钮提示框定位问题，改用 Floating UI 自动定位"
    ],
    fixes_en: [
      "Fixed copy button tooltip positioning by switching to Floating UI"
    ],
    misc: [
      "优化 YAML 数据校验 CI 流程"
    ],
    misc_en: [
      "Improved the YAML data validation CI workflow"
    ]
  },
  {
    version: "1.6.1",
    date: "2025-12-01",
    features: [
      "新增「未指定 SMWP 版本」筛选选项"
    ],
    features_en: [
      "Added an \"unspecified SMWP version\" filter option"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复资源站链接中文件名的显示问题"
    ],
    fixes_en: [
      "Fixed file name display in File Hub links"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.6.0",
    date: "2025-11-22",
    features: [],
    features_en: [],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [
      "升级站点依赖（Vite、Axios、js-yaml 等）"
    ],
    misc_en: [
      "Upgraded site dependencies (Vite, Axios, js-yaml, etc.)"
    ]
  },
  {
    version: "1.5.8",
    date: "2025-10-25",
    features: [
      "支持展示作品的 GitHub 仓库链接"
    ],
    features_en: [
      "Games can now show their GitHub repository links"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.5.7",
    date: "2025-09-08",
    features: [
      "新增 MF Space 英文论坛入口"
    ],
    features_en: [
      "Added the MF Space forum link"
    ],
    improvements: [
      "顶部菜单适配深色模式"
    ],
    improvements_en: [
      "The top menu now adapts to dark mode"
    ],
    fixes: [
      "修复部分弹窗内容过多导致移动端无法关闭的问题"
    ],
    fixes_en: [
      "Fixed modals with too much content becoming unclosable on mobile"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.5.6",
    date: "2025-08-25",
    features: [
      "移动端顶部导航支持折叠",
      "MF 作品页新增社区贡献者致谢列表"
    ],
    features_en: [
      "The top navbar is now collapsible on mobile",
      "Added a community contributors credits list to the MF fangames page"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.5.5",
    date: "2025-08-12",
    features: [],
    features_en: [],
    improvements: [
      "重做重打包作品标识，按具体版本标注重打包信息"
    ],
    improvements_en: [
      "Redesigned the repackaged badge to show repackaging info per specific version"
    ],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.5.2",
    date: "2025-08-10",
    features: [
      "支持安卓（.apk）作品文件，并在下载时提示安装方式",
      "顶部导航新增 Cloud Lounge 入口"
    ],
    features_en: [
      "Added support for Android (.apk) games with install instructions at download time",
      "Added the Cloud Lounge link to the top navbar"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.5.1",
    date: "2025-08-09",
    features: [
      "下载弹窗针对不同文件格式给出对应提示（仅支持中文）"
    ],
    features_en: [
      "Download modals now show format-specific tips (Chinese only)"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "最后更新时间改为跟随访客当地时区显示"
    ],
    fixes_en: [
      "Last update times now follow the visitor's local timezone"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.5.0",
    date: "2025-08-07",
    features: [
      "作品列表新增作品封面图展示",
      "贴吧链接支持通过社区备份站访问"
    ],
    features_en: [
      "Added cover image display to the fangames list",
      "Tieba links are now accessible via the community archive site"
    ],
    improvements: [
      "原版 MF 页新增最后更新日期显示"
    ],
    improvements_en: [
      "The Original MF page now shows the last update date"
    ],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.4.1",
    date: "2025-08-06",
    features: [],
    features_en: [],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复选择版本时误触发下载弹窗的问题"
    ],
    fixes_en: [
      "Fixed the download modal being triggered accidentally when selecting a version"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.4.0",
    date: "2025-08-06",
    features: [
      "作品列表支持卡片视图，宽屏模式下可在列表与卡片间切换"
    ],
    features_en: [
      "The fangames list supports card view; wide screens can switch between list and card layouts"
    ],
    improvements: [
      "适配 SMWP v1.7.11 音乐包的 BGM 标识，SMWP 版本筛选支持带字母的版本号"
    ],
    improvements_en: [
      "Adapted BGM badges for SMWP v1.7.11 music packs; the SMWP version filter accepts version numbers with letters"
    ],
    fixes: [
      "修复页面报错问题",
      "修复非最新版本的下载链接处理"
    ],
    fixes_en: [
      "Fixed page errors",
      "Fixed download link handling for non-latest versions"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.3.7",
    date: "2025-07-07",
    features: [
      "支持按文件名搜索条目",
      "作品详情支持查看并复制数据包提取码"
    ],
    features_en: [
      "Entries can now be searched by file name",
      "Game details can now show and copy data package extraction codes"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.3.6",
    date: "2025-06-26",
    features: [
      "列表页新增条目数量统计"
    ],
    features_en: [
      "List pages now show entry count statistics"
    ],
    improvements: [
      "调整中文页面标题，修正标记圆点文案"
    ],
    improvements_en: [
      "Adjusted Chinese page titles and corrected the status dot wording"
    ],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.3.5",
    date: "2025-05-31",
    features: [
      "SMWP 作品新增版本筛选，并新增仅显示已收录 SMWP 作品的选项"
    ],
    features_en: [
      "Added a version filter for SMWP games and an option to show only games with SMWP bundled"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复深色模式下滚动条不可见的问题"
    ],
    fixes_en: [
      "Fixed invisible scrollbars in dark mode"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.3.4",
    date: "2025-05-31",
    features: [
      "MW 关卡条目新增状态标记圆点"
    ],
    features_en: [
      "MW level entries gained status dot indicators"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.3.3",
    date: "2025-05-31",
    features: [],
    features_en: [],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复国外作品数据包旧版本未按规则归到 old-versions 目录下的问题"
    ],
    fixes_en: [
      "Fixed old data packages of international games not being filed under the old-versions directory"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.3.2",
    date: "2025-05-31",
    features: [
      "国外作品旧版本自动识别并归到 old-versions 目录下"
    ],
    features_en: [
      "Old versions of international games are now auto-detected and filed under the old-versions directory"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.3.1",
    date: "2025-05-31",
    features: [
      "展开版本列表时标识当前最新版本"
    ],
    features_en: [
      "The current latest version is now marked when the version list is expanded"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  },
  {
    version: "1.3.0",
    date: "2025-05-31",
    features: [
      "作品卡片支持展开查看全部作品版本",
      "筛选栏新增重置筛选按钮",
      "条目新增「国内/国外作品」标识"
    ],
    features_en: [
      "Game cards can now be expanded to view all game versions",
      "Added a reset button to the filter bar",
      "Entries gained \"Chinese/International\" badges"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复筛选图标等细节样式"
    ],
    fixes_en: [
      "Fixed filter icon and other minor styles"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.2.1",
    date: "2025-05-31",
    features: [],
    features_en: [],
    improvements: [
      "返回顶部按钮等界面细节样式微调"
    ],
    improvements_en: [
      "Minor style tweaks such as the back-to-top button"
    ],
    fixes: [],
    fixes_en: [],
    misc: [
      "构建工具 Vite 升级至 v6"
    ],
    misc_en: [
      "Upgraded Vite to v6"
    ]
  },
  {
    version: "1.2.0",
    date: "2025-05-30",
    features: [
      "新增深色模式"
    ],
    features_en: [
      "Added dark mode"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复深色模式下表格边框、复制图标边框等显示问题"
    ],
    fixes_en: [
      "Fixed table borders, copy icon borders and other dark mode display issues"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.1.1",
    date: "2025-05-12",
    features: [
      "MW 关卡页支持同一作品多个关卡文件",
      "新增返回顶部按钮"
    ],
    features_en: [
      "MW levels page supports multiple filenames per game",
      "Added a back-to-top button"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复文件名含特殊字符时下载链接无法访问的问题"
    ],
    fixes_en: [
      "Fixed inaccessible download links for file names with special characters"
    ],
    misc: [],
    misc_en: []
  },
  {
    version: "1.1.0",
    date: "2025-02-04",
    features: [
      "MW 关卡新增社区资源站下载链接"
    ],
    features_en: [
      "Added Community File Hub download links for MW levels"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [
      "修复部分资源站链接无效的问题",
      "修复「最后更新」日期格式显示错误",
      "修复 files.fm 下载源名称显示错误",
      "修复 Cloudflare Pages 构建失败的问题"
    ],
    fixes_en: [
      "Fixed some invalid File Hub links",
      "Fixed incorrect \"last update\" date formatting",
      "Fixed the files.fm download source name display",
      "Fixed Cloudflare Pages build failures"
    ],
    misc: [
      "升级 Vite、nanoid 依赖"
    ],
    misc_en: [
      "Upgraded Vite and nanoid dependencies"
    ]
  },
  {
    version: "1.0.0",
    date: "2024-10-19",
    features: [
      "新版 Mario Forever 作品汇总站正式上线",
      "将国内/国外/重打包作品汇总页合并为一个页面，支持中英文切换",
      "支持按作品名称、作者、发布日期排序，列表默认按最新版本发布日期倒序",
      "新增筛选功能，可按名称、英文名、别名、缩写、作者、版本、国内/国外作品快速查找",
      "多版本作品折叠为一个条目，可选择特定版本查看该版本的发布链接与下载链接",
      "新增「Wiki 页面」按钮，可跳转至作品对应的 Wiki 页面",
      "新增「相关视频」按钮，用于收录玩家的通关录像、解说视频与二次创作等内容",
      "为带单独数据包（如音乐包）的作品提供数据包下载链接，并支持复制提取码"
    ],
    features_en: [
      "The new Mario Forever fangames download site officially launched",
      "Merged the Chinese/international/repackaged game pages into a single page with Chinese/English switching",
      "Sorting by game name, author and release date; the list defaults to newest release date first",
      "New filtering to quickly find games by name, alias, abbreviation, author, version or Chinese/international origin",
      "Multi-version games are collapsed into one entry where a specific version can be selected to view its release and download links",
      "Added a \"Wiki page\" button linking to each game's wiki page",
      "Added a \"related videos\" button to collect playthroughs, commentary videos and fan creations",
      "Games with separate data packages (e.g. music packs) offer data package download links, with copyable extraction codes"
    ],
    improvements: [],
    improvements_en: [],
    fixes: [],
    fixes_en: [],
    misc: [],
    misc_en: []
  }
];
