# Mario Forever 社区下载门户

[English](README.md) | **简体中文**

本仓库是 [新版 download.marioforever.net](https://download.marioforever.net/) 的源代码，其中包含了原版 Mario Forever 游戏、Mario Forever 同人游戏及 Super Mario Worker Project 作品等相关的数据。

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

## 帮助我们完善目录！

如果存在目录中缺失的作品或版本、错误的信息，或者你想要在作品的相关视频列表中添加你的视频，你可以通过如下方式帮助我们完善作品目录：
- 联系 [newlife2017](https://github.com/KHwang9883) 进行反馈；
- 创建一个 [工单](https://github.com/MarioForeverCommunity/download-site-next/issues)，并描述问题。如果你拥有中文 MF 社区账号，你可以在 [反馈专贴](https://www.marioforever.net/thread-1635-1-1.html) 进行反馈；
- 如果你拥有 GitHub 账号，你可以 [fork](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/fork-a-repo) 本仓库，更新其中的作品目录并通过提交 [pull request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request) 以**直接**为本仓库作出贡献。你并不需要下载 Git 等复杂的软件或者掌握版本管理的专业知识，只需要通过 GitHub 网页的 fork、编辑和 pull request 功能就可以完成这些操作！你所需要做的是阅读下面的说明来了解如何正确的编辑作品目录中的内容。

## 目录修改指南

本仓库包括 Mario Forever 作品、Super Mario Worker Project 作品、Mario Worker Remake 相关作品、创作资源与 Softendo 游戏共 **五类目录**。各类目录的字段构成有细微差别，请仔细阅读对应小节的说明，了解如何正确地编辑。

### Mario Forever 作品目录

Mario Forever 作品目录使用 yaml（这是一种人类便于阅读和编辑的数据格式）编写，位于 `public/data/list-mf.yaml` 中。部分作品可能有多个版本，每个版本有不同的下载链接，因此单版本和多版本作品的格式略有区别。这是一个单版本作品的示例（*请注意，出于演示目的，一些描述和实际作品信息并不完全相同*）：

```yaml
- game: Mario Forever - A Fabulous Space
  game_alt:
  alias:
  - AFS
  tag:
  - Single Level
  author: gurcd
  author_alt: CD
  type: chinese
  software: mmf
  wiki_zh_url:
  wiki_en_url:
  homepage_zh:
  homepage_en:
  ver: v3.0
  ver_alt: v3.0
  date: 2017-06-26
  source_url: https://some.website.com
  source_url_alt:
  download_url: https://another.website.com
  code: abcd
  download_url_alt:
  repacker: 克洛伊Prime
  repacker_alt: Koopa4
  file_name: MF A Fabulous Space V3.0（收藏版）.7z
  file_url:
```

这是一个多版本作品的示例：

```yaml
- game: 'Mario Forever: Lunar New Year 2022 - The Ultimate Voyage'
  game_alt:
  alias:
  - LNY2022
  - LNY 2022
  author: Forever Team
  author_alt:
  description_zh: 由 JoséLPK.CF&MF 主导的 2022 年新年作品。
  description_en: A new year special game lead by JoséLPK.CF&MF.
  type: international
  wiki_zh_url:
  wiki_en_url:
  video_zh:
  - WSW 解说: https://space.bilibili.com/11239472/channel/collectiondetail?sid=544483
  ver:
  - v3.0:
      ver_alt:
      date: 2024-03-17
      source_url: https://www.youtube.com/watch?v=PqlO7k9lYvA
      source_url_alt:
      download_url: https://www.mediafire.com/file/7emepxlejgbblei/MF_LNY_2022_v3.0.rar/file
      code:
      download_url_alt:
      file_name: MF LNY 2022 v3.0.rar
      file_url:
  - v2.0:
      ver_alt:
      date: 2023-01-22
      source_url: https://www.youtube.com/watch?v=lRDHwy7Pj84
      source_url_alt:
      download_url: https://www.mediafire.com/file/mfvo2ot63fuecqq/
      code:
      download_url_alt:
      file_name: LNY 2022 v2.0.rar
      file_url:
```

下面是各个字段的含义。由于本站包含中文和英文两个语言的版本，因此我们使用了`_alt`、`_zh`、`_en` 字段来进行多语言支持。

| 字段名称 | 是否必需 | 类型 | 字段描述 |
|---|---|---|---|
| `game` | **是** | 字符串 | 游戏的原始名称。请使用游戏发布时的语言、称呼而避免使用别名、缩写、翻译。 |
| `game_alt` | 否 | 字符串 | 游戏的英文名或在英文中的译名（如果游戏名称为中文）。如果作者提供了游戏的英文名，请尽量使用作者提供的名称。<br>英文页面将会优先显示带有 `_alt` 字段的名称，而原始语言的名称可以通过过滤功能被检索到。 |
| `alias` | 否 | 字符串列表 | 作品的缩写、别名、在其他语言的译名或者容易混淆的名称，便于用户更好检索到这个作品。<br>请注意，请尽量增加有一定数量玩家认可、使用的别名或者作者指定的游戏缩写、译名。 |
| `tag` | 否 | 字符串列表 | 作品的标签，用于页面过滤与展示，如 `Single Level`（单关）、`Horror`（恐怖）、`Speedrun`（速通）等。 |
| `author` | **是** | 字符串 | 作者的名称。 |
| `author_alt` | 否 | 字符串 | 作者的英文名（如果作者名称为中文）。 |
| `author_alias` | 否 | 字符串 | 仅对国外作品生效，用于替代资源站链接的作者名称。不参与显示，但作为额外的作者搜索项。 |
| `description_zh` | 否 | 字符串 | 作品在中文页面中的描述（如果有内容需要在列表网页中说明）。 |
| `description_en` | 否 | 字符串 | 作品在英文页面中的描述（如果有内容需要在列表网页中说明）。 |
| `type` | **是** | 字符串 | 支持两种字段，用于过滤功能检索：<br>`chinese` 由中文 Mario Forever 社区用户制作、发布在中文页面的作品。<br>`international` 由国际 Mario Forever 社区用户制作的作品。 |
| `software` | 否 | 字符串或字符串数组 | 用于创建游戏的软件，可填写单个值或数组（如 `["mmf", "godot"]`）。版本级 `software` 会覆盖作品级值。如果未指定，则默认为 `mmf`。支持的值：<br>`mmf`：Multimedia Fusion / Clickteam Fusion <br>`godot`：Godot Engine <br>`gamemaker`：GameMaker <br>`flash`：Flash <br>`other`：其他 |
| `wiki_zh_url` | 否 | 字符串 | 作品在中文 Mario Forever Wiki 中的链接。 |
| `wiki_en_url` | 否 | 字符串 | 作品在英文 Mario Forever Wiki 中的链接。 |
| `homepage_zh` | 否 | 字符串 | 作品的中文主页链接。 |
| `homepage_en` | 否 | 字符串 | 作品的英文主页链接。 |
| `video_zh` | 否 | 字典列表 | 由其他玩家上传的、位于中文网页或主要语言为中文的、作品相关的视频（游玩视频、解说、二次创作等）。<br>有多个表项，每个表项请遵循 `- 视频标题: 视频链接` 的格式。 |
| `video_en` | 否 | 字典列表 | 由其他玩家上传的、位于英文网页或主要语言为英文的、作品相关的视频（游玩视频、解说、二次创作等）。<br>有多个表项，每个表项请遵循 `- 视频标题: 视频链接` 的格式。 |
| `repo` | 否 | 字符串 | 作品的源代码仓库链接。 |
| `ver` | 否 | 字符串（单版本）<br>版本列表（多版本） | 作品的版本名称。通常地，一个作品不同语言的版本、不同的更新、不同的分支版本（例如困难版和简易版）、一个合集作品的单世界版本被视为一个作品的不同版本。<br>对于单版本或列表中只收录了一个版本的作品，`ver` 可以为空或为当前版本的名称。<br>对于多版本作品，`ver` 需要为一个字典列表，字典名称为版本名，每个字典项的值。 |

下面的字段为针对某一版本的字段。对于单版本作品，请作为一个作品的字段填写；对于多版本作品，请参照示例为版本列表中**每一个版本**的值填写下列信息。

| 字段名称 | 是否必需 | 类型 | 字段描述 |
|---|---|---|---|
| `ver_alt` | 否 | 字符串 | 如果版本名称为中文，可以在这里填写对应版本的英文名称。 |
| `date` | **是** | 日期 | 作品或版本的发布日期。请使用 `YYYY-MM-DD` 格式便于软件解析。 |
| `current` | 否 | 布尔值 | 标记该版本是否为「当前版本」。当一个作品有多个并列的最新版本（如 Windows 版与 Android 版）时，可对多个版本都填写 `true`。 |
| `software` | 否 | 字符串或字符串数组 | 该版本使用的制作软件，可填写单个值或数组。指定后会覆盖作品级 `software`。 |
| `platform` | 否 | 字符串 | 该版本的平台。仅可填写已知平台：`Windows`、`Linux`、`macOS`、`Android`、`iOS`、`J2ME`、`Flash`。指定后会强制覆盖按版本号与文件扩展名的自动检测；不支持作品级设置。 |
| `source_url` | 否 | 字符串 | 作品的**发布链接**（注意不是下载链接），如在论坛的发布贴、YouTube 的发布视频，等等。<br>官方发布视频请填写至此处，请勿在 `video_zh` 或 `video_en` 字段下扩展。<br>如果链接已经失效，你可以在链接前加入半角波浪号 `~` 进行标记（下同）。 |
| `source_url_alt` | 否 | 字符串 | 如果作品同时在中文**和**英文网站上进行发布，请在 `source_url` 填写中文发布链接、`source_url_alt` 填写英文发布链接，从而让作品列表为不同语言展示对应语言的链接。<br>如果作品只在中文**或**英文网站进行发布，则只填写 `source_url` 字段；如果没有发布链接（如通过即时信息软件、Discord 服务器等渠道发布），则留空。 |
| `download_url` | 否 | 字符串 | 作者提供的**官方下载链接**。 |
| `code` | 否 | 字符串 | 如作品的下载页需要密码，则在此处填写。 |
| `download_url_alt` | 否 | 字符串 | 作品的另一个官方下载链接（备用）。中英文页面都会展示 `download_url` 与 `download_url_alt`；国内作品（`type: chinese`）在英文页面会交换两者的展示顺序（`download_url_alt` 在前），国外作品顺序不变。 |
| `code_alt` | 否 | 字符串 | `download_url_alt` 对应下载页的提取码/密码。 |
| `repacker` | 否 | 字符串 | 如果版本为重打包，则此处需填写该作品文件的打包者。 |
| `repacker_alt` | 否 | 字符串 | `repacker` 打包者的英文名（如果打包者名称为中文）。 |
| `file_name` | 否 | 字符串 | 作品在**资源站**中的文件名。通常由资源维护者进行填写。对于国外作品，现在此处一般无需添加 `old-versions` 前缀。 |
| `file_url` | 否 | 字符串 | 作品在资源站中的完整链接。通常由资源维护者进行填写。 |
| `data_download_url` | 否 | 字符串 | 如果作品包含和作品本体分离的数据包（如音乐等），请在此处填写数据包的下载链接。 |
| `data_code` | 否 | 字符串 | 数据包下载页的提取码/密码。 |
| `data_file_name` | 否 | 字符串 | 数据包在资源站中的文件名。通常由资源维护者进行填写。 |
| `data_file_url` | 否 | 字符串 | 数据包在资源站中的完整链接。通常由资源维护者进行填写。 |

### Super Mario Worker Project 作品目录

Super Mario Worker Project 作品目录使用 yaml（这是一种人类便于阅读和编辑的数据格式）编写，位于 `public/data/list-mw.yaml` 中。作品数据本身保持发布时的原始语言（通常是中文），但新版设计现已支持多语言：提供简体中文、繁体中文、英文和波兰语的界面与目录说明；旧版设计仍仅中文。因此 YAML 中不需要翻译作品描述——界面文案与各语言的说明文档分别由 locale 文件和 `markdown/<locale>/mw-levels.md` 提供。下面给出一个 SMWP 作品的示例（*请注意，出于演示目的，一些描述和实际作品信息并不完全相同*）：

```yaml
- game: A Day Out(S2简化版)
  author: 玛丽的死对头
  smwp_ver: v1.7.9
  date: 2023-07-01
  description: 为 Welcome back to Marioworker Bar 2022 中的一个作品的简化版本。
  wiki_zh_url: https://zh.wiki.marioforever.net/wiki/A_Day_Out
  source_url: https://www.marioforever.net/thread-2748-1-1.html
  download_url: https://pan.baidu.com/s/1NQUXTDr8uOmvK384-WWT-g
  code: xbr2
  file_name: A Day Out(S2简化版).smwp
  file_url:
```

下面是各个字段的含义。

| 字段名称 | 是否必须 | 类型 | 字段描述 |
|---|---|---|---|
| `game` | **是** | 字符串 | 作品名称。 |
| `alias` | 否 | 字符串列表 | 作品的缩写或别名，便于检索。 |
| `author` | **是** | 字符串 | 作者名称。支持多作者字符串列表。 |
| `Type` | 否 | 字符串或字符串列表 | 关卡文件类型，写在 `smwp_ver` 下方。取值为 `mfl`（Level，MW 1.1 / SMWP 0.x）、`smwl`（Level，SMWP 1.x）、`mfs`（Scenario，MW 1.1 / SMWP 0.x）、`smws`（Scenario，SMWP 1.x）、`smwp`（Protected Scenario，SMWP 1.4+）。一个作品含多种类型时用列表。 |
| `author_alt` | 否 | 字符串或字符串列表 | 作者的英文名（如果作者名称为中文）。合作作品请使用与 `author` 顺序一致的列表；没有翻译的作者留空即可。用于非简体中文界面的英文显示名，并作为额外的作者搜索项。 |
| `author_alias` | 否 | 字符串 | 资源站链接中使用的作者名称（通常与 `author` 一致，用于英文/特殊字符作者名的资源站路径）。不参与显示，但作为额外的作者搜索项。 |
| `smwp_ver` | 否 | 字符串或字符串列表 | 作品使用的 SMWP 版本号。作品需要或兼容多个 SMWP 版本时写列表，例如 `[v1.7.12, v1.6.5]`；首项决定自动生成的中文资源站目录，首项为 `MW 4.4` / `MW 4.0` 时使用「Mario Worker 4.4 作品」，否则使用普通 SMWP 目录。显式填写 `file_url` / `data_file_url` 时原样使用。尚无法确定时可留空。 |
| `date` | **是** | 日期 | 作品的发布时间。请使用 `YYYY-MM-DD` 格式以便软件解析。 |
| `description` | 否 | 字符串 | 作品**在作品列表中**的描述。 |
| `video` | 否 | 字典列表 | 作品相关视频，每个表项遵循 `- 视频标题: 视频链接` 的格式。 |
| `source_url` | 否 | 字符串 | 作品发布贴、发布视频等的链接。<br>如果链接失效，可以在链接前加半角波浪号 `~` 进行标记（下同）。 |
| `wiki_zh_url` | 否 | 字符串 | 作品在中文 Mario Forever Wiki 中的链接。 |
| `homepage` | 否 | 字符串 | 作品的主页链接。 |
| `download_url` | 否 | 字符串 | 作品的下载链接。 |
| `code` | 否 | 字符串 | 如作品的下载页需要密码，则在此处填写。 |
| `has_bundled_smwp` | 否 | 布尔值 | 作品是否附带 SMWP。 |
| `has_bgm` | 否 | 布尔值 | 作品是否有替换 BGM。 |
| `file_name` | 否 | 字符串或字符串列表 | 作品在资源站中的文件名。一个作品可有多个文件（如关卡文件 + 练习模式、分卷压缩包等），此时请用列表填写。通常由资源维护者填写。 |
| `file_url` | 否 | 字符串 | 作品在资源站中的完整链接。通常由资源维护者填写。 |
| `data_download_url` | 否 | 字符串 | 数据包（如音乐）的下载链接。 |
| `data_code` | 否 | 字符串 | 数据包下载页的提取码/密码。 |
| `data_file_name` | 否 | 字符串 | 数据包在资源站中的文件名。通常由资源维护者填写。 |
| `data_file_url` | 否 | 字符串 | 数据包在资源站中的完整链接。通常由资源维护者填写。 |

### Mario Worker Remake 作品目录

Mario Worker Remake 目录由**两个 YAML 分开维护**，页面会把两者合并展示：

| 文件 | 收录内容 | `id` |
| --- | --- | --- |
| `public/data/list-mwr-db.yaml` | Mario Worker Database（MWDB）镜像的作品 | **必需**，即 MWDB 的上传编号 |
| `public/data/list-mwr-other.yaml` | 其他来源的 MWR 作品 | 不需要 |

两者字段完全相同（仅 `id` 的必需性不同），顺序也可自由混排；作品名相同时由文件顺序决定 `_2`、`_3` 后缀。作品按名称、作者、版本号、作品类型、运行要求和标签筛选。

```yaml
- id: 1985 # MWDB 编号；list-mwr-other.yaml 中不需要此字段
  game: Ten Levels Part VII
  author: zekotron
  author_alt: # 英文作者名，可选；非中文界面显示，并参与作者搜索
  date: 2026-08-04
  mwr_ver: "3.0"
  type: [Level, Scenario] # 支持 Level / Scenario / Map 的单值或多值
  tags: [Castle, Dark, Forest]
  has_bundled_mwr: false # 可选；作品包内是否自带 MW
  has_bgm: false # 可选；作品是否含自定义 BGM
  file_name: Ten Levels Part VII.zip
  download_url: https://example.com/Ten_Levels_Part_VII.zip
  code: # 网盘提取码，可选；详情抽屉会显示并支持一键复制
  source_url: https://example.com/release-page
```

- `mwr_ver` 填版本号或版本名称，例如 `3.0`、`2.5`、`Android`、`MCM`。筛选栏会原样显示版本值；没有可靠版本信息时留空。
- `author_alt` 填英文作者名，可写字符串或与 `author` 逐位对应的列表；它只影响非中文界面的显示与作者搜索，资源站目录与深链仍按 `author` 生成。
- `code` 填网盘下载页需要的提取码 / 密码。详情抽屉会在下载按钮旁显示提取码，点击按钮即可复制；源站直链与资源站链接不需要填写。
- `type` 填 `Level`（单关）、`Scenario`（多关）和/或 `Map`（地图）。作品包里包含多种格式时使用列表，例如 `[Level, Scenario, Map]`；无法确认时留空。
- `tags` 只用于主题、难度和风格等标签；版本与作品类型请分别填入 `mwr_ver` 和 `type`。
- `has_bundled_mwr` 为 `true` 时表示作品包内已附带所需的 MW（MWR 版本或对应的命名编辑器）；独立目录与合并目录都会将其归入「自带 MW」，详情不再提供编辑器下载按钮。`has_bgm` 为 `true` 时表示作品含自定义 BGM，独立目录与合并目录的运行要求筛选显示「包含 BGM」，详情显示「本作品含自定义 BGM」。
- `file_name` 填下载后实际得到的文件名；分卷或多文件作品写字符串列表（如 `[part1.rar, part2.rar]`）。`download_url` 填玩家实际可访问的下载链接。链接已确认失效时，在 URL 前加 `~`，例如 `~https://example.com/file.zip`。
- 截图放在 `public/data/mwr-levels/<作品名>/showcase_1.webp`；作品简介放在同一目录的 `description.txt`，不写入 YAML。目录名按现有 MF / MW 素材目录的命名规则生成；同名作品需要用 `_2`、`_3` 等区分，并同步检查图片索引。
- 目录记录应直接指向可访问的下载地址。提交 YAML 与媒体文件后，运行 `bun run generate-images && bun run generate-api` 更新图片索引和静态 API。

### 创作资源目录

创作资源目录使用 yaml 编写，位于 `public/data/list-assets.yaml` 中。该目录包含各种用于 Mario Forever 开发的资源，包括引擎、拓展包、素材、特效和工具等。下面给出一个示例：

```yaml
- name: Super Mario Ultra Engine
  alias:
  - UE
  author: dasasdhba
  type: engine
  description:
  image: UE.webp
  source_url: https://www.marioforever.net/thread-383-1-1.html
  download_url: https://www.lanzoui.com/b0bd46ji
  code:
  path: 其他MMF引擎
  variants:
  - 本体:
      ver: 200309v1
      date: 2020-03-09
      file_name: Super Mario Ultra Engine 200309v1.7z
  - 特效包:
      ver:
      date: 2019-07-03
      file_name: Ultra Engine 特效包.7z
- name: Rainbow Engine 碰撞检测增强包
  author: dasasdhba
  type: addon
  description:
  image:
  source_url: https://www.marioforever.net/thread-650-1-1.html
  download_url: https://wwbtb.lanzout.com/b0w9p5p4b
  code: 8vf6
  ver:
  date: 2020-08-13
  file_name: RE 碰撞检测增强包.mfa
- name: MW全图机器
  author: 无视我233
  type: mwtool
  description:
  image:
  source_url: https://zh.wsw233.com/tools/mw_gen_map
  download_url:
  code:
  ver:
  date: 2021-10-10
  file_name:
```

下面是各个字段的含义：

| 字段名称 | 是否必需 | 类型 | 字段描述 |
|---|---|---|---|
| `name` | **是** | 字符串 | 资源名称。 |
| `alias` | 否 | 字符串列表 | 资源的缩写或别名。 |
| `author` | **是** | 字符串 | 作者名称。支持多作者。 |
| `type` | **是** | 字符串 | 资源类型：<br>`engine`：制作模板（引擎）<br>`editor`：编辑器<br>`addon`：拓展资源包<br>`sprite`：素材<br>`effect`：特效<br>`tool`：工具程序<br>`mwtool`：MW 工具 |
| `description` | 否 | 字符串 | 资源描述。 |
| `image` | 否 | 字符串 | 相对于 `public/data/assets/` 的图片文件名或目录路径。以 `/` 结尾（如 `my-asset/`）会加载该目录直属的所有图片，按文件名自然排序，首张为封面。目录条目的 API 使用 `image` 返回封面、`images` 返回完整图集。 |
| `source_url` | 否 | 字符串 | 资源的发布链接。<br>如果链接失效，可以在链接前加半角波浪号 `~` 进行标记。 |
| `source_url_alt` | 否 | 字符串 | 外文发布链接。简繁中文优先使用 `source_url`，其他语言优先使用 `source_url_alt`。只有一个可用链接时，两边均可使用。 |
| `download_url` | 否 | 字符串 | 资源的下载链接。 |
| `download_url_alt` | 否 | 字符串 | 备用下载链接。 |
| `code` | 否 | 字符串 | 下载提取码。 |
| `code_alt` | 否 | 字符串 | 备用下载链接的提取码。 |
| `repo` | 否 | 字符串 | 源代码仓库链接。 |
| `ver` | 否 | 字符串 | 版本号。 |
| `date` | **是** | 日期 | 发布日期。请使用 `YYYY-MM-DD` 格式。 |
| `file_name` | 否 | 字符串 | 资源在资源站中的文件名。通常由资源维护者填写。 |
| `path` | 否 | 字符串 | `engine` 或 `editor` 的资源站子目录。编辑器的中文下载基址为 `https://file.marioforever.net/Mario Worker/{path}/`。 |
| `path_alt` | 否 | 字符串 | `engine` 或 `editor` 的资源站英文子目录。引擎缺省时回退到 `path`。编辑器的外文下载基址为 `https://file.marioforever.net/mario-worker/{path_alt}/`。两项均有时，简繁中文用 `path`，其他语言用 `path_alt`。只有一项时，所有语言使用该项对应的完整基址。 |

对于包含多个版本或变体的资源，可以使用 `variants` 字段：

```yaml
variants:
- 变体名称:
    ver: 版本号
    date: YYYY-MM-DD
    file_name: 文件名.ext
```

每个变体可以有自己的 `ver`、`date` 和 `file_name`。如果未在变体中指定，则继承父条目的 `download_url`、`code`、`source_url` 和 `source_url_alt`。

### Softendo / Buziol Games 游戏目录

Softendo 游戏目录使用 yaml 编写，位于 `public/data/list-softendo.yaml` 中。这些是 Buziol Games（Softendo）制作的游戏。下面给出一个示例：

```yaml
- game: Mario Forever Block Party
  alias:
  - MFBP
  type: mario
  software: gamemaker
  ver:
  - "2018":
      year: 2018
      installer: Mario Forever Block Party (2018).exe
      portable: Mario Forever Block Party (2018).zip
  - "2011":
      year: 2011
      installer: Mario Forever Block Party (2011, with toolbar).exe
      portable: Mario Forever Block Party (2011).zip
- game: Mario Forever Flash
  type: mff
  ver:
  - "2011":
      year: 2011
      installer: Mario Forever Flash (2011, with toolbar).exe
      portable:
        exe: Mario Forever Flash (2011).exe
  - "2009":
      year: 2009
      installer: Mario Forever Flash (2009).exe
      portable:
        exe: Mario Forever Flash (2009).exe
        swf: Mario Forever Flash.swf
- game: New Super Mario Forever
  alias:
  - NSMF
  type: mario
  nsmf: true
  software: gamemaker
  ver:
  - "2015-03-03":
      year: 2015
      installer: New Super Mario Forever (2015-03-03).exe
      portable: New Super Mario Forever (2015-03-03).zip
      image: New Super Mario Forever.webp
```

下面是各个字段的含义：

| 字段名称 | 是否必需 | 类型 | 字段描述 |
|---|---|---|---|
| `game` | **是** | 字符串 | 游戏名称。 |
| `game_zh` | 否 | 字符串 | 简体中文界面的显示名称。省略时使用原名称，静态 API 不提供此字段。 |
| `alias` | 否 | 字符串列表 | 游戏的缩写或别名。 |
| `type` | **是** | 字符串 | 游戏类型：`mario`（Mario 游戏）、`mff`（Mario Forever Flash）、`flash`（其他 Flash 游戏）、`non-mario`（非 Mario 游戏）、`banesoft`（Banesoft 游戏）。 |
| `software` | 否 | 字符串 | 制作游戏的软件。对于 `flash`/`mff` 类型，默认为 `flash`，如果同时存在 exe 和 zip 则为 `["flash", "mmf"]`。 |
| `nsmf` | 否 | 布尔值 | 标记为 New Super Mario Forever 游戏（使用特殊下载链接）。 |
| `initial_year` | 否 | 数字 | 游戏首次发布的年份。 |
| `ver` | 否 | 版本列表 | 版本列表。每个版本是一个字典，版本名为键。 |

版本字段：

| 字段名称 | 是否必需 | 类型 | 字段描述 |
|---|---|---|---|
| `year` | **是** | 数字 | 发布年份。 |
| `installer` | 否 | 字符串 | 安装版文件名。 |
| `portable` | 否 | 字符串或对象 | 绿色版。可以是简单的字符串文件名，或包含 `exe`/`swf`/`zip` 键的对象。支持数组格式以指定多个文件。 |
| `image` | 否 | 字符串 | 该特定版本的图片文件名。 |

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

本地开发可运行 `bun run api`，服务默认监听 `http://127.0.0.1:8787`。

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

欢迎有能力的编程者通过 [pull request](https://github.com/MarioForeverCommunity/download-site-next/pulls) 方式协助完善本项目。为了保证上线网站的稳定性，除数据和文档更新外，所有更改请提交至本项目的 `next` 分支。

开发前请查阅[项目目录结构](AGENTS.md#5-目录结构)和[仓库开发指南](AGENTS.md)。新版与经典版共用同一份数据和构建产物。新版的代码结构、布局与交互见[新版设计说明](DESIGN.md#4-代码结构)。

本项目使用 MIT 协议开源。你可以在协议允许的范围内进行修改和部署。
