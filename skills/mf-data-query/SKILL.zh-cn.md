---
name: "mf-data-query"
version: "3.0.0"
skill_id: "mf-data-query"
description: "通过 download.marioforever.net 的运行时 API v2 查询作品、关卡、作者、下载链接与说明信息；适用于 MF 同人作品、MW 关卡、MWR 关卡、创作资源、Softendo 游戏与原版 MF 版本。"
tags:
  - mario-forever
  - mario-worker
  - api-v2
  - rest
  - data-query
  - download-links
  - fangames
  - smwp
user_invocable: true
disable_model_invocation: false
metadata:
  openclaw:
    requires:
      env: []
      bins: []
    homepage: https://download.marioforever.net/
    repository: https://github.com/MarioForeverCommunity/download-site-next
    data_source: https://download.marioforever.net/api/v2/
---

# Mario Forever / Mario Worker 数据查询 Skill（中文版）

> 本文是 [SKILL.md](SKILL.md) 的中文版，核心规则与英文版同步。完整的查询参数、筛选语义和响应契约见 [API 中文文档](https://github.com/MarioForeverCommunity/download-site-next/blob/main/API.zh-cn.md#运行时查询-api-v2)。

使用 [download.marioforever.net](https://download.marioforever.net/) 的**运行时 API v2**，查询 Mario Forever 同人作品、Mario Worker 与 MWR 关卡、创作资源、Softendo 游戏及原版 MF 版本。

**数据访问**：向 `https://download.marioforever.net/api/v2` 发送 HTTP `GET` 请求。搜索、筛选、排序、分页、字段投影和分面统计都由 API 完成。不要读取仓库里的 YAML 或静态 JSON 文件；API 无法访问时直接说明查询未能完成。

**基础 URL**：

```text
https://download.marioforever.net/api/v2
```

`GET /api/v2` 会列出支持的目录和端点。除 `204` 响应外，所有 JSON 响应体都带有布尔值 `ok`。

如果线上 API 与本 Skill 不一致，请先检查 `GET /api/v2` 和返回的错误响应；不要回退读取仓库数据文件。

## 目录

| 目录 | 内容 | 说明 |
|---|---|---|
| `mf` | Mario Forever 同人作品 | 国内与国外作品 |
| `mw` | Mario Worker 关卡作品 | **不包含** MW 杯 |
| `mwr` | Mario Worker Remake 关卡 | MWDB 镜像与其他来源 |
| `assets` | MF 引擎、拓展、特效、素材、工具 | 版本按 variant 归一化 |
| `softendo` | Softendo / Buziol / Banesoft 游戏 | 没有实际作者字段 |
| `original` | 原版 Mario Forever 版本 | URL 中使用 `original` |
| `all` | 以上六个目录 | 省略 `catalog` 或传 `catalog=all` |

单目录查询使用 `/api/v2/{catalog}/...`；跨目录查询使用 `/api/v2/search?catalog=mf,mwr`。如果路径中的目录与 `catalog` / `category` 查询参数冲突，API 会返回 400。

## 端点

| 端点 | 用途 |
|---|---|
| `GET /api/v2` | 列出目录与端点 |
| `GET /api/v2/health` | 服务健康检查 |
| `GET /api/v2/{catalog}/search` | 搜索与筛选记录 |
| `GET /api/v2/{catalog}/record?id=...` | 获取恰好一条完整记录 |
| `GET /api/v2/{catalog}/random` | 随机返回记录，不缓存 |
| `GET /api/v2/{catalog}/tags` | 统计标签值 |
| `GET /api/v2/{catalog}/types` | 统计类型值 |
| `GET /api/v2/{catalog}/versions` | 统计版本值 |
| `GET /api/v2/{catalog}/platforms` | 统计平台值 |
| `GET /api/v2/{catalog}/software` | 统计制作软件值 |
| `GET /api/v2/{catalog}/engines` | 统计引擎值 |
| `GET /api/v2/{catalog}/years` | 统计年份 |
| `GET /api/v2/{catalog}/authors` | 统计作者 |
| `GET /api/v2/{catalog}/languages` | 统计语言 |
| `GET /api/v2/{catalog}/genres` | 统计游戏类型 |
| `GET /api/v2/filesize?path=/...` | 查询一个 File Hub 文件的大小 |

统计端点在 URL 中使用复数名，筛选参数使用单数名。

## 查询参数

### 搜索与身份匹配

- `catalog` / `category`：目录名，可重复或用逗号分隔，例如 `catalog=mf,mwr`。省略时查询全部目录。
- `q`：在标题、别名、作者、标签、类型、制作软件、引擎、平台、版本、年份、语言和游戏类型中做较宽的归一化子串搜索。可重复传参，多个值是 OR；不会按逗号拆分 `q`。
- `title`：在标题和别名中做归一化子串搜索，可重复或用逗号分隔。
- `author` / `creator`：在作者名和作者外文名中做归一化子串搜索，可重复或用逗号分隔。
- `id` / `ids`：精确记录 ID，可重复或用逗号分隔。`record` 要求恰好传一个 ID。
- `fuzzy=1`：仅在严格匹配没有结果时启用错字容错。

名称或别名优先用 `title`，作者用 `author`，不确定匹配字段时用 `q`。归一化子串匹配会忽略大小写、空格和标点。

### 精确筛选

`tag`、`type`、`version`、`platform`、`software`、`engine`、`year`、`language` 和 `genre` 按完整值匹配，不区分大小写。

- 同一参数传多个值时是 OR：`tag=Castle,Forest`。
- 加 `_all` 要求全部命中：`tag_all=Castle,Dark`。
- 加 `_not` 排除任一命中：`tag_not=Snow`。
- 不同参数之间是 AND。

`author` 属于文本搜索；需要作者精确计数时使用 `/authors`。

### 日期与布尔值

- `date_from` / `date_to`：一个包含首尾的 ISO 日期区间（`YYYY-MM-DD`）。
- `date_in` / `date_not`：可重复的 `FROM:TO` 区间，任一端可留空，例如 `date_in=2020-01-01:`。
- `has_date`、`has_image`、`has_description`、`has_download`、`has_software`、`has_bgm`、`bundled`：使用 `1`/`0` 或 `true`/`false`。
- `recent`：指定最近 1–30 个自然日（含当天）；取值为 `1`–`30` 表示天数，`true` 等同 `30`，`false`/`0` 反向排除最近 30 天。匹配任一完整日期（`YYYY-MM-DD`）落在范围内的作品，按请求动态计算，不进入静态 API。
- `new`：取值与 `recent` 相同（`1`–`30`、`true`、`false`/`0`）；MF 目录按“新作”规则判断（最早版本发布日期在指定范围内），MW、MWR 等其他目录中视为 `recent` 的别名，按请求动态计算。
- 正向日期区间取并集；任一日期落入排除区间就会排除整条记录。只有年份的记录按全年参与区间判断。无日期记录不命中正向区间，也不会被排除区间移除。
- 按日期排序时，升序取最早日期，降序取最晚日期，无日期记录排在最后。
- `has_download` 只检查是否收录未标失效的作品链接或资源站链接，不实时探测可用性。`has_bgm`、`bundled` 对 MW 和 MWR 均适用，分别表示含自定义 BGM、自带编辑器。
- MF 目录的 `Inactive` 自动标签（最新版本日期早于服务器当前日期 24 个月）由 API v2 动态补充，可用于 `tag=Inactive` 筛选、`/tags` 统计，并会出现在返回记录的 `tags` 中；自动 `Demo` 标签则由生成脚本写入静态 API 的 MF 记录 `tags` 中（已有同名标签时不重复添加），API v2 可直接查询。

### 排序、分页与字段投影

- `sort`：`name`（默认）、`author`、`date`、`id` 或 `random`。
- `order`：`asc`（默认）或 `desc`。
- `offset`：偏移量，默认 `0`。
- `limit`：每页数量，默认 `10`，最大 `100`。
- `summary=1`：返回适合列表展示的精简记录。
- `fields=id,name,author`：只返回指定的顶层字段，可与 `summary=1` 联用。
- `filesize=0` 或 `false`：跳过 File Hub 大小查询并省略 `size`；默认开启。
- `random=1` 或 `sort=random`：随机排序，响应使用 `Cache-Control: no-store`。
- `count`：随机结果数量，默认 `10`，最大 `100`，只能用于随机查询。随机抽样不重复，不能用 `limit` 控制随机结果数量；响应中的 `limit` 等于 `count`。

需要获取全部匹配项时，以不超过 100 的步长递增 `offset`，直到覆盖 `total`。

## 响应

搜索与随机结果：

```json
{
  "ok": true,
  "catalog": "mw",
  "total": 123,
  "offset": 0,
  "limit": 10,
  "results": []
}
```

单条记录：

```json
{ "ok": true, "catalog": "mwr", "result": {} }
```

分面统计：

```json
{
  "ok": true,
  "catalog": "mw",
  "total": 439,
  "results": [{ "value": "MW 4.4", "count": 88 }]
}
```

分面统计覆盖所有命中筛选条件的记录，按数量降序返回且不分页。`total` 是命中记录数，不是各计数之和。

错误：

- 400：查询参数非法、目录冲突、日期或区间格式错误，或 `record` 的 ID 数量不对。
- 404：路径不存在或记录不存在。
- 405：使用了 `GET`、`HEAD`、`OPTIONS` 之外的方法。
- 503：目录暂时不可用。

错误响应体为 `{ "ok": false, "error": "..." }`。成功查询允许跨域并可缓存 60 秒；随机请求、错误响应以及无法取得大小的 `filesize` 响应不缓存。

### 精简记录与完整记录

`summary=1` 返回以下字段（存在时）：

```text
category, id, name, image, author, date, type, tags, version, resource,
engine (仅 mf), smwpVersions (仅 mw)
```

完整记录由 `record` 或不带 `summary=1` 的 `search` 返回；它保留下方各目录的字段，并补充 `category`、`id` 和 `name`。下载地址、完整版本列表、说明正文与完整图集必须读取完整记录。

`fields` 只选择顶层字段。例如 `fields=id,name,download` 会返回完整的 `download` 对象；如果精简记录中没有所需字段，应改取完整记录。

### ID 与文件大小

- 始终使用 API 返回的 `id`，不要自行拼接 ID，也不要把网页深链参数直接当作 API ID。
- 精简记录中的 `id` 是字符串；完整记录保留原始类型。
- MWDB 的完整记录 ID 是数字。其他来源的 ID 可能包含目录位置，重建后可能变化。
- `filesize` 会给可识别的 `file.marioforever.net` 链接对象添加字节数 `size`；无法取得时为 `null`。`filesize=0` 会跳过查询并完全移除该字段。
- `GET /api/v2/filesize?path=/...` 查询单个路径，返回 `{ ok, path, size }`。

## 完整记录结构

每条完整记录都带有规范化的顶层字段 `category`、`id` 和 `name`，以及下方各目录专有的字段。

### mf（MF 同人作品）

每条记录代表一部同人作品。

```jsonc
{
  "category": "mf",
  "id": "mf:example:1",
  "name": "游戏名称",
  "nameAlt": "English Name",                // 缺失时为 null
  "aliases": ["别名1", "BW"],               // 备用名 / 缩写
  "author": ["作者1", "作者2"],             // 数组；多人为合作作品
  "authorAlt": ["English Author"],          // 数组或 null
  "type": "chinese | international",
  "software": "mmf",                        // 未指定时默认 "mmf"；字符串或数组，如 ["mmf", "godot"]
  "engine": "cloud-engine",                 // 计算后的有效引擎标识；字符串或数组
  "language": ["en"],                       // 简短 locale 数组，如 ["zh", "fr"]；未指定时默认 ["en"]
  "tags": ["Horror", "Single Level"],       // 作品标签
  "wiki": { "zh": null, "en": null },
  "homepage": { "zh": null, "en": null, "repo": null },
  "inlineDescription": { "zh": null, "en": null },  // 简短介绍
  "firstAuthor": "作者1",                   // 用于资源路径
  "currentVersion": ["v1.0"],               // 当前版本名，数组可包含多个；当前版本无名称时可为空数组
  "currentVersionAlt": null,
  "versions": [
    {
      "version": "v1.0",
      "versionAlt": "Version 1.0",
      "date": "2026-01-01",
      "current": true,                      // 计算出的当前 / 最新标记
      "software": "mmf",                    // 字符串或数组；版本级值覆盖作品级值
      "engine": "cloud-engine",             // 该版本计算出的有效引擎；字符串或数组
      "source": {
        "url": "https://...", "urlAlt": null,
        "invalid": false, "invalidAlt": false
      },
      "download": {
        "url": "https://...", "urlAlt": null,
        "code": "abc123", "codeAlt": null,  // 提取码
        "invalid": false, "invalidAlt": false
      },
      "dataDownload": { "url": null, "code": null, "invalid": false },
      "resource": {                        // 资源站链接（单个对象）
        "fileName": "game.zip", "zh": "https://file.marioforever.net/...", "en": "https://..."
      },
      "dataResource": { "fileName": null, "zh": null, "en": null },  // 数据包
      "repacker": null                     // 重打包者
    }
  ],
  "images": { "dir": "DirName", "all": [], "title": null, "cover": null, "versionTitle": null, "logo": null, "showcase": [] },
  "description": { "default": "Markdown 内容 | null", "zh": null, "en": null, "files": [] }
}
```

**`mf` 关键规则：**
- `language` 是去重后的短主语言 locale 数组（`en`、`pl`、`zh`、`fr`、`ru` 等）。字段缺失或为空时解析为 `["en"]`；显式只写非英语语言时不会补入英语。站点在所有 MF 作品都未显式提供该字段时隐藏语言筛选。
- `current: true` 标记当前版本。当前版本集合由 API 计算（显式 `current` 标记优先；否则取日期最新的版本）。用户未指定版本时，使用 `current: true` 的版本；如果没有标记，或标记的当前版本名为空，则回退到 `versions[0]`。`version: ""` 表示没有版本名的单版本条目；当前版本无名称时，`currentVersion` 可为 `[]`。
- 国外作品的非当前版本已在资源站链接中写入 `old-versions/`，直接使用 `resource.zh` / `resource.en`。
- 重打包版本（存在 `repacker`）仍使用当前的重打包目录（`zh` 为 `重打包作品/`，`en` 为 `repackaged-fangames/`），并在其下按作品作者 `firstAuthor` 分目录；这类版本不应用 `old-versions/` 归档前缀，直接使用 `resource.zh` / `resource.en`。
- `resource` 与 `dataResource` 是单个对象，不是数组。

### mw（MW 关卡）

每条完整记录代表一个 Mario Worker 关卡。API v2 不提供 MW 杯记录。

```jsonc
{
  "category": "mw",
  "id": "mw:关卡名称:1",
  "name": "关卡名称",
  "aliases": ["别名"],
  "author": ["作者1", "作者2"],             // 数组；多人为合作作品
  "authorAlt": ["English Author"],          // 数组或 null
  "smwpVer": "v1.7.12",                     // 首个版本；为兼容保留
  "smwpVersions": ["v1.7.12"],              // 所需或兼容的全部 SMWP 版本
  "levelTypes": ["smwl", "mfs"],            // 关卡文件类型；始终为数组
  "date": "2026-01-01",
  "hasBgm": true,
  "hasBundledSmwp": false,
  "inlineDescription": "描述信息",
  "wiki": null,                             // 字符串或 null（中文 Wiki）
  "homepage": null,                         // 字符串或 null
  "source": { "url": null, "invalid": false },
  "download": { "url": null, "code": null, "invalid": false },
  "resource": [                             // 数组；每个文件一项
    { "fileName": "level.smwl", "zh": "https://file.marioforever.net/Mario%20Worker/...", "en": "https://file.marioforever.net/mario-worker/levels/..." }
  ],
  "dataResource": [],                       // 数组；数据包（如音乐）
  "dataDownload": { "url": null, "code": null, "invalid": false },
  "smwp": { "zh": null },                   // 首个可用版本的 SMWP 下载链接
  "smwpData": { "zh": null },               // 首个提供数据包的版本的链接
  "smwpDownloads": [                        // 每个已解析下载链接一项
    { "version": "v1.7.12", "downloadVersion": "v1.7.12", "url": "https://...", "dataUrl": "https://..." }
  ],
  "images": { "dir": "...", "all": [], "title": null, "cover": null, "versionTitle": null, "logo": null, "showcase": [] },
  "description": { "default": null, "zh": null, "en": null, "files": [] }
}
```

**`mw` 关键规则：**
- `resource` 与 `dataResource` 是数组，每项生成一个资源站链接。带 `.7z.001`、`.rar.002` 等分卷编号的文件名表示分卷压缩包。
- 自动生成的中文资源站路径由 `smwpVersions` 首项决定：首项为 `MW 4.4` / `MW 4.0` 时使用 `Mario Worker 4.4 作品/`，否则使用普通 SMWP 目录；该规则同时适用于 `resource` 与 `dataResource`，显式直链则原样保留。
- `levelTypes` 始终是数组（未记录类型时为空数组），也会进入 `type` 筛选和精简记录的 `type`。
- 合作作品（`author` 为数组）的预计算链接已解析到「合作作品」目录。
- SMWP 已捆绑（`hasBundledSmwp: true`）或未列出 SMWP 版本时，`smwp` 与 `smwpData` 为 `null`，`smwpDownloads` 为空数组。否则它们为 `{ zh }` 对象；无法解析出链接时（例如 MW 4.0 或未收录映射的版本），`zh` 为 `null`。
- 多版本作品的 `smwpVer`、`smwp`、`smwpData` 保留兼容摘要（首个所需版本、首个可用安装包、首个可用数据包）；完整版本与逐版本链接读取 `smwpVersions` 和 `smwpDownloads`。
- `version`、`version_all`、`version_not` 都会匹配 `smwpVersions` 中的任意值，因此即使所选版本不是首项，作品也能命中。

### mwr（Mario Worker Remake 关卡）

每条完整记录代表一个重制关卡、Scenario 或地图：

```jsonc
{
  "category": "mwr",
  "id": 1985,                           // MWDB 记录为数字；其他来源可能是计算出的字符串
  "name": "Ten Levels Part VII",
  "author": "zekotron",                 // 字符串，或合作作品的字符串数组
  "authorAlt": null,                    // 字符串数组或 null
  "date": "2026-08-04",
  "tags": ["Castle", "Dark", "Forest", "Maze", "Underwater"],
  "type": ["mfel", "mfsc"],             // mfel / mfes / mlws / cml / mfsc / mfs / mwws / mfem
  "mwrVer": "3.0",                      // 3.0 / 2.5 / 2.1 / 2.0 / Android / MCM
  "hasBgm": false,                      // 是否含自定义 BGM
  "hasBundledMwr": false,               // 是否自带 MW
  "source": { "url": "https://marioworkerdatabase.altervista.org/file.php?id=1985", "invalid": false },
  "download": {
    "url": "https://...", "fileName": "Ten Levels Part VII.zip",
    "fileNames": ["Ten Levels Part VII.zip"], "code": null, "invalid": false
  },
  "resource": [
    { "fileName": "Ten Levels Part VII.zip", "url": "https://file.marioforever.net/mario-worker/levels/zekotron/Ten%20Levels%20Part%20VII.zip" }
  ],
  "images": { "dir": "...", "all": ["https://download.marioforever.net/..."], "title": null, "cover": "https://...", "versionTitle": null, "logo": null, "showcase": [] },
  "description": { "default": "纯文本 | null", "zh": null, "en": null, "files": [] }
}
```

**`mwr` 关键规则：**
- `mwrVer` 是引擎版本；`type` 是文件格式代码字符串或数组。
- `resource[].url` 指向社区 File Hub 副本，`download.url` 是原始 MWDB 或网盘链接。
- `description` 来自 `.txt` 文件，是纯文本而非 Markdown。
- 精简记录用 `version` 表示 `mwrVer`，完整记录保留 `mwrVer`。
- 可使用 `tag_all` / `tag_not`、`type`、`version`、`has_bgm` 和 `bundled` 筛选；`hasBundledMwr` 对应 `bundled` 筛选，MW 目录的对应字段仍是 `hasBundledSmwp`。

### original（原版 MF 版本）

扁平列表，每个版本一条记录：

```jsonc
{
  "category": "original",
  "id": "original:v44:10",
  "name": "v4.4",
  "version": "v4.4",
  "date": "2009-07-08",
  "rating": "★★★★★",          // 星级字符串
  "ratingScore": 10,           // 数字评分：★ = 2，☆ = 1，满分 10
  "installer": {
    "fileName": "Mario Forever 4.4.exe",
    "toolbar": false,          // true = 安装程序捆绑 MF Toolbar 广告插件
    "nsmf": false,             // true = 使用 NSMF 链接路径（已应用）
    "zh": "https://file.marioforever.net/...", "en": "https://..."
  },
  "portable": {
    "fileName": "Mario Forever 4.4.7z",
    "zh": "https://file.marioforever.net/...", "en": "https://file.marioforever.net/..."
  }
}
```

**`original` 关键规则：**
- `installer` / `portable` 是单个对象；该版本不存在对应文件时 `zh` / `en` 为 `null`。
- `installer.toolbar` 为 `true` 时，展示安装版链接须注明捆绑工具栏（含广告插件 / with toolbar）。

### assets（创作资源与引擎）

每条记录代表一项资源或引擎，版本 / 变体归一化为 `variants`：

```jsonc
{
  "category": "assets",
  "id": "assets:example:1",
  "name": "资源名称",
  "nameAlt": "English Name",
  "aliases": ["别名"],
  "author": ["作者"],
  "authorAlt": ["English Author"],
  "type": "engine | editor | addon | effect | sprite | tool | mwtool",
  "path": "Folder/Name",            // 分类子目录（已并入链接）
  "pathAlt": null,
  "inlineDescription": "描述",
  "inlineDescriptionAlt": "English description",
  "repo": null,
  "currentVariant": null,           // 存在 variants 时为第一个变体名
  "variants": [
    {
      "variant": null,              // 变体名（无变体时为 null）
      "variantAlt": null,
      "version": "1.0",
      "date": "2026-01-01",
      "source": { "url": null, "invalid": false },
      "download": { "url": null, "code": null, "invalid": false },
      "resource": [                 // 数组；每个文件一项
        { "fileName": "asset.zip", "zh": "https://file.marioforever.net/...", "en": "https://..." }
      ]
    }
  ],
  "currentVersion": "1.0",           // 第一个变体的版本；该变体无版本时为 null
  "image": "https://download.marioforever.net/data/assets/xxx.webp"
}
```

**`assets` 关键规则：**
- `path` / `pathAlt` 用于 engine 与 editor 条目，且已并入资源链接。
- `variants` 保留源顺序。`currentVariant` 是第一个具名变体，`currentVersion` 是第一个变体的版本（可能为 `null`）；`currentVersion` 为空时使用 `variants[0].version`。
- 通常使用单个 `image` URL；如果多张图片共享前缀，记录也可能包含 `images` 数组。

### softendo（Softendo / Buziol Games）

每条记录代表一款 Buziol Games（Softendo）游戏：

```jsonc
{
  "category": "softendo",
  "id": "softendo:example:1",
  "name": "Mario Forever Block Party",
  "aliases": ["MFBP"],
  "type": "mario | mff | flash | non-mario | banesoft",
  "software": "gamemaker",          // 字符串或数组，如 ["flash", "mmf"]
  "genre": ["Puzzle"],
  "language": ["en"],               // 字符串或数组
  "initialYear": 2008,              // 首次发布年份（未指定时自动推导）
  "isNsmf": false,
  "versions": [
    {
      "version": "2018",
      "year": 2018,
      "installer": [                // 数组（0 或 1 项）
        { "fileName": "game (2018).exe", "zh": "https://...", "en": "https://..." }
      ],
      "portable": [                 // 数组；每个便携文件一项
        { "fileName": "game (2018).zip", "kind": "portable", "zh": "https://...", "en": "https://..." }
      ],
      "selfextract": []             // 结构与 portable 相同
    }
  ],
  "currentVersion": "2018",         // 多版本条目取第一个版本名；单版本简写时为 null
  "years": [2008, 2018],
  "image": "https://download.marioforever.net/data/softendo/xxx.webp"
}
```

**`softendo` 关键规则：**
- `portable[].kind` 表示文件形态：`portable` / `exe` / `swf` / `zip`（或对象的其他键）。用它标注链接（如「EXE 版」/「SWF 版」）。
- Kliktopia 重打包版本的链接已指向 kliktopia-repackage 目录。
- `versions` 保留源顺序，不能假定最新在前；`currentVersion` 非空时使用它，否则取 `versions[0]`。

## 图片与说明

### 图片

- MF、MW、MWR 完整记录包含 `images`（`dir`、`all`、`title`、`cover`、`versionTitle`、`logo`、`showcase`），其中图片均为可直接使用的完整 URL。站内封面取 `cover`；`title` 是通用标题图，`versionTitle` 是 MF 的版本专属标题图。
- Assets 与 Softendo 记录在 `image` 中提供完整 URL；多图资源也可能同时提供 `images` 数组。
- 精简记录只提供单个 `image` URL（有封面时即封面），不包含完整图集。

### 说明文本

说明内容内嵌在完整记录中。需要时用 `fields=` 请求 `description` 和 `inlineDescription`，不要另行抓取 `description.files`。

- MF、MW、MWR 的 `description` 为 `{ default, zh, en, files }`。MF 与 MW 是 Markdown，MWR 是来自 `.txt` 文件的纯文本。
  - 面向中文用户时的呈现优先级：先 `description.default`，再 `description.zh`；英文用户：先 `description.default`，再 `description.en`。
- 简短介绍：
  - MF：`inlineDescription.zh` / `inlineDescription.en`
  - MW：`inlineDescription`（单个字符串）
  - Assets：`inlineDescription` 与 `inlineDescriptionAlt`（英文）
  - MWR：无
  - Softendo：无

**长说明与简短介绍同时存在时**：以长说明为主内容，把简短介绍作为补充备注（如以「备注：」/ "Note:" 开头）。

**只有其一**：呈现该内容。**两者皆无**：该条目没有说明。

## 链接解读规则

API v2 返回的是完整且已做 URL 编码的链接，应按原样使用，不要重新拼接路径或再次编码。中英双语 File Hub 链接对象按用户语言优先取 `zh` 或 `en`，对应值为 `null` 时回退到另一种。MWR 的 `resource[].url` 以及 `smwpDownloads[].url` / `dataUrl` 已经使用合适的公开路径。

### 下载链接

展示 `download.url` / `urlAlt` 时识别托管平台。下表与 [src/config.js](https://github.com/MarioForeverCommunity/download-site-next/blob/main/src/config.js) 的 `downloadName` 保持一致：

| 域名特征 | 中文名 | 英文名 | 显示提取码 |
|----------------|-------------|--------------|------------|
| `mwcup\d{4}.marioforever.net` | MW 杯比赛系统 | MWCup Contest System | 否 |
| `file.marioforever.net` | 社区资源站 | Community File Hub | 否 |
| `pan.baidu.com` / `yun.baidu.com` | 百度网盘 | Baidu Netdisk | 是 |
| `lanzou[a-z].com` | 蓝奏云 | Lanzou | 是 |
| `ysepan.com` / `ys168.com` / `ysupan.com` | 永硕 E 盘 | YSEPan | 是 |
| `pan.quark.cn` | 夸克网盘 | Quark | 是 |
| `qfile.qq.com` | QQ 闪传 | QQ File Transfer | 否 |
| `mediafire.com` | - | MediaFire | 否 |
| `files.fm` | - | files.fm | 否 |
| `mega.nz` | - | MEGA | 否 |
| `cdn.discordapp.com` | - | Discord | 否 |
| `rnx.su` | - | Nextcloud (Meteo Dream) | 否 |
| `nx.wtf` | - | Cloudreve (Meteo Dream) | 否 |
| `drive.google.com` / `docs.google.com` | - | Google Drive | 否 |
| `dropbox.com` | - | Dropbox | 否 |
| `(app.)?box.com` | - | Box | 否 |
| `sendspace.com` | - | Sendspace | 否 |
| `themariovariable.org` | TMV 个人网站 | TMV's website | 否 |
| `wsw233.com` | 秘帆文件站 | WSW Zone | 是 |
| `easypaste.org` | - | EasyPaste | 否 |
| `gamejolt.com` | - | Game Jolt | 否 |
| `yadi.sk` / `disk.yandex.(ru\|com)` | - | Yandex | 否 |
| `cloud.mail.ru` | - | Mail.ru Cloud | 否 |
| `123(pan\|\d{3})\.(com\|cn)` | 123 云盘 | 123Pan | 是 |
| `1drv.ms` | - | OneDrive | 否 |
| `github.com` | - | GitHub | 否 |

链接带提取码（`code` / `codeAlt`）时必须一并显示。`invalid` / `invalidAlt` 为 `true` 表示链接已失效，标注为「已失效」。

MWR 记录的 `download.url` 若不属于下表任何域名，站点会用通用回退名称 **MW Database** 标注。

### 来源链接

常用名称来自 `src/config.js` 的 `sourceName`；界面也可能使用括号中的简称。`-` 表示没有定义中文名：

| 域名特征 | 中文名 | 英文名 |
|----------------|-------------|--------------|
| `tieba.baidu.com` | 百度贴吧 | Baidu Tieba |
| `archive.marioforever.net` | 贴吧备份 | Tieba Archive |
| `mwcup.marioforever.net` | Mario Worker 杯 | Mario Worker Cup |
| `marioforever.net` | Mario Forever 社区（简称 MF 社区） | marioforever.net |
| `marioforever.space` | - | Mario Forever Space |
| `youtube.com` | - | YouTube |
| `marioforeverforum.boards.net` | - | Mario Forever Forum |
| `marioworkerdatabase.altervista.org` | - | MW Database |
| `themariovariable.org` | TMV 个人网站 | TMV's website |
| `x.com` / `twitter.com` | X / Twitter | X / Twitter |
| `bilibili.com` | 哔哩哔哩（简称 B 站） | Bilibili |
| `gamejolt.com` | - | GameJolt |
| `github.com` | - | GitHub |

## 查询流程

### 第 1 步：选择目录

- MF 同人作品 → `mf`
- MW 关卡 → `mw`
- MWR 关卡 → `mwr`
- 创作资源或引擎 → `assets`
- Softendo / Buziol 游戏 → `softendo`
- 原版 MF 版本 → `original`

不确定目录时，直接使用 `GET /api/v2/search?...`，或传 `catalog=mf,mwr` 搜索多个目录。

### 第 2 步：用精简结果搜索

先请求 `summary=1` 或明确的顶层字段；不需要文件大小时传入 `filesize=0`：

```text
GET /api/v2/mf/search?title=Mario%20Forever%3A%20Maker%20Party&summary=1&fields=id,name,author&filesize=0
```

名称或别名用 `title`，作者用 `author`，不确定字段时用 `q`。简称或缩写可用 `title` 或 `q` 查询；命中多条时全部列出。严格匹配无结果时再加 `fuzzy=1` 重试。

### 第 3 步：按 ID 获取完整记录

使用搜索返回的 `id`：

```text
GET /api/v2/mf/record?id=<returned-id>&filesize=0
```

`record` 只接受一个 ID。跨目录 ID 自带目录前缀时无需猜测来源。只需要少数字段时用 `fields=`，避免传输大块 `description`。用户询问文件大小时保留默认的 `filesize` 行为。

### 第 4 步：分页或统计

- 以 `offset` 和不超过 100 的 `limit` 翻页，直到覆盖所需记录或 `total`。
- 需要数量分布时使用 `/api/v2/{catalog}/authors`、`tags`、`versions`、`types`、`years` 等统计端点。
- 随机抽取使用 `/random?count=N`；`count` 只能用于随机请求。

### 第 5 步：只呈现用户询问的信息

**重要：只呈现用户询问的字段。** 不要把整条记录全部倾倒出来。回应范围应与问题匹配：

- 问「谁做的」/「作者是谁」→ 只给作者
- 问「下载链接」/「在哪下载」→ 给出下载链接（含提取码）和资源站链接
- 问「发布日期」/「什么时候发布的」→ 只给日期
- 问「资源站链接」/「资源站地址」→ 只给资源站链接
- 问「Wiki 链接」/「Wiki 词条」→ 只给 Wiki URL
- 问「XX 作品有哪些版本」→ 只给版本名（用 `versions[].version` / `currentVersion`）
- 问「XX 是什么作品」/「XX 对应哪个作品」（别名检索）→ 只给全名，可附作者
- 问「XX 有什么说明」/「XX 的详细介绍」/「XX 怎么安装」→ 读取并呈现内嵌的说明（见「说明文本」）
- 泛问某个作品（「介绍一下某某作品」）→ 给出综合摘要，含说明（如有）

回应时始终带上作品 / 关卡名作为上下文，让用户知道信息对应哪个条目。

**可用字段速查**（按需使用）：

| 字段 | API 路径 | 说明 |
|-------|----------|-------------|
| 名称 | `name` + `nameAlt` | 中文名（及英文名，如有） |
| 别名 | `aliases` | 备用名 / 缩写 |
| 作者 | `author` + `authorAlt` | 作者；数组用「、」连接 |
| 类型 | `type` | chinese / international / engine / editor / addon / mwtool / mario / mff / flash / non-mario / banesoft 等；MW 使用 `levelTypes` 数组，MWR 使用文件格式值 |
| 引擎 (MF) | `engine` | 计算后的有效引擎标识，字符串或数组；无法识别时回退为 `other` |
| 语言 | `language` | MF 与 Softendo 的简短 locale 数组；MF 仅在字段缺失或为空时默认 `["en"]`，支持 `_all` / `_not` 等筛选 |
| 标签 | `tags` | 作品标签（MF、MWR；Softendo 使用 `genre`） |
| 版本 | `versions[].version`（mf、softendo）/ `variants[].version`（assets）/ `smwpVer` 或 `smwpVersions`（mw）/ `mwrVer`（mwr）/ `version`（original） | `currentVersion` 非空时用它，否则取第一个版本 / 变体；`currentVersion` 可能为 `null` 或空 |
| 发布日期 | `versions[].date`（mf）/ `variants[].date`（assets）/ `date`（mw、mwr、original）/ `versions[].year` 或 `years`（softendo） | `YYYY-MM-DD` 格式；Softendo 使用年份 |
| 发布帖/来源 | `versions[].source`（mf）/ `variants[].source`（assets）/ `source`（mw、mwr） | `url` + `invalid`；按来源链接规则识别平台 |
| 下载链接 | `versions[].download`（mf）/ `variants[].download`（assets）/ `download`（mw、mwr） | `url` / `urlAlt` + `code` / `codeAlt` + `invalid` 标记；Softendo 使用 `installer` / `portable` / `selfextract` |
| 资源站链接 | `versions[].resource`（mf：对象）、`variants[].resource`（assets：数组）、`resource`（mw、mwr：数组） | 可直接使用的 URL 与 `fileName`；可能含 `size` |
| 数据包 | `versions[].dataDownload` + `versions[].dataResource`（mf）/ `dataDownload` + `dataResource`（mw） | 数据包下载 / 资源站链接 |
| SMWP 版本 | `smwpVer` / `smwpVersions` | 首个兼容版本 / 完整版本数组（仅 `mw`） |
| SMWP 下载 | `smwp.zh` / `smwpDownloads` | 首个可用安装包 / 逐版本安装包与数据包链接（仅 `mw`；`smwp` 可能为 `null`） |
| MWR 版本 | `mwrVer` / `version` | 完整记录 / 精简记录字段；也可用 `version=` 筛选 |
| MWR 类型 | `type` | 文件格式值或列表，如 `mfel`、`mfsc`、`mfem`、`mfs` |
| Wiki 词条 | `wiki.zh` / `wiki.en`（mf）/ `wiki`（mw） | Wiki 页面直链 |
| 主页/仓库 | `homepage.zh/en/repo`（mf）/ `homepage`（mw）/ `repo`（assets） | 主页与源码仓库 |
| 视频 | — | API 中没有视频字段（`mf` 记录不含视频字段） |
| 制作软件 | `software` | mmf / flash / gamemaker / godot 等，字符串或数组；条目级（mf、softendo）或版本级（mf） |
| 详细说明 | `description.default/zh/en` | 内嵌内容：MF / MW 为 Markdown，MWR 为纯文本 |
| 简短介绍 | `inlineDescription`（assets 另有 `Alt`） | 短文本备注；与 Markdown 说明配合使用 |
| 游戏类型 (Softendo) | `genre` | 游戏类型列表 |
| 首次发布年份 | `initialYear` | 仅 Softendo |
| 推荐度 | `rating` / `ratingScore` | 星级字符串 / 1–10 分（仅 `original`） |
| 安装版 | `installer` | fileName + toolbar/nsmf 标记 + zh/en 链接（`original`；Softendo 为 `versions[].installer`） |
| 绿色版 | `portable` | fileName + zh/en 链接（`original`；Softendo 为 `versions[].portable`，含 `kind`） |
| 重打包者 | `repacker` | 重打包作者（mf versions） |
| 图片 | `images.*` / `image` | 可直接使用的完整 URL |

### 特殊情况

- **默认版本**：用户未指定版本时，MF 使用 `current: true` 的版本（若没有标记或当前版本名为空，则回退到 `versions[0]`）；Softendo 使用 `currentVersion`，为空时取 `versions[0]`；Assets 使用 `currentVersion`，为空时取 `variants[0].version`。Softendo 保留源顺序，不能假定最新在前；`currentVersion` 可能为 `null` 或空。
- **指定版本**：用户指定版本名（如 "v2.0"、"重打包版"）时，只呈现该版本。泛问时提醒还有其他版本。
- **失效链接**：`invalid` / `invalidAlt` 为真时标注「已失效」。
- **数组作者**：展示时用「、」连接。
- **数组资源**：`resource`（mw、mwr，以及 assets 的 `variants[].resource`）、`dataResource`（mw）与 `portable` / `selfextract`（softendo）均为数组，每项一个链接。
- **多个 SMWP 版本**：`smwpVer` 只保存首个兼容版本；所有版本及对应下载链接读取 `smwpVersions` 与 `smwpDownloads`。
- **MW 版本筛选**：`version_all`、`version_not` 与 `version` 都会匹配 `smwpVersions` 的全部值，即使所选版本不是首项也能命中。
- **别名歧义**：一个缩写可能命中多个条目，必须全部呈现。
- **SMWP 链接**：编辑器已捆绑或未列出 SMWP 版本时，`smwp` / `smwpData` 可能为 `null`；无法解析链接时其 `zh` 字段可能为 `null`。所有可用的逐版本安装包和数据包链接读取 `smwpDownloads`。
- **MW 杯**：API v2 不提供 MW 杯，不得声称能从 v2 查询。
- **MWR 说明**：纯文本，不是 Markdown。

## 示例问答

### 示例 1：按作品名查询

**用户**："Mario Forever Eternal Worlds 的下载链接是什么？"

**Agent**：先搜索，再只取下载所需的完整记录：

```text
GET /api/v2/mf/search?title=Mario%20Forever%20Eternal%20Worlds&summary=1&fields=id,name,author&filesize=0
GET /api/v2/mf/record?id=mf%3Amarioforevereternalworlds%3A51&fields=id,name,author,currentVersion,versions&filesize=0
```

记录中的 `currentVersion` 为 `["v2.5"]`，因此只取对应的当前版本，并用中文链接回应：

> **Mario Forever: Eternal Worlds**
> - 作者：MutantZR
> - 版本：v2.5（2026-09-22）
> - 发布帖：YouTube (https://www.youtube.com/watch?v=ge_LjCft-Hs)
> - 下载链接：MediaFire (https://www.mediafire.com/file/5yp8smn8iwvwbtc)
> - 资源站：https://file.marioforever.net/Mario%20Forever/%E5%9B%BD%E5%A4%96%E4%BD%9C%E5%93%81/MutantZR/Mario%20Forever%20Eternal%20Worlds%20v2.5.rar

### 示例 2：按作者查询

**用户**："zqh——123 有哪些 MW 作品？"

**Agent**：按 `author` 搜索并请求精简结果：

```text
GET /api/v2/mw/search?author=zqh%E2%80%94%E2%80%94123&limit=100&summary=1&fields=id,name,date,version,smwpVersions&filesize=0
```

响应中的 `total: 46` 不足一页，因此列出全部匹配关卡及其关键信息；用户没有要求详情时，不再逐条获取完整记录。

### 示例 3：查询原版 MF 版本

**用户**："Mario Forever 4.4 在哪里下载？"

**Agent**：先搜索候选，选中精确的 v4.4，而不是 Advance 或 4.41，再读取记录：

```text
GET /api/v2/original/search?title=4.4&summary=1&fields=id,version&filesize=0
GET /api/v2/original/record?id=original%3Av44%3A10&fields=id,version,date,rating,installer,portable&filesize=0
```

用中文安装版 / 绿色版链接回应：

> **Mario Forever v4.4**（2009-07-08，推荐度 ★★★★★）
> - 安装版：https://file.marioforever.net/Mario%20Forever/Mario%20Forever%20%E5%85%A8%E7%89%88%E6%9C%AC%E4%B8%8B%E8%BD%BD/%E5%AE%89%E8%A3%85%E7%89%88/Mario%20Forever%204.4.exe
> - 绿色版：https://file.marioforever.net/Mario%20Forever/Mario%20Forever%20%E5%85%A8%E7%89%88%E6%9C%AC%E4%B8%8B%E8%BD%BD/%E7%BB%BF%E8%89%B2%E7%89%88/Mario%20Forever%204.4.7z

### 示例 4：查询提取码

**用户**："Mario Forever 2022 XTGZ v3.0 12-4 单关版的百度网盘提取码是什么？"

**Agent**：先搜索作品，再读取 `versions`，选择用户指定的精确版本：

```text
GET /api/v2/mf/search?title=Mario%20Forever%202022%20XTGZ&summary=1&fields=id,name&filesize=0
GET /api/v2/mf/record?id=mf%3Amarioforever2022xtgz%3A53&fields=id,name,versions&filesize=0
```

不要直接用作品的当前版本代替用户指定版本。只回应目标版本的下载链接与提取码：

> **Mario Forever 2022 XTGZ**
> - 下载链接：百度网盘 (https://pan.baidu.com/s/1wfHTy-hOune72tDteXXrtg)
> - 提取码：28gn

### 示例 5：只查作者（精准回应）

**用户**："Mario Forever: Maker Party 是谁做的？"

**Agent**：先解析 ID，再同时读取主作者和外文作者字段：

```text
GET /api/v2/mf/search?title=Mario%20Forever%3A%20Maker%20Party&summary=1&fields=id,name&filesize=0
GET /api/v2/mf/record?id=mf%3Amarioforevermakerparty%3A54&fields=id,name,author,authorAlt&filesize=0
```

只回应作者：

> **Mario Forever: Maker Party** 的作者是 绿色的糖果 (Green Sweet)。

### 示例 6：只查资源站链接（精准回应）

**用户**："深潜的资源站下载地址是什么？"

**Agent**：搜索并选中名称完全一致的条目，而不是「深潜（B面）」，然后读取资源：

```text
GET /api/v2/mw/search?title=%E6%B7%B1%E6%BD%9C&summary=1&fields=id,name&filesize=0
GET /api/v2/mw/record?id=mw%3A%E6%B7%B1%E6%BD%9C%3A27&fields=id,name,resource&filesize=0
```

读取 `resource[0].zh`，只回应该链接：

> **深潜** 的资源站下载地址：https://file.marioforever.net/Mario%20Worker/%E5%90%A7%E5%8F%8B%E4%BD%9C%E5%93%81/%E6%9C%89%E5%90%8D%E6%B0%8F/dive.smwl

### 示例 7：别名检索（缩写 → 全名）

**用户**："奇美拉5 是什么作品？"

**Agent**：用 `q` 检索别名；需要展示别名原值时再确认完整记录：

```text
GET /api/v2/mw/search?q=%E5%A5%87%E7%BE%8E%E6%8B%895&summary=1&fields=id,name&filesize=0
GET /api/v2/mw/record?id=mw%3Amarioworkerchimerav%3A21&fields=id,name,aliases&filesize=0
```

回应全名：

> **奇美拉5** 是 **Mario Worker Chimera V** 的别名。

### 示例 8：跨目录别名检索

**用户**："SMUE 是什么？"

**Agent**：不知道所属目录，因此一次搜索全部目录：

```text
GET /api/v2/search?catalog=all&q=SMUE&summary=1&fields=category,id,name,author,type&filesize=0
```

回应：

> **SMUE** 是 **Super Mario Ultra Edition** 的缩写，作者是 dasasdhba，类型为引擎 (engine)。

### 示例 9：查询内嵌说明

**用户**："Mario Forever Community Edition - Old Times 怎么安装？"

**Agent**：先解析精确标题，再只请求说明字段：

```text
GET /api/v2/mf/search?title=Mario%20Forever%3A%20Community%20Edition%20-%20Old%20Times&summary=1&fields=id,name&filesize=0
GET /api/v2/mf/record?id=mf%3Amarioforevercommunityeditionoldtimes%3A57&fields=id,name,description&filesize=0
```

`description.default` 含完整的 Markdown 安装说明。直接呈现该内容，不要抓取 `description.files`。

### 示例 10：简短介绍作为补充备注

**用户**："介绍一下 Fear the Eye"

**Agent**：先解析 ID，再同时读取长说明和简短介绍：

```text
GET /api/v2/mf/search?title=Fear%20the%20Eye&summary=1&fields=id,name&filesize=0
GET /api/v2/mf/record?id=mf%3Afeartheeye%3A71&fields=id,name,description,inlineDescription&filesize=0
```

记录有英文 Markdown 说明（`description.default`）和中文简短介绍（`inlineDescription.zh`）。以 Markdown 说明为主内容，简短介绍作为备注：

> **Fear the Eye**
> [Markdown 说明内容……]
>
> 备注：这是作者在 PK!MF 联赛 2025~2026 年度第 3 赛区参赛关卡的英文版；中文版可前往 PK!MF7 比赛主页获取。

### 示例 11：无说明

**用户**："2023第一个MW关 这个关卡有什么说明吗？"

**Agent**：解析精确标题，再请求说明字段：

```text
GET /api/v2/mw/search?title=2023%E7%AC%AC%E4%B8%80%E4%B8%AAMW%E5%85%B3&summary=1&fields=id,name&filesize=0
GET /api/v2/mw/record?id=mw%3A2023%E7%AC%AC%E4%B8%80%E4%B8%AAmw%E5%85%B3%3A134&fields=id,name,description,inlineDescription&filesize=0
```

`description` 各字段均为 `null`，`inlineDescription` 也是 `null`。回应：

> **2023第一个MW关** 暂无详细说明。

### 示例 12：多版本 SMWP 作品

**用户**："有哪些 MW 作品同时兼容 SMWP v1.5.2 和 v1.6.5？"

**Agent**：用 `version_all` 匹配 `smwpVersions` 中的全部值：

```text
GET /api/v2/mw/search?version_all=v1.5.2,v1.6.5&summary=1&fields=id,name,version,smwpVersions&filesize=0
```

结果是 **Green Sweet SMWP 关卡精选集**。精简记录为兼容保留 `version: "v1.4.1"`，同时给出 `smwpVersions: ["v1.4.1", "v1.5.2", "v1.6.5"]`。需要逐版本的 `smwpDownloads` 时，再用 `filesize=0` 获取完整记录。

### 示例 13：筛选 MWR 作品

**用户**："有哪些同时带 Castle 和 Dark 标签、但不带 Snow 的 MWR 3.0 关卡？按日期列出最新的几项。"

**Agent**：组合 MWR 精确筛选并请求精简结果：

```text
GET /api/v2/mwr/search?version=3.0&tag_all=Castle,Dark&tag_not=Snow&sort=date&order=desc&limit=5&summary=1&fields=id,name,author,date,version,tags&filesize=0
```

列出返回的前几项（第一项是 zekotron 的 **Ten Levels Part VII**），并说明共有 `total: 135` 条匹配记录。用户询问链接或说明时，再按返回 ID 获取完整记录。
