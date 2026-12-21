# Mario Forever 社区下载门户

[English](README.md) | **简体中文**

本仓库包含 [新版 download.marioforever.net](https://download.marioforever.net/) 的源代码、文档与数据生成工具；目录内容由独立的公开仓库 [`MarioForeverCommunity/download-site-data`](https://github.com/MarioForeverCommunity/download-site-data) 维护。

访问 [此处](https://download.marioforever.net/) 来寻找你想要的游戏作品！

## 致谢

本站离不开 Mario Forever 社区中众多贡献者的支持。我们愿向以下人士表示诚挚的感谢：

- [Fisjokas](https://www.youtube.com/@Tomek839839)：在 2022 到 2024 年间提供了大量链接和资源，帮助发现了许多稀有且有价值的作品。
- [七地一天](https://space.bilibili.com/34406150)：在自己的网盘中分享了许多作品，为整个档案提供了重要基础。
- 劝君更尽一碗翔：分享了若干可能已经遗失的作品。
- 超级玛丽迷01 & 克洛伊Prime：私下提供了一些零散的作品。  
- 快乐mario9：提供了一些 2015 年发布的国内作品。
- 绿色的糖果 & 无视我233：在网站早期阶段（2020–2021）收集了许多同人游戏的链接，为本站的建立奠定了基础。
- JUE13：提供了一些作品的重打包版本。
- TwoSpacesSG & Zik the Green：提供了许多 Softendo 的游戏资源。

我们感谢上述所有人士，以及许多其他社区成员，无论贡献大小，都帮助保存了 Mario Forever 同人游戏的历史。如果有任何人不慎被遗漏，请见谅，我们同样向他们表示衷心的感谢。

## Q & A

### 和 [资源站](https://file.marioforever.net/) 的区别？

资源站虽然也对作品资源进行了归档并提供了下载链接，但受限于 [OpenList](github.com/OpenListTeam/OpenList) 的机制，只能够检索文件名而非游戏名称，且没办法对作品进行便捷地筛选、排序、查找历史版本；此外本仓库也收录了一些作品的相关信息，例如发布链接、Wiki 链接和相关视频等等。

此外，资源站中的游戏由 [newlife2017](https://github.com/KHwang9883) 上传维护；而本仓库中，你可以通过 pull request 的方式来帮助完善资源列表，并且以此帮助资源站的完善！

## 目录数据

目录内容由独立的公开仓库 [`download-site-data`](https://github.com/MarioForeverCommunity/download-site-data) 维护。仓库结构、五类目录的字段说明、提交方式与校验要求见：

- [中文目录维护指南](https://github.com/MarioForeverCommunity/download-site-data/blob/main/README.zh-cn.md#目录修改指南)
- [English Catalog Guide](https://github.com/MarioForeverCommunity/download-site-data/blob/main/README.md#guide-for-editing-the-catalog)

## API

日常按条件检索目录数据，推荐使用**运行时查询 API v2**。它会在服务端完成搜索、筛选与分页，无需先下载完整目录。静态 JSON API v1 仍可用于获取完整数据快照，或由客户端自行筛选。

### 运行时查询 API v2（推荐）

基址：`https://download.marioforever.net/api/v2`。所有接口均使用 `GET`；公开 API 无需鉴权，并支持跨域请求。访问 `GET /api/v2/` 可发现可用目录和接口。

目录包括 `mf`（Mario Forever 同人作品）、`mw`（Super Mario Worker Project 作品）、`mwr`（Mario Worker Remake 作品）、`assets`（创作资源）、`softendo`、`original`（原版 Mario Forever）和 `all`。API 不包含 MW 杯；`original` 对应静态接口 `/api/original-mf.json`。

| 接口 | 用途 |
|---|---|
| `/api/v2/{catalog}/search` | 搜索、筛选、排序并分页查询一个目录 |
| `/api/v2/search?catalog=mf,mwr` | 搜索指定的多个目录；省略 `catalog` 时查询全部目录 |
| `/api/v2/{catalog}/record?id=...` | 按 API 返回的 ID 获取完整记录 |
| `/api/v2/{catalog}/random?count=5` | 不重复随机抽取记录 |
| `/api/v2/{catalog}/{facet}` | 统计 `tags`、`authors`、`types`、`years`、`versions`、`platforms`、`software`、`engines`、`genres`、`languages` 等值 |
| `/api/v2/filesize?path=...` | 查询一个社区资源站文件的大小 |

搜索可组合文本查询与精确筛选。筛选项加 `_all` 可要求全部值匹配，加 `_not` 可排除命中值。结果默认每页 10 条（`limit`，最大 100），响应格式为 `{ ok, catalog, total, offset, limit, results }`：

```javascript
const response = await fetch(
  'https://download.marioforever.net/api/v2/mwr/search?version=3.0&tag_all=Castle,Dark&limit=10&summary=1&filesize=0'
)
const data = await response.json()
console.log(data.total, data.results)
```

使用结果中的 `id` 调用 `/record?id=...` 获取完整详情。可用 `fields=name,author,date` 选择返回字段；需要完整记录时不传 `summary=1`。File Hub 链接默认查询文件大小；传 `filesize=0` 可跳过。所有筛选项、响应格式与更多示例见 [API v2 参考](API.zh-cn.md#运行时查询-api-v2)。

需要同时开发前端与运行时 API 时运行 `bun run dev:all`：图片索引与 API JSON 只生成一次，API 服务会自动跟随开发缓存更新。只启动前端用 `bun run dev`；只启动 API 用 `bun run api:dev`（先生成一次当前数据）。已有 `MFD_API_DIR` 时仍可用 `bun run api` 直接启动。

### 静态 JSON API v1（完整数据快照）

静态接口仍可供需要完整快照、离线归档或客户端筛选的场景使用。它们在站点构建时从 YAML 数据生成，无需鉴权，也没有速率限制。

| 接口 | 内容 |
|---|---|
| `/api/index.json` | 清单：端点路径、条目数与生成时间 |
| `/api/mf.json` | Mario Forever 同人作品 |
| `/api/mw.json` | Super Mario Worker Project 作品 |
| `/api/mwr.json` | Mario Worker Remake 作品 |
| `/api/assets.json` | 创作资源 |
| `/api/softendo.json` | Softendo / Buziol Games 游戏 |
| `/api/original-mf.json` | 原版 Mario Forever 全版本 |

```javascript
const games = await fetch('https://download.marioforever.net/api/mf.json').then(r => r.json())
console.log(games.length)
```

完整的静态字段说明与 v2 查询契约，请查阅 [API 文档](API.zh-cn.md)。

## 帮助维护、二次开发

欢迎有能力的编程者通过 [pull request](https://github.com/MarioForeverCommunity/download-site-next/pulls) 方式协助完善本站代码与文档；站点代码和文档改动使用 `next` 分支。目录数据请提交至 [`download-site-data`](https://github.com/MarioForeverCommunity/download-site-data)。

开发前请查阅[项目目录结构](AGENTS.md#5-目录结构)和[仓库开发指南](AGENTS.md)。新版与经典版共用同一份数据和构建产物。新版的代码结构、布局与交互见[新版设计说明](DESIGN.md#4-代码结构)。

本项目使用 MIT 协议开源。你可以在协议允许的范围内进行修改和部署。
