const TAG_ZH_MAP = {
  "AI Generated": "AI 辅助创作",
  "April Fools": "愚人节",
  "Birthday": "生日",
  "Christmas": "圣诞节",
  "Contest": "竞赛",
  "Creepypasta": "都市传说",
  "Halloween": "万圣节",
  "Mod": "改版",
  "Multiplayer": "多人游戏",
  "New Year": "新年",
  "PK!MF": "PK!MF",
  "Remake": "重制",
  "Speedrun": "竞速",
  "Single Level": "单关",
  "Collab": "合作",
  "Demo": "试玩版",
  "Test": "测试",
  "Minigame": "小游戏",
  "Joke": "玩笑",
  "Gun": "武器",
  "Hardcore": "硬核",
  "Metroidvania": "银河城",
  "Horror": "恐怖",
  "Festive": "节日",
  "Other": "其他",
  "Untagged": "未标签",
  "Cancelled": "已取消",
  "Unfinished": "未完成",
  "Inactive": "不活跃",
  "Shmup": "STG",
  "Story": "剧情",
  "Arcade": "街机",
  "Subscriber Special": "订阅纪念",
  // Softendo genres
  "Endless": "无尽",
  "Fighting": "格斗",
  "Find and Click": "益智",
  "Find the Differences": "找不同",
  "Minix": "Minix",
  "Platformer": "平台跳跃",
  "Port": "移植",
  "Puzzle": "解谜",
  "Level Editor": "关卡编辑",
  "Vertical-scroll": "纵向滚屏",
  "Tower Defence": "塔防",
  // MWDB（MWR）主题 / 难度 / 风格标签
  "Overworld": "地面",
  "Underground": "地下",
  "Starland": "星之岛",
  "Skyland": "天空",
  "Castle": "城堡",
  "Underwater": "水下",
  "Nightland": "夜之岛",
  "Desert": "沙漠",
  "Beach": "海滩",
  "Forest": "森林",
  "Iceland": "冰雪",
  "Volcano": "火山",
  "Lava": "岩浆",
  "Tank": "坦克",
  "Tower": "塔",
  "Dark": "暗黑",
  "Maze": "迷宫",
  "Original": "原创",
  "Fastrun": "快跑",
  "Autoscroll": "自动卷屏",
  "Easycore": "简单",
  "Normalcore": "普通",
  "Frustration": "折磨",
};

// 固定标签颜色映射：text 为用户指定深色模式文字颜色
// 浅色模式：text 加深确保白色背景可读，border 为中间色，bg 为浅色
const TAG_COLOR_MAP = {
  "AI Generated": { bg: "#eceff1", border: "#90a4ae", text: "#546e7a" },
  "April Fools":  { bg: "#e0f7fa", border: "#00bcd4", text: "#0097a7" },
  "Birthday":     { bg: "#dff8ff", border: "#27d1fe", text: "#0e86b3" },
  "Christmas":    { bg: "#fde3e4", border: "#e06068", text: "#c0303a" },
  "Collab":       { bg: "#ede3f7", border: "#a070d0", text: "#7848a8" },
  "Contest":      { bg: "#fbf0da", border: "#d8a040", text: "#b07820" },
  "Creepypasta":  { bg: "#e8e0f0", border: "#9080a8", text: "#685880" },
  "Demo":         { bg: "#e0ede8", border: "#88b0a0", text: "#689080" },
  "Test":         { bg: "#e5e6fa", border: "#8888d0", text: "#5858a8" },
  "Festive":      { bg: "#d8e5fc", border: "#4880d0", text: "#3058a0" },
  "Gun":          { bg: "#e4e4f0", border: "#a0a0b8", text: "#7878a0" },
  "Halloween":    { bg: "#ffe7d9", border: "#e89050", text: "#c06830" },
  "Hardcore":     { bg: "#fde1ee", border: "#e04090", text: "#c02070" },
  "Easycore":     { bg: "#e3f4e3", border: "#70b870", text: "#4c9450" },
  "Normalcore":   { bg: "#e6eefc", border: "#6a94d4", text: "#3f68ac" },
  "Frustration":  { bg: "#fbe0e0", border: "#d05050", text: "#a82828" },
  "Overworld":    { bg: "#e6f4e6", border: "#68a868", text: "#3f8040" },
  "Underground":  { bg: "#ebe6f0", border: "#8a76a8", text: "#5e4c7c" },
  "Starland":     { bg: "#f0eafc", border: "#9a7ad0", text: "#6c4ca8" },
  "Skyland":      { bg: "#e4f0fc", border: "#68a0d0", text: "#3c74a8" },
  "Castle":       { bg: "#f0ece6", border: "#9a8a72", text: "#6e5e48" },
  "Underwater":   { bg: "#e0f0f8", border: "#4898c0", text: "#286c92" },
  "Nightland":    { bg: "#e8e8f4", border: "#7a7aa8", text: "#50507c" },
  "Desert":       { bg: "#faf0dc", border: "#d0a860", text: "#a47c34" },
  "Beach":        { bg: "#e4f6f8", border: "#60b8c4", text: "#38909c" },
  "Forest":       { bg: "#e4f2e4", border: "#5ea05e", text: "#3a7a3a" },
  "Iceland":      { bg: "#e8f4fa", border: "#78b4d8", text: "#4a88ac" },
  "Volcano":      { bg: "#fce4dc", border: "#d06840", text: "#a44420" },
  "Lava":         { bg: "#fce0d4", border: "#d85c30", text: "#a83810" },
  "Tank":         { bg: "#eceee2", border: "#8a8a60", text: "#60603c" },
  "Tower":        { bg: "#eaecec", border: "#808890", text: "#586068" },
  "Dark":         { bg: "#e6e6ea", border: "#6e6e78", text: "#48485a" },
  "Maze":         { bg: "#eef0dc", border: "#a0a858", text: "#767e38" },
  "Original":     { bg: "#eef4e6", border: "#8cb46a", text: "#5e8a3c" },
  "Fastrun":      { bg: "#fcf0dc", border: "#d0a050", text: "#a47a28" },
  "Autoscroll":   { bg: "#e6f0ec", border: "#6aa894", text: "#408070" },
  "Horror":       { bg: "#fdd5d7", border: "#e84850", text: "#c02028" },
  "Joke":         { bg: "#f5e0eb", border: "#c06098", text: "#a04078" },
  "Kaizo":        { bg: "#dff0e8", border: "#60c8a0", text: "#40a080" },
  "Metroidvania": { bg: "#efebe9", border: "#795548", text: "#4e342e" },
  "Minigame":     { bg: "#dff5f5", border: "#40b0b0", text: "#289090" },
  "Mod":          { bg: "#e5f2e8", border: "#78b080", text: "#4a8858" },
  "Multiplayer":  { bg: "#fff8e1", border: "#ffc107", text: "#f57f17" },
  "New Year":     { bg: "#fde4fd", border: "#e050e8", text: "#b830c0" },
  "Other":        { bg: "#e2e5ef", border: "#8088a8", text: "#505878" },
  "PK!MF":        { bg: "#fce4e4", border: "#d0706e", text: "#b84a48" },
  "Remake":       { bg: "#dfe8f8", border: "#6080b8", text: "#406098" },
  "Roguelike":    { bg: "#eef5d9", border: "#8fc43e", text: "#6fa02c" },
  "Shmup":        { bg: "#e1e8fc", border: "#6078e0", text: "#4058c0" },
  "Speedrun":     { bg: "#d8faf0", border: "#40d890", text: "#20b070" },
  "Single Level": { bg: "#f0e8f5", border: "#a088c0", text: "#7860a0" },
  "Untagged":     { bg: "#f0f0f0", border: "#b8b8b8", text: "#606060" },
  "Cancelled":    { bg: "#e8e8e8", border: "#909090", text: "#606060" },
  "Inactive":     { bg: "#ececec", border: "#a8a8a8", text: "#6a6a6a" },
  "Story":        { bg: "#ece7f8", border: "#8a6fc8", text: "#6348a4" },
  "Arcade":       { bg: "#f7f0e6", border: "#c9a87e", text: "#86643f" },
  "Subscriber Special": { bg: "#ffe3e9", border: "#ff1a47", text: "#c4123a" },
  // Softendo genres
  "Endless":          { bg: "#eef5e0", border: "#90b060", text: "#6a8840" },
  "Fighting":         { bg: "#fbe6df", border: "#d26848", text: "#a84626" },
  "Find and Click":   { bg: "#fde4fd", border: "#e050e8", text: "#b830c0" },
  "Find the Differences": { bg: "#fff0d6", border: "#e09a30", text: "#b07018" },
  "Minix":            { bg: "#fce7e9", border: "#d63a4a", text: "#a10012" },
  "Platformer":       { bg: "#dfe8f8", border: "#6080b8", text: "#406098" },
  "Port":             { bg: "#e3f8e1", border: "#4cd964", text: "#1f9d3a" },
  "Puzzle":           { bg: "#f0e8f5", border: "#a088c0", text: "#7860a0" },
  "Level Editor":     { bg: "#dff5f0", border: "#60b8a8", text: "#409888" },
  "Vertical-scroll":  { bg: "#ede3f7", border: "#9078d0", text: "#6858b0" },
  "Tower Defence":    { bg: "#e8eef0", border: "#7090a0", text: "#4a6a7a" },
};

