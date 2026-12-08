// Fuzzy search helpers used by the name filter across all list pages.
// These tolerate missing special characters (' - : etc.), fragmented input
// (extra spaces, e.g. "mem ories"), and minor typos, so that queries like
// "phantomsmagoria" still match "PHANTOM'SMAGORIA", "oldblood" matches
// "Old-Blood", and "mem ories" matches "Memories".

// Typo tolerance is only useful when the strict (punctuation/space-insensitive
// substring) search returns too few results. Once there are enough strict
// matches, approximate matches only add noise and can push the intended record
// down the list. Ten is roughly one fifth of the default 50-row page: a small
// result set still gets typo rescue, while common queries stay precise.
export const FUZZY_FALLBACK_THRESHOLD = 1;

/**
 * Normalize a string for search: uppercase and strip every non-alphanumeric
 * character. Uses Unicode property escapes so CJK and other scripts are
 * preserved; only punctuation, symbols and whitespace are removed. After
 * normalization, "Phantom'sMagoria" and "phantomsmagoria" collapse to the
 * same token, so a plain substring check becomes tolerant of punctuation
 * and spacing differences.
 * @param {string|*} str
 * @returns {string}
 */
export function normalizeForSearch(str) {
  if (str == null) return "";
  return String(str).toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
}

/**
 * Fuzzy substring distance: the minimum edit distance between `query` and any
 * contiguous substring of `target`. Unlike plain Levenshtein (which compares
 * whole strings), the match may start at any position in `target`, so a partial
 * query with a typo can still match -- e.g. "mamor" matches "Memory" with
 * distance 1 (it aligns to the "Memor" substring with one substitution).
 *
 * Uses the Optimal String Alignment (OSA) metric, which counts an adjacent
 * character transposition (e.g. "zo" -> "oz") as a single edit instead of two
 * substitutions. This is the standard approximate-string-matching DP with the
 * first row initialized to 0 (free start position); the result is the minimum
 * value in the last row. O(m*n) time, O(n) space.
 * @param {string} query
 * @param {string} target
 * @returns {number}
 */
function fuzzySubstringDistance(query, target) {
  const m = query.length;
  const n = target.length;
  if (m === 0) return 0;
  if (n === 0) return m;
  let prev2 = null;
  let prev = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = 0;
  let curr = new Array(n + 1);
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const qc = query.charCodeAt(i - 1);
    const qcPrev = i > 1 ? query.charCodeAt(i - 2) : -1;
    for (let j = 1; j <= n; j++) {
      const cost = qc === target.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        curr[j - 1] + 1,        // insertion
        prev[j] + 1,            // deletion
        prev[j - 1] + cost      // substitution
      );
      // transposition: two adjacent characters swapped (counts as 1 edit)
      if (i > 1 && j > 1 && qc === target.charCodeAt(j - 2) && qcPrev === target.charCodeAt(j - 1)) {
        curr[j] = Math.min(curr[j], prev2[j - 2] + 1);
      }
    }
    const tmp = prev2 || new Array(n + 1);
    prev2 = prev;
    prev = curr;
    curr = tmp;
  }
  let min = prev[0];
  for (let j = 1; j <= n; j++) {
    if (prev[j] < min) min = prev[j];
  }
  return min;
}

/**
 * Typo tolerance threshold based on the query length. Short queries get no
 * tolerance (too many false positives), longer ones allow roughly one edit
 * per four characters.
 * @param {number} len
 * @returns {number}
 */
function typoThreshold(len) {
  if (len < 4) return 0;
  return Math.floor(len / 4);
}

/**
 * Fuzzy match: returns true when `query` is found in `target`, tolerating
 * missing punctuation, fragmentation, and small typos.
 *
 * Matching strategy (in order):
 *  1. Normalized substring match — handles all punctuation/space differences.
 *  2. Fuzzy substring distance fallback - allows the (normalized) query to
 *     match any contiguous substring of the normalized target with a small
 *     number of edits. This handles both whole-word and partial-word typos
 *     (e.g. "mamor" matches "Memory"). Only applied for queries of length
 *     >= 4 to avoid noise.
 *
 * @param {string|null|undefined} target - The string to search within.
 * @param {string} query - The search term typed by the user.
 * @returns {boolean}
 */
