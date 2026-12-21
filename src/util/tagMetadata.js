// Static metadata for tags and runtime tag-like badges.
// Each entry keeps all localized labels, descriptions and palette together.

export const TAG_METADATA = {
  "AI Generated": {
    slug: "ai_generated",
    labels: { "zh-Hans": "AI 辅助创作", "zh-Hant": "AI 輔助創作", "en": "AI Generated", "pl": "Wygenerowane przez AI", "ja": "AI生成", "ko": "AI 생성" },
    descriptions: { "zh-Hans": "包含由人工智能辅助创作的元素（例如脚本）。", "zh-Hant": "包含由人工智慧輔助創作的元素（例如腳本）。", "en": "Contains elements (such as scripts) created with the help of artificial intelligence.", "pl": "Zawiera elementy (np. skrypty) stworzone przy pomocy sztucznej inteligencji.", "ja": "人工知能の助けを借りて制作した要素（スクリプトなど）を含みます。", "ko": "인공지능의 도움으로 제작한 요소(예: 스크립트)가 포함되어 있습니다." },
    colors: { light: { "bg": "#eceff1", "border": "#90a4ae", "text": "#546e7a" }, dark: { "bg": "#263238", "border": "#90a4ae", "text": "#b0bec5" } },
  },
  "April Fools": {
    slug: "april_fools",
    labels: { "zh-Hans": "愚人节", "zh-Hant": "愚人節", "en": "April Fools", "pl": "Prima aprilis", "ja": "エイプリルフール", "ko": "만우절" },
    descriptions: { "zh-Hans": "在愚人节期间发布。", "zh-Hant": "於愚人節當天或前後發布。", "en": "Released on or around April Fools' Day.", "pl": "Wydana w dniu Prima Aprilis lub w jego okolicach.", "ja": "エイプリルフール当日またはその前後に公開されました。", "ko": "만우절 당일 또는 그 무렵에 공개되었습니다." },
    colors: { light: { "bg": "#e0f7fa", "border": "#00bcd4", "text": "#0097a7" }, dark: { "bg": "#1a3a3a", "border": "#00bcd4", "text": "#4dd0e1" } },
  },
  "Birthday": {
    slug: "birthday",
    labels: { "zh-Hans": "生日", "zh-Hant": "生日", "en": "Birthday", "pl": "Urodziny", "ja": "誕生日", "ko": "생일" },
    descriptions: { "zh-Hans": "为庆祝创作者生日而发布。", "zh-Hant": "為慶祝創作者生日而發布。", "en": "Released as a celebration of the creator's birthday.", "pl": "Wydana z okazji urodzin twórcy.", "ja": "作者の誕生日を祝って公開されました。", "ko": "제작자의 생일을 기념하여 공개되었습니다." },
    colors: { light: { "bg": "#dff8ff", "border": "#27d1fe", "text": "#0e86b3" }, dark: { "bg": "#122c36", "border": "#27D1FE", "text": "#27D1FE" } },
  },
  "Cancelled": {
    slug: "cancelled",
    labels: { "zh-Hans": "已取消", "zh-Hant": "已取消", "en": "Cancelled", "pl": "Anulowane", "ja": "制作中止", "ko": "제작 중단" },
    descriptions: { "zh-Hans": "开发者已确认项目取消，且不再进行任何更新。", "zh-Hant": "開發者已確認專案取消，且不會再有後續更新。", "en": "Confirmed by the developer to have been cancelled and will receive no further updates.", "pl": "Deweloper potwierdził anulowanie projektu i zaprzestanie jego dalszego aktualizowania.", "ja": "開発者が制作中止を明言しており、今後の更新はありません。", "ko": "개발자가 제작을 중단했으며 더 이상 업데이트되지 않습니다." },
    colors: { light: { "bg": "#e8e8e8", "border": "#909090", "text": "#606060" }, dark: { "bg": "#282828", "border": "#A7A7A7", "text": "#A7A7A7" } },
  },
  "Christmas": {
    slug: "christmas",
    labels: { "zh-Hans": "圣诞节", "zh-Hant": "聖誕節", "en": "Christmas", "pl": "Boże Narodzenie", "ja": "クリスマス", "ko": "크리스마스" },
    descriptions: { "zh-Hans": "在圣诞节前后发布，或包含圣诞元素。", "zh-Hant": "於聖誕節前後發布，或包含聖誕節元素。", "en": "Released around Christmas or contains Christmas elements.", "pl": "Wydana w okresie Bożego Narodzenia lub zawiera motywy świąteczne.", "ja": "クリスマス前後に公開されたか、クリスマスの要素を含みます。", "ko": "크리스마스 전후에 공개되거나 크리스마스 요소가 포함됩니다." },
    colors: { light: { "bg": "#fde3e4", "border": "#e06068", "text": "#c0303a" }, dark: { "bg": "#3a1818", "border": "#FF4B52", "text": "#FF4B52" } },
  },
  "Collab": {
    slug: "collab",
    labels: { "zh-Hans": "合作", "zh-Hant": "合作", "en": "Collab", "pl": "Współpraca", "ja": "共同制作", "ko": "공동 제작" },
    descriptions: { "zh-Hans": "由多位参与者共同制作，而非由单一团队完成。", "zh-Hant": "由多位參與者共同製作，而非由單一團隊完成。", "en": "Created collaboratively by multiple participants rather than a single team.", "pl": "Stworzona wspólnie przez wielu uczestników, a nie przez jeden zespół.", "ja": "単一のチームではなく、複数の参加者が共同制作しました。", "ko": "단일 팀이 아닌 여러 참가자가 공동 제작했습니다." },
    colors: { light: { "bg": "#ede3f7", "border": "#a070d0", "text": "#7848a8" }, dark: { "bg": "#2a1a38", "border": "#A981DE", "text": "#A981DE" } },
  },
  "Contest": {
    slug: "contest",
    labels: { "zh-Hans": "竞赛", "zh-Hant": "競賽", "en": "Contest", "pl": "Konkurs", "ja": "コンテスト", "ko": "대회" },
    descriptions: { "zh-Hans": "为线上竞赛而制作的游戏。", "zh-Hant": "為線上競賽而製作，通常是為了角逐獎項。", "en": "Created for an online contest, typically to compete for awards.", "pl": "Stworzona na potrzeby konkursu online, zazwyczaj w celu zdobycia nagród.", "ja": "主に賞を競うオンラインコンテストのために制作されました。", "ko": "주로 수상을 목표로 온라인 대회를 위해 제작되었습니다." },
    colors: { light: { "bg": "#fbf0da", "border": "#d8a040", "text": "#b07820" }, dark: { "bg": "#382e18", "border": "#ECB147", "text": "#ECB147" } },
  },
  "Creepypasta": {
    slug: "creepypasta",
    labels: { "zh-Hans": "都市传说", "zh-Hant": "都市傳說", "en": "Creepypasta", "pl": "Creepypasta", "ja": "クリーピーパスタ", "ko": "크리피파스타" },
    descriptions: { "zh-Hans": "包含都市传说元素（如对熟悉事物的扭曲、邪恶的杀戮实体等）。区别于“恐怖”。", "zh-Hant": "包含網路恐怖傳說元素，例如熟悉事物遭到扭曲或出現邪惡實體。與「恐怖」不同。", "en": "Contains creepypasta elements, such as familiar things being distorted or malevolent entities. Distinct from \"Horror\".", "pl": "Zawiera elementy creepypasty, takie jak zniekształcenie dobrze znanych rzeczy lub złowrogie istoty. Różni się od kategorii „Horror”.", "ja": "身近なものの歪曲や邪悪な存在など、ネット上の恐怖伝説の要素を含みます。「ホラー」とは異なります。", "ko": "익숙한 것의 왜곡이나 악의적인 존재 등 인터넷 괴담 요소가 포함됩니다. '공포'와는 다릅니다." },
    colors: { light: { "bg": "#e8e0f0", "border": "#9080a8", "text": "#685880" }, dark: { "bg": "#282030", "border": "#816EA4", "text": "#816EA4" } },
  },
  "Demo": {
    slug: "demo",
    labels: { "zh-Hans": "试玩版", "zh-Hant": "試玩版", "en": "Demo", "pl": "Demo", "ja": "体験版", "ko": "체험판" },
    descriptions: { "zh-Hans": "用于展示游戏部分特性的预览版本，后续会扩展为完整版。", "zh-Hant": "用於展示遊戲部分特色的預覽版本，完整版本通常會在之後推出。", "en": "Contains early builds showcasing certain aspects of the game before expanding into the full version.", "pl": "Wersja demonstracyjna prezentująca wybrane elementy gry przed wydaniem pełnej wersji.", "ja": "完成版に向け、ゲームの一部を紹介する初期版です。", "ko": "완성판으로 확장하기 전에 게임의 일부를 보여 주는 초기 빌드입니다." },
    colors: { light: { "bg": "#e0ede8", "border": "#88b0a0", "text": "#689080" }, dark: { "bg": "#1e2a28", "border": "#93B2A8", "text": "#93B2A8" } },
  },
  "Festive": {
    slug: "festive",
    labels: { "zh-Hans": "节日", "zh-Hant": "節日", "en": "Festive", "pl": "Świąteczny", "ja": "お祭り", "ko": "축제" },
    descriptions: { "zh-Hans": "为任意节日或节庆时期制作（不限定于特定节日）。", "zh-Hant": "為節慶或假日而製作，不限於特定節日。", "en": "Created for a festive season or holiday, without being tied to a specific one.", "pl": "Stworzona z okazji dowolnego święta lub okresu świątecznego, bez powiązania z konkretnym świętem.", "ja": "特定の祝日に限らず、祝祭や休暇のために制作されました。", "ko": "특정 명절에 한정하지 않고 축제나 휴일을 위해 제작되었습니다." },
    colors: { light: { "bg": "#d8e5fc", "border": "#4880d0", "text": "#3058a0" }, dark: { "bg": "#182838", "border": "#6595F3", "text": "#6595F3" } },
  },
  "Gun": {
    slug: "gun",
    labels: { "zh-Hans": "武器", "zh-Hant": "武器", "en": "Gun", "pl": "Broń", "ja": "銃", "ko": "총" },
    descriptions: { "zh-Hans": "采用枪械射击系统取代传统的强化道具系统。", "zh-Hant": "採用槍械射擊系統取代傳統的強化道具系統。", "en": "Features a gun-based shooting system that replaces the traditional powerup system.", "pl": "Wykorzystuje system strzelania z broni palnej zamiast tradycyjnego systemu power-upów.", "ja": "従来のパワーアップに代わって銃による射撃システムを採用しています。", "ko": "기존 파워업 시스템 대신 총을 이용한 사격 시스템을 사용합니다." },
    colors: { light: { "bg": "#e4e4f0", "border": "#a0a0b8", "text": "#7878a0" }, dark: { "bg": "#282830", "border": "#9A98B6", "text": "#9A98B6" } },
  },
  "Halloween": {
    slug: "halloween",
    labels: { "zh-Hans": "万圣节", "zh-Hant": "萬聖節", "en": "Halloween", "pl": "Halloween", "ja": "ハロウィン", "ko": "핼러윈" },
    descriptions: { "zh-Hans": "在万圣节前后发布，或包含万圣节元素。不一定等同于“恐怖”。", "zh-Hant": "於萬聖節前後發布，或包含萬聖節元素。不一定等同於「恐怖」。", "en": "Released around Halloween or contains Halloween elements. Not automatically \"Horror\".", "pl": "Wydana w okolicach Halloween lub zawiera motywy związane z Halloween. Nie musi być horrorem.", "ja": "ハロウィン前後に公開されたか、その要素を含みます。必ずしもホラーではありません。", "ko": "핼러윈 무렵에 공개되거나 핼러윈 요소가 포함됩니다. 반드시 공포 게임인 것은 아닙니다." },
    colors: { light: { "bg": "#ffe7d9", "border": "#e89050", "text": "#c06830" }, dark: { "bg": "#382818", "border": "#FF8E57", "text": "#FF8E57" } },
  },
  "Hardcore": {
    slug: "hardcore",
    labels: { "zh-Hans": "硬核", "zh-Hant": "硬核", "en": "Hardcore", "pl": "Hardcore", "ja": "高難度", "ko": "고난도" },
    descriptions: { "zh-Hans": "难度极高，通常通过限制要素（如强化道具、续关次数等）或设计高难度关卡来实现。", "zh-Hant": "以極高難度為設計目標，通常透過限制要素（例如強化道具或續關次數）或高難度關卡設計來實現。", "en": "Designed to be extremely difficult, usually through restrictions (such as limited powerups or continues) or challenging level design.", "pl": "Zaprojektowana z myślą o ekstremalnie wysokim poziomie trudności, zwykle poprzez ograniczenia (np. power-upów lub liczby kontynuacji) albo wymagające projekty poziomów.", "ja": "パワーアップやコンティニューの制限、難しいレベル設計などで極めて高い難度を目指しています。", "ko": "파워업이나 이어하기 제한 또는 어려운 레벨 설계로 극도로 높은 난도를 목표로 합니다." },
    colors: { light: { "bg": "#fde1ee", "border": "#e04090", "text": "#c02070" }, dark: { "bg": "#381828", "border": "#FF2285", "text": "#FF2285" } },
  },
  "Horror": {
    slug: "horror",
    labels: { "zh-Hans": "恐怖", "zh-Hant": "恐怖", "en": "Horror", "pl": "Horror", "ja": "ホラー", "ko": "공포" },
    descriptions: { "zh-Hans": "包含恐怖元素，例如血腥画面、跳脸惊吓或其他令人不安的内容。区别于“都市传说”。", "zh-Hant": "包含恐怖元素，例如血腥畫面、突然的驚嚇或其他令人不安的內容。與「都市傳說」不同。", "en": "Contains horror elements, such as gore, jumpscares or other disturbing elements. Distinct from \"Creepypasta\".", "pl": "Zawiera elementy horroru, takie jak gore, jumpscare'y lub inne niepokojące treści. Różni się od kategorii „Creepypasta”.", "ja": "グロテスクな表現や突然の驚かしなど、不安を感じさせる要素を含みます。「クリーピーパスタ」とは異なります。", "ko": "잔혹한 묘사, 갑작스러운 놀람 등 불안하거나 충격적인 요소가 포함됩니다. '크리피파스타'와는 다릅니다." },
    colors: { light: { "bg": "#fdd5d7", "border": "#e84850", "text": "#c02028" }, dark: { "bg": "#4a1b0e", "border": "#FF151F", "text": "#FF151F" } },
  },
  "Inactive": {
    slug: "inactive",
    labels: { "zh-Hans": "不活跃", "zh-Hant": "不活躍", "en": "Inactive", "pl": "Nieaktywne", "ja": "更新停止", "ko": "업데이트 중단" },
    descriptions: { "zh-Hans": "最后一次更新距今已超过 24 个月。", "zh-Hant": "距離最近一次更新已超過 24 個月。", "en": "Has not been updated in over 24 months.", "pl": "Nie była aktualizowana od ponad 24 miesięcy.", "ja": "最後の更新から24か月以上が経過しています。", "ko": "마지막 업데이트 이후 24개월이 넘었습니다." },
    colors: { light: { "bg": "#ececec", "border": "#a8a8a8", "text": "#6a6a6a" }, dark: { "bg": "#2a2a2a", "border": "#8f8f8f", "text": "#9a9a9a" } },
  },
  "Joke": {
    slug: "joke",
    labels: { "zh-Hans": "玩笑", "zh-Hant": "玩笑", "en": "Joke", "pl": "Żart", "ja": "ジョーク", "ko": "농담" },
    descriptions: { "zh-Hans": "本质上是一款恶搞游戏。", "zh-Hant": "本質上是一款以惡搞為目的的遊戲。", "en": "Created to be a joke game.", "pl": "Stworzona przede wszystkim w celach żartobliwych lub parodystycznych.", "ja": "ジョークゲームとして制作されました。", "ko": "농담이나 패러디를 목적으로 제작되었습니다." },
    colors: { light: { "bg": "#f5e0eb", "border": "#c06098", "text": "#a04078" }, dark: { "bg": "#301828", "border": "#C3578C", "text": "#C3578C" } },
  },
  "Kaizo": {
    slug: "kaizo",
    labels: { "zh-Hans": "Kaizo", "zh-Hant": "Kaizo", "en": "Kaizo", "pl": "Kaizo", "ja": "改造マリオ", "ko": "개조" },
    descriptions: { "zh-Hans": "核心玩法围绕精准的跳跃与移动展开。", "zh-Hant": "以精準的跳躍與移動為核心，通常需要高超的平台遊戲技巧。", "en": "Focuses on precise jumps and movement, often requiring advanced platforming skills.", "pl": "Koncentruje się na precyzyjnych skokach i ruchach, często wymagających zaawansowanych umiejętności platformowych.", "ja": "正確なジャンプと移動を重視し、高度なアクション技術が求められることが多い作品です。", "ko": "정확한 점프와 이동에 중점을 두며 고급 플랫폼 게임 기술이 필요한 경우가 많습니다." },
    colors: { light: { "bg": "#dff0e8", "border": "#60c8a0", "text": "#40a080" }, dark: { "bg": "#183028", "border": "#7DD1AD", "text": "#7DD1AD" } },
  },
  "Level Editor": {
    slug: "level_editor",
    labels: { "zh-Hans": "关卡编辑", "zh-Hant": "關卡編輯器", "en": "Level Editor", "pl": "Edytor poziomów", "ja": "レベルエディター", "ko": "레벨 에디터" },
    descriptions: { "zh-Hans": "允许玩家创建自定义关卡。", "zh-Hant": "允許玩家建立自訂關卡。", "en": "Allows the creation of custom levels.", "pl": "Umożliwia tworzenie własnych poziomów.", "ja": "オリジナルのレベルを作成できます。", "ko": "사용자 지정 레벨을 만들 수 있습니다." },
    colors: { light: { "bg": "#dff5f0", "border": "#60b8a8", "text": "#409888" }, dark: { "bg": "#1a3030", "border": "#83CCC2", "text": "#83CCC2" } },
  },
  "Metroidvania": {
    slug: "metroidvania",
    labels: { "zh-Hans": "银河城", "zh-Hant": "類銀河戰士惡魔城遊戲", "en": "Metroidvania", "pl": "Metroidvania", "ja": "メトロイドヴァニア", "ko": "메트로배니아" },
    descriptions: { "zh-Hans": "围绕相互连通的地图、玩家能力提升与探索构建的游戏。", "zh-Hant": "以相互連通的地圖、能力升級與探索為核心。", "en": "Built around an interconnected map, ability upgrades, and exploration.", "pl": "Opiera się na połączonej ze sobą mapie, ulepszaniu umiejętności i eksploracji.", "ja": "つながったマップ、能力の強化、探索を中心とした作品です。", "ko": "서로 연결된 맵과 능력 향상, 탐험을 중심으로 합니다." },
    colors: { light: { "bg": "#efebe9", "border": "#795548", "text": "#4e342e" }, dark: { "bg": "#2a2220", "border": "#795548", "text": "#a1887f" } },
  },
  "Minix": {
    slug: "minix",
    labels: { "zh-Hans": "Minix", "zh-Hant": "Minix", "en": "Minix", "pl": "Minix", "ja": "Minix", "ko": "Minix" },
    descriptions: { "zh-Hans": "遵循 Mario Minix 的玩法：用龟壳击杀从天而降的敌人并累积分数。", "zh-Hant": "遵循 Mario Minix 的玩法：使用龜殼擊敗從天而降的敵人並累積分數。", "en": "Follows the Mario Minix formula of killing enemies that fall from the sky with Koopa shells and racking up points.", "pl": "Wykorzystuje formułę Mario Minix: eliminowanie spadających z nieba przeciwników za pomocą skorup Koopa i zdobywanie punktów.", "ja": "空から落ちる敵をノコノコの甲羅で倒して得点を重ねるMario Minix形式の作品です。", "ko": "하늘에서 떨어지는 적을 엉금엉금의 등껍질로 쓰러뜨리고 점수를 얻는 Mario Minix 방식입니다." },
    colors: { light: { "bg": "#fce7e9", "border": "#d63a4a", "text": "#a10012" }, dark: { "bg": "#2b1013", "border": "#C80018", "text": "#C80018" } },
  },
  "Mod": {
    slug: "mod",
    labels: { "zh-Hans": "改版", "zh-Hant": "改編遊戲", "en": "Mod", "pl": "Mod", "ja": "Mod", "ko": "모드" },
    descriptions: { "zh-Hans": "在原作基础上进行的简单修改，通常仅针对某一个核心方面进行调整。", "zh-Hant": "對既有遊戲進行相對簡單的修改，通常只調整某個核心要素。", "en": "A relatively simple modification of an existing game, usually changing one key aspect.", "pl": "Stosunkowo prosta modyfikacja istniejącej gry, zazwyczaj zmieniająca jeden kluczowy element.", "ja": "既存のゲームを比較的簡単に改造し、通常は主要な要素を一つ変更したものです。", "ko": "기존 게임의 주요 요소 하나를 바꾸는 비교적 간단한 수정판입니다." },
    colors: { light: { "bg": "#e5f2e8", "border": "#78b080", "text": "#4a8858" }, dark: { "bg": "#1e3020", "border": "#98C991", "text": "#98C991" } },
  },
  "Multiplayer": {
    slug: "multiplayer",
    labels: { "zh-Hans": "多人游戏", "zh-Hant": "多人遊戲", "en": "Multiplayer", "pl": "Tryb wieloosobowy", "ja": "マルチプレイ", "ko": "멀티플레이" },
    descriptions: { "zh-Hans": "支持多人游玩，或专为多人模式设计。", "zh-Hant": "支援多人遊玩，或專為多人遊戲而設計。", "en": "Supports multiplayer gameplay or is designed specifically for it.", "pl": "Obsługuje rozgrywkę wieloosobową lub została zaprojektowana specjalnie z myślą o niej.", "ja": "複数人でのプレイに対応するか、それを目的に設計されています。", "ko": "여러 명이 함께 플레이할 수 있거나 이를 위해 설계되었습니다." },
    colors: { light: { "bg": "#fff8e1", "border": "#ffc107", "text": "#f57f17" }, dark: { "bg": "#3a3a1a", "border": "#ffc107", "text": "#ffd54f" } },
  },
  "New Year": {
    slug: "new_year",
    labels: { "zh-Hans": "新年", "zh-Hant": "新年", "en": "New Year", "pl": "Nowy Rok", "ja": "新年", "ko": "새해" },
    descriptions: { "zh-Hans": "为庆祝新年而发布。", "zh-Hant": "為慶祝新年而發布。", "en": "Released to celebrate the New Year.", "pl": "Wydana z okazji Nowego Roku.", "ja": "新年を祝って公開されました。", "ko": "새해를 기념하여 공개되었습니다." },
    colors: { light: { "bg": "#fde4fd", "border": "#e050e8", "text": "#b830c0" }, dark: { "bg": "#301838", "border": "#FF5AFA", "text": "#FF5AFA" } },
  },
  "PK!MF": {
    slug: "pk_mf",
    labels: { "zh-Hans": "PK!MF", "zh-Hant": "PK!MF", "en": "PK!MF", "pl": "PK!MF", "ja": "PK!MF", "ko": "PK!MF" },
    descriptions: { "zh-Hans": "PK!MF 活动系列专属标签。", "zh-Hant": "PK!MF 競賽系列專屬標籤。", "en": "A tag specific to the PK!MF contest series.", "pl": "Tag przeznaczony wyłącznie dla serii konkursów PK!MF.", "ja": "PK!MFコンテストシリーズ専用のタグです。", "ko": "PK!MF 대회 시리즈 전용 태그입니다." },
    colors: { light: { "bg": "#fce4e4", "border": "#d0706e", "text": "#b84a48" }, dark: { "bg": "#3a2020", "border": "#da6260", "text": "#da6260" } },
  },
  "Port": {
    slug: "port",
    labels: { "zh-Hans": "移植", "zh-Hant": "移植", "en": "Port", "pl": "Port gry", "ja": "移植", "ko": "이식" },
    descriptions: { "zh-Hans": "将游戏移植到最初发布平台之外的其他平台。", "zh-Hant": "將遊戲移植至原本未發行該遊戲的其他平台。", "en": "A version of the game adapted for a platform it was not originally released on.", "pl": "Port gry na platformę, na której pierwotnie nie została wydana.", "ja": "元の公開先とは異なるプラットフォーム向けに移植されたバージョンです。", "ko": "원래 출시되지 않았던 다른 플랫폼에 맞게 이식한 버전입니다." },
    colors: { light: { "bg": "#e3f8e1", "border": "#4cd964", "text": "#1f9d3a" }, dark: { "bg": "#123018", "border": "#4CD964", "text": "#4CD964" } },
  },
  "Remake": {
    slug: "remake",
    labels: { "zh-Hans": "重制", "zh-Hant": "重製", "en": "Remake", "pl": "Remake", "ja": "リメイク", "ko": "리메이크" },
    descriptions: { "zh-Hans": "对游戏进行全面重制，通常包含新的体验优化内容与关卡。", "zh-Hant": "對既有遊戲進行大幅重製，通常包含體驗改善及新增關卡。", "en": "A substantially rebuilt version of an existing game, on a different engine, usually containing new QoL improvements and levels.", "pl": "Znacznie przebudowana wersja istniejącej gry, zazwyczaj zawierająca ulepszenia jakości rozgrywki i nowe poziomy.", "ja": "既存のゲームを別のエンジンで大幅に作り直し、通常は新しい改善やレベルを加えたものです。", "ko": "기존 게임을 다른 엔진으로 크게 다시 만든 버전이며 일반적으로 편의성 개선과 새 레벨이 포함됩니다." },
    colors: { light: { "bg": "#dfe8f8", "border": "#6080b8", "text": "#406098" }, dark: { "bg": "#1e2838", "border": "#7E9ED8", "text": "#7E9ED8" } },
  },
  "Roguelike": {
    slug: "roguelike",
    labels: { "zh-Hans": "Roguelike", "zh-Hant": "類 Rogue 遊戲", "en": "Roguelike", "pl": "Roguelike", "ja": "ローグライク", "ko": "로그라이크" },
    descriptions: { "zh-Hans": "每次游玩都会生成不同的关卡布局。", "zh-Hant": "包含程序生成的關卡或布局，每次遊玩時都會有所不同。", "en": "Features procedurally generated levels or layouts that vary between runs.", "pl": "Zawiera proceduralnie generowane poziomy lub układy, które różnią się między kolejnymi rozgrywkami.", "ja": "プレイごとに異なるレベルや配置が自動生成されます。", "ko": "플레이할 때마다 달라지는 절차 생성 레벨이나 배치를 사용합니다." },
    colors: { light: { "bg": "#eef5d9", "border": "#8fc43e", "text": "#6fa02c" }, dark: { "bg": "#202a10", "border": "#A8D84F", "text": "#A8D84F" } },
  },
  "Shmup": {
    slug: "shmup",
    labels: { "zh-Hans": "STG", "zh-Hant": "清版射擊遊戲", "en": "Shmup", "pl": "Shoot 'em up", "ja": "シューティング", "ko": "슈팅" },
    descriptions: { "zh-Hans": "包含类似于“清版射击”或“弹幕射击”的元素，例如空中射击战斗。", "zh-Hant": "包含類似射擊遊戲的元素，例如空中射擊戰鬥。", "en": "Involves elements reminiscent of shoot-'em-ups, such as mid-air shooting fights.", "pl": "Zawiera elementy charakterystyczne dla gier shoot 'em up, takie jak walki powietrzne z użyciem broni.", "ja": "空中での射撃戦など、シューティングゲームに似た要素を含みます。", "ko": "공중 사격 전투 등 슈팅 게임을 연상시키는 요소가 포함됩니다." },
    colors: { light: { "bg": "#e1e8fc", "border": "#6078e0", "text": "#4058c0" }, dark: { "bg": "#1a2238", "border": "#6785F3", "text": "#6785F3" } },
  },
  "Single Level": {
    slug: "single_level",
    labels: { "zh-Hans": "单关", "zh-Hant": "單一關卡", "en": "Single Level", "pl": "Pojedynczy poziom", "ja": "単一レベル", "ko": "단일 레벨" },
    descriptions: { "zh-Hans": "仅包含一个关卡。", "zh-Hant": "僅包含一個關卡。", "en": "Comprised of one single level.", "pl": "Składa się tylko z jednego poziomu.", "ja": "一つのレベルのみで構成されています。", "ko": "하나의 레벨로만 구성됩니다." },
    colors: { light: { "bg": "#f0e8f5", "border": "#a088c0", "text": "#7860a0" }, dark: { "bg": "#281830", "border": "#B088C0", "text": "#B088C0" } },
  },
  "Speedrun": {
    slug: "speedrun",
    labels: { "zh-Hans": "竞速", "zh-Hant": "競速", "en": "Speedrun", "pl": "Speedrun", "ja": "スピードラン", "ko": "스피드런" },
    descriptions: { "zh-Hans": "玩家需要尽可能快地通关关卡。", "zh-Hant": "以盡可能快速地完成遊戲或關卡為目標。", "en": "Focuses on completing the game or its levels as quickly as possible.", "pl": "Celem gracza jest ukończenie gry lub poziomów w jak najkrótszym czasie.", "ja": "ゲームやレベルをできるだけ速くクリアすることを重視します。", "ko": "게임이나 레벨을 최대한 빨리 완료하는 데 중점을 둡니다." },
    colors: { light: { "bg": "#d8faf0", "border": "#40d890", "text": "#20b070" }, dark: { "bg": "#183828", "border": "#3EF5A7", "text": "#3EF5A7" } },
  },
  "Test": {
    slug: "test",
    labels: { "zh-Hans": "测试", "zh-Hant": "測試", "en": "Test", "pl": "Test", "ja": "テスト", "ko": "테스트" },
    descriptions: { "zh-Hans": "作为实验性项目而非经过完整规划的游戏而制作。", "zh-Hant": "作為實驗性專案而製作，而非完整開發的遊戲。", "en": "Created as an experiment rather than as a fully developed game.", "pl": "Stworzona jako eksperyment, a nie jako w pełni opracowana gra.", "ja": "完成したゲームではなく、実験として制作されました。", "ko": "완성된 게임이 아니라 실험을 목적으로 제작되었습니다." },
    colors: { light: { "bg": "#e5e6fa", "border": "#8888d0", "text": "#5858a8" }, dark: { "bg": "#24243a", "border": "#9a9aff", "text": "#b0b0ff" } },
  },
  "Tower Defence": {
    slug: "tower_defence",
    labels: { "zh-Hans": "塔防", "zh-Hant": "塔防遊戲", "en": "Tower Defence", "pl": "Obrona wieży", "ja": "タワーディフェンス", "ko": "타워 디펜스" },
    descriptions: { "zh-Hans": "玩家需要利用现有工具保护基地，抵御一波又一波的敌人。", "zh-Hant": "玩家需要利用現有工具保護基地，抵禦一波又一波的敵人。", "en": "The player needs to protect their base from waves of enemies using the tools available.", "pl": "Gracz musi chronić swoją bazę przed kolejnymi falami przeciwników, korzystając z dostępnych narzędzi.", "ja": "使える道具を用いて、次々に襲う敵から拠点を守ります。", "ko": "사용 가능한 도구를 이용해 밀려오는 적으로부터 기지를 지켜야 합니다." },
    colors: { light: { "bg": "#e8eef0", "border": "#7090a0", "text": "#4a6a7a" }, dark: { "bg": "#1e2a2e", "border": "#7FA8B8", "text": "#7FA8B8" } },
  },
  "Unfinished": {
    slug: "unfinished",
    labels: { "zh-Hans": "未完成", "zh-Hant": "未完成", "en": "Unfinished", "pl": "Nieukończona", "ja": "未完成", "ko": "미완성" },
    descriptions: { "zh-Hans": "开发者已确认项目尚未完成，且很可能不再进行后续更新。", "zh-Hant": "開發者已確認專案未完成，且很可能不會再有後續更新。", "en": "Was confirmed by the developer to be unfinished/abandoned and likely won't receive further updates.", "pl": "Deweloper potwierdził, że projekt jest niedokończony/porzucony i prawdopodobnie nie doczeka się dalszych aktualizacji.", "ja": "開発者が未完成または放棄を明言しており、今後の更新も見込めません。", "ko": "개발자가 미완성 또는 중단된 작품이라고 확인했으며 후속 업데이트 가능성이 낮습니다." },
  },
  "Untagged": {
    slug: "untagged",
    labels: { "zh-Hans": "未标签", "zh-Hant": "未標籤", "en": "Untagged", "pl": "Bez tagów", "ja": "タグなし", "ko": "태그 없음" },
    descriptions: { "zh-Hans": "未分配其他标签。", "zh-Hant": "尚未分配其他標籤。", "en": "Has not been assigned any other tags.", "pl": "Nie przypisano żadnych innych tagów.", "ja": "他のタグが付けられていません。", "ko": "다른 태그가 지정되지 않았습니다." },
    colors: { light: { "bg": "#f0f0f0", "border": "#b8b8b8", "text": "#606060" }, dark: { "bg": "#2a2a2a", "border": "#E5E5E5", "text": "#E5E5E5" } },
  },
  "Story": {
    slug: "story",
    labels: { "zh-Hans": "剧情", "zh-Hant": "劇情", "en": "Story", "pl": "Fabuła", "ja": "ストーリー", "ko": "스토리" },
    descriptions: { "zh-Hans": "包含剧情元素，例如章节、情节和故事线。", "zh-Hant": "包含敘事元素，例如章節、劇情及故事線。", "en": "Contains storytelling elements, such as chapters, plot points and arcs.", "pl": "Zawiera elementy narracji, takie jak rozdziały, punkty zwrotne i wątki fabularne.", "ja": "章やプロット、ストーリー展開など、物語の要素を含みます。", "ko": "챕터, 플롯, 스토리 전개 등 스토리텔링 요소가 포함됩니다." },
    colors: { light: { "bg": "#ece7f8", "border": "#8a6fc8", "text": "#6348a4" }, dark: { "bg": "#251d38", "border": "#a98ee8", "text": "#a98ee8" } },
  },
  "Arcade": {
    slug: "arcade",
    labels: { "zh-Hans": "街机", "zh-Hant": "街機", "en": "Arcade", "pl": "Arcade", "ja": "アーケード", "ko": "아케이드" },
    descriptions: { "zh-Hans": "侧重于短小且可反复游玩的体验，目标是尽可能获取高分。", "zh-Hant": "著重於短暫且可重複遊玩的體驗，通常以取得高分為目標。", "en": "Prioritises short, replayable sessions, often with the goal of achieving a high score.", "pl": "Stawia na krótkie, wielokrotnie powtarzane sesje rozgrywki, zazwyczaj z celem zdobycia jak największej liczby punktów.", "ja": "短時間で繰り返し遊べる体験を重視し、多くの場合は高得点を目指します。", "ko": "짧게 반복 플레이하는 경험을 중시하며 보통 높은 점수를 목표로 합니다." },
    colors: { light: { "bg": "#f7f0e6", "border": "#c9a87e", "text": "#86643f" }, dark: { "bg": "#352b21", "border": "#E3C9A9", "text": "#E3C9A9" } },
  },
  "Subscriber Special": {
    slug: "subscriber_special",
    labels: { "zh-Hans": "订阅纪念", "zh-Hant": "訂閱紀念", "en": "Subscriber Special", "pl": "Specjalne dla subskrybentów", "ja": "登録者記念", "ko": "구독자 기념" },
    descriptions: { "zh-Hans": "为庆祝创作者达到特定订阅人数而发布。", "zh-Hant": "為慶祝創作者達到特定訂閱人數而發布。", "en": "Released as a celebration of the creator reaching a certain subscriber count.", "pl": "Wydana dla uczczenia osiągnięcia przez twórcę określonej liczby subskrybentów.", "ja": "作者の登録者数が一定数に達したことを祝って公開されました。", "ko": "제작자의 구독자가 일정 수에 도달한 것을 기념하여 공개되었습니다." },
    colors: { light: { "bg": "#ffe3e9", "border": "#ff1a47", "text": "#c4123a" }, dark: { "bg": "#3a121c", "border": "#FF1A47", "text": "#FF1A47" } },
  },
  "Endless": {
    slug: "endless",
    labels: { "zh-Hans": "无尽", "zh-Hant": "無盡", "en": "Endless", "pl": "Gra bez końca", "ja": "エンドレス", "ko": "무한" },
    descriptions: { "zh-Hans": "游戏无限持续。目标是尽可能生存或推进到更远的地方。", "zh-Hant": "遊戲會無限持續。目標是在角色死亡前盡可能生存或推進到更遠的地方。", "en": "Continues indefinitely. The goal is to survive or progress as far as possible.", "pl": "Rozgrywka trwa bez końca. Celem jest przetrwanie lub dotarcie jak najdalej przed śmiercią postaci.", "ja": "ゲームが無限に続き、できるだけ長く生き残るか先へ進むことが目標です。", "ko": "게임이 끝없이 계속되며 가능한 오래 생존하거나 멀리 나아가는 것이 목표입니다." },
    colors: { light: { "bg": "#eef5e0", "border": "#90b060", "text": "#6a8840" }, dark: { "bg": "#1e3020", "border": "#A0C072", "text": "#A0C072" } },
  },
  "Fighting": {
    slug: "fighting",
    labels: { "zh-Hans": "格斗", "zh-Hant": "格鬥", "en": "Fighting", "pl": "Bijatyka", "ja": "格闘", "ko": "격투" },
    descriptions: { "zh-Hans": "包含格斗元素。", "zh-Hant": "包含格鬥玩法，通常涉及對手之間的直接戰鬥。", "en": "Features fighting gameplay, typically involving direct combat between opponents.", "pl": "Zawiera elementy bijatyki, zazwyczaj polegające na bezpośredniej walce między przeciwnikami.", "ja": "通常は対戦相手と直接戦う、格闘ゲームの要素を含みます。", "ko": "보통 상대와 직접 싸우는 격투 방식이 포함됩니다." },
    colors: { light: { "bg": "#fbe6df", "border": "#d26848", "text": "#a84626" }, dark: { "bg": "#38201b", "border": "#E07A57", "text": "#E07A57" } },
  },
  "Find and Click": {
    slug: "find_and_click",
    labels: { "zh-Hans": "益智", "zh-Hant": "益智遊戲", "en": "Find and Click", "pl": "Znajdź i kliknij", "ja": "探してクリック", "ko": "찾아서 클릭" },
    descriptions: { "zh-Hans": "玩家需要点击所有指定目标（有时目标是隐藏的）来推进游戏。", "zh-Hant": "玩家需要點擊所有指定目標（有時是隱藏的）才能推進遊戲。", "en": "The player must click on all specified objects, sometimes hidden, to progress.", "pl": "Gracz musi kliknąć wszystkie wskazane obiekty (czasami ukryte), aby kontynuować grę.", "ja": "指定された対象をすべてクリックして先へ進みます。隠れている対象もあります。", "ko": "지정된 대상을 모두 클릭해야 진행할 수 있으며 대상이 숨겨져 있을 수도 있습니다." },
    colors: { light: { "bg": "#fde4fd", "border": "#e050e8", "text": "#b830c0" }, dark: { "bg": "#301838", "border": "#FF5AFA", "text": "#FF5AFA" } },
  },
  "Find the Differences": {
    slug: "find_the_differences",
    labels: { "zh-Hans": "找不同", "zh-Hant": "找不同", "en": "Find the Differences", "pl": "Znajdź różnice", "ja": "間違い探し", "ko": "틀린 그림 찾기" },
    descriptions: { "zh-Hans": "玩家需要找出两张相似图片之间的所有差异才能推进游戏。", "zh-Hant": "玩家需要找出兩張相似圖片之間的所有差異才能推進遊戲。", "en": "The player must find all the differences between two similar pictures to progress.", "pl": "Gracz musi znaleźć wszystkie różnice między dwoma podobnymi obrazkami, aby kontynuować grę.", "ja": "似た2枚の画像の違いをすべて見つけて先へ進みます。", "ko": "비슷한 두 그림 사이의 차이를 모두 찾아야 진행할 수 있습니다." },
    colors: { light: { "bg": "#fff0d6", "border": "#e09a30", "text": "#b07018" }, dark: { "bg": "#3a2a12", "border": "#eaa845", "text": "#eaa845" } },
  },
  "Other": {
    slug: "other",
    labels: { "zh-Hans": "其他", "zh-Hant": "其他", "en": "Other", "pl": "Inne", "ja": "その他", "ko": "기타" },
    descriptions: { "zh-Hans": "不属于任何特定类别。", "zh-Hant": "不符合任何特定類別。", "en": "Does not fit a specific category.", "pl": "Nie pasuje do żadnej konkretnej kategorii.", "ja": "特定のカテゴリに当てはまりません。", "ko": "특정 분류에 속하지 않습니다." },
    colors: { light: { "bg": "#e2e5ef", "border": "#8088a8", "text": "#505878" }, dark: { "bg": "#1e2430", "border": "#6C779B", "text": "#6C779B" } },
  },
  "Platformer": {
    slug: "platformer",
    labels: { "zh-Hans": "平台跳跃", "zh-Hant": "平台跳躍", "en": "Platformer", "pl": "Platformówka", "ja": "プラットフォームゲーム", "ko": "플랫폼 게임" },
    descriptions: { "zh-Hans": "以侧向卷轴移动、平台跳跃玩法为核心。", "zh-Hant": "以平台跳躍玩法為核心，通常包含側向捲動、移動與跳躍。", "en": "Features platforming gameplay, typically involving side-scrolling movement and jumping.", "pl": "Opiera się na rozgrywce platformowej, zazwyczaj obejmującej ruch w poziomie, skakanie i przewijanie ekranu.", "ja": "横スクロールでの移動やジャンプを中心としたアクションです。", "ko": "주로 횡스크롤 이동과 점프를 중심으로 하는 플랫폼 게임입니다." },
    colors: { light: { "bg": "#dfe8f8", "border": "#6080b8", "text": "#406098" }, dark: { "bg": "#1e2838", "border": "#7E9ED8", "text": "#7E9ED8" } },
  },
  "Puzzle": {
    slug: "puzzle",
    labels: { "zh-Hans": "解谜", "zh-Hant": "解謎", "en": "Puzzle", "pl": "Gra logiczna", "ja": "パズル", "ko": "퍼즐" },
    descriptions: { "zh-Hans": "包含解谜元素，例如通过将物体移动到正确的位置或按特定顺序操作来推进游戏。", "zh-Hant": "包含需要解決的謎題，例如將物體移至正確位置或按照特定順序操作才能推進遊戲。", "en": "Features puzzles that must be solved to progress, such as moving objects into the correct positions or following a specific sequence.", "pl": "Zawiera zagadki wymagające rozwiązania, np. przesuwania obiektów na właściwe miejsca lub wykonywania czynności w określonej kolejności.", "ja": "物を正しい位置へ動かす、決まった順番で操作するなど、謎を解いて進みます。", "ko": "물체를 알맞은 위치로 옮기거나 정해진 순서로 조작하는 등 퍼즐을 풀어 진행합니다." },
    colors: { light: { "bg": "#f0e8f5", "border": "#a088c0", "text": "#7860a0" }, dark: { "bg": "#281830", "border": "#B088C0", "text": "#B088C0" } },
  },
  "Vertical-scroll": {
    slug: "vertical_scroll",
    labels: { "zh-Hans": "纵向滚屏", "zh-Hant": "縱向捲軸", "en": "Vertical-scroll", "pl": "Przewijanie pionowe", "ja": "縦スクロール", "ko": "세로 스크롤" },
    descriptions: { "zh-Hans": "游戏画面与玩法主要沿垂直方向滚动或展开。", "zh-Hant": "遊戲畫面與玩法主要沿垂直方向捲動或展開，而非水平方向。", "en": "The scrolling and gameplay are primarily vertical rather than horizontal.", "pl": "Przewijanie ekranu i rozgrywka odbywają się głównie w pionie, a nie w poziomie.", "ja": "横方向ではなく、主に縦方向にスクロールして進みます。", "ko": "화면과 플레이가 가로가 아닌 주로 세로 방향으로 진행됩니다." },
    colors: { light: { "bg": "#ede3f7", "border": "#9078d0", "text": "#6858b0" }, dark: { "bg": "#2a1a38", "border": "#9F8CE3", "text": "#9F8CE3" } },
  },
  "Minigame": {
    slug: "minigame",
    labels: { "zh-Hans": "小游戏", "zh-Hant": "小遊戲", "en": "Minigame", "pl": "Minigra", "ja": "ミニゲーム", "ko": "미니게임" },
    colors: { light: { "bg": "#dff5f5", "border": "#40b0b0", "text": "#289090" }, dark: { "bg": "#183030", "border": "#57C2C3", "text": "#57C2C3" } },
  },
  "Overworld": {
    slug: "overworld",
    labels: { "zh-Hans": "地上", "zh-Hant": "地上", "en": "Overworld", "pl": "Świat powierzchni", "ja": "地上", "ko": "지상" },
    colors: { light: { "bg": "#e6f4e6", "border": "#68a868", "text": "#3f8040" } },
  },
  "Underground": {
    slug: "underground",
    labels: { "zh-Hans": "地下", "zh-Hant": "地下", "en": "Underground", "pl": "Podziemia", "ja": "地下", "ko": "지하" },
    colors: { light: { "bg": "#ebe6f0", "border": "#8a76a8", "text": "#5e4c7c" } },
  },
  "Starland": {
    slug: "starland",
    labels: { "zh-Hans": "星空", "zh-Hant": "星空", "en": "Starland", "pl": "Kraina gwiazd", "ja": "星の国", "ko": "별의 세계" },
    colors: { light: { "bg": "#f0eafc", "border": "#9a7ad0", "text": "#6c4ca8" } },
  },
  "Skyland": {
    slug: "skyland",
    labels: { "zh-Hans": "天空", "zh-Hant": "天空", "en": "Skyland", "pl": "Kraina nieba", "ja": "天空", "ko": "하늘" },
    colors: { light: { "bg": "#e4f0fc", "border": "#68a0d0", "text": "#3c74a8" } },
  },
  "Online": {
    slug: "online",
    labels: { "zh-Hans": "在线", "zh-Hant": "線上", "en": "Online", "pl": "Online", "ja": "オンライン", "ko": "온라인" },
    descriptions: { "zh-Hans": "具备线上功能，或围绕线上功能展开，例如排行榜、关卡托管或多人游戏。", "zh-Hant": "具備線上功能，或以線上功能為核心，例如排行榜、關卡託管或多人遊玩。", "en": "Has online functionality, or revolves around it, such as leaderboards, level hosting or multiplayer.", "pl": "Posiada funkcje online lub jest na nich oparta, takie jak rankingi, hostowanie poziomów czy gra wieloosobowa.", "ja": "ランキング、レベルのホスティング、マルチプレイなど、オンライン機能を備えているか、それらを中心としています。", "ko": "순위표, 레벨 호스팅, 멀티플레이 등 온라인 기능이 있거나 이를 중심으로 합니다." },
    colors: { light: { "bg": "#e0f4fc", "border": "#30a8e0", "text": "#1078b8" }, dark: { "bg": "#12283a", "border": "#4FC3F7", "text": "#4FC3F7" } },
  },
  "Casual": {
    slug: "casual",
    labels: { "zh-Hans": "休闲", "zh-Hant": "休閒", "en": "Casual", "pl": "Casual", "ja": "カジュアル", "ko": "캐주얼" },
    descriptions: { "zh-Hans": "注重短小且易于通关的游戏体验，通常依靠大量的续关、生命或强化道具，或简单短小的关卡设计来实现。", "zh-Hant": "著重於短小且易於通關的遊戲體驗，通常是透過大量的接關次數、生命數或強化道具，亦或是簡短的關卡設計來實現。", "en": "Prioritises short and easy-to-complete sessions, often accomplished by an abundance of continues/lives/powerups or simple and short level design.", "pl": "Stawia na krótkie i łatwe do ukończenia sesje, często dzięki dużej liczbie kontynuacji, żyć i power-upów lub prostej i krótkiej konstrukcji poziomów.", "ja": "短くて簡単にクリアできる体験を重視し、豊富なコンティニューや残機、パワーアップ、またはシンプルで短いレベル設計で実現しています。", "ko": "짧고 쉽게 완료할 수 있는 플레이를 중시하며, 풍부한 이어하기, 목숨, 파워업이나 단순하고 짧은 레벨 설계로 구현됩니다." },
    colors: { light: { "bg": "#fff3d8", "border": "#f0b03c", "text": "#c48410" }, dark: { "bg": "#382d14", "border": "#F5C24F", "text": "#F5C24F" } },
  },
  "Castle": {
    slug: "castle",
    labels: { "zh-Hans": "城堡", "zh-Hant": "城堡", "en": "Castle", "pl": "Zamek", "ja": "城", "ko": "성" },
    colors: { light: { "bg": "#f0ece6", "border": "#9a8a72", "text": "#6e5e48" } },
  },
  "Underwater": {
    slug: "underwater",
    labels: { "zh-Hans": "水下", "zh-Hant": "水下", "en": "Underwater", "pl": "Pod wodą", "ja": "水中", "ko": "수중" },
    colors: { light: { "bg": "#e0f0f8", "border": "#4898c0", "text": "#286c92" } },
  },
  "Nightland": {
    slug: "nightland",
    labels: { "zh-Hans": "夜晚", "zh-Hant": "夜晚", "en": "Nightland", "pl": "Nocny świat", "ja": "夜", "ko": "밤" },
    colors: { light: { "bg": "#e8e8f4", "border": "#7a7aa8", "text": "#50507c" } },
  },
  "Desert": {
    slug: "desert",
    labels: { "zh-Hans": "沙漠", "zh-Hant": "沙漠", "en": "Desert", "pl": "Pustynia", "ja": "砂漠", "ko": "사막" },
    colors: { light: { "bg": "#faf0dc", "border": "#d0a860", "text": "#a47c34" } },
  },
  "Beach": {
    slug: "beach",
    labels: { "zh-Hans": "海滩", "zh-Hant": "海灘", "en": "Beach", "pl": "Plaża", "ja": "ビーチ", "ko": "해변" },
    colors: { light: { "bg": "#e4f6f8", "border": "#60b8c4", "text": "#38909c" } },
  },
  "Forest": {
    slug: "forest",
    labels: { "zh-Hans": "森林", "zh-Hant": "森林", "en": "Forest", "pl": "Las", "ja": "森", "ko": "숲" },
    colors: { light: { "bg": "#e4f2e4", "border": "#5ea05e", "text": "#3a7a3a" } },
  },
  "Iceland": {
    slug: "iceland",
    labels: { "zh-Hans": "冰雪", "zh-Hant": "冰雪", "en": "Iceland", "pl": "Kraina lodu", "ja": "氷", "ko": "얼음" },
    colors: { light: { "bg": "#e8f4fa", "border": "#78b4d8", "text": "#4a88ac" } },
  },
  "Volcano": {
    slug: "volcano",
    labels: { "zh-Hans": "火山", "zh-Hant": "火山", "en": "Volcano", "pl": "Wulkan", "ja": "火山", "ko": "화산" },
    colors: { light: { "bg": "#fce4dc", "border": "#d06840", "text": "#a44420" } },
  },
  "Lava": {
    slug: "lava",
    labels: { "zh-Hans": "岩浆", "zh-Hant": "岩漿", "en": "Lava", "pl": "Lawa", "ja": "溶岩", "ko": "용암" },
    colors: { light: { "bg": "#fce0d4", "border": "#d85c30", "text": "#a83810" } },
  },
  "Tank": {
    slug: "tank",
    labels: { "zh-Hans": "坦克", "zh-Hant": "坦克", "en": "Tank", "pl": "Czołg", "ja": "戦車", "ko": "탱크" },
    colors: { light: { "bg": "#eceee2", "border": "#8a8a60", "text": "#60603c" } },
  },
  "Tower": {
    slug: "tower",
    labels: { "zh-Hans": "塔", "zh-Hant": "塔", "en": "Tower", "pl": "Wieża", "ja": "塔", "ko": "탑" },
    colors: { light: { "bg": "#eaecec", "border": "#808890", "text": "#586068" } },
  },
  "Dark": {
    slug: "dark",
    labels: { "zh-Hans": "暗黑", "zh-Hant": "暗黑", "en": "Dark", "pl": "Mroczny", "ja": "暗闇", "ko": "어둠" },
    colors: { light: { "bg": "#e6e6ea", "border": "#6e6e78", "text": "#48485a" } },
  },
  "Maze": {
    slug: "maze",
    labels: { "zh-Hans": "迷宫", "zh-Hant": "迷宮", "en": "Maze", "pl": "Labirynt", "ja": "迷路", "ko": "미로" },
    colors: { light: { "bg": "#eef0dc", "border": "#a0a858", "text": "#767e38" } },
  },
  "Original": {
    slug: "original",
    labels: { "zh-Hans": "原创", "zh-Hant": "原創", "en": "Original", "pl": "Oryginał", "ja": "オリジナル", "ko": "오리지널" },
    colors: { light: { "bg": "#eef4e6", "border": "#8cb46a", "text": "#5e8a3c" } },
  },
  "Fastrun": {
    slug: "fastrun",
    labels: { "zh-Hans": "快跑", "zh-Hant": "快跑", "en": "Fastrun", "pl": "Szybki bieg", "ja": "高速走行", "ko": "빠른 달리기" },
    colors: { light: { "bg": "#fcf0dc", "border": "#d0a050", "text": "#a47a28" } },
  },
  "Autoscroll": {
    slug: "autoscroll",
    labels: { "zh-Hans": "自动卷轴", "zh-Hant": "自動捲動", "en": "Autoscroll", "pl": "Automatyczne przewijanie", "ja": "自動スクロール", "ko": "자동 스크롤" },
    colors: { light: { "bg": "#e6f0ec", "border": "#6aa894", "text": "#408070" } },
  },
  "Easycore": {
    slug: "easycore",
    labels: { "zh-Hans": "简单", "zh-Hant": "簡單", "en": "Easycore", "pl": "Łatwy", "ja": "低難度", "ko": "쉬운 난도" },
    colors: { light: { "bg": "#e3f4e3", "border": "#70b870", "text": "#4c9450" } },
  },
  "Normalcore": {
    slug: "normalcore",
    labels: { "zh-Hans": "普通", "zh-Hant": "普通", "en": "Normalcore", "pl": "Normalny", "ja": "標準難度", "ko": "보통 난도" },
    colors: { light: { "bg": "#e6eefc", "border": "#6a94d4", "text": "#3f68ac" } },
  },
  "Frustration": {
    slug: "frustration",
    labels: { "zh-Hans": "折磨", "zh-Hant": "折磨", "en": "Frustration", "pl": "Frustrujący", "ja": "激ムズ", "ko": "극악 난도" },
    colors: { light: { "bg": "#fbe0e0", "border": "#d05050", "text": "#a82828" } },
  },
  "bundled_mw": {
    slug: "bundled_mw",
    labels: { "zh-Hans": "自带 MW", "zh-Hant": "內含 MW", "en": "Bundled MW", "pl": "Dołączony MW", "ja": "Mario Worker同梱", "ko": "Mario Worker 포함" },
  },
  "custom_bgm": {
    slug: "custom_bgm",
    labels: { "zh-Hans": "需替换 BGM", "zh-Hant": "需要更換 BGM", "en": "Custom music", "pl": "Własne muzyka", "ja": "カスタム音楽", "ko": "사용자 지정 음악" },
  },
};