// 深色模式：text/border 用指定颜色，bg 为深色柔和背景
const TAG_COLOR_MAP_DARK = {
  "AI Generated": { bg: "#263238", border: "#90a4ae", text: "#b0bec5" },
  "April Fools":  { bg: "#1a3a3a", border: "#00bcd4", text: "#4dd0e1" },
  "Birthday":     { bg: "#122c36", border: "#27D1FE", text: "#27D1FE" },
  "Christmas":    { bg: "#3a1818", border: "#FF4B52", text: "#FF4B52" },
  "Collab":       { bg: "#2a1a38", border: "#A981DE", text: "#A981DE" },
  "Contest":      { bg: "#382e18", border: "#ECB147", text: "#ECB147" },
  "Creepypasta":  { bg: "#282030", border: "#816EA4", text: "#816EA4" },
  "Demo":         { bg: "#1e2a28", border: "#93B2A8", text: "#93B2A8" },
  "Test":         { bg: "#24243a", border: "#9a9aff", text: "#b0b0ff" },
  "Festive":      { bg: "#182838", border: "#6595F3", text: "#6595F3" },
  "Gun":          { bg: "#282830", border: "#9A98B6", text: "#9A98B6" },
  "Halloween":    { bg: "#382818", border: "#FF8E57", text: "#FF8E57" },
  "Hardcore":     { bg: "#381828", border: "#FF2285", text: "#FF2285" },
  "Horror":       { bg: "#4a1b0e", border: "#FF151F", text: "#FF151F" },
  "Joke":         { bg: "#301828", border: "#C3578C", text: "#C3578C" },
  "Kaizo":        { bg: "#183028", border: "#7DD1AD", text: "#7DD1AD" },
  "Metroidvania": { bg: "#2a2220", border: "#795548", text: "#a1887f" },
  "Minigame":     { bg: "#183030", border: "#57C2C3", text: "#57C2C3" },
  "Mod":          { bg: "#1e3020", border: "#98C991", text: "#98C991" },
  "Multiplayer":  { bg: "#3a3a1a", border: "#ffc107", text: "#ffd54f" },
  "New Year":     { bg: "#301838", border: "#FF5AFA", text: "#FF5AFA" },
  "Other":        { bg: "#1e2430", border: "#6C779B", text: "#6C779B" },
  "PK!MF":        { bg: "#3a2020", border: "#da6260", text: "#da6260" },
  "Remake":       { bg: "#1e2838", border: "#7E9ED8", text: "#7E9ED8" },
  "Roguelike":    { bg: "#202a10", border: "#A8D84F", text: "#A8D84F" },
  "Shmup":        { bg: "#1a2238", border: "#6785F3", text: "#6785F3" },
  "Speedrun":     { bg: "#183828", border: "#3EF5A7", text: "#3EF5A7" },
  "Single Level": { bg: "#281830", border: "#B088C0", text: "#B088C0" },
  "Untagged":     { bg: "#2a2a2a", border: "#E5E5E5", text: "#E5E5E5" },
  "Cancelled":    { bg: "#282828", border: "#A7A7A7", text: "#A7A7A7" },
  "Inactive":     { bg: "#2a2a2a", border: "#8f8f8f", text: "#9a9a9a" },
  "Story":        { bg: "#251d38", border: "#a98ee8", text: "#a98ee8" },
  "Arcade":       { bg: "#352b21", border: "#E3C9A9", text: "#E3C9A9" },
  "Subscriber Special": { bg: "#3a121c", border: "#FF1A47", text: "#FF1A47" },
  // Softendo genres
  "Endless":          { bg: "#1e3020", border: "#A0C072", text: "#A0C072" },
  "Fighting":         { bg: "#38201b", border: "#E07A57", text: "#E07A57" },
  "Find and Click":   { bg: "#301838", border: "#FF5AFA", text: "#FF5AFA" },
  "Find the Differences": { bg: "#3a2a12", border: "#eaa845", text: "#eaa845" },
  "Minix":            { bg: "#2b1013", border: "#C80018", text: "#C80018" },
  "Platformer":       { bg: "#1e2838", border: "#7E9ED8", text: "#7E9ED8" },
  "Port":             { bg: "#123018", border: "#4CD964", text: "#4CD964" },
  "Puzzle":           { bg: "#281830", border: "#B088C0", text: "#B088C0" },
  "Level Editor":     { bg: "#1a3030", border: "#83CCC2", text: "#83CCC2" },
  "Vertical-scroll":  { bg: "#2a1a38", border: "#9F8CE3", text: "#9F8CE3" },
  "Tower Defence":    { bg: "#1e2a2e", border: "#7FA8B8", text: "#7FA8B8" },
};