export function fuzzyMatch(target, query) {
  const q = query == null ? "" : String(query).trim();
  if (q === "") return true;
  if (target == null) return false;

  const nQuery = normalizeForSearch(q);
  if (nQuery === "") return true;

  const nTarget = normalizeForSearch(target);
  if (nTarget.includes(nQuery)) return true;

  const threshold = typoThreshold(nQuery.length);
  if (threshold === 0) return false;

  return fuzzySubstringDistance(nQuery, nTarget) <= threshold;
}

/**
 * Normalized substring match: applies the same punctuation/space-insensitive
 * normalization as fuzzyMatch, but WITHOUT the Levenshtein typo fallback.
 * Intended for structured fields (file_name, alias) where approximate typo
 * matching would produce false positives.
 *
 * @param {string|null|undefined} target - The string to search within.
 * @param {string} query - The search term typed by the user.
 * @returns {boolean}
 */
export function normalizedIncludes(target, query) {
  const q = query == null ? "" : String(query).trim();
  if (q === "") return true;
  if (target == null) return false;
  const nQuery = normalizeForSearch(q);
  if (nQuery === "") return true;
  return normalizeForSearch(target).includes(nQuery);
}

/**
 * Whether a catalog should run the typo-tolerant pass.
 * @param {number} strictCount - Rows retained by the strict pass.
 * @param {boolean} [enabled] - False when there is no text query.
 * @param {number} [threshold]
 * @returns {boolean}
 */
export function shouldUseFuzzyFallback(strictCount, enabled = true, threshold = FUZZY_FALLBACK_THRESHOLD) {
  return enabled && strictCount < threshold;
}

// ── highlighting ─────────────────────────────────────────────
// Only fields the interface actually prints are highlighted (work name, author).
// Aliases, file names and other searchable-but-hidden values are deliberately
// left out: marking text the visitor cannot see would convey nothing.

const SEARCH_CHAR = /[\p{L}\p{N}]/u;

/**
 * Normalize a string exactly like normalizeForSearch, while remembering which
 * source range every normalized character came from. Needed because the search
 * strips punctuation and spaces: a match found in the normalized text has to be
 * mapped back onto the original string before it can be marked.
 * @param {string} source
 * @returns {{ normalized: string, map: {start: number, end: number}[] }}
 */
function normalizeWithMap(source) {
  const chars = [];
  const map = [];
  let index = 0;
  for (const char of source) {
    const start = index;
    index += char.length;
    if (!SEARCH_CHAR.test(char)) continue;
    // Upper-casing can expand a character (ß -> SS); both outputs point back at
    // the same source range.
    for (const upper of char.toUpperCase()) {
      chars.push(upper);
      map.push({ start, end: index });
    }
  }
  return { normalized: chars.join(""), map };
}

/**
 * Best alignment of `query` against any contiguous part of `target` (both
 * already normalized), as `[targetIndex, class]` pairs where class 1 means the
 * characters are identical and class 2 means an edit (substitution) was needed.
 * Target characters inserted by the alignment are not returned: they are not
 * part of the query, so they stay unmarked.
 *
 * This is the same free-start DP as fuzzySubstringDistance, without the OSA
 * transposition step, kept separate so the matcher stays untouched.
 * @param {string} query
 * @param {string} target
 * @returns {[number, number][]}
 */
function fuzzyAlignment(query, target) {
  const m = query.length;
  const n = target.length;
  if (!m || !n) return [];

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) dp[i][0] = i;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = query[i - 1] === target[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j - 1] + cost,
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
      );
    }
  }

  // The last row may start matching anywhere, so the best end is the minimum.
  // Ties go to the rightmost cell: it is the one that keeps the most of the
  // query inside the marked span (picking the earliest could drop trailing
  // characters and mark only a prefix).
  let end = 1;
  for (let j = 2; j <= n; j++) {
    if (dp[m][j] <= dp[m][end]) end = j;
  }

  const marks = [];
  let i = m;
  let j = end;
  while (i > 0 && j > 0) {
    const cost = query[i - 1] === target[j - 1] ? 0 : 1;
    if (dp[i][j] === dp[i - 1][j - 1] + cost) {
      marks.push([j - 1, cost === 0 ? 1 : 2]);
      i--;
      j--;
    } else if (dp[i][j] === dp[i - 1][j] + 1) {
      i--; // query character deleted: no target character to mark
    } else {
      j--; // target character inserted: outside the query, left plain
    }
  }
  return marks;
}

