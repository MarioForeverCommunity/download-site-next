const TAG_ZH_MAP = {
  "AI Generated": "AI 生成",
  "April Fools": "愚人节",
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
  // Softendo genres
  "Endless": "无尽",
  "Fighting": "格斗",
  "Find and Click": "益智",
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
  // Softendo genres
  "Endless":          { bg: "#eef5e0", border: "#90b060", text: "#6a8840" },
  "Fighting":         { bg: "#fbe6df", border: "#d26848", text: "#a84626" },
  "Find and Click":   { bg: "#fde4fd", border: "#e050e8", text: "#b830c0" },
  "Minix":            { bg: "#fce4e4", border: "#d0706e", text: "#b84a48" },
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
  // Softendo genres
  "Endless":          { bg: "#1e3020", border: "#A0C072", text: "#A0C072" },
  "Fighting":         { bg: "#38201b", border: "#E07A57", text: "#E07A57" },
  "Find and Click":   { bg: "#301838", border: "#FF5AFA", text: "#FF5AFA" },
  "Minix":            { bg: "#3a2020", border: "#da6260", text: "#da6260" },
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
const TONE_TAG_COLOR_MAP = {
  mw: { bg: "#fdf1e0", border: "#f0a44a", text: "#b45309" },
  bgm: { bg: "#fdeef4", border: "#f0a0c0", text: "#a50036" },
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
  if (tag && TONE_TAG_COLOR_MAP[tag.tone]) return TONE_TAG_COLOR_MAP[tag.tone];
  return getTagColor(tag ? tag.key : "", isDark);
}

export function getTagLabel(tag, lan) {
  if (lan === "zh" && TAG_ZH_MAP[tag]) {
    return TAG_ZH_MAP[tag];
  }
  return tag;
}

// Tag filter state constants
export const TAG_STATE_OR = "or";
export const TAG_STATE_AND = "and";
export const TAG_STATE_NOT = "not";

/**
 * Cycle through tag states: null → or → and → not → null (off)
 */
export function nextTagState(currentState) {
  if (!currentState) return TAG_STATE_OR;
  if (currentState === TAG_STATE_OR) return TAG_STATE_AND;
  if (currentState === TAG_STATE_AND) return TAG_STATE_NOT;
  return null;
}

/**
 * Check if an entry's tags match the given tag states.
 * OR tags: match if entry has ANY of them
 * AND tags: match if entry has ALL of them
 * NOT tags: match if entry has NONE of them
 * All three groups must pass.
 * @param {string[]} entryTags - Tags of the entry
 * @param {Object} tagStates - Map of tag name to state ("or"/"and"/"not")
 * @returns {boolean}
 */
export function matchTagStates(entryTags, tagStates) {
  const orTags = [];
  const andTags = [];
  const notTags = [];
  for (const [tag, state] of Object.entries(tagStates)) {
    if (state === TAG_STATE_OR) orTags.push(tag);
    else if (state === TAG_STATE_AND) andTags.push(tag);
    else if (state === TAG_STATE_NOT) notTags.push(tag);
  }
  if (orTags.length === 0 && andTags.length === 0 && notTags.length === 0) return true;

  const orMatch = orTags.length === 0 || orTags.some(t => entryTags.includes(t));
  const andMatch = andTags.length === 0 || andTags.every(t => entryTags.includes(t));
  const notMatch = notTags.length === 0 || notTags.every(t => !entryTags.includes(t));

  return orMatch && andMatch && notMatch;
}