// 未知标签的回退颜色
const FALLBACK_TAG_COLOR = { bg: "#ececec", border: "#b5b5b5", text: "#888888" };
const FALLBACK_TAG_COLOR_DARK = { bg: "#2a2a2a", border: "#666666", text: "#aaaaaa" };

export function getTagColor(tag, isDark) {
  const map = isDark ? TAG_COLOR_MAP_DARK : TAG_COLOR_MAP;
  const fallback = isDark ? FALLBACK_TAG_COLOR_DARK : FALLBACK_TAG_COLOR;
  return map[tag] || fallback;
}

// Runtime flags (the MW catalog's 自带 MW / BGM) are not content tags: they keep
// the legacy design's own hues, drawn as a tinted pill rather than a solid fill.
// The dark variant swaps the pale fill for a deep tint so the pills do not glare
// on dark rows.
const TONE_TAG_COLOR_MAP = {
  mw: {
    light: { bg: "#fdf1e0", border: "#f0a44a", text: "#b45309" },
    dark: { bg: "#38291a", border: "#c9863f", text: "#e6a95f" },
  },
  bgm: {
    light: { bg: "#fdeef4", border: "#f0a0c0", text: "#a50036" },
    dark: { bg: "#381c28", border: "#c9749a", text: "#e895b8" },
  },
};

