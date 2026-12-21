# Mario Forever Download Portal

**English** | [简体中文](README.zh-cn.md)

> [!NOTE]
> This page is a translation of the Chinese version. If you spot any inaccuracies, please help us improve it.

This repository is the source code for [download.marioforever.net](https://download.marioforever.net/). It collects and organizes information about Mario Forever, its fangames, and Super Mario Worker Project levels. [Visit the site](https://download.marioforever.net/) to find the games you are looking for!

## Credits

This catalog would not exist without the efforts of many contributors in the Mario Forever community. We would like to sincerely thank:

- [Fisjokas](https://www.youtube.com/@Tomek839839) - for providing numerous links and resources between 2022 and 2024 that greatly enriched the catalog and helped uncover many rare and valuable files.
- [Classic Yoshi 666](https://www.youtube.com/@ClassicYoshi666) - for preserving many works in his own archives, which served as an important foundation for this catalog.
- wufeiling (aka 劝君更尽一碗翔) - for sharing several games that might have otherwise been lost.
- SuperMarioFan01 and ChloePrime - for privately providing several scattered game files that helped fill gaps in the catalog.
- Happy Mario 9 - for providing several Chinese fangames released in 2015.
- Green Sweet and WSW - for collecting a number of fangame links during the early days of this site (2020–2021), which helped shape the foundation of the catalog.
- JUE13 - for providing several repackaged versions of fangames.
- TwoSpacesSG and Zik the Green - for providing numerous Softendo legacy games and helping improve the UX of the site.

We are grateful to everyone listed above, as well as many other community members whose contributions, large or small, have helped preserve the history of Mario Forever fangames. If any contributor was unintentionally omitted, please forgive us - we thank you all the same.

## Q & A

### What is the difference from file.marioforever.net?

Although file.marioforever.net also archives game resources and provides download links, it is limited by the [OpenList](github.com/OpenListTeam/OpenList) mechanism: it only supports filename searches (not game-name searches), and offers no convenient way to filter, sort, or browse historical versions. In addition, this catalog stores related information for many games, such as release links, Wiki links, and related videos.

Moreover, the files on file.marioforever.net are uploaded and maintained by [Newlife2017](https://github.com/KHwang9883). By contributing to this repository through pull requests, you can help improve the catalogs here — and, in turn, help improve file.marioforever.net as well!

## Catalog Data

Catalog content is maintained in the separate public repository [`download-site-data`](https://github.com/MarioForeverCommunity/download-site-data). See the data repository for its layout, complete field references for all five catalog types, contribution workflow, and validation requirements:

- [English Catalog Guide](https://github.com/MarioForeverCommunity/download-site-data/blob/main/README.md#guide-for-editing-the-catalog)
- [中文目录维护指南](https://github.com/MarioForeverCommunity/download-site-data/blob/main/README.zh-cn.md#目录修改指南)

## API

Use the **Runtime Query API v2** for searching and filtering catalog data. It returns paginated results without requiring clients to download an entire catalog. The static JSON API v1 remains available for clients that need full data snapshots or prefer to filter locally.

### Runtime Query API v2 (recommended)

Base URL: `https://download.marioforever.net/api/v2`. All endpoints use `GET`; the public API does not require authentication and supports cross-origin requests. Request `GET /api/v2/` to discover available catalogs and endpoints.

Catalogs are `mf` (Mario Forever fangames), `mw` (Super Mario Worker Project levels), `mwr` (Mario Worker Remake levels), `assets`, `softendo`, `original` (original Mario Forever versions), and `all`. MW Cup is not included. The `original` catalog corresponds to the static `/api/original-mf.json` endpoint.

| Endpoint | Purpose |
| --- | --- |
| `/api/v2/{catalog}/search` | Search, filter, sort, and paginate a catalog |
| `/api/v2/search?catalog=mf,mwr` | Search across selected catalogs; omit `catalog` to search all |
| `/api/v2/{catalog}/record?id=...` | Get a full record by an ID returned by the API |
| `/api/v2/{catalog}/random?count=5` | Get random records without replacement |
| `/api/v2/{catalog}/{facet}` | Count values such as `tags`, `authors`, `types`, `years`, `versions`, `platforms`, `software`, `engines`, `genres`, and `languages` |
| `/api/v2/filesize?path=...` | Look up one Community File Hub file size |

A typical search combines text search with exact filters. Use `_all` to require every value and `_not` to exclude matching values. Search results default to 10 records per page (`limit`, maximum 100) and have the shape `{ ok, catalog, total, offset, limit, results }`:

```javascript
const response = await fetch(
  'https://download.marioforever.net/api/v2/mwr/search?version=3.0&tag_all=Castle,Dark&limit=10&summary=1&filesize=0'
)
const data = await response.json()
console.log(data.total, data.results)
```

Use a returned record `id` with `/record?id=...` to retrieve full details. Set `fields=name,author,date` to project selected fields, or omit `summary=1` when you need full records. File-size lookup is enabled by default for File Hub links; pass `filesize=0` to skip it. See the [API v2 reference](API.md#runtime-query-api-v2) for all filters, response details, and examples.

Run `bun run dev:all` to start the frontend development server and runtime API together; the image index and API JSON are generated only once, and the API follows the active development cache automatically. Use `bun run dev` for the frontend only, or `bun run api:dev` to generate current data and start the API by itself. Use `bun run api` when you already have an `MFD_API_DIR`.

### Static JSON API v1 (full snapshots)

The existing static endpoints remain available for downloading complete snapshots, building offline archives, or doing client-side filtering. They are generated from the YAML data during the site build and are available without authentication or rate limits.

| Endpoint | Content |
| --- | --- |
| `/api/index.json` | Manifest with endpoint paths, entry counts, and generation time |
| `/api/mf.json` | Mario Forever fangames |
| `/api/mw.json` | Super Mario Worker Project levels |
| `/api/mwr.json` | Mario Worker Remake levels |
| `/api/assets.json` | Mario Forever assets |
| `/api/softendo.json` | Softendo / Buziol Games |
| `/api/original-mf.json` | All original Mario Forever versions |

```javascript
const games = await fetch('https://download.marioforever.net/api/mf.json').then(r => r.json())
console.log(games.length)
```

See the [full API documentation](API.md) for the static field reference and the complete v2 query contract.

## Help Maintain and Further Develop

Programmers are welcome to help improve this project through [pull requests](https://github.com/MarioForeverCommunity/download-site-next/pulls). Site code and documentation changes use the `next` branch, while catalog updates go to [`download-site-data`](https://github.com/MarioForeverCommunity/download-site-data).

See the [project structure](AGENTS.md#5-目录结构) and read the repository guidance in [AGENTS.md](AGENTS.md) before making changes. The classic and redesigned interfaces share the same data and build output. See the [redesigned interface guide](DESIGN.md#4-代码结构) for its code structure, layout and interactions.

This project is open source under the MIT license. You are free to modify and deploy it within the scope of the license.
