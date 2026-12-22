# API 文档

[English](API.md) | **简体中文**

需要服务端筛选和分页，请查看[运行时查询 API v2](#运行时查询-api-v2)。

## 静态 API（v1）

download.marioforever.net 提供一套**静态 JSON API**，包含 Mario Forever 同人作品、Super Mario Worker Project 作品、创作资源、Softendo 游戏与原版 Mario Forever 的完整数据，包括各项参数、资源站下载链接、作品图片路径与作品描述内容。

静态 API 在发布构建时由 `scripts/generate-api.js` 从独立数据仓 [`download-site-data/data/`](https://github.com/MarioForeverCommunity/download-site-data/tree/main/data) 的 YAML 数据生成，并随完整 release 部署。因此它**没有独立后端服务**，也不存在速率限制、鉴权或查询参数——你只需用任意 HTTP 客户端 GET 对应的 JSON 文件，再在本地做筛选。

## 快速开始

### 基址

```
https://download.marioforever.net/api/
```

本地开发时（`bun run dev`）为 `http://localhost:5173/api/`。

### 端点一览

| 端点 | 内容 | 条目数 | 顶层类型 |
| --- | --- | --- | --- |
| `/api/index.json` | 清单：列出所有端点及其条目数、生成时间 | — | 对象 |
| `/api/mf.json` | Mario Forever 同人作品 | ~600 | 数组 |
| `/api/mw.json` | Super Mario Worker Project 作品 | ~425 | 数组 |
| `/api/assets.json` | 创作资源（引擎、拓展、素材、特效、工具） | ~76 | 数组 |
| `/api/softendo.json` | Softendo / Buziol Games 游戏 | ~70 | 数组 |
| `/api/original-mf.json` | 原版 Mario Forever 全版本 | ~43 | 数组 |

除 `index.json` 外，每个端点的顶层都是一个**数组**，可直接遍历。

### 最简调用

```bash
curl https://download.marioforever.net/api/mf.json
```

```javascript
const res = await fetch('https://download.marioforever.net/api/mf.json')
const games = await res.json()
console.log(games.length)
```

```python
import requests
games = requests.get('https://download.marioforever.net/api/mf.json').json()
print(len(games))
```

### 先读清单

`index.json` 用于发现端点与检查数据新鲜度，适合做缓存判断。除 `generatedAt` 与 `endpoints` 外，还包含 `name`（API 名称）与 `notes`（对数据字段的说明）：

```javascript
const manifest = await fetch('https://download.marioforever.net/api/index.json').then(r => r.json())
// manifest.name          -> "download.marioforever.net static API"
// manifest.generatedAt   -> "2026-08-12T05:58:21.797Z"
// manifest.endpoints     -> [{ id, path, file, count, category }, ...]
// manifest.notes         -> [ ...字段说明 ]

for (const ep of manifest.endpoints) {
  console.log(ep.id, ep.count, ep.path)
}
```

## 通用约定

阅读各端点字段前，先了解以下贯穿全部数据的约定。

### 下载链接对象

所有下载链接都统一为**链接对象**，包含文件名与来源：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `fileName` | 字符串 \| null | 在资源站中的原始文件名 |
| `zh` | 字符串 \| null | 社区资源站（中文路径）链接 |
| `en` | 字符串 \| null | 社区资源站（英文路径）链接 |
| `size` | 数字 \| null | **仅 v2 查询接口**：资源站文件大小（字节），不可用时为 `null`；静态 JSON 不含此字段 |

需要注意：

- `zh` 与 `en` 指向**同一份文件**，只是资源站的目录命名不同（中文站用中文目录名）。按用户界面语言择一即可；`size` 也只查其中一个路径。
- MW 作品（`mw.json`）的英文路径是**压平**的：`https://file.marioforever.net/mario-worker/levels/<作者>/<文件名>`（没有「吧友作品 / Mario Worker 4.4 作品」分层），合作作品仍用 `合作作品` 目录名。
- v1 和 v2 的资源站下载、图片与 `description.files` 均返回**已编码的绝对 HTTPS URL**，请直接使用，不要拼接域名或再次编码。`fileName`、`fileNames` 和 `images.dir` 是原始元数据，不是 URL。第三方链接保持原样。

一个健壮的取链接写法：

```javascript
// 按语言选择资源站链接
function pickUrl(item, lan = 'zh') {
  return (lan === 'en' ? item.en : item.zh) || item.zh || null
}
```

### 失效链接标记

作者提供的发布链接（`source`）与官方下载链接（`download`）可能已失效。数据中不会删除它们，而是用布尔字段标注：

```json
"source":   { "url": "https://...", "urlAlt": null, "invalid": false, "invalidAlt": false },
"download": { "url": "https://...", "urlAlt": null, "code": "abcd", "invalid": true, "invalidAlt": false }
```

- `url` / `urlAlt`：`source` 的 `urlAlt` 为另一语言的发布链接；`download` 的 `urlAlt` 为备用下载链接——中英文页面均会展示 `url` 与 `urlAlt`，但国内作品（MF `type: chinese`）在英文页面会交换两者展示顺序（`urlAlt` 在前），国外作品顺序不变
- `invalid` / `invalidAlt`：对应链接是否已失效，展示时建议置灰或标注
- `download.code`：网盘提取码/密码（若需要）

### 图片

`images` 对象提供 `https://download.marioforever.net/data/` 下的图片绝对 URL：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `dir` | 字符串 | 该作品的数据目录名（可能为空） |
| `all` | 字符串数组 | 目录下所有图片 |
| `title` | 字符串 \| null | 通用标题图（`title.*`，不含版本号） |
| `cover` | 字符串 \| null | **封面**：站点卡片与详情抽屉实际展示的图，选取顺序为 版本专属标题图 → 通用标题图 → 目录内第一张图 |
| `versionTitle` | 字符串 \| null | 版本专属标题图（`title_<版本>.webp`），仅当文件名片段命中当前版本时才有值 |
| `logo` | 字符串 \| null | Logo 图（`logo.*`） |
| `showcase` | 字符串数组 | 截图（`showcase_*`），已按自然序排序 |

要还原站点上的封面，直接用 `cover` 即可；`title` 保持「只取 `title.*`」的严格语义，便于只想拿到通用标题图的场景。

```javascript
const cover = game.images.cover || game.images.title || game.images.logo || game.images.all[0]
const src = cover ?? null   // "https://download.marioforever.net/data/mf-games/Fear%20the%20Eye/title.webp"
```

### 描述

作品描述有两个来源，用途不同：

- **`inlineDescription`** — 列表中的一句话简短说明，直接内联在数据里。
  - MF：`{ zh, en }` 对象
  - MW / Assets：字符串或 `null`
- **`description`** — 长篇 Markdown 详细介绍，**内容已内联**，无需再发请求。

```json
"description": {
  "default": "_**⚠This level contains flashing...**_\r\n\r\nSubmission to PK!MF...",
  "zh": null,
  "en": null,
  "files": ["https://download.marioforever.net/data/mf-games/Fear%20the%20Eye/description.md"]
}
```

| 字段 | 说明 |
| --- | --- |
| `default` | `description.md` 的内容（语言中立，优先使用） |
| `zh` | `description_zh.md` 的内容 |
| `en` | `description_en.md` 的内容 |
| `files` | 上述文件的源路径，供溯源 |

读取顺序建议 `default` → 当前语言 → 另一语言：

```javascript
function getDescription(item, lan = 'zh') {
  const d = item.description
  return d.default || (lan === 'zh' ? d.zh : d.en) || d.zh || d.en || null
}
```

得到的是 Markdown 源码，需自行渲染（本站使用 `markdown-it`）。

### 日期

所有日期均为 `YYYY-MM-DD` 格式的字符串（如 `"2026-08-12"`），可能为 `null`。可直接字符串比较排序，或 `new Date(str)` 解析。

## 端点详解

### `/api/mf.json` — Mario Forever 同人作品

顶层字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `category` | 字符串 | 固定为 `"mf"` |
| `name` | 字符串 | 作品原始名称 |
| `nameAlt` | 字符串 \| null | 英文名/译名 |
| `aliases` | 字符串数组 | 别名、缩写，便于搜索 |
| `author` | 字符串数组 | 作者（始终为数组，即使只有一人） |
| `authorAlt` | 字符串数组 \| null | 作者英文名 |
| `firstAuthor` | 字符串 \| null | 用于构建资源站路径的主作者名 |
| `type` | 字符串 | `chinese`（国内作品）/ `international`（国外作品） |
| `software` | 字符串 \| 字符串数组 | 制作软件，游戏级别：`mmf`/`godot`/`gamemaker`/`flash`/`other`；支持单个值或数组（如 `["mmf", "godot"]`），数组会去重。未指定时默认 `"mmf"` |
| `engine` | 字符串 \| 字符串数组 | 作品所用的制作模板标识，例如 `"rainbow-engine"` 或 `["cauldron-engine", "mario-stg-engine"]`。未指定时为 `"other"`。 |
| `language` | 字符串数组 | 游戏支持的语种，使用简短 locale，如 `["en"]`、`["zh", "fr"]`；同一作品可含多种语言。未指定时默认 `["en"]`，只指定非英语语言时不会自动补入 `en`；区域/文字后缀会收敛到主语言（如 `zh-Hant` → `zh`） |
| `tags` | 字符串数组 | 标签，如 `Single Level`、`Speedrun`、`Horror` |
| `wiki` | 对象 | `{ zh, en }` Wiki 链接 |
| `homepage` | 对象 | `{ zh, en, repo }` 主页 / 源码仓库链接 |
| `inlineDescription` | 对象 | `{ zh, en }` 简短说明 |
| `versions` | 数组 | 全部版本，见下 |
| `currentVersion` | 字符串数组 | **当前（最新）版本名列表**，见下 |
| `currentVersionAlt` | 字符串 \| null | 顶层 `ver_alt` 字段（作品首个版本对应的英文名/别名，通常与当前版本一致） |
| `images` | 对象 | 见「图片」 |
| `description` | 对象 | 见「描述」 |

`versions` 中每个版本：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `version` | 字符串 | 版本名（可能为空字符串，表示单版本作品） |
| `versionAlt` | 字符串 \| null | 版本英文名/别名 |
| `date` | 字符串 \| null | 发布日期 |
| `current` | 布尔 | 该版本是否为当前版本 |
| `software` | 字符串 \| 字符串数组 | 该版本的制作软件，支持单个值或数组（数组会去重）：显式指定则用之，否则回退到游戏级 `software`（最终未指定时为 `"mmf"`） |
| `engine` | 字符串 \| 字符串数组 | 该版本所用的制作模板标识。版本级取值覆盖作品级取值，两处都未指定时为 `"other"`。 |
| `platform` | 字符串 | 该版本的平台：`Windows` / `Linux` / `macOS` / `Android` / `iOS` / `J2ME` / `Flash`。YAML 中可用版本级 `platform` 字段手动指定已知平台，指定后强制覆盖扩展名与版本号的自动检测 |
| `source` | 对象 | 发布链接，见「失效链接标记」 |
| `download` | 对象 | 官方下载链接与提取码（含备用提取码 `codeAlt`） |
| `dataDownload` | 对象 | 数据包（如音乐）的外部下载链接与提取码，见下 |
| `resource` | 对象 | 游戏本体的链接对象 |
| `dataResource` | 对象 | 数据包（如音乐）的链接对象 |
| `repacker` | 字符串 \| null | 重打包者（若为重打包版本） |

`dataDownload` 结构：`{ url, code, invalid }`，与 `download` 类似但无备用链接（仅对应数据包的 `data_download_url`/`data_code`）。注意它与 `dataResource`（资源站镜像）并存、来源不同。

关于 **`currentVersion` 是数组**：一个作品可以同时有多个「当前版本」（例如同一作品的 Windows 版与 Android 版并列为最新）。因此该字段列出所有当前版本的名称：

```javascript
// 取出该作品的全部当前版本对象
const currents = game.versions.filter(v => v.current)
// 或按名称
const currents2 = game.versions.filter(v => game.currentVersion.includes(v.version))

// 只要一个代表版本
const primary = game.versions.find(v => v.current) || game.versions[0]
```

`current` 解析规则：
- 存在显式 `current: true` 的版本时，这些版本为当前版本（支持多 current）。
- 无任何显式 `current: true` 时，自动回退为日期最新的版本；但若该最新日期版本已显式 `current: false`，则不再自动标记（此时次新版本也不会被视为 current）。

无版本数据的条目 `currentVersion` 为空数组。

**国外作品（`international`）旧版本归档**：非当前版本（解析后 `current === false`）的 `resource` / `dataResource` 链接（`zh` / `en`）会在文件名前加入 `old-versions/` 指向归档路径（重打包版本与手机游戏平台 Android / iOS / J2ME 除外）；`fileName` 字段保留原始文件名。

**重打包版本路径**：带 `repacker` 的非手机版本仍使用当前的重打包根目录（中文 `重打包作品/`、英文 `repackaged-fangames/`），并在其下按作品作者（`firstAuthor`）分目录；重打包版本不应用旧版本归档规则。

<details>
<summary>示例条目</summary>

```json
{
  "category": "mf",
  "name": "Mario Forever: Maker Party",
  "nameAlt": null,
  "aliases": ["MFMP", "马造派对"],
  "author": ["绿色的糖果"],
  "authorAlt": ["Green Sweet"],
  "type": "chinese",
  "language": ["en"],
  "tags": ["Multiplayer"],
  "wiki": { "zh": null, "en": null },
  "homepage": { "zh": null, "en": null, "repo": null },
  "inlineDescription": { "zh": null, "en": null },
  "firstAuthor": "绿色的糖果",
  "versions": [
    {
      "version": "Windows",
      "versionAlt": null,
      "date": "2026-07-09",
      "current": true,
      "platform": "Windows",
      "source": {
        "url": "https://www.marioforever.net/thread-3825-1-1.html",
        "urlAlt": null, "invalid": false, "invalidAlt": false
      },
      "download": {
        "url": "https://pan.baidu.com/s/1wK_60l654Kp-zaPEVsWgcg?pwd=mfmp",
        "urlAlt": "https://www.mediafire.com/folder/hgtsobi2ofnn2/mfmp",
        "code": "mfmp", "codeAlt": null, "invalid": false, "invalidAlt": false
      },
      "dataDownload": { "url": null, "code": null, "invalid": false },
      "resource": {
        "fileName": "mfmp_20260709.rar",
        "zh": "https://file.marioforever.net/Mario%20Forever/%E5%9B%BD%E5%86%85%E4%BD%9C%E5%93%81/2026/mfmp_20260709.rar",
        "en": "https://file.marioforever.net/mario-forever/games/chinese-fangames/2026/mfmp_20260709.rar"
      },
      "dataResource": { "fileName": null, "zh": null, "en": null },
      "repacker": null
    }
  ],
  "currentVersion": ["Windows", "Android"],
  "currentVersionAlt": null,
  "images": { "dir": "...", "all": [], "title": null, "logo": null, "showcase": [] },
  "description": { "default": null, "zh": null, "en": null, "files": [] }
}
```

</details>

### `/api/mw.json` — Super Mario Worker Project 作品

SMWP 作品只有中文数据、无 `nameAlt`/`type` 等双语字段，但 `resource` / `dataResource` 的链接对象同时给出 `zh` 与 `en` 路径。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `category` | 字符串 | 固定为 `"mw"` |
| `name` | 字符串 | 作品名称 |
| `aliases` | 字符串数组 | 别名 |
| `author` | 字符串数组 | 作者（多作者即合作作品） |
| `smwpVer` | 字符串 \| null | 兼容字段，取 `smwpVersions` 的第一项，如 `v1.7.12`、`MW 4.4` |
| `smwpVersions` | 字符串数组 | 作品使用的全部 SMWP 版本，保留原始顺序并去重 |
| `date` | 字符串 \| null | 发布日期 |
| `hasBgm` | 布尔 | 是否含自定义 BGM |
| `hasBundledSmwp` | 布尔 | 是否已附带 SMWP 本体 |
| `inlineDescription` | 字符串 \| null | 简短说明 |
| `wiki` | 字符串 \| null | Wiki 链接 |
| `homepage` | 字符串 \| null | 主页链接 |
| `source` / `download` | 对象 | 发布链接 / 下载链接 |
| `resource` | 数组 | 作品文件的链接对象**列表**（可能分卷，故为数组）；对站点自动生成的中文路径，由 `smwpVersions` 首项决定目录，首项为 `MW 4.4` / `MW 4.0` 时位于 `Mario Worker 4.4 作品/`，否则位于普通 SMWP 目录 |
| `dataResource` | 数组 | 数据包文件的链接对象列表（托管在资源站时）；站点自动生成的中文路径同样适用首项规则 |
| `dataDownload` | 对象 | 数据包**外链**（如网盘）`{ url, code, invalid }`；与 `dataResource` 相互独立，可同时存在 |
| `smwp` | 对象 \| null | 第一个可用版本的 SMWP 本体下载 `{ zh }` |
| `smwpData` | 对象 \| null | 第一个可用版本的 SMWP 音乐/数据包下载 `{ zh }` |
| `smwpDownloads` | 数组 | 每个可映射版本对应的 `{ version, downloadVersion, url, dataUrl }` |
| `images` / `description` | 对象 | 同通用约定 |

`resource` 是数组而非单个对象，因为一个作品可能有多个文件（关卡文件 + 练习模式、分卷压缩包等）：

上述中文目录选择规则同时适用于站点自动生成的 `resource` 与 `dataResource` 链接；数据源中显式填写的 `file_url` / `data_file_url` 会原样输出。

```javascript
for (const file of level.resource) {
  console.log(file.fileName, file.zh, file.en)
}
```

`hasBundledSmwp` 为 `true` 时 `smwp` 和 `smwpData` 为 `null`，`smwpDownloads` 为空数组（作品自带引擎，无需另行下载）。多版本作品的 `smwp`、`smwpData` 和 `smwpVer` 保留第一项兼容行为，完整信息请读取数组字段。

<details>
<summary>示例条目</summary>

```json
{
  "category": "mw",
  "name": "A Day Out 一命特别版+全存档练习模式",
  "aliases": ["ADO"],
  "author": ["玛丽的死对头"],
  "smwpVer": "v1.7.8",
  "smwpVersions": ["v1.7.8"],
  "date": "2026-07-29",
  "hasBgm": false,
  "hasBundledSmwp": false,
  "inlineDescription": null,
  "wiki": "https://zh.wiki.marioforever.net/wiki/Super_Mario_Worker_Maker",
  "homepage": null,
  "source": { "url": "https://www.marioforever.net/thread-3910-1-1.html", "invalid": false },
  "download": { "url": null, "code": null, "invalid": false },
  "resource": [
    {
      "fileName": "A Day Out (Golden Road).smwp",
      "zh": "https://file.marioforever.net/Mario%20Worker/%E5%90%A7%E5%8F%8B%E4%BD%9C%E5%93%81/%E7%8E%9B%E4%B8%BD%E7%9A%84%E6%AD%BB%E5%AF%B9%E5%A4%B4/A%20Day%20Out%20(Golden%20Road).smwp",
      "en": "https://file.marioforever.net/mario-worker/levels/%E7%8E%9B%E4%B8%BD%E7%9A%84%E6%AD%BB%E5%AF%B9%E5%A4%B4/A%20Day%20Out%20(Golden%20Road).smwp"
    }
  ],
  "dataResource": [],
  "smwp": {
    "zh": "https://file.marioforever.net/smwp/smwp-1.7.8.7z"
  },
  "smwpData": {
    "zh": "https://file.marioforever.net/smwp/Data.7z"
  },
  "smwpDownloads": [
    {
      "version": "v1.7.8",
      "downloadVersion": "v1.7.8",
      "url": "https://file.marioforever.net/smwp/smwp-1.7.8.7z",
      "dataUrl": "https://file.marioforever.net/smwp/Data.7z"
    }
  ]
}
```

</details>

### `/api/assets.json` — 创作资源

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `category` | 字符串 | 固定为 `"assets"` |
| `name` / `nameAlt` | 字符串 | 资源名称 |
| `aliases` | 字符串数组 | 别名 |
| `author` | 字符串数组 | 作者 |
| `type` | 字符串 | `engine` 引擎 / `addon` 拓展 / `sprite` 素材 / `effect` 特效 / `tool` 工具 / `mwtool` MW 工具 |
| `path` | 字符串 | 引擎类资源的子目录（仅 `type: engine`） |
| `inlineDescription` | 字符串 \| null | 简短说明 |
| `repo` | 字符串 \| null | 源码仓库 |
| `variants` | 数组 | 变体/版本列表，见下 |
| `currentVariant` | 字符串 \| null | 首个变体名 |
| `currentVersion` | 字符串 \| null | 首个变体的版本号 |
| `image` | 字符串 \| null | 资源配图的绝对 URL |

`variants` 中每项：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `variant` | 字符串 \| null | 变体名（如「本体」「特效包」），单一版本时为 `null` |
| `version` | 字符串 \| null | 版本号 |
| `date` | 字符串 \| null | 发布日期 |
| `source` / `download` | 对象 | 发布链接 / 下载链接，结构同通用约定（含 `url` / `urlAlt` / `code` / `codeAlt` / `invalid` / `invalidAlt`） |
| `resource` | 数组 | 链接对象列表（一个变体可含多个文件） |

> 条目级的 `download_url` / `code` / `source_url` 等会被**每个变体继承**：变体自身写了同名字段则以其为准，未写则回退到条目级值。因此多版本资源（如「彩虹引擎」）的每个变体都能拿到网盘链接与发布帖，不会出现 `null`。

<details>
<summary>示例条目</summary>

```json
{
  "category": "assets",
  "name": "全图工具",
  "author": ["数字1528君"],
  "type": "addon",
  "path": "",
  "variants": [
    {
      "variant": null,
      "version": null,
      "date": "2026-04-04",
      "source": { "url": "https://www.marioforever.net/thread-3828-1-1.html", "invalid": false },
      "download": { "url": null, "code": null, "invalid": false },
      "resource": [
        {
          "fileName": "截图Active(2026.4.4).mfa",
          "zh": "https://file.marioforever.net/Mario%20Forever/%E5%BC%95%E6%93%8E/%E6%8B%93%E5%B1%95%E8%B5%84%E6%BA%90%E5%8C%85/%E6%88%AA%E5%9B%BEActive(2026.4.4).mfa",
          "en": "https://file.marioforever.net/mario-forever/engines/resource-packs/%E6%88%AA%E5%9B%BEActive(2026.4.4).mfa"
        }
      ]
    }
  ],
  "currentVariant": null,
  "currentVersion": null,
  "image": null
}
```

</details>

### `/api/softendo.json` — Softendo / Buziol Games

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `category` | 字符串 | 固定为 `"softendo"` |
| `name` | 字符串 | 游戏名称 |
| `aliases` | 字符串数组 | 别名 |
| `type` | 字符串 | `mario` / `mff`（Mario Forever Flash）/ `flash` / `non-mario` / `banesoft` |
| `software` | 字符串 \| 数组 | 制作软件，如 `gamemaker`、`flash`、`["flash","mmf"]` |
| `genre` | 字符串数组 | 类型，如 `Puzzle`、`Shmup` |
| `language` | 字符串数组 | 游戏语种，如 `["en"]`、`["pl"]`；对应站点列表页的语言筛选与国旗标识 |
| `initialYear` | 数字 \| null | 首次发布年份 |
| `isNsmf` | 布尔 | 是否为 New Super Mario Forever（使用特殊下载路径） |
| `versions` | 数组 | 版本列表，见下 |
| `currentVersion` | 字符串 \| null | 首个版本名 |
| `years` | 数字数组 | 涉及的所有年份（升序） |
| `image` | 字符串 \| null | 单张封面图（标题界面或 logo），如 `https://download.marioforever.net/data/softendo/Sonic%20in%20Marioland.webp`；无 showcase |

`versions` 中每项：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `version` | 字符串 | 版本名，如 `"2018"`、`"Lite 2011"` |
| `year` | 数字 \| null | 发布年份 |
| `installer` | 数组 | 安装版链接对象列表（通常 0 或 1 项） |
| `portable` | 数组 | 绿色版链接对象列表 |
| `selfextract` | 数组 | 自解压版链接对象列表 |

`portable` / `selfextract` 的每项额外含 `kind` 字段，标明文件形态：`portable`、`exe`、`swf`、`zip`。Flash 类游戏常同时提供 `swf` 与 `exe`：

```javascript
for (const v of game.versions) {
  for (const item of [...v.installer, ...v.portable, ...v.selfextract]) {
    console.log(v.version, item.kind ?? 'installer', item.en)
  }
}
```

三者统一为数组，可用同一套逻辑遍历；不存在对应形态时为空数组。

### `/api/original-mf.json` — 原版 Mario Forever

顶层直接是版本数组（无作品层级）：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `version` | 字符串 | 版本名，如 `v4.4`、`Advance v4.41`、`The Lost Map` |
| `date` | 字符串 \| null | 发布日期 |
| `rating` | 字符串 \| null | 星级推荐度，如 `★★★★☆` |
| `ratingScore` | 数字 \| null | 星级的数字化表示，1~10 |
| `installer` | 对象 | 安装版，见下 |
| `portable` | 对象 | 绿色版链接对象 |

`ratingScore` 换算规则：`★` 计 2 分，`☆`（半星）计 1 分，满分 10。便于排序与比较：

| rating | score | | rating | score |
| --- | --- | --- | --- | --- |
| ☆ | 1 | | ★★★ | 6 |
| ★ | 2 | | ★★★☆ | 7 |
| ★☆ | 3 | | ★★★★ | 8 |
| ★★ | 4 | | ★★★★☆ | 9 |
| ★★☆ | 5 | | ★★★★★ | 10 |

`installer` 在通用链接对象之外，额外含两个布尔标记：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `toolbar` | 布尔 | 安装程序是否捆绑 Mario Forever Toolbar（广告插件）。为 `true` 时建议提示用户在安装时取消勾选，或优先使用绿色版 |
| `nsmf` | 布尔 | 是否使用 New Super Mario Forever 路径格式（影响 `installer` 的链接，不影响 `portable`） |

```json
{
  "version": "v5.0",
  "date": "2010-11-24",
  "rating": "★★",
  "ratingScore": 4,
  "installer": {
    "fileName": "Mario Forever 5.0.exe",
    "toolbar": true,
    "nsmf": false,
    "zh": "https://file.marioforever.net/Mario%20Forever/Mario%20Forever%20%E5%85%A8%E7%89%88%E6%9C%AC%E4%B8%8B%E8%BD%BD/%E5%AE%89%E8%A3%85%E7%89%88/Mario%20Forever%205.0.exe",
    "en": "https://file.marioforever.net/mario-forever/games/original-mf/installer/Mario%20Forever%205.0.exe"
  },
  "portable": {
    "fileName": "Mario Forever 5.0.7z",
    "zh": "https://file.marioforever.net/Mario%20Forever/Mario%20Forever%20%E5%85%A8%E7%89%88%E6%9C%AC%E4%B8%8B%E8%BD%BD/%E7%BB%BF%E8%89%B2%E7%89%88/Mario%20Forever%205.0.7z",
    "en": "https://file.marioforever.net/mario-forever/games/original-mf/portable/Mario%20Forever%205.0.7z"
  }
}
```

某些版本没有安装版或绿色版，此时 `fileName` 与两个链接均为 `null`，但对象结构保持完整，无需判空分支。

## 使用示例

### 搜索作品

名称、英文名与别名都应参与匹配：

```javascript
const games = await fetch('https://download.marioforever.net/api/mf.json').then(r => r.json())

function search(list, query) {
  const q = query.trim().toLowerCase()
  return list.filter(g =>
    g.name.toLowerCase().includes(q) ||
    (g.nameAlt || '').toLowerCase().includes(q) ||
    g.aliases.some(a => a.toLowerCase().includes(q)) ||
    g.author.some(a => a.toLowerCase().includes(q))
  )
}

search(games, 'MFMP')
```

### 按标签与类型筛选

```javascript
// 国内作品中的单关卡作品
const singleLevels = games.filter(g =>
  g.type === 'chinese' && g.tags.includes('Single Level')
)
```

### 按发布日期排序

日期在版本层级，取其当前版本的日期：

```javascript
function latestDate(game) {
  const dates = game.versions.map(v => v.date).filter(Boolean)
  return dates.sort().at(-1) || ''
}

const recent = [...games].sort((a, b) => latestDate(b).localeCompare(latestDate(a))).slice(0, 20)
```

### 取某作品的全部下载方式

```javascript
function collectDownloads(game, lan = 'zh') {
  const out = []
  for (const v of game.versions) {
    // 官方下载链接
    if (v.download.url && !v.download.invalid) {
      out.push({ version: v.version, kind: '官方', url: v.download.url, code: v.download.code })
    }
    // 资源站
    for (const res of [v.resource, v.dataResource]) {
      if (!res.fileName) continue
      const site = lan === 'en' ? res.en : res.zh
      if (site) out.push({ version: v.version, kind: '资源站', url: site })
    }
  }
  return out
}
```

### 统计某作者的作品

```javascript
const byAuthor = new Map()
for (const g of games) {
  for (const a of g.author) {
    byAuthor.set(a, (byAuthor.get(a) || 0) + 1)
  }
}
const top = [...byAuthor].sort((a, b) => b[1] - a[1]).slice(0, 10)
```

### 合并多个端点

```javascript
const BASE = 'https://download.marioforever.net/api'
const [mf, mw, assets] = await Promise.all(
  ['mf', 'mw', 'assets'].map(id => fetch(`${BASE}/${id}.json`).then(r => r.json()))
)
// 每条数据都带 category 字段，合并后仍可区分来源
const all = [...mf, ...mw, ...assets]
```

### Python 示例

```python
import requests

BASE = 'https://download.marioforever.net/api'
games = requests.get(f'{BASE}/mf.json').json()

# 找出当前版本的资源站链接，并打印下载链接
for g in games:
    for v in g['versions']:
        if not v['current']:
            continue
        res = v['resource']
        if res['zh']:
            print(g['name'], v['version'] or '(单版本)', res['zh'])
```

## 注意事项

**缓存与更新** — 静态 API 在发布时从精确的数据提交生成。建议客户端缓存并通过 `index.json` 的 `generatedAt` 判断是否需要刷新，避免反复拉取完整数据。

**文件体积** — `mf.json` 内联了全部描述文本，体积较大（数 MB）。服务端已启用 gzip/brotli 压缩，正常 HTTP 客户端会自动解压。若只需少量字段，请在获取后自行裁剪，或考虑仅在需要时加载。

**没有查询参数** — 静态文件不支持 `?category=` 之类的服务端筛选，所有筛选、排序、分页都需在客户端完成。

**字段可能为 null** — 数据由社区协作维护，多数字段是可选的。请始终做空值判断，不要假定某字段一定存在。

**结构可能演进** — 本 API 目前未做版本化。若字段结构发生变化，会在仓库提交记录与本文档中说明。生产环境使用建议锁定自建副本，或关注仓库更新。

**数据来源与许可** — 数据来自 [`download-site-data/data/`](https://github.com/MarioForeverCommunity/download-site-data/tree/main/data) 下的 YAML 列表与媒体文件，由 Mario Forever 社区共同维护。项目以 MIT 协议开源，欢迎在协议范围内使用；引用数据时请注明来源为 download.marioforever.net。

## 运行时查询 API v2

现有 `/api/*.json` 静态接口保持不变。VPS 同时提供查询式运行时 API，供第三方工具和 Discord 机器人使用，避免每次下载完整目录。

运行时接口入口为 `/api/v2`，分类名称为 `mf`、`mw`、`mwr`、`assets`、`softendo`、`original` 和 `all`。其中 `original` 对应静态接口的 `/api/original-mf.json`，静态接口路径不会改变。

`GET https://download.marioforever.net/api/v2/` 列出目录和端点。常用接口：

- `GET /api/v2/search`：跨目录或指定目录搜索
- `GET /api/v2/{catalog}/search`：在单个目录中搜索
- `GET /api/v2/{catalog}/random`：随机返回作品
- `GET /api/v2/{catalog}/tags`：统计标签
- `GET /api/v2/{catalog}/years`：统计年份
- `GET /api/v2/{catalog}/authors`：统计作者
- `GET /api/v2/{catalog}/record`：按 `id` 获取单条记录
- `GET /api/v2/health`：健康检查
- `GET /api/v2/filesize?path=…`：查询资源站文件大小，返回 `{ok,path,size}`（`size` 为字节数，取不到时为 `null`）。由服务端转发到本机 OpenList（`OPENLIST_URL`，默认 `http://127.0.0.1:5244`），仅用于生产站同源访问未暴露公网的 OpenList
- `search`、`record`、`random` 返回的记录里，每个资源站链接对象都附带 `size`（字节，不可用时为 `null`）；`facets` 统计端点不返回记录，因此不含该字段

所有查询可省略路径中的目录，默认查询全部，也可用 `catalog=mf,mwr` 或重复传参指定多个目录。不包含 MW 杯。搜索和随机返回 `{ok,catalog,total,offset,limit,results}`，随机不重复抽取，`count` 优先于 `limit`。`record` 必须传一个 ID，返回 `{ok,catalog,result}`，未找到返回 404。请使用查询结果中的 ID 而非网页深链；MWDB 编号为数字（摘要中为字符串），其他 ID 包含目录和位置，重新构建后可能变化。

将 `search` 换为 `tags`、`authors`、`types`、`years`、`versions`、`platforms`、`software`、`engines`、`genres` 或 `languages` 可统计筛选结果。`total` 为命中作品数，`results` 返回按数量降序的全部 `{value,count}`，同一作品每个值只计一次，不分页、不裁剪。

查询参数包括：

- `catalog`：`mf`、`mw`、`mwr`、`assets`、`softendo`、`original`，也可使用 `all`
- `q`：搜索标题、别名、作者、标签、类型、软件、引擎和版本
- `fuzzy=1`：在严格搜索结果较少时启用错字容错
- `id`：精确查询记录 ID；可重复或使用逗号分隔多个 ID
- `title`、`author`、`creator`：标题或作者搜索，可重复或逗号分隔
- `tag`、`type`、`version`、`platform`、`software`、`engine`、`year`、`language`、`genre`：任一匹配
- 上述筛选项均可加 `_all` 要求全部匹配、加 `_not` 排除任一命中。可重复或用逗号分隔，不区分大小写，按完整值匹配。不同条件须同时满足。
- `date_from`、`date_to`：一个包含首尾的 ISO 日期区间
- `date_in`、`date_not`：可重复的 `起始:结束` 区间，任一端可留空
- `has_date`、`has_image`、`has_description`、`has_download`、`has_software`、`has_bgm`、`bundled`：布尔筛选，接受 `1/0` 或 `true/false`。下载只检查是否收录未标失效的作品链接或资源站链接，不实时探测。
- `recent`：指定最近 1–30 个自然日（含当天）的动态日期范围。值为 `1`–`30` 时取对应天数，`true` 等同 `30`，`false` 或 `0` 反向排除最近 30 天内的作品。匹配任一完整日期（`YYYY-MM-DD`）落在范围内的作品；按请求时动态计算，不写入静态 API，仅年份的日期和未来日期不匹配。
- `new`：接受与 `recent` 相同的取值（`1`–`30`、`true`、`false`/`0`）。MF 目录按“新作”规则判断：最早版本的完整发布日期落在指定范围内时命中；MW、MWR 等其他目录中 `new` 视为 `recent` 的别名。与 `recent` 一样按请求时动态计算，不写入静态 API。
- `sort`：`name`、`author`、`date`、`id` 或 `random`；`order`：`asc` 或 `desc`
- `limit`：默认 10，最大 100；`offset`：分页偏移量
- `fields`：仅返回指定顶层字段，例如 `fields=id,name,author`
- `summary=1`：返回适合机器人列表展示的精简记录
- `random=1`：随机排序；该请求不缓存
- `count`：随机结果数，默认 10，最多 100
- `filesize`：默认开启，返回结果中的资源站链接对象附带 `size`；传 `filesize=0`（或 `false`）跳过文件大小查询，结果不含 `size` 字段

MF 平台沿用站点判定；版本级 `platform` 手动指定的已知平台优先，覆盖扩展名检测。`language` 同时用于 MF 与 Softendo；MF 的多语言值支持 `language`（任一）、`language_all`（全部）与 `language_not`（排除）。MW 的类型用扩展名，`has_bgm` 和 `bundled` 分别表示含自定义音乐和自带编辑器，MW 与 MWR 均支持这两个标记；`genre` 用于 Softendo。标题和作者按归一化子串匹配，含别名及外文名。

各条件以整部作品为单位，可匹配不同版本。年份用 `YYYY`，日期用 `YYYY-MM-DD`。正向区间取并集，任一日期落入排除区间则排除整条作品。只记录年份时按全年与区间有交集计算。无日期作品不匹配正向区间，也不受排除区间影响。日期升序取最早、降序取最晚，缺失值靠后。

MF 目录的 `Inactive` 标签由 API v2 按请求时动态补充：最新版本日期早于服务器当前日期 24 个月的作品，在 `tag` 筛选、`tags` 统计及返回记录的 `tags` 字段中都会包含 `Inactive`。静态 API 不包含该自动标签；自动 `Demo` 标签已由生成脚本写入静态 API 的 MF 记录 `tags` 中（若 YAML 已有同名标签则不重复添加），API v2 可直接查询。

MF 的 `engine`、`engine_all` 和 `engine_not` 按作品所有版本的有效引擎标识匹配。只要某个版本的有效引擎值为 `other`，`engine=other` 就会命中该作品。MF 精简记录返回作品级 `engine`。

MW 的 `version`、`version_all` 和 `version_not` 按 `smwpVersions` 中的全部版本匹配。MW 精简记录的 `version` 仍为首个版本，同时返回完整的 `smwpVersions` 数组。

MF 的 `software`、`software_all` 和 `software_not` 按作品及所有版本的有效制作软件匹配。任一作品级或版本级 `software` 数组中的值都会参与匹配和统计。

示例：

```text
/api/v2/search?catalog=all&q=castle&limit=10&summary=1
/api/v2/mf/years?date_in=2020-01-01:&date_not=2021-01-01:2021-12-31
/api/v2/mf/search?engine=rainbow-engine&summary=1&fields=id,name,engine
/api/v2/mf/search?recent=30&sort=date&order=desc&summary=1
/api/v2/mf/search?new=30&sort=date&order=desc&summary=1
/api/v2/mwr/search?new=7&sort=date&order=desc&summary=1
/api/v2/mf/engines
/api/v2/mwr/random?tag_all=Castle,Dark&tag_not=Snow&count=3
/api/v2/mw/search?type=smwp&has_bgm=1&sort=date&order=desc
/api/v2/mwr/search?bundled=1&sort=date&order=desc
/api/v2/softendo/years
/api/v2/mwr/record?id=1985
```

错误请求返回 HTTP 400，并以 `{ "ok": false, "error": "..." }` 描述错误。接口默认允许跨域 GET，适合浏览器工具和 Discord 机器人调用。

## 本地生成

服务从 `MFD_API_DIR` 指向的目录读取生成的 JSON，生产环境指向当前 release 的 `api/`。本地同时开发前端与 API 时运行 `bun run dev:all`：前端开发插件只生成一次索引并后台生成 API，API 服务通过活动缓存指针自动跟随更新，默认监听 `127.0.0.1:8787`，可通过 `API_HOST`、`API_PORT` 覆盖。仅启动 API 时运行 `bun run api:dev`，它会重建默认开发缓存后再启动；已有生成目录时也可设置 `MFD_API_DIR` 后运行 `bun run api`。反向代理 `/api/v2/`；请求时会检测解析后的文件路径、修改时间与大小，业务代码变更后需重启服务。

API 由 `scripts/generate-api.js` 生成到发布输出目录：

```bash
bun run build
```

`bun run build` 从 `MFD_DATA_DIR`、`DATA_DIR` 或同级 `mfdownload-data/data` 读取数据工作树，先构建 Vite 页面，再把数据快照复制到 `dist/data/`，生成图片索引和静态 API、压缩 YAML、打包运行时 API，并写出 `manifest.json`。

如需新增字段或端点，请修改 `scripts/generate-api.js`。注意其中的下载链接构建逻辑镜像了 `src/util/` 下的 `GameUtil.js`、`SoftendoUtil.js`、`AssetUtil.js` 与 `src/components/OriginalMfTable.vue`，修改路径规则时请保持两侧一致。