// MW 杯卡片的四个路径标记（年份 / 届次 / 阶段 / 轮次）按位置固定配色，
// 与具体标签值无关，保证所有关卡的同一位置颜色一致。
const MWCUP_TAG_COLORS = [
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

export function getMwCupTagColor(index, isDark) {
  const color = MWCUP_TAG_COLORS[Math.max(0, index) % MWCUP_TAG_COLORS.length];
  return isDark ? color.dark : color.light;
}

// 列表和详情的第一项仍是选手码：单独用强调色，其余四项沿用卡片的位置配色。
const MWCUP_PLAYER_COLOR = {
  light: { bg: "#eaf4ff", border: "#b8dcff", text: "#006bc4" },
  dark: { bg: "#10283d", border: "#1f4467", text: "#4da3ff" },
};

export function getMwCupTagPillColor(index, isDark) {
  if (index === 0) return isDark ? MWCUP_PLAYER_COLOR.dark : MWCUP_PLAYER_COLOR.light;
  return getMwCupTagColor(index - 1, isDark);
}

// Colours for a record's tag pill, shared by the list and card views so the same
// flag never reads as two different things.
export function getTagPillColor(tag, isDark) {
  const tone = tag && TONE_TAG_COLOR_MAP[tag.tone];
  if (tone) return isDark ? tone.dark : tone.light;
  return getTagColor(tag ? tag.key : "", isDark);
}

export function getTagLabel(tag, lan) {
  if (lan === "zh" && TAG_ZH_MAP[tag]) {
    return TAG_ZH_MAP[tag];
  }
  return tag;
}

// 标签说明按界面语言选择；缺少对应翻译时回退到英文。
const TAG_DESCRIPTIONS = {
  en: {
    "AI Generated": "Contains elements (such as scripts) created with the help of artificial intelligence.",
    "April Fools": "Released on or around April Fools' Day.",
    "Birthday": "Released as a celebration of the creator's birthday.",
    "Cancelled": "Confirmed by the developer to have been cancelled and will receive no further updates.",
    "Christmas": "Released around Christmas or contains Christmas elements.",
    "Collab": "Created collaboratively by multiple participants rather than a single team.",
    "Contest": "Created for an online contest, typically to compete for awards.",
    "Creepypasta": "Contains creepypasta elements, such as familiar things being distorted or malevolent entities. Distinct from \"Horror\".",
    "Demo": "Contains early builds showcasing certain aspects of the game before expanding into the full version.",
    "Festive": "Created for a festive season or holiday, without being tied to a specific one.",
    "Gun": "Features a gun-based shooting system that replaces the traditional powerup system.",
    "Halloween": "Released around Halloween or contains Halloween elements. Not automatically \"Horror\".",
    "Hardcore": "Designed to be extremely difficult, usually through restrictions (such as limited powerups or continues) or challenging level design.",
    "Horror": "Contains horror elements, such as gore, jumpscares or other disturbing elements. Distinct from \"Creepypasta\".",
    "Inactive": "Has not been updated in over 24 months.",
    "Joke": "Created to be a joke game.",
    "Kaizo": "Focuses on precise jumps and movement, often requiring advanced platforming skills.",
    "Level Editor": "Allows the creation of custom levels.",
    "Metroidvania": "Built around an interconnected map, ability upgrades, and exploration.",
    "Minix": "Follows the Mario Minix formula of killing enemies that fall from the sky with Koopa shells and racking up points.",
    "Mod": "A relatively simple modification of an existing game, usually changing one key aspect.",
    "Multiplayer": "Supports multiplayer gameplay or is designed specifically for it.",
    "New Year": "Released to celebrate the New Year.",
    "PK!MF": "A tag specific to the PK!MF contest series.",
    "Port": "A version of the game adapted for a platform it was not originally released on.",
    "Remake": "A substantially rebuilt version of an existing game, on a different engine, usually containing new QoL improvements and levels.",
    "Roguelike": "Features procedurally generated levels or layouts that vary between runs.",
    "Shmup": "Involves elements reminiscent of shoot-'em-ups, such as mid-air shooting fights.",
    "Single Level": "Comprised of one single level.",
    "Speedrun": "Focuses on completing the game or its levels as quickly as possible.",
    "Test": "Created as an experiment rather than as a fully developed game.",
    "Tower Defence": "The player needs to protect their base from waves of enemies using the tools available.",
    "Unfinished": "Was confirmed by the developer to be unfinished/abandoned and likely won't receive further updates.",
    "Untagged": "Has not been assigned any other tags.",
    "Story": "Features narrative elements or a story.",
    "Arcade": "Prioritises short, replayable sessions, often with the goal of achieving a high score.",
    "Subscriber Special": "Released as a celebration of the creator reaching a certain subscriber count.",
    "Endless": "Continues indefinitely. The goal is to survive or progress as far as possible.",
    "Fighting": "Features fighting gameplay, typically involving direct combat between opponents.",
    "Find and Click": "The player must click on all specified objects, sometimes hidden, to progress.",
    "Find the Differences": "The player must find all the differences between two similar pictures to progress.",
    "Other": "Does not fit a specific category.",
    "Platformer": "Features platforming gameplay, typically involving side-scrolling movement and jumping.",
    "Puzzle": "Features puzzles that must be solved to progress, such as moving objects into the correct positions or following a specific sequence.",
    "Vertical-scroll": "The scrolling and gameplay are primarily vertical rather than horizontal.",
  },
  ja: {
    "AI Generated": "人工知能の助けを借りて制作した要素（スクリプトなど）を含みます。",
    "April Fools": "エイプリルフール当日またはその前後に公開されました。",
    "Birthday": "作者の誕生日を祝って公開されました。",
    "Cancelled": "開発者が制作中止を明言しており、今後の更新はありません。",
    "Christmas": "クリスマス前後に公開されたか、クリスマスの要素を含みます。",
    "Collab": "単一のチームではなく、複数の参加者が共同制作しました。",
    "Contest": "主に賞を競うオンラインコンテストのために制作されました。",
    "Creepypasta": "身近なものの歪曲や邪悪な存在など、ネット上の恐怖伝説の要素を含みます。「ホラー」とは異なります。",
    "Demo": "完成版に向け、ゲームの一部を紹介する初期版です。",
    "Festive": "特定の祝日に限らず、祝祭や休暇のために制作されました。",
    "Gun": "従来のパワーアップに代わって銃による射撃システムを採用しています。",
    "Halloween": "ハロウィン前後に公開されたか、その要素を含みます。必ずしもホラーではありません。",
    "Hardcore": "パワーアップやコンティニューの制限、難しいレベル設計などで極めて高い難度を目指しています。",
    "Horror": "グロテスクな表現や突然の驚かしなど、不安を感じさせる要素を含みます。「クリーピーパスタ」とは異なります。",
    "Inactive": "最後の更新から24か月以上が経過しています。",
    "Joke": "ジョークゲームとして制作されました。",
    "Kaizo": "正確なジャンプと移動を重視し、高度なアクション技術が求められることが多い作品です。",
    "Level Editor": "オリジナルのレベルを作成できます。",
    "Metroidvania": "つながったマップ、能力の強化、探索を中心とした作品です。",
    "Minix": "空から落ちる敵をノコノコの甲羅で倒して得点を重ねるMario Minix形式の作品です。",
    "Mod": "既存のゲームを比較的簡単に改造し、通常は主要な要素を一つ変更したものです。",
    "Multiplayer": "複数人でのプレイに対応するか、それを目的に設計されています。",
    "New Year": "新年を祝って公開されました。",
    "PK!MF": "PK!MFコンテストシリーズ専用のタグです。",
    "Port": "元の公開先とは異なるプラットフォーム向けに移植されたバージョンです。",
    "Remake": "既存のゲームを別のエンジンで大幅に作り直し、通常は新しい改善やレベルを加えたものです。",
    "Roguelike": "プレイごとに異なるレベルや配置が自動生成されます。",
    "Shmup": "空中での射撃戦など、シューティングゲームに似た要素を含みます。",
    "Single Level": "一つのレベルのみで構成されています。",
    "Speedrun": "ゲームやレベルをできるだけ速くクリアすることを重視します。",
    "Test": "完成したゲームではなく、実験として制作されました。",
    "Tower Defence": "使える道具を用いて、次々に襲う敵から拠点を守ります。",
    "Unfinished": "開発者が未完成または放棄を明言しており、今後の更新も見込めません。",
    "Untagged": "他のタグが付けられていません。",
    "Story": "物語やストーリーの要素を含みます。",
    "Arcade": "短時間で繰り返し遊べる体験を重視し、多くの場合は高得点を目指します。",
    "Subscriber Special": "作者の登録者数が一定数に達したことを祝って公開されました。",
    "Endless": "ゲームが無限に続き、できるだけ長く生き残るか先へ進むことが目標です。",
    "Fighting": "通常は対戦相手と直接戦う、格闘ゲームの要素を含みます。",
    "Find and Click": "指定された対象をすべてクリックして先へ進みます。隠れている対象もあります。",
    "Find the Differences": "似た2枚の画像の違いをすべて見つけて先へ進みます。",
    "Other": "特定のカテゴリに当てはまりません。",
    "Platformer": "横スクロールでの移動やジャンプを中心としたアクションです。",
    "Puzzle": "物を正しい位置へ動かす、決まった順番で操作するなど、謎を解いて進みます。",
    "Vertical-scroll": "横方向ではなく、主に縦方向にスクロールして進みます。",
  },
  ko: {
    "AI Generated": "인공지능의 도움으로 제작한 요소(예: 스크립트)가 포함되어 있습니다.",
    "April Fools": "만우절 당일 또는 그 무렵에 공개되었습니다.",
    "Birthday": "제작자의 생일을 기념하여 공개되었습니다.",
    "Cancelled": "개발자가 제작을 중단했으며 더 이상 업데이트되지 않습니다.",
    "Christmas": "크리스마스 전후에 공개되거나 크리스마스 요소가 포함됩니다.",
    "Collab": "단일 팀이 아닌 여러 참가자가 공동 제작했습니다.",
    "Contest": "주로 수상을 목표로 온라인 대회를 위해 제작되었습니다.",
    "Creepypasta": "익숙한 것의 왜곡이나 악의적인 존재 등 인터넷 괴담 요소가 포함됩니다. '공포'와는 다릅니다.",
    "Demo": "완성판으로 확장하기 전에 게임의 일부를 보여 주는 초기 빌드입니다.",
    "Festive": "특정 명절에 한정하지 않고 축제나 휴일을 위해 제작되었습니다.",
    "Gun": "기존 파워업 시스템 대신 총을 이용한 사격 시스템을 사용합니다.",
    "Halloween": "핼러윈 무렵에 공개되거나 핼러윈 요소가 포함됩니다. 반드시 공포 게임인 것은 아닙니다.",
    "Hardcore": "파워업이나 이어하기 제한 또는 어려운 레벨 설계로 극도로 높은 난도를 목표로 합니다.",
    "Horror": "잔혹한 묘사, 갑작스러운 놀람 등 불안하거나 충격적인 요소가 포함됩니다. '크리피파스타'와는 다릅니다.",
    "Inactive": "마지막 업데이트 이후 24개월이 넘었습니다.",
    "Joke": "농담이나 패러디를 목적으로 제작되었습니다.",
    "Kaizo": "정확한 점프와 이동에 중점을 두며 고급 플랫폼 게임 기술이 필요한 경우가 많습니다.",
    "Level Editor": "사용자 지정 레벨을 만들 수 있습니다.",
    "Metroidvania": "서로 연결된 맵과 능력 향상, 탐험을 중심으로 합니다.",
    "Minix": "하늘에서 떨어지는 적을 엉금엉금의 등껍질로 쓰러뜨리고 점수를 얻는 Mario Minix 방식입니다.",
    "Mod": "기존 게임의 주요 요소 하나를 바꾸는 비교적 간단한 수정판입니다.",
    "Multiplayer": "여러 명이 함께 플레이할 수 있거나 이를 위해 설계되었습니다.",
    "New Year": "새해를 기념하여 공개되었습니다.",
    "PK!MF": "PK!MF 대회 시리즈 전용 태그입니다.",
    "Port": "원래 출시되지 않았던 다른 플랫폼에 맞게 이식한 버전입니다.",
    "Remake": "기존 게임을 다른 엔진으로 크게 다시 만든 버전이며 일반적으로 편의성 개선과 새 레벨이 포함됩니다.",
    "Roguelike": "플레이할 때마다 달라지는 절차 생성 레벨이나 배치를 사용합니다.",
    "Shmup": "공중 사격 전투 등 슈팅 게임을 연상시키는 요소가 포함됩니다.",
    "Single Level": "하나의 레벨로만 구성됩니다.",
    "Speedrun": "게임이나 레벨을 최대한 빨리 완료하는 데 중점을 둡니다.",
    "Test": "완성된 게임이 아니라 실험을 목적으로 제작되었습니다.",
    "Tower Defence": "사용 가능한 도구를 이용해 밀려오는 적으로부터 기지를 지켜야 합니다.",
    "Unfinished": "개발자가 미완성 또는 중단된 작품이라고 확인했으며 후속 업데이트 가능성이 낮습니다.",
    "Untagged": "다른 태그가 지정되지 않았습니다.",
    "Story": "서사 또는 이야기 요소가 포함됩니다.",
    "Arcade": "짧게 반복 플레이하는 경험을 중시하며 보통 높은 점수를 목표로 합니다.",
    "Subscriber Special": "제작자의 구독자가 일정 수에 도달한 것을 기념하여 공개되었습니다.",
    "Endless": "게임이 끝없이 계속되며 가능한 오래 생존하거나 멀리 나아가는 것이 목표입니다.",
    "Fighting": "보통 상대와 직접 싸우는 격투 방식이 포함됩니다.",
    "Find and Click": "지정된 대상을 모두 클릭해야 진행할 수 있으며 대상이 숨겨져 있을 수도 있습니다.",
    "Find the Differences": "비슷한 두 그림 사이의 차이를 모두 찾아야 진행할 수 있습니다.",
    "Other": "특정 분류에 속하지 않습니다.",
    "Platformer": "주로 횡스크롤 이동과 점프를 중심으로 하는 플랫폼 게임입니다.",
    "Puzzle": "물체를 알맞은 위치로 옮기거나 정해진 순서로 조작하는 등 퍼즐을 풀어 진행합니다.",
    "Vertical-scroll": "화면과 플레이가 가로가 아닌 주로 세로 방향으로 진행됩니다.",
  },
  pl: {
    "AI Generated": "Zawiera elementy (np. skrypty) stworzone przy pomocy sztucznej inteligencji.",
    "April Fools": "Wydana w dniu Prima Aprilis lub w jego okolicach.",
    "Birthday": "Wydana z okazji urodzin twórcy.",
    "Cancelled": "Deweloper potwierdził anulowanie projektu i zaprzestanie jego dalszego aktualizowania.",
    "Christmas": "Wydana w okresie Bożego Narodzenia lub zawiera motywy świąteczne.",
    "Collab": "Stworzona wspólnie przez wielu uczestników, a nie przez jeden zespół.",
    "Contest": "Stworzona na potrzeby konkursu online, zazwyczaj w celu zdobycia nagród.",
    "Creepypasta": "Zawiera elementy creepypasty, takie jak zniekształcenie dobrze znanych rzeczy lub złowrogie istoty. Różni się od kategorii „Horror”.",
    "Demo": "Wersja demonstracyjna prezentująca wybrane elementy gry przed wydaniem pełnej wersji.",
    "Festive": "Stworzona z okazji dowolnego święta lub okresu świątecznego, bez powiązania z konkretnym świętem.",
    "Gun": "Wykorzystuje system strzelania z broni palnej zamiast tradycyjnego systemu power-upów.",
    "Halloween": "Wydana w okolicach Halloween lub zawiera motywy związane z Halloween. Nie musi być horrorem.",
    "Hardcore": "Zaprojektowana z myślą o ekstremalnie wysokim poziomie trudności, zwykle poprzez ograniczenia (np. power-upów lub liczby kontynuacji) albo wymagające projekty poziomów.",
    "Horror": "Zawiera elementy horroru, takie jak gore, jumpscare'y lub inne niepokojące treści. Różni się od kategorii „Creepypasta”.",
    "Inactive": "Nie była aktualizowana od ponad 24 miesięcy.",
    "Joke": "Stworzona przede wszystkim w celach żartobliwych lub parodystycznych.",
    "Kaizo": "Koncentruje się na precyzyjnych skokach i ruchach, często wymagających zaawansowanych umiejętności platformowych.",
    "Level Editor": "Umożliwia tworzenie własnych poziomów.",
    "Metroidvania": "Opiera się na połączonej ze sobą mapie, ulepszaniu umiejętności i eksploracji.",
    "Minix": "Wykorzystuje formułę Mario Minix: eliminowanie spadających z nieba przeciwników za pomocą skorup Koopa i zdobywanie punktów.",
    "Mod": "Stosunkowo prosta modyfikacja istniejącej gry, zazwyczaj zmieniająca jeden kluczowy element.",
    "Multiplayer": "Obsługuje rozgrywkę wieloosobową lub została zaprojektowana specjalnie z myślą o niej.",
    "New Year": "Wydana z okazji Nowego Roku.",
    "PK!MF": "Tag przeznaczony wyłącznie dla serii konkursów PK!MF.",
    "Port": "Port gry na platformę, na której pierwotnie nie została wydana.",
    "Remake": "Znacznie przebudowana wersja istniejącej gry, zazwyczaj zawierająca ulepszenia jakości rozgrywki i nowe poziomy.",
    "Roguelike": "Zawiera proceduralnie generowane poziomy lub układy, które różnią się między kolejnymi rozgrywkami.",
    "Shmup": "Zawiera elementy charakterystyczne dla gier shoot 'em up, takie jak walki powietrzne z użyciem broni.",
    "Single Level": "Składa się tylko z jednego poziomu.",
    "Speedrun": "Celem gracza jest ukończenie gry lub poziomów w jak najkrótszym czasie.",
    "Test": "Stworzona jako eksperyment, a nie jako w pełni opracowana gra.",
    "Tower Defence": "Gracz musi chronić swoją bazę przed kolejnymi falami przeciwników, korzystając z dostępnych narzędzi.",
    "Unfinished": "Deweloper potwierdził, że projekt jest niedokończony/porzucony i prawdopodobnie nie doczeka się dalszych aktualizacji.",
    "Untagged": "Nie przypisano żadnych innych tagów.",
    "Story": "Zawiera elementy narracyjne lub fabułę.",
    "Arcade": "Stawia na krótkie, wielokrotnie powtarzane sesje rozgrywki, zazwyczaj z celem zdobycia jak największej liczby punktów.",
    "Subscriber Special": "Wydana dla uczczenia osiągnięcia przez twórcę określonej liczby subskrybentów.",
    "Endless": "Rozgrywka trwa bez końca. Celem jest przetrwanie lub dotarcie jak najdalej przed śmiercią postaci.",
    "Fighting": "Zawiera elementy bijatyki, zazwyczaj polegające na bezpośredniej walce między przeciwnikami.",
    "Find and Click": "Gracz musi kliknąć wszystkie wskazane obiekty (czasami ukryte), aby kontynuować grę.",
    "Find the Differences": "Gracz musi znaleźć wszystkie różnice między dwoma podobnymi obrazkami, aby kontynuować grę.",
    "Other": "Nie pasuje do żadnej konkretnej kategorii.",
    "Platformer": "Opiera się na rozgrywce platformowej, zazwyczaj obejmującej ruch w poziomie, skakanie i przewijanie ekranu.",
    "Puzzle": "Zawiera zagadki wymagające rozwiązania, np. przesuwania obiektów na właściwe miejsca lub wykonywania czynności w określonej kolejności.",
    "Vertical-scroll": "Przewijanie ekranu i rozgrywka odbywają się głównie w pionie, a nie w poziomie.",
  },
  "zh-Hans": {
    "AI Generated": "包含由人工智能辅助创作的元素（例如脚本）。",
    "April Fools": "在愚人节期间发布。",
    "Birthday": "为庆祝创作者生日而发布。",
    "Cancelled": "开发者已确认项目取消，且不再进行任何更新。",
    "Christmas": "在圣诞节前后发布，或包含圣诞元素。",
    "Collab": "由多位参与者共同制作，而非由单一团队完成。",
    "Contest": "为线上竞赛而制作的游戏。",
    "Creepypasta": "包含都市传说元素（如对熟悉事物的扭曲、邪恶的杀戮实体等）。区别于“恐怖”。",
    "Demo": "用于展示游戏部分特性的预览版本，后续会扩展为完整版。",
    "Festive": "为任意节日或节庆时期制作（不限定于特定节日）。",
    "Gun": "采用枪械射击系统取代传统的强化道具系统。",
    "Halloween": "在万圣节前后发布，或包含万圣节元素。不一定等同于“恐怖”。",
    "Hardcore": "难度极高，通常通过限制要素（如强化道具、续关次数等）或设计高难度关卡来实现。",
    "Horror": "包含恐怖元素，例如血腥画面、跳脸惊吓或其他令人不安的内容。区别于“都市传说”。",
    "Inactive": "最后一次更新距今已超过 24 个月。",
    "Joke": "本质上是一款恶搞游戏。",
    "Kaizo": "核心玩法围绕精准的跳跃与移动展开。",
    "Level Editor": "允许玩家创建自定义关卡。",
    "Metroidvania": "围绕相互连通的地图、玩家能力提升与探索构建的游戏。",
    "Minix": "遵循 Mario Minix 的玩法：用龟壳击杀从天而降的敌人并累积分数。",
    "Mod": "在原作基础上进行的简单修改，通常仅针对某一个核心方面进行调整。",
    "Multiplayer": "支持多人游玩，或专为多人模式设计。",
    "New Year": "为庆祝新年而发布。",
    "PK!MF": "PK!MF 活动系列专属标签。",
    "Port": "将游戏移植到最初发布平台之外的其他平台。",
    "Remake": "对游戏进行全面重制，通常包含新的体验优化内容与关卡。",
    "Roguelike": "每次游玩都会生成不同的关卡布局。",
    "Shmup": "包含类似于“清版射击”或“弹幕射击”的元素，例如空中射击战斗。",
    "Single Level": "仅包含一个关卡。",
    "Speedrun": "玩家需要尽可能快地通关关卡。",
    "Test": "作为实验性项目而非经过完整规划的游戏而制作。",
    "Tower Defence": "玩家需要利用现有工具保护基地，抵御一波又一波的敌人。",
    "Unfinished": "开发者已确认项目尚未完成，且很可能不再进行后续更新。",
    "Untagged": "未分配其他标签。",
    "Story": "包含叙事元素或故事情节。",
    "Arcade": "侧重于短小且可反复游玩的体验，目标是尽可能获取高分。",
    "Subscriber Special": "为庆祝创作者达到特定订阅人数而发布。",
    "Endless": "游戏无限持续。目标是尽可能生存或推进到更远的地方。",
    "Fighting": "包含格斗元素。",
    "Find and Click": "玩家需要点击所有指定目标（有时目标是隐藏的）来推进游戏。",
    "Find the Differences": "玩家需要找出两张相似图片之间的所有差异才能推进游戏。",
    "Other": "不属于任何特定类别。",
    "Platformer": "以侧向卷轴移动、平台跳跃玩法为核心。",
    "Puzzle": "包含解谜元素，例如通过将物体移动到正确的位置或按特定顺序操作来推进游戏。",
    "Vertical-scroll": "游戏画面与玩法主要沿垂直方向滚动或展开。",
  },
  "zh-Hant": {
    "AI Generated": "包含由人工智慧輔助創作的元素（例如腳本）。",
    "April Fools": "於愚人節當天或前後發布。",
    "Birthday": "為慶祝創作者生日而發布。",
    "Cancelled": "開發者已確認專案取消，且不會再有後續更新。",
    "Christmas": "於聖誕節前後發布，或包含聖誕節元素。",
    "Collab": "由多位參與者共同製作，而非由單一團隊完成。",
    "Contest": "為線上競賽而製作，通常是為了角逐獎項。",
    "Creepypasta": "包含網路恐怖傳說元素，例如熟悉事物遭到扭曲或出現邪惡實體。與「恐怖」不同。",
    "Demo": "用於展示遊戲部分特色的預覽版本，完整版本通常會在之後推出。",
    "Festive": "為節慶或假日而製作，不限於特定節日。",
    "Gun": "採用槍械射擊系統取代傳統的強化道具系統。",
    "Halloween": "於萬聖節前後發布，或包含萬聖節元素。不一定等同於「恐怖」。",
    "Hardcore": "以極高難度為設計目標，通常透過限制要素（例如強化道具或續關次數）或高難度關卡設計來實現。",
    "Horror": "包含恐怖元素，例如血腥畫面、突然的驚嚇或其他令人不安的內容。與「都市傳說」不同。",
    "Inactive": "距離最近一次更新已超過 24 個月。",
    "Joke": "本質上是一款以惡搞為目的的遊戲。",
    "Kaizo": "以精準的跳躍與移動為核心，通常需要高超的平台遊戲技巧。",
    "Level Editor": "允許玩家建立自訂關卡。",
    "Metroidvania": "以相互連通的地圖、能力升級與探索為核心。",
    "Minix": "遵循 Mario Minix 的玩法：使用龜殼擊敗從天而降的敵人並累積分數。",
    "Mod": "對既有遊戲進行相對簡單的修改，通常只調整某個核心要素。",
    "Multiplayer": "支援多人遊玩，或專為多人遊戲而設計。",
    "New Year": "為慶祝新年而發布。",
    "PK!MF": "PK!MF 競賽系列專屬標籤。",
    "Port": "將遊戲移植至原本未發行該遊戲的其他平台。",
    "Remake": "對既有遊戲進行大幅重製，通常包含體驗改善及新增關卡。",
    "Roguelike": "包含程序生成的關卡或布局，每次遊玩時都會有所不同。",
    "Shmup": "包含類似射擊遊戲的元素，例如空中射擊戰鬥。",
    "Single Level": "僅包含一個關卡。",
    "Speedrun": "以盡可能快速地完成遊戲或關卡為目標。",
    "Test": "作為實驗性專案而製作，而非完整開發的遊戲。",
    "Tower Defence": "玩家需要利用現有工具保護基地，抵禦一波又一波的敵人。",
    "Unfinished": "開發者已確認專案未完成，且很可能不會再有後續更新。",
    "Untagged": "尚未分配其他標籤。",
    "Story": "包含敘事元素或故事情節。",
    "Arcade": "著重於短暫且可重複遊玩的體驗，通常以取得高分為目標。",
    "Subscriber Special": "為慶祝創作者達到特定訂閱人數而發布。",
    "Endless": "遊戲會無限持續。目標是在角色死亡前盡可能生存或推進到更遠的地方。",
    "Fighting": "包含格鬥玩法，通常涉及對手之間的直接戰鬥。",
    "Find and Click": "玩家需要點擊所有指定目標（有時是隱藏的）才能推進遊戲。",
    "Find the Differences": "玩家需要找出兩張相似圖片之間的所有差異才能推進遊戲。",
    "Other": "不符合任何特定類別。",
    "Platformer": "以平台跳躍玩法為核心，通常包含側向捲動、移動與跳躍。",
    "Puzzle": "包含需要解決的謎題，例如將物體移至正確位置或按照特定順序操作才能推進遊戲。",
    "Vertical-scroll": "遊戲畫面與玩法主要沿垂直方向捲動或展開，而非水平方向。",
  },
};

// 标签说明面板的展示顺序：先列出 MF 标签，再补充 Softendo 独有的标签。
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
]);

