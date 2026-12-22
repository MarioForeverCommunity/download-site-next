---
name: "mf-data-query"
version: "3.0.0"
skill_id: "mf-data-query"
description: "Query the download.marioforever.net runtime API v2 for game, level, author, download-link and description information. Use for MF fangames, MW levels, MWR levels, assets, Softendo games, and original MF versions."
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

# Mario Forever / Mario Worker Data Query Skill

Use the **runtime API v2** at [download.marioforever.net](https://download.marioforever.net/) to answer questions about MF fangames, MW and MWR levels, assets, Softendo games, and original MF versions.

**Data access**: Send HTTP `GET` requests to `https://download.marioforever.net/api/v2`. All filtering, sorting, pagination, field selection, and facet counts are performed by the API. Do not read repository YAML or static JSON files. If the API is unreachable, report that the query could not be completed.

**Base URL**:

```text
https://download.marioforever.net/api/v2
```

`GET /api/v2` lists the supported catalogs and endpoints. Every non-204 JSON response body includes an `ok` boolean.

For the complete query, filter, and response contract, see the [API v2 reference](https://github.com/MarioForeverCommunity/download-site-next/blob/main/API.md#runtime-query-api-v2). If the deployed API and this skill ever disagree, inspect `GET /api/v2` and the returned error first; do not fall back to repository data files.

## Catalogs

| Catalog | Contents | Notes |
|---|---|---|
| `mf` | Mario Forever fangames | Chinese and international works |
| `mw` | Mario Worker level works | Does **not** include MW Cup |
| `mwr` | Mario Worker Remake levels | MWDB mirror and other sources |
| `assets` | MF engines, add-ons, effects, sprites, tools | Variant-based records |
| `softendo` | Softendo / Buziol / Banesoft games | No real author field |
| `original` | Original Mario Forever versions | Use `original` in URLs |
| `all` | All six catalogs | Omit `catalog` or pass `catalog=all` |

Use `/api/v2/{catalog}/...` for one catalog, or `/api/v2/search?catalog=mf,mwr` for several. Passing a path catalog that conflicts with `catalog`/`category` returns 400.

## Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/v2` | List catalogs and endpoints |
| `GET /api/v2/health` | Service health check |
| `GET /api/v2/{catalog}/search` | Search and filter records |
| `GET /api/v2/{catalog}/record?id=...` | Fetch exactly one record |
| `GET /api/v2/{catalog}/random` | Random records, no cache |
| `GET /api/v2/{catalog}/tags` | Count tag values |
| `GET /api/v2/{catalog}/types` | Count type values |
| `GET /api/v2/{catalog}/versions` | Count version values |
| `GET /api/v2/{catalog}/platforms` | Count platform values |
| `GET /api/v2/{catalog}/software` | Count software values |
| `GET /api/v2/{catalog}/engines` | Count engine values |
| `GET /api/v2/{catalog}/years` | Count years |
| `GET /api/v2/{catalog}/authors` | Count authors |
| `GET /api/v2/{catalog}/languages` | Count languages |
| `GET /api/v2/{catalog}/genres` | Count genres |
| `GET /api/v2/filesize?path=/...` | Look up one File Hub file size |

Catalog query endpoints use plural names. Filter parameters use singular names.

## Query Parameters

### Search and identity

- `catalog` / `category`: catalog name; repeat or use commas, e.g. `catalog=mf,mwr`. Defaults to all catalogs.
- `q`: broad substring search across titles, aliases, authors, tags, types, software, engines, platforms, versions, years, languages, and genres. Repeat for OR; `q` is not split on commas.
- `title`: normalized substring search over titles and aliases. Repeat or separate values with commas.
- `author` / `creator`: normalized substring search over authors and alternate author names. Repeat or separate with commas.
- `id` / `ids`: exact record IDs. Repeat or separate with commas. `record` requires exactly one ID.
- `fuzzy=1`: enable typo tolerance only when the strict match returns no records.

Prefer `title` for names and aliases, `author` for authors, and `q` when the field is unknown. Normalized substring matching ignores case, spacing, and punctuation.

### Exact filters

`tag`, `type`, `version`, `platform`, `software`, `engine`, `year`, `language`, and `genre` match complete values case-insensitively.

- Multiple values in one parameter are OR-ed: `tag=Castle,Forest`.
- Append `_all` to require every value: `tag_all=Castle,Dark`.
- Append `_not` to exclude records matching any value: `tag_not=Snow`.
- Different parameters are AND-ed.

`author` is a text search. Use `/authors` for exact author counts.

### Dates and booleans

- `date_from` / `date_to`: inclusive ISO date bounds (`YYYY-MM-DD`).
- `date_in` / `date_not`: repeatable `FROM:TO` ranges; either side may be blank, e.g. `date_in=2020-01-01:`.
- `has_date`, `has_image`, `has_description`, `has_download`, `has_software`, `has_bgm`, `bundled`: use `1`/`0` or `true`/`false`.
- `recent`: select the last 1–30 calendar days (including today); `1`–`30` sets the number of days, `true` equals `30`, and `false`/`0` excludes works from the last 30 days. Matches works with any full date (`YYYY-MM-DD`) inside the window. Computed per request, not stored in the static API.
- `new`: accepts the same values as `recent` (`1`–`30`, `true`, `false`/`0`). In MF it matches works whose earliest version release date is inside the selected window; in MW, MWR and other catalogs it is an alias of `recent`. Computed per request.
- Positive date ranges form a union; any date matching an exclusion range removes the whole record. Year-only records count as overlapping the whole year. Undated records never match positive ranges, while exclusions do not remove them.
- Date sorting uses the earliest date for ascending order and the latest date for descending order, with undated records last.
- `has_download` checks listed, non-invalid game or resource links rather than live availability. `has_bgm` and `bundled` apply to both MW and MWR (custom BGM and a bundled editor).
- For MF records, API v2 dynamically derives the `Inactive` tag (latest version date more than 24 months before the server's current date) for `tag=Inactive` filtering, `/tags` counts and the `tags` field of returned records. The automatic `Demo` tag is written into MF records' `tags` in the static API by the generator (without duplicating an existing same-named tag), so API v2 can query it directly.

### Sorting, paging, and projection

- `sort`: `name` (default), `author`, `date`, `id`, or `random`.
- `order`: `asc` (default) or `desc`.
- `offset`: default `0`.
- `limit`: default `10`, maximum `100`.
- `summary=1`: return compact records for discovery.
- `fields=id,name,author`: return only the selected top-level fields. This can be combined with `summary=1`.
- `filesize=0` or `false`: skip File Hub size lookups and omit `size`. Sizes are enabled by default.
- `random=1` or `sort=random`: random order; responses use `Cache-Control: no-store`.
- `count`: random result count, default `10`, maximum `100`; valid only with random results. Sampling is without replacement. Use `count`, not `limit`, to size random results; the response `limit` echoes `count`.

To retrieve all matches, page with `offset` in steps of at most 100 until reaching `total`.

## Responses

Search and random:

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

Record:

```json
{ "ok": true, "catalog": "mwr", "result": {} }
```

Facet counts:

```json
{
  "ok": true,
  "catalog": "mw",
  "total": 439,
  "results": [{ "value": "MW 4.4", "count": 88 }]
}
```

Facet responses cover every record matching the filters, are sorted by count descending, and are not paginated. `total` is the number of matching records, not the sum of counts.

Errors:

- 400: invalid query parameter, conflicting catalog, malformed date/range, or invalid `record` request.
- 404: unknown route or record not found.
- 405: method other than `GET`, `HEAD`, or `OPTIONS`.
- 503: catalog temporarily unavailable.

Error bodies are `{ "ok": false, "error": "..." }`. Successful queries allow CORS and are cacheable for 60 seconds; random, error, and unavailable-size `filesize` responses are not cached.

### Summary and full records

`summary=1` returns:

```text
category, id, name, image, author, date, type, tags, version, resource,
engine (mf), smwpVersions (mw)
```

Full records come from `record` or from `search` without `summary=1`. They retain the catalog-specific fields below and add `category`, `id`, and `name`. Use full records for download URLs, version lists, descriptions, and full image sets.

`fields` selects top-level fields only. For example, `fields=id,name,download` returns the complete `download` object. If a field is missing from a summary, request the full record instead.

### IDs and file sizes

- Always use an `id` returned by the API. Do not build IDs or reuse webpage deep-link parameters.
- Summary IDs are strings. Full records preserve their original type.
- MWDB IDs are numeric in full records. Other IDs can include catalog positions and may change after a rebuild.
- `filesize` adds `size` in bytes to recognized `file.marioforever.net` link objects; unavailable sizes are `null`. `filesize=0` skips the lookup and removes the field.
- `GET /api/v2/filesize?path=/...` looks up one path and returns `{ ok, path, size }`.

## Full Record Structures

Every full record carries the normalized top-level keys `category`, `id`, and `name`, plus the catalog-specific fields documented below.

### mf (MF Fangames)

Each entry represents one fangame.

```jsonc
{
  "category": "mf",
  "id": "mf:example:1",
  "name": "游戏名称",
  "nameAlt": "English Name",                // null if absent
  "aliases": ["别名1", "BW"],               // alternative names / abbreviations
  "author": ["作者1", "作者2"],             // array; multiple = collab
  "authorAlt": ["English Author"],          // array or null
  "type": "chinese | international",
  "software": "mmf",                        // defaults to "mmf" when unspecified; string or array, e.g. ["mmf", "godot"]
  "engine": "cloud-engine",                 // computed effective engine identifier(s); string or array
  "language": ["en"],                       // short locale array, e.g. ["zh", "fr"]; defaults to ["en"] when unspecified
  "tags": ["Horror", "Single Level"],       // work tags
  "wiki": { "zh": null, "en": null },
  "homepage": { "zh": null, "en": null, "repo": null },
  "inlineDescription": { "zh": null, "en": null },  // short description
  "firstAuthor": "作者1",                   // used for resource paths
  "currentVersion": ["v1.0"],               // names of current version(s); may be empty for unnamed versions
  "currentVersionAlt": null,
  "versions": [
    {
      "version": "v1.0",
      "versionAlt": "Version 1.0",
      "date": "2026-01-01",
      "current": true,                      // computed current/latest flag
      "software": "mmf",                    // string or array; a version-level value overrides the game-level value
      "engine": "cloud-engine",             // computed effective engine(s) for this version; string or array
      "source": {
        "url": "https://...", "urlAlt": null,
        "invalid": false, "invalidAlt": false
      },
      "download": {
        "url": "https://...", "urlAlt": null,
        "code": "abc123", "codeAlt": null,  // extraction codes
        "invalid": false, "invalidAlt": false
      },
      "dataDownload": { "url": null, "code": null, "invalid": false },
      "resource": {                        // resource site link (single object)
        "fileName": "game.zip", "zh": "https://file.marioforever.net/...", "en": "https://..."
      },
      "dataResource": { "fileName": null, "zh": null, "en": null },  // data pack
      "repacker": null                     // repackage author
    }
  ],
  "images": { "dir": "DirName", "all": [], "title": null, "cover": null, "versionTitle": null, "logo": null, "showcase": [] },
  "description": { "default": "markdown content | null", "zh": null, "en": null, "files": [] }
}
```

**Key rules for `mf`:**
- `language` is a de-duplicated array of short primary locale codes (`en`, `pl`, `zh`, `fr`, `ru`, …). A missing or empty field resolves to `["en"]`; an explicit non-English declaration is never expanded with English. The site hides the language filter while no MF work explicitly supplies the field.
- `current: true` marks the current version. The current version set is computed by the API (explicit `current` markers win; otherwise the latest-dated version). When the user does not specify a version, use versions with `current: true`; if none is marked or the current entries have an empty `version`, fall back to `versions[0]`. `version: ""` denotes an unnamed single-version entry, and `currentVersion` can be `[]` when a current version has no name.
- International non-current versions already have `old-versions/` baked into their resource links — just use `resource.zh` / `resource.en` as-is.
- Repackaged versions (`repacker` set) keep the existing repackage base directories (`重打包作品/` for `zh` and `repackaged-fangames/` for `en`) and use a subdirectory named after the work's `firstAuthor`. They do not receive the `old-versions/` archive prefix; use `resource.zh` / `resource.en` as provided.
- `resource` / `dataResource` are single objects (not arrays).

### mw (MW Levels)

Each full record represents one Mario Worker level. MW Cup records are not available through API v2.

```jsonc
{
  "category": "mw",
  "id": "mw:关卡名称:1",
  "name": "关卡名称",
  "aliases": ["别名"],
  "author": ["作者1", "作者2"],             // array; multiple = collab
  "authorAlt": ["English Author"],          // array or null
  "smwpVer": "v1.7.12",                     // first version; retained for compatibility
  "smwpVersions": ["v1.7.12"],              // every required or compatible SMWP version
  "levelTypes": ["smwl", "mfs"],            // level file types; always an array
  "date": "2026-01-01",
  "hasBgm": true,
  "hasBundledSmwp": false,
  "inlineDescription": "描述信息",
  "wiki": null,                             // string or null (Chinese wiki)
  "homepage": null,                         // string or null
  "source": { "url": null, "invalid": false },
  "download": { "url": null, "code": null, "invalid": false },
  "resource": [                             // ARRAY; one item per file
    { "fileName": "level.smwl", "zh": "https://file.marioforever.net/Mario%20Worker/...", "en": "https://file.marioforever.net/mario-worker/levels/..." }
  ],
  "dataResource": [],                       // ARRAY; data pack (e.g. music) files
  "dataDownload": { "url": null, "code": null, "invalid": false },
  "smwp": { "zh": null },                   // pre-computed SMWP download link
  "smwpData": { "zh": null },               // data pack for the first version that provides one
  "smwpDownloads": [                        // one entry per resolved download link
    { "version": "v1.7.12", "downloadVersion": "v1.7.12", "url": "https://...", "dataUrl": "https://..." }
  ],
  "images": { "dir": "...", "all": [], "title": null, "cover": null, "versionTitle": null, "logo": null, "showcase": [] },
  "description": { "default": null, "zh": null, "en": null, "files": [] }
}
```

**Key rules for `mw`:**
- `resource` and `dataResource` are **arrays**; each item generates a separate resource site link. Array file names with volume patterns (`.7z.001`, `.rar.002`, …) are split-volume archives.
- The first `smwpVersions` entry selects the automatically generated Chinese File Hub folder for both `resource` and `dataResource`: `MW 4.4` / `MW 4.0` uses `Mario Worker 4.4 作品/`, while any other first entry uses the regular SMWP folder. Explicit direct links are preserved unchanged.
- `levelTypes` is always an array (empty if no type is recorded) and is also included in `type` filters and summary `type`.
- Collab works (`author` array) already resolve to the 合作作品 directory in the pre-computed links.
- When `hasBundledSmwp` is `true` (or no SMWP version is listed), `smwp` and `smwpData` are `null` and `smwpDownloads` is empty. Otherwise they are `{ zh }` objects; `zh` is `null` when no link resolves (for example MW 4.0 or an unmapped version).
- For multi-version works, `smwpVer`, `smwp`, and `smwpData` retain compatibility summaries (first required version, first available installer, first available data pack). Read `smwpVersions` and `smwpDownloads` for the complete version and link sets.

### mwr (Mario Worker Remake Levels)

Each full record represents one remade level, scenario, or map:

```jsonc
{
  "category": "mwr",
  "id": 1985,                           // numeric for MWDB records; computed string for other sources
  "name": "Ten Levels Part VII",
  "author": "zekotron",                 // string, or string array for collaborations
  "authorAlt": null,                    // string array or null
  "date": "2026-08-04",
  "tags": ["Castle", "Dark", "Forest", "Maze", "Underwater"],
  "type": ["mfel", "mfsc"],             // mfel / mfes / mlws / cml / mfsc / mfs / mwws / mfem
  "mwrVer": "3.0",                      // 3.0 / 2.5 / 2.1 / 2.0 / Android / MCM
  "hasBgm": false,                      // whether it includes custom BGM
  "hasBundledMwr": false,               // whether MW is bundled with the work
  "source": { "url": "https://marioworkerdatabase.altervista.org/file.php?id=1985", "invalid": false },
  "download": {
    "url": "https://...", "fileName": "Ten Levels Part VII.zip",
    "fileNames": ["Ten Levels Part VII.zip"], "code": null, "invalid": false
  },
  "resource": [
    { "fileName": "Ten Levels Part VII.zip", "url": "https://file.marioforever.net/mario-worker/levels/zekotron/Ten%20Levels%20Part%20VII.zip" }
  ],
  "images": { "dir": "...", "all": ["https://download.marioforever.net/..."], "title": null, "cover": "https://...", "versionTitle": null, "logo": null, "showcase": [] },
  "description": { "default": "plain text | null", "zh": null, "en": null, "files": [] }
}
```

**Key rules for `mwr`:**
- `mwrVer` is the engine version; `type` is a file-format code string or array.
- `resource[].url` points to the Community File Hub copy. `download.url` is the original MWDB or netdisk link.
- `description` contains plain text from `.txt` files, not Markdown.
- Summary records expose `version`, which is `mwrVer`; full records keep `mwrVer`.
- Use `tag_all` / `tag_not`, `type`, `version`, `has_bgm`, and `bundled` for filtering. `hasBundledMwr` backs the `bundled` filter for MWR; the MW catalog keeps `hasBundledSmwp`.

### original (Original MF Versions)

A flat list; every version is an entry:

```jsonc
{
  "category": "original",
  "id": "original:v44:10",
  "name": "v4.4",
  "version": "v4.4",
  "date": "2009-07-08",
  "rating": "★★★★★",          // star string
  "ratingScore": 10,           // numeric: ★ = 2, ☆ = 1, max 10
  "installer": {
    "fileName": "Mario Forever 4.4.exe",
    "toolbar": false,          // true = installer bundles the MF Toolbar adware
    "nsmf": false,             // true = NSMF link paths (already applied)
    "zh": "https://file.marioforever.net/...", "en": "https://..."
  },
  "portable": {
    "fileName": "Mario Forever 4.4.7z",
    "zh": "https://file.marioforever.net/...", "en": "https://file.marioforever.net/..."
  }
}
```

**Key rules for `original`:**
- `installer` / `portable` are single objects; `zh` / `en` are null when that file does not exist for the version.
- When `installer.toolbar` is `true`, mention the bundled toolbar (含广告插件 / with toolbar) when presenting the installer link.

### assets (Assets & Engines)

Each entry represents one asset or engine. Versions/variants are normalized into `variants`:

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
  "path": "Folder/Name",            // category subfolder (already baked into links)
  "pathAlt": null,
  "inlineDescription": "描述",
  "inlineDescriptionAlt": "English description",
  "repo": null,
  "currentVariant": null,           // first variant name when variants exist
  "variants": [
    {
      "variant": null,              // variant name (null when no variants)
      "variantAlt": null,
      "version": "1.0",
      "date": "2026-01-01",
      "source": { "url": null, "invalid": false },
      "download": { "url": null, "code": null, "invalid": false },
      "resource": [                 // ARRAY; one item per file
        { "fileName": "asset.zip", "zh": "https://file.marioforever.net/...", "en": "https://..." }
      ]
    }
  ],
  "currentVersion": "1.0",           // first variant's version; null if that variant has no version
  "image": "https://download.marioforever.net/data/assets/xxx.webp"
}
```

**Key rules for `assets`:**
- `path` / `pathAlt` apply to engine and editor entries and are already baked into resource links.
- `variants` preserve source order. `currentVariant` is the first named variant, and `currentVersion` is the first variant's version (possibly `null`). When `currentVersion` is null, use `variants[0].version`.
- A record normally has one `image` URL. If multiple images share a prefix, it may also contain an `images` array.

### softendo (Softendo / Buziol Games)

Each entry represents a game by Buziol Games (Softendo):

```jsonc
{
  "category": "softendo",
  "id": "softendo:example:1",
  "name": "Mario Forever Block Party",
  "aliases": ["MFBP"],
  "type": "mario | mff | flash | non-mario | banesoft",
  "software": "gamemaker",          // string or array, e.g. ["flash", "mmf"]
  "genre": ["Puzzle"],
  "language": ["en"],               // string or array
  "initialYear": 2008,              // first release year (auto-derived if unspecified)
  "isNsmf": false,
  "versions": [
    {
      "version": "2018",
      "year": 2018,
      "installer": [                // ARRAY (0 or 1 item)
        { "fileName": "game (2018).exe", "zh": "https://...", "en": "https://..." }
      ],
      "portable": [                 // ARRAY; one item per portable file
        { "fileName": "game (2018).zip", "kind": "portable", "zh": "https://...", "en": "https://..." }
      ],
      "selfextract": []             // same shape as portable
    }
  ],
  "currentVersion": "2018",         // first version name for multi-version entries; null for single-version shorthand
  "years": [2008, 2018],
  "image": "https://download.marioforever.net/data/softendo/xxx.webp"
}
```

**Key rules for `softendo`:**
- `portable[].kind` indicates the file form: `portable` / `exe` / `swf` / `zip` (or another object key). Use it to label links (e.g., "EXE 版" / "SWF 版").
- Kliktopia repackage versions already point to the kliktopia-repackage directory.
- `versions` preserve their source order; do not assume latest-first. Use `currentVersion` when non-null, otherwise use `versions[0]`.

## Images & Descriptions

### Images

- MF, MW, and MWR full records include `images` (`dir`, `all`, `title`, `cover`, `versionTitle`, `logo`, `showcase`) with ready-to-use full URLs. Use `cover` for the site-selected cover; `title` is the generic title image, and `versionTitle` is the MF version-specific title image.
- Assets and Softendo records include a full URL in `image`; an asset with multiple images may also include an `images` array.
- Summary records include a single `image` URL (the cover when available) and omit the full gallery.

### Descriptions

Descriptions are embedded in full records. Request `description` and `inlineDescription` with `fields=` when those fields are needed.

- MF, MW, and MWR records: `description` = `{ default, zh, en, files }`. MF and MW content is Markdown. MWR content is plain text from `.txt` files.
  - Presentation priority for a Chinese user: `description.default`, then `description.zh`; for an English user: `description.default`, then `description.en`.
- Short inline descriptions:
  - MF: `inlineDescription.zh` / `inlineDescription.en`
  - MW: `inlineDescription` (single string)
  - Assets: `inlineDescription` + `inlineDescriptionAlt` (English)
  - MWR: none
  - Softendo: none

**When both long and inline descriptions exist**: present the long description as the main content, and include the inline description as a supplementary note (e.g., prefixed with "备注：" / "Note:").

**When only one exists**: present that one. **When neither exists**: the entry has no description.

## Link Interpretation Rules

API v2 returns complete, URL-encoded links. Pass them through unchanged; do not rebuild paths or encode them again. For bilingual File Hub link objects, prefer `zh` or `en` according to the user's language and fall back to the other when one is null. MWR `resource[].url` and `smwpDownloads[].url` / `dataUrl` already use the appropriate public path.

### Download links

When presenting `download.url` / `urlAlt` links, identify the hosting platform. The table below mirrors `downloadName` in [src/config.js](https://github.com/MarioForeverCommunity/download-site-next/blob/main/src/config.js) — keep them in sync:

| Domain Pattern | Chinese Name | English Name | Shows Code |
|----------------|-------------|--------------|------------|
| `mwcup\d{4}.marioforever.net` | MW 杯比赛系统 | MWCup Contest System | No |
| `file.marioforever.net` | 社区资源站 | Community File Hub | No |
| `pan.baidu.com` / `yun.baidu.com` | 百度网盘 | Baidu Netdisk | Yes |
| `lanzou[a-z].com` | 蓝奏云 | Lanzou | Yes |
| `ysepan.com` / `ys168.com` / `ysupan.com` | 永硕 E 盘 | YSEpan | Yes |
| `pan.quark.cn` | 夸克网盘 | Quark | Yes |
| `qfile.qq.com` | QQ 闪传 | QQ File Transfer | No |
| `mediafire.com` | - | MediaFire | No |
| `files.fm` | - | files.fm | No |
| `mega.nz` | - | MEGA | No |
| `cdn.discordapp.com` | - | Discord | No |
| `rnx.su` | - | Nextcloud (Meteo Dream) | No |
| `nx.wtf` | - | Cloudreve (Meteo Dream) | No |
| `drive.google.com` / `docs.google.com` | - | Google Drive | No |
| `dropbox.com` | - | Dropbox | No |
| `(app.)?box.com` | - | Box | No |
| `sendspace.com` | - | Sendspace | No |
| `themariovariable.org` | TMV 个人网站 | TMV's website | No |
| `wsw233.com` | 秘帆文件站 | WSW Zone | Yes |
| `easypaste.org` | - | EasyPaste | No |
| `gamejolt.com` | - | Game Jolt | No |
| `yadi.sk` / `disk.yandex.(ru\|com)` | - | Yandex | No |
| `cloud.mail.ru` | - | Mail.ru Cloud | No |
| `123(pan\|\d{3})\.(com\|cn)` | 123 云盘 | 123Pan | Yes |
| `1drv.ms` | - | OneDrive | No |
| `github.com` | - | GitHub | No |

When a link has an extraction code (`code` / `codeAlt`), always display it alongside the link. When `invalid` / `invalidAlt` is `true`, the link is dead — mark it as "已失效" (Invalid).

In MWR records, the site uses **MW Database** as its generic fallback label when a download URL does not match a listed host.

### Source links

Common mappings from `sourceName` in `src/config.js`; the UI may use the short label shown in parentheses. `-` means no Chinese label is defined:

| Domain Pattern | Chinese Name | English Name |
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

## Query Workflow

### Step 1: Choose the catalog

- MF fangame → `mf`
- MW level → `mw`
- MWR level → `mwr`
- Asset or engine → `assets`
- Softendo / Buziol game → `softendo`
- Original MF version → `original`

When the catalog is unknown, use `GET /api/v2/search?...` without a catalog prefix or list several with `catalog=mf,mwr`.

### Step 2: Search with compact results

Start with `summary=1` or explicit top-level fields, and disable file-size lookups unless sizes are needed:

```text
GET /api/v2/mf/search?title=Mario%20Forever%3A%20Maker%20Party&summary=1&fields=id,name,author&filesize=0
```

Use `title` for names and aliases, `author` for authors, and `q` when the matching field is unknown. A short name or abbreviation can be queried with `title` or `q`; if several records match, present all matches. If the strict search returns nothing, retry with `fuzzy=1`.

### Step 3: Fetch the full record by ID

Use the `id` returned by the search:

```text
GET /api/v2/mf/record?id=<returned-id>&filesize=0
```

`record` accepts exactly one ID. Add the catalog prefix to disambiguate, and use `fields=` to avoid returning large fields such as `description` when they are not needed. Keep the default `filesize` behavior when the user asks for file sizes.

### Step 4: Paginate or aggregate

- Page with `offset` and `limit` (maximum 100) until the requested records or `total` are covered.
- Use `/api/v2/{catalog}/authors`, `tags`, `versions`, `types`, `years`, or other facet endpoints for counts and distributions.
- Use `/random?count=N` for random picks; `count` is only valid on random requests.

### Step 5: Present only the requested information

**IMPORTANT: Only present the fields the user asked about.** Do not dump all available information. Match the response scope to the user's query:

- If the user asks "谁做的" / "作者是谁" → only provide the author
- If the user asks "下载链接" / "在哪下载" → provide the download link(s) (with extraction codes) and the resource site link
- If the user asks "发布日期" / "什么时候发布的" → only provide the date
- If the user asks "资源站链接" / "资源站地址" → only provide the resource site link
- If the user asks "Wiki 链接" / "Wiki 词条" → only provide the wiki URL
- If the user asks "XX 作品有哪些版本" → only the version names (use `versions[].version` / `currentVersion`)
- If the user asks "XX 是什么作品" / "XX 对应哪个作品" (alias lookup) → only the full name and optionally the author
- If the user asks "XX 有什么说明" / "XX 的详细介绍" / "XX 怎么安装" → load and present the embedded markdown description (see "Descriptions" above)
- If the user asks broadly about a game/level ("介绍一下某某作品") → provide a comprehensive summary including the description if available

When responding, always include the game/level name as context so the user knows which entry the information refers to.

**Available fields reference** (use only what the user needs):

| Field | API Path | Description |
|-------|----------|-------------|
| 名称 | `name` + `nameAlt` | Chinese name (and English if available) |
| 别名 | `aliases` | Alternative names / abbreviations |
| 作者 | `author` + `authorAlt` | Author(s), join arrays with "、" |
| 类型 | `type` | chinese / international / engine / editor / addon / mwtool / mario / mff / flash / non-mario / banesoft etc.; MW uses the `levelTypes` array, MWR uses file-format values |
| 引擎 (MF) | `engine` | Computed effective engine identifier(s), string or array; falls back to `other` when unresolved |
| 语言 | `language` | Short locale array for MF and Softendo; MF defaults to `["en"]` only when the field is absent, and supports OR / `_all` / `_not` filters |
| 标签 | `tags` | Work tags (MF and MWR; Softendo uses `genre`) |
| 版本 | `versions[].version` (mf, softendo) / `variants[].version` (assets) / `smwpVer` or `smwpVersions` (mw) / `mwrVer` (mwr) / `version` (original) | Use `currentVersion` when non-empty, otherwise the first version/variant; `currentVersion` may be null or empty |
| 发布日期 | `versions[].date` (mf) / `variants[].date` (assets) / `date` (mw, mwr, original) / `versions[].year` or `years` (softendo) | YYYY-MM-DD format; Softendo uses years |
| 发布帖/来源 | `versions[].source` (mf) / `variants[].source` (assets) / `source` (mw, mwr) | `url` + `invalid`; identify platform per source link rules |
| 下载链接 | `versions[].download` (mf) / `variants[].download` (assets) / `download` (mw, mwr) | `url` / `urlAlt` + `code` / `codeAlt` + `invalid` flags; Softendo uses `installer` / `portable` / `selfextract` |
| 资源站链接 | `versions[].resource` (mf: object), `variants[].resource` (assets: array), `resource` (mw, mwr: array) | Ready-to-use URLs with `fileName`; may include `size` |
| 数据包 | `versions[].dataDownload` + `versions[].dataResource` (mf) / `dataDownload` + `dataResource` (mw) | Data pack download / resource site links |
| SMWP 版本 | `smwpVer` / `smwpVersions` | First compatible version / complete version array (`mw` only) |
| SMWP 下载 | `smwp.zh` / `smwpDownloads` | First available installer / per-version installer and data pack links (`mw` only; `smwp` can be `null`) |
| MWR 版本 | `mwrVer` / `version` | Full record / summary field; also accepts `version=` filtering |
| MWR 类型 | `type` | File-format value or list such as `mfel`, `mfsc`, `mfem`, `mfs` |
| Wiki 词条 | `wiki.zh` / `wiki.en` (mf) / `wiki` (mw) | Direct wiki page URLs |
| 主页/仓库 | `homepage.zh/en/repo` (mf) / `homepage` (mw) / `repo` (assets) | Homepage and source repository |
| 视频 | — | Not in the API (`mf` records have no video fields) |
| 制作软件 | `software` | mmf / flash / gamemaker / godot etc., string or array; per-entry (mf, softendo) or per-version (mf) |
| 详细说明 | `description.default/zh/en` | Embedded content: Markdown for MF/MW, plain text for MWR |
| 简短介绍 | `inlineDescription` (＋`Alt` for assets) | Short text note; supplementary alongside the markdown description |
| 游戏类型 (Softendo) | `genre` | Genre list |
| 首次发布年份 | `initialYear` | Softendo only |
| 推荐度 | `rating` / `ratingScore` | Star string / 1–10 score (`original` only) |
| 安装版 | `installer` | fileName + toolbar/nsmf flags + zh/en links (`original`; softendo `versions[].installer`) |
| 绿色版 | `portable` | fileName + zh/en links (`original`; softendo `versions[].portable` with `kind`) |
| 重打包者 | `repacker` | Repackage author (mf versions) |
| 图片 | `images.*` / `image` | Ready-to-use full URLs |

### Special cases

- **Default version**: when the user does not specify a version, use `current: true` versions for MF (falling back to `versions[0]` when none is current or current names are empty), `currentVersion` or `versions[0]` for Softendo, and `currentVersion` or `variants[0].version` for Assets. Softendo preserves source order, not latest-first; `currentVersion` may be null or empty.
- **Specific version**: if the user specifies a version name (e.g., "v2.0", "重打包版"), present only that version. Mention that other versions exist if the user asks broadly.
- **Invalid links**: `invalid` / `invalidAlt` flags — mark dead links as "已失效"
- **Array authors**: join with "、" for display
- **Array resources**: `resource` (mw, mwr, and `variants[].resource` for assets), `dataResource` (mw), and `portable` / `selfextract` (softendo) are arrays — one link per item
- **Multiple SMWP versions**: `smwpVer` contains only the first compatible version. Read `smwpVersions` and `smwpDownloads` for all versions and download links
- **MW version filters**: `version`, `version_all`, and `version_not` inspect every value in `smwpVersions`, so a work matches even when the selected version is not its first one.
- **Alias ambiguity**: an abbreviation may match multiple entries — present all matches
- **SMWP links**: `smwp` / `smwpData` may be `null` when the editor is bundled or no SMWP version is listed, and their `zh` field may be `null` when no link resolves. Read `smwpDownloads` for every available per-version installer and data pack.
- **MW Cup**: not exposed by API v2. Do not claim to query it there.
- **MWR descriptions**: plain text, not Markdown.

## Example Queries and Responses

### Example 1: Query by game name

**User**: "Mario Forever Eternal Worlds 的下载链接是什么？"

**Agent**: Search first, then fetch only the full record needed for links:

```text
GET /api/v2/mf/search?title=Mario%20Forever%20Eternal%20Worlds&summary=1&fields=id,name,author&filesize=0
GET /api/v2/mf/record?id=mf%3Amarioforevereternalworlds%3A51&fields=id,name,author,currentVersion,versions&filesize=0
```

The record has `currentVersion: ["v2.5"]`, so use only the matching current version and respond with Chinese links:

> **Mario Forever: Eternal Worlds**
> - 作者：MutantZR
> - 版本：v2.5（2026-09-22）
> - 发布帖：YouTube (https://www.youtube.com/watch?v=ge_LjCft-Hs)
> - 下载链接：MediaFire (https://www.mediafire.com/file/5yp8smn8iwvwbtc)
> - 资源站：https://file.marioforever.net/Mario%20Forever/%E5%9B%BD%E5%A4%96%E4%BD%9C%E5%93%81/MutantZR/Mario%20Forever%20Eternal%20Worlds%20v2.5.rar

### Example 2: Query by author

**User**: "zqh——123 有哪些 MW 作品？"

**Agent**: Search by `author` and request compact results:

```text
GET /api/v2/mw/search?author=zqh%E2%80%94%E2%80%94123&limit=100&summary=1&fields=id,name,date,version,smwpVersions&filesize=0
```

The response reports `total: 46`, all of which fit in one page. Present all matching levels with their key info; do not fetch their full records unless detail is requested.

### Example 3: Query original MF version

**User**: "Mario Forever 4.4 在哪里下载？"

**Agent**: Search for candidates, select the exact version rather than an Advance or 4.41 match, then fetch its record:

```text
GET /api/v2/original/search?title=4.4&summary=1&fields=id,version&filesize=0
GET /api/v2/original/record?id=original%3Av44%3A10&fields=id,version,date,rating,installer,portable&filesize=0
```

Respond with installer/portable links (zh):

> **Mario Forever v4.4**（2009-07-08，推荐度 ★★★★★）
> - 安装版：https://file.marioforever.net/Mario%20Forever/Mario%20Forever%20%E5%85%A8%E7%89%88%E6%9C%AC%E4%B8%8B%E8%BD%BD/%E5%AE%89%E8%A3%85%E7%89%88/Mario%20Forever%204.4.exe
> - 绿色版：https://file.marioforever.net/Mario%20Forever/Mario%20Forever%20%E5%85%A8%E7%89%88%E6%9C%AC%E4%B8%8B%E8%BD%BD/%E7%BB%BF%E8%89%B2%E7%89%88/Mario%20Forever%204.4.7z

### Example 4: Query with extraction code

**User**: "Mario Forever 2022 XTGZ v3.0 12-4 单关版的百度网盘提取码是什么？"

**Agent**: Search for the game, then fetch `versions` and select the exact requested version:

```text
GET /api/v2/mf/search?title=Mario%20Forever%202022%20XTGZ&summary=1&fields=id,name&filesize=0
GET /api/v2/mf/record?id=mf%3Amarioforever2022xtgz%3A53&fields=id,name,versions&filesize=0
```

Respond with only the download URL and code from that version:

> **Mario Forever 2022 XTGZ**
> - 下载链接：百度网盘 (https://pan.baidu.com/s/1wfHTy-hOune72tDteXXrtg)
> - 提取码：28gn

### Example 5: Query only the author (targeted response)

**User**: "Mario Forever: Maker Party 是谁做的？"

**Agent**: Resolve the ID, then fetch both the primary and alternate author fields:

```text
GET /api/v2/mf/search?title=Mario%20Forever%3A%20Maker%20Party&summary=1&fields=id,name&filesize=0
GET /api/v2/mf/record?id=mf%3Amarioforevermakerparty%3A54&fields=id,name,author,authorAlt&filesize=0
```

Respond with only the author:

> **Mario Forever: Maker Party** 的作者是 绿色的糖果 (Green Sweet)。

### Example 6: Query only the resource site link (targeted response)

**User**: "深潜的资源站下载地址是什么？"

**Agent**: Search and select the exact-title record, not `深潜（B面）`, then request its resources:

```text
GET /api/v2/mw/search?title=%E6%B7%B1%E6%BD%9C&summary=1&fields=id,name&filesize=0
GET /api/v2/mw/record?id=mw%3A%E6%B7%B1%E6%BD%9C%3A27&fields=id,name,resource&filesize=0
```

Read `resource[0].zh` and respond with only that:

> **深潜** 的资源站下载地址：https://file.marioforever.net/Mario%20Worker/%E5%90%A7%E5%8F%8B%E4%BD%9C%E5%93%81/%E6%9C%89%E5%90%8D%E6%B0%8F/dive.smwl

### Example 7: Alias lookup (abbreviation to full name)

**User**: "奇美拉5 是什么作品？"

**Agent**: Use `q` for an alias lookup, then confirm the full record when the alias value itself is needed:

```text
GET /api/v2/mw/search?q=%E5%A5%87%E7%BE%8E%E6%8B%895&summary=1&fields=id,name&filesize=0
GET /api/v2/mw/record?id=mw%3Amarioworkerchimerav%3A21&fields=id,name,aliases&filesize=0
```

Respond with the full name:

> **奇美拉5** 是 **Mario Worker Chimera V** 的别名。

### Example 8: Alias lookup across catalogs

**User**: "SMUE 是什么？"

**Agent**: The catalog is unknown, so search all catalogs in one request:

```text
GET /api/v2/search?catalog=all&q=SMUE&summary=1&fields=category,id,name,author,type&filesize=0
```

Respond:

> **SMUE** 是 **Super Mario Ultra Edition** 的缩写，作者是 dasasdhba，类型为引擎 (engine)。

### Example 9: Query embedded description

**User**: "Mario Forever Community Edition - Old Times 怎么安装？"

**Agent**: Resolve the exact title, then request only description fields:

```text
GET /api/v2/mf/search?title=Mario%20Forever%3A%20Community%20Edition%20-%20Old%20Times&summary=1&fields=id,name&filesize=0
GET /api/v2/mf/record?id=mf%3Amarioforevercommunityeditionoldtimes%3A57&fields=id,name,description&filesize=0
```

`description.default` contains the complete Markdown instructions. Present that content directly; do not fetch `description.files`.

### Example 10: Inline description as supplementary note

**User**: "介绍一下 Fear the Eye"

**Agent**: Resolve the ID, then fetch both long and inline descriptions:

```text
GET /api/v2/mf/search?title=Fear%20the%20Eye&summary=1&fields=id,name&filesize=0
GET /api/v2/mf/record?id=mf%3Afeartheeye%3A71&fields=id,name,description,inlineDescription&filesize=0
```

The record has an English Markdown description (`description.default`) and a Chinese inline description (`inlineDescription.zh`). Present the Markdown description as main content, with the inline description as a note:

> **Fear the Eye**
> [markdown description content...]
>
> 备注：这是作者在 PK!MF 联赛 2025~2026 年度第 3 赛区参赛关卡的英文版；中文版可前往 PK!MF7 比赛主页获取。

### Example 11: No description

**User**: "2023第一个MW关 这个关卡有什么说明吗？"

**Agent**: Resolve the exact title, then request description fields:

```text
GET /api/v2/mw/search?title=2023%E7%AC%AC%E4%B8%80%E4%B8%AAMW%E5%85%B3&summary=1&fields=id,name&filesize=0
GET /api/v2/mw/record?id=mw%3A2023%E7%AC%AC%E4%B8%80%E4%B8%AAmw%E5%85%B3%3A134&fields=id,name,description,inlineDescription&filesize=0
```

`description` is all null and `inlineDescription` is null. Respond:

> **2023第一个MW关** 暂无详细说明。

### Example 12: Multi-version SMWP work

**User**: "有哪些 MW 作品同时兼容 SMWP v1.5.2 和 v1.6.5？"

**Agent**: Use `version_all` to match every value in `smwpVersions`:

```text
GET /api/v2/mw/search?version_all=v1.5.2,v1.6.5&summary=1&fields=id,name,version,smwpVersions&filesize=0
```

The result is **Green Sweet SMWP 关卡精选集**, whose summary keeps `version: "v1.4.1"` for compatibility and exposes `smwpVersions: ["v1.4.1", "v1.5.2", "v1.6.5"]`. Fetch its full record with `filesize=0` when its per-version `smwpDownloads` are needed.

### Example 13: Filter MWR works

**User**: "有哪些同时带 Castle 和 Dark 标签、但不带 Snow 的 MWR 3.0 关卡？按日期列出最新的几项。"

**Agent**: Combine exact MWR filters with summary results:

```text
GET /api/v2/mwr/search?version=3.0&tag_all=Castle,Dark&tag_not=Snow&sort=date&order=desc&limit=5&summary=1&fields=id,name,author,date,version,tags&filesize=0
```

Present the returned top items (starting with **Ten Levels Part VII** by zekotron) and state that `total: 135` records match. Fetch a full record by its returned ID if the user asks for links or descriptions.