export const FALLBACK_TAG_COLOR = { bg: "#ececec", border: "#b5b5b5", text: "#888888" };

export const FALLBACK_TAG_COLOR_DARK = { bg: "#2a2a2a", border: "#666666", text: "#aaaaaa" };

export const TONE_TAG_COLOR_MAP = {
  mw: {
    light: { bg: "#fdf1e0", border: "#f0a44a", text: "#b45309" },
    dark: { bg: "#38291a", border: "#c9863f", text: "#e6a95f" },
  },
  bgm: {
    light: { bg: "#fdeef4", border: "#f0a0c0", text: "#a50036" },
    dark: { bg: "#381c28", border: "#c9749a", text: "#e895b8" },
  },
};

export const MWCUP_TAG_COLORS = [
  {
    light: { bg: "#e1e8fc", border: "#6078e0", text: "#4058c0" },
    dark: { bg: "#182838", border: "#6595F3", text: "#6595F3" },
  },
  {
    light: { bg: "#ede3f7", border: "#9078d0", text: "#6858b0" },
    dark: { bg: "#2a1a38", border: "#A981DE", text: "#A981DE" },
  },
  {
    light: { bg: "#d8faf0", border: "#40d890", text: "#20b070" },
    dark: { bg: "#183028", border: "#7DD1AD", text: "#7DD1AD" },
  },
  {
    light: { bg: "#fff8e1", border: "#ffc107", text: "#f57f17" },
    dark: { bg: "#382e18", border: "#ECB147", text: "#ECB147" },
  },
];

export const MWCUP_PLAYER_COLOR = {
  light: { bg: "#eaf4ff", border: "#b8dcff", text: "#006bc4" },
  dark: { bg: "#10283d", border: "#1f4467", text: "#4da3ff" },
};

export const TAG_GUIDE_ORDER = Object.freeze([
  "AI Generated",
  "April Fools",
  "Birthday",
  "Cancelled",
  "Christmas",
  "Collab",
  "Contest",
  "Creepypasta",
  "Demo",
  "Festive",
  "Gun",
  "Halloween",
  "Hardcore",
  "Horror",
  "Inactive",
  "Joke",
  "Kaizo",
  "Level Editor",
  "Metroidvania",
  "Minix",
  "Mod",
  "Multiplayer",
  "New Year",
  "PK!MF",
  "Port",
  "Remake",
  "Roguelike",
  "Shmup",
  "Single Level",
  "Speedrun",
  "Test",
  "Tower Defence",
  "Unfinished",
  "Untagged",
  "Story",
  "Arcade",
  "Subscriber Special",
  "Endless",
  "Fighting",
  "Find and Click",
  "Find the Differences",
  "Other",
  "Platformer",
  "Puzzle",
  "Vertical-scroll",
  "Online",
  "Casual",
]);