function descriptionLang(locale) {
  const code = String(locale || "en").toLowerCase();
  if (code.startsWith("zh-hant") || code === "zh-tw" || code === "zh-hk") return "zh-Hant";
  if (code.startsWith("zh")) return "zh-Hans";
  if (code.startsWith("pl")) return "pl";
  if (code === "ja" || code.startsWith("ja-")) return "ja";
  if (code === "ko" || code.startsWith("ko-")) return "ko";
  return "en";
}

export function getTagDescription(tag, locale = "en") {
  if (!tag) return "";
  const lang = descriptionLang(locale);
  const dict = TAG_DESCRIPTIONS[lang];
  return (dict && dict[tag]) || TAG_DESCRIPTIONS.en[tag] || "";
}

export function hasTagDescription(tag) {
  return Boolean(TAG_DESCRIPTIONS.en[tag]);
}

// 说明抽屉条目：仅保留当前页面存在的标签，并按英文标签名 A→Z 排序。
export function listTagGuideEntries(availableTags) {
  const available = new Set(availableTags || []);
  return TAG_GUIDE_ORDER
    .filter((tag) => available.has(tag) && hasTagDescription(tag))
    .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
}

// Tri-state filter constants, shared by tag filters and facet filters.
export const TAG_STATE_OR = "or";
export const TAG_STATE_AND = "and";
export const TAG_STATE_NOT = "not";