function markRange(classes, range, cls) {
  for (let index = range.start; index < range.end; index++) {
    if (classes[index] < cls) classes[index] = cls;
  }
}

/**
 * Split displayed text into renderable segments for search highlighting.
 *
 * A strict (punctuation/space-insensitive substring) match marks the whole run
 * with `fuzzy: false`. Text that only the typo-tolerant pass matches is aligned
 * character by character instead: identical characters keep the strict style,
 * the characters reached through an edit get `fuzzy: true`, so an approximate
 * match never reads as an exact one. Unmatched text is returned as one plain
 * segment, which is also what a query that the text does not contain yields
 * (e.g. a record matched through an alias or file name).
 *
 * @param {string|null|undefined} text - displayed string
 * @param {string} query - raw query typed by the visitor
 * @returns {{ text: string, matched: boolean, fuzzy: boolean }[]}
 */
export function highlightSegments(text, query) {
  const source = text == null ? "" : String(text);
  const plain = [{ text: source, matched: false, fuzzy: false }];
  const q = query == null ? "" : String(query).trim();
  if (!source || !q) return plain;

  const nQuery = normalizeForSearch(q);
  if (!nQuery) return plain;

  const { normalized, map } = normalizeWithMap(source);
  if (!normalized) return plain;

  const classes = new Array(source.length).fill(0);
  let strictStart = normalized.indexOf(nQuery);
  if (strictStart >= 0) {
    // Every occurrence in the displayed value is marked, not only the first:
    // a query can name a word a title repeats.
    while (strictStart >= 0) {
      for (let index = strictStart; index < strictStart + nQuery.length; index++) {
        markRange(classes, map[index], 1);
      }
      strictStart = normalized.indexOf(nQuery, strictStart + nQuery.length);
    }
  } else if (fuzzyMatch(source, q)) {
    for (const [targetIndex, cls] of fuzzyAlignment(nQuery, normalized)) {
      const range = map[targetIndex];
      if (range) markRange(classes, range, cls);
    }
  }
  if (classes.every((cls) => cls === 0)) return plain;

  const segments = [];
  let start = 0;
  let current = classes[0];
  for (let index = 1; index <= source.length; index++) {
    const next = index < source.length ? classes[index] : -1;
    if (next === current) continue;
    segments.push({
      text: source.slice(start, index),
      matched: current !== 0,
      fuzzy: current === 2,
    });
    start = index;
    current = next;
  }
  return segments;
}

/**
 * Two-pass filtering for catalog pages.
 *
 * Pass 1 evaluates `predicate(item, false)`, where text fields use
 * `normalizedIncludes` (punctuation/space-insensitive but no edit distance).
 * Pass 2 is only run when text search is active and pass 1 returned fewer than
 * FUZZY_FALLBACK_THRESHOLD items; it re-evaluates the same predicate with
 * `fuzzy = true`, allowing the small typo tolerance in `fuzzyMatch`.
 *
 * The threshold is applied to the final result of the predicate, so other
 * active filters (year, type, tags, ...) are taken into account. Strict matches
 * are collected first and fuzzy-only matches follow; pages may sort the merged
 * result afterwards. `fuzzy` tells legacy pages that expand one entry into
 * several rows which matcher their expansion step should use.
 *
 * @template T
 * @param {T[]} items
 * @param {(item: T, fuzzy: boolean) => boolean} predicate
 * @param {{ enabled?: boolean, threshold?: number }} [options]
 *   `enabled` defaults to true; pass false when no free-text query is present.
 * @returns {{ items: T[], fuzzy: boolean }}
 */
export function searchWithFuzzyFallback(items, predicate, {
  enabled = true,
  threshold = FUZZY_FALLBACK_THRESHOLD,
} = {}) {
  const strict = [];
  for (const item of items) {
    if (predicate(item, false)) strict.push(item);
  }
  const fuzzy = shouldUseFuzzyFallback(strict.length, enabled, threshold);
  if (!fuzzy) return { items: strict, fuzzy: false };

  const strictSet = new Set(strict);
  const fuzzyOnly = [];
  for (const item of items) {
    if (strictSet.has(item)) continue;
    if (predicate(item, true)) fuzzyOnly.push(item);
  }
  return { items: strict.concat(fuzzyOnly), fuzzy: true };
}
