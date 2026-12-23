import {
  TAG_METADATA,
  FALLBACK_TAG_COLOR,
  FALLBACK_TAG_COLOR_DARK,
  TONE_TAG_COLOR_MAP,
  MWCUP_TAG_COLORS,
  MWCUP_PLAYER_COLOR,
  TAG_GUIDE_ORDER,
} from "./tagMetadata.js";
const TAG_BY_SLUG = new Map(
  Object.values(TAG_METADATA).map((entry) => [entry.slug, entry]),
);

function getTagMetadata(tag) {
  return TAG_METADATA[tag] || TAG_BY_SLUG.get(String(tag || "")) || null;
}

// 静态标签颜色、名称与说明位于 tagMetadata.js；这里保留解析、配色和筛选逻辑。
export function getTagColor(tag, isDark) {
  const colors = getTagMetadata(tag)?.colors;
  const fallback = isDark ? FALLBACK_TAG_COLOR_DARK : FALLBACK_TAG_COLOR;
  return (isDark ? colors?.dark : colors?.light) || fallback;
}

export function getMwCupTagColor(index, isDark) {
  const color = MWCUP_TAG_COLORS[Math.max(0, index) % MWCUP_TAG_COLORS.length];
  return isDark ? color.dark : color.light;
}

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
  if (lan === "zh") {
    return getTagMetadata(tag)?.labels?.["zh-Hans"] || tag;
  }
  return tag;
}

// Unified record-tag lookup. The redesigned UI reads translated labels from the
// tag metadata table; legacy helpers and unknown tags keep the original value.
export function resolveTag(tag, locale = "en", isDark = false) {
  if (!tag) return { key: tag || "", label: "", color: getTagColor("", isDark), description: "" };
  const entry = getTagMetadata(tag);
  const lang = descriptionLang(locale);
  const label = entry?.labels?.[lang]
    || entry?.labels?.en
    || tag;
  return {
    key: tag,
    label,
    color: getTagColor(tag, isDark),
    description: getTagDescription(tag, locale),
  };
}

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
  const descriptions = getTagMetadata(tag)?.descriptions;
  return descriptions?.[lang] || descriptions?.en || "";
}

export function hasTagDescription(tag) {
  return Boolean(getTagMetadata(tag)?.descriptions?.en);
}

// 说明抽屉条目：仅保留当前页面存在的标签，并按英文标签名 A→Z 排序。
export function listTagGuideEntries(availableTags) {
  const available = new Set(availableTags || []);
  return TAG_GUIDE_ORDER
    .filter((tag) => available.has(tag) && hasTagDescription(tag))
    .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
}

// Tri-state filter constants, shared by tag filters and facet filters.
const TAG_STATE_OR = "or";
const TAG_STATE_AND = "and";
const TAG_STATE_NOT = "not";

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
function nextTriState(currentState, { allowAnd = true, allowNot = true } = {}) {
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

/**
 * Greedy first-fit row packing for tri-state filter chip rows with fixed
 * membership. Rows are computed once from each chip's widest-state width and
 * rendered with `flex-wrap: nowrap`, so cycling a chip's state can nudge
 * same-row neighbours sideways without ever moving any chip to another row.
 * `safety` absorbs sub-pixel rounding between measurement and render.
 *
 * @param {Array} items - Chips to pack in display order
 * @param {number[]} maxWidths - Widest-state pixel width per chip (same order as items)
 * @param {number} availableWidth - Inner width of the chip container in px
 * @param {{ gap?: number, safety?: number }} [options]
 * @returns {Array[]} Array of rows, each holding a slice of `items`
 */
export function packChipRows(items, maxWidths, availableWidth, { gap = 4, safety = 2 } = {}) {
  const budget = Math.max(1, availableWidth - safety);
  const rows = [];
  let row = [];
  let used = 0;

  items.forEach((item, index) => {
    const width = Math.max(0, Number(maxWidths[index]) || 0);
    const nextUsed = row.length ? used + gap + width : width;
    if (row.length && nextUsed > budget) {
      rows.push(row);
      row = [item];
      used = width;
    } else {
      row.push(item);
      used = nextUsed;
    }
  });

  if (row.length) rows.push(row);
  return rows;
}