/**
 * Chip marker for a tri-state value: "+" for AND, "−" for NOT, empty for OR/off.
 * @param {string|null} state - "or" / "and" / "not" / null
 * @returns {string}
 */
export function triStateMark(state) {
  if (state === TAG_STATE_AND) return "+";
  if (state === TAG_STATE_NOT) return "−";
  return "";
}

/**
 * Cycle through tri-state values: null → or → and → not → null (off).
 * `allowAnd` / `allowNot` let callers use the same cycle for OR-only or
 * OR → NOT filters (e.g. non-excludable facets).
 * @param {string|null} currentState - Current state
 * @param {Object} [options]
 * @param {boolean} [options.allowAnd=true] - Whether OR advances to AND
 * @param {boolean} [options.allowNot=true] - Whether AND/OR advance to NOT
 * @returns {string|null}
 */
export function nextTriState(currentState, { allowAnd = true, allowNot = true } = {}) {
  if (!currentState) return TAG_STATE_OR;
  if (currentState === TAG_STATE_OR) {
    if (allowAnd) return TAG_STATE_AND;
    if (allowNot) return TAG_STATE_NOT;
    return null;
  }
  if (currentState === TAG_STATE_AND) {
    if (allowNot) return TAG_STATE_NOT;
    return null;
  }
  return null;
}

/**
 * Return a new state map after cycling one key (same semantics as nextTriState).
 * @param {Object} states - Map of key to state ("or"/"and"/"not")
 * @param {string} key - Key to cycle
 * @param {Object} [options] - Options passed to nextTriState
 * @returns {Object}
 */
export function cycleTriState(states, key, options) {
  const next = { ...states };
  const state = nextTriState(states[key], options);
  if (state) next[key] = state;
  else delete next[key];
  return next;
}

/**
 * Legacy alias for nextTriState (used by the classic pages).
 */
export function nextTagState(currentState) {
  return nextTriState(currentState);
}

/**
 * Check values against a tri-state map. OR values match if any passes the
 * predicate, AND if all pass, NOT if none pass. All groups must pass.
 * @param {Object} states - Map of value to state ("or"/"and"/"not")
 * @param {(value: string) => boolean} test - Predicate for one value
 * @returns {boolean}
 */
export function matchTriStates(states, test) {
  const orValues = [];
  const andValues = [];
  const notValues = [];
  for (const [value, state] of Object.entries(states || {})) {
    if (state === TAG_STATE_OR) orValues.push(value);
    else if (state === TAG_STATE_AND) andValues.push(value);
    else if (state === TAG_STATE_NOT) notValues.push(value);
  }
  if (orValues.length === 0 && andValues.length === 0 && notValues.length === 0) return true;

  const orMatch = orValues.length === 0 || orValues.some(test);
  const andMatch = andValues.length === 0 || andValues.every(test);
  const notMatch = notValues.length === 0 || notValues.every((value) => !test(value));

  return orMatch && andMatch && notMatch;
}

/**
 * Check if an entry's tags match the given tag states (classic pages).
 * @param {string[]} entryTags - Tags of the entry
 * @param {Object} tagStates - Map of tag name to state ("or"/"and"/"not")
 * @returns {boolean}
 */
export function matchTagStates(entryTags, tagStates) {
  return matchTriStates(tagStates, (tag) => entryTags.includes(tag));
}
