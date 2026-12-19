import { ref, computed, watch, onScopeDispose } from "vue";
import { getDefaultSort, getDisplayMode, getNextCatalogSort, setDisplayModeCard, setDisplayModeLine } from "./GlobalSettingsUtil.js";
import { readSearchParam, writePageParam, writeSearchParam } from "./UrlParams.js";
import { usePaginationState } from "./usePagination.js";
import { fuzzyMatch, normalizedIncludes, searchWithFuzzyFallback } from "./SearchUtil.js";
import { cycleTriState, matchTagStates, matchTriStates } from "./TagUtil.js";

/**
 * Catalog state for the redesigned list pages.
 *
 * Every catalog page (fangames, MW levels, assets, Softendo) shares one
 * interaction model:
 *
 *  - two independent text searches: title (titles and aliases, fuzzy with typo
 *    tolerance, plus exact file-name matches) and author (fuzzy);
 *  - multi-select facets and a tri-state tag filter, rendered as an always-open
 *    secondary sidebar rather than hidden dropdowns. Facets are multi-select
 *    because narrowing a 600-record catalog is rarely a single choice — you
 *    often want "Windows or Linux" in one pass; exclude-capable facets use the
 *    same tri-state map and matching rules as tags;
 *  - a date filter with two mutually exclusive modes: whole-year, or an exact
 *    range down to the day. They are exclusive because combining them produces
 *    ranges that are hard to reason about ("2021–2023 but also 2019-05-02");
 *    one control, one answer. Catalogs with year-only data can supply a
 *    `getYears` function and use `dateFilter: "year"`.
 *
 * Facets are declarative: `{ key, label, options: [{ value, label, count }],
 * test(record, value) }`. Passing `facets` as a getter keeps option labels in
 * sync with the current language.
 */
export function useCatalog({
  records,
  titleFields,
  // Structured values (file names) that must match exactly after normalization:
  // the legacy list pages deliberately keep them out of the typo fallback, so a
  // typo cannot drag in an unrelated build.
  exactFields = [],
  authorFields,
  facets = [],
  sorters = [],
  defaultSort = null,
  tags = null,
  labels = {},
  dateFilter = true,
  getYears = (record) => record.date ? [record.date.getFullYear()] : [],
}) {
  const resolveFacets = () => (typeof facets === "function" ? facets() : facets);
  const facetDefs = computed(resolveFacets);
  // Tags may also be a getter so the synthetic "Untagged" label can follow the
  // current language instead of being frozen when the catalog is created.
  const resolveTags = () => (typeof tags === "function" ? tags() : tags);
  // Same for the pill prefixes ("Year 2020" / "年份 2020"): a language switch
  // must not leave the old wording on the active-filter pills until a reload.
  const resolveLabels = () => (typeof labels === "function" ? labels() : labels);
  function recordTagsFor(record, config = resolveTags()) {
    if (!config) return null;
    if (typeof config === "object" && typeof config.getRecordTags === "function") {
      return config.getRecordTags(record);
    }
    return record.tags || [];
  }

  // The two topbar searches are mirrored in the address bar (`?q=` for titles,
  // `?author=` for authors), so any search result can be shared as a link and
  // restored on reload, the way a Google search URL keeps its query. Both are
  // seeded from the URL here; writeSearchParam keeps them in step below.
  const query = ref(readSearchParam("q"));
  const authorQuery = ref(readSearchParam("author"));
  // { facetKey: { value: "or" | "and" | "not" } } — same tri-state map shape
  // as tagStates. Facets with `excludeable` cycle through all three states;
  // others only use "or" (selected) and toggle off.
  const facetStates = ref({});
  const tagStates = ref({});
  // "list" | "cards". Starts from the remembered choice (the shared
  // `displayMode` setting), so switching catalogs or reloading keeps the view.
  const view = ref(getDisplayMode() === "card" ? "cards" : "list");
  const sort = ref(defaultSort ? { field: defaultSort.field, asc: defaultSort.asc } : { field: null, asc: true });

  // The settings drawer can change the global default sort while a catalog is
  // open. Apply it at once instead of on the next page load, skipping fields this
  // catalog does not offer.
  function configuredDefaultSort(value = getDefaultSort().value) {
    const match = /^(name|author|date)_(asc|desc)$/.exec(String(value || ""));
    if (!match) return null;
    const field = match[1];
    if (!sorters.some((sorter) => sorter.field === field)) return null;
    return { field, asc: match[2] === "asc" };
  }
  watch(getDefaultSort(), (value) => {
    const next = configuredDefaultSort(value);
    if (next) sort.value = next;
  });
  const activeId = ref(null);
  // Stable id so form labels in the filter pane can point at their inputs.
  const uid = Math.random().toString(36).slice(2, 8);

  // ── date filter ────────────────────────────────────────────
  // mode: "year" | "range". Year picks one or more whole years; range takes two
  // ISO dates (inclusive). Only one mode is ever active.
  // Image-count filter, single choice: "all" | "with" | "single" | "multi" |
  // "none". The logo banner is artwork, not a screenshot, so it never counts.
  const imageFilter = ref("all");
  const dateMode = ref("year");
  const filterYears = ref([]);
  const rangeFrom = ref("");
  const rangeTo = ref("");

  // Labels are supplied by the page so the composable stays language-agnostic.
  const yearLabel = computed(() => resolveLabels().year || "");
  const rangeLabel = computed(() => resolveLabels().range || "");

  function setDateMode(mode) {
    if (mode === "range" && dateFilter !== true) return;
    if (mode === dateMode.value) return;
    dateMode.value = mode;
    // Clear the other mode so a hidden filter can never keep filtering.
    if (mode === "year") {
      rangeFrom.value = "";
      rangeTo.value = "";
    } else {
      filterYears.value = [];
    }
  }

  function toggleYear(value) {
    if (!value) {
      filterYears.value = [];
      return;
    }
    const set = new Set(filterYears.value);
    if (set.has(value)) set.delete(value);
    else set.add(value);
    filterYears.value = Array.from(set);
  }

  function setRange(from, to) {
    rangeFrom.value = from || "";
    rangeTo.value = to || "";
  }

  function clearDate() {
    filterYears.value = [];
    rangeFrom.value = "";
    rangeTo.value = "";
  }

  const hasYearFilter = computed(() => dateFilter && dateMode.value === "year" && filterYears.value.length > 0);
  const hasRangeFilter = computed(() => dateFilter === true && dateMode.value === "range" && (!!rangeFrom.value || !!rangeTo.value));
  const hasDateFilter = computed(() => hasYearFilter.value || hasRangeFilter.value);

  function countYears(list) {
    const counts = new Map();
    for (const record of list) {
      for (const value of getYears(record)) {
        const year = String(value);
        counts.set(year, (counts.get(year) || 0) + 1);
      }
    }
    return counts;
  }

  const yearCounts = computed(() => countYears(records.value));
  const yearOptions = computed(() => [...yearCounts.value.keys()].sort((a, b) => Number(b) - Number(a)));

  // Earliest/latest dates present, so the range inputs can hint real bounds.
  const dateBounds = computed(() => {
    let min = null;
    let max = null;
    for (const record of records.value) {
      const date = record.date;
      if (!date) continue;
      if (!min || date < min) min = date;
      if (!max || date > max) max = date;
    }
    const iso = (date) => {
      if (!date) return "";
      const pad = (value) => String(value).padStart(2, "0");
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    };
    return { min: iso(min), max: iso(max) };
  });

  function matchesDate(record) {
    if (!hasDateFilter.value) return true;
    if (hasYearFilter.value) {
      return getYears(record).some((year) => filterYears.value.includes(String(year)));
    }
    if (!record.date) return false;
    // Compare calendar days, not instants: a record released at 23:00 on the
    // "to" date must still match.
    const pad = (value) => String(value).padStart(2, "0");
    const day = `${record.date.getFullYear()}-${pad(record.date.getMonth() + 1)}-${pad(record.date.getDate())}`;
    if (rangeFrom.value && day < rangeFrom.value) return false;
    if (rangeTo.value && day > rangeTo.value) return false;
    return true;
  }

  // ── facets / tags ──────────────────────────────────────────
  for (const facet of resolveFacets()) {
    facetStates.value[facet.key] = {};
  }

  function facetHasSelection(key) {
    return Object.keys(facetStates.value[key] || {}).length > 0;
  }

  function facetState(key, value) {
    return (facetStates.value[key] || {})[value] || null;
  }

  const tagList = computed(() => {
    const tagConfig = resolveTags();
    if (!tagConfig) return [];
    const counts = new Map();
    const labels = new Map();
    // "Untagged" is a synthetic bucket rather than a YAML tag, so its display
    // name comes from the page's localization, not the tag dictionary.
    const untaggedLabel = typeof tagConfig === "object" && tagConfig.untaggedLabel
      ? tagConfig.untaggedLabel
      : "Untagged";

    for (const record of records.value) {
      const recordTags = recordTagsFor(record, tagConfig);
      if (recordTags == null) continue;
      if (recordTags.length === 0) {
        counts.set("Untagged", (counts.get("Untagged") || 0) + 1);
        if (!labels.has("Untagged")) labels.set("Untagged", untaggedLabel);
      }
      for (const tag of recordTags) {
        counts.set(tag.key, (counts.get(tag.key) || 0) + 1);
        // Display the localized label (records already carry it); the raw key
        // stays the filter identity so toggling is language-independent.
        if (!labels.has(tag.key)) labels.set(tag.key, tag.label || tag.key);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => (a[0] === "Untagged" ? 1 : b[0] === "Untagged" ? -1 : a[0].localeCompare(b[0])))
      .map(([tag, count]) => ({ tag, label: labels.get(tag) || tag, count }));
  });

  const activeTagCount = computed(() => Object.keys(tagStates.value).length);
  const tagLabel = computed(() => {
    const config = resolveTags();
    return config && typeof config === "object" && config.label ? config.label : "";
  });
  const tagHint = computed(() => {
    const config = resolveTags();
    return config && typeof config === "object" && config.hint ? config.hint : "";
  });

  const activeFacets = computed(() => {
    const active = [];
    for (const facet of facetDefs.value) {
      for (const [value, state] of Object.entries(facetStates.value[facet.key] || {})) {
        const option = facet.options.find((o) => o.value === value);
        const marker = state === "and" ? "+ " : state === "not" ? "− " : "";
        active.push({
          type: "facet",
          key: facet.key,
          value,
          state,
          label: `${facet.label}: ${marker}${option ? option.label : value}`,
        });
      }
    }
    if (hasYearFilter.value) {
      // Selecting many years (up to every year in the catalog) produced a pill
      // listing each of them, which overflowed the results bar. A large
      // selection is summarised as its range instead.
      const yearsAsc = filterYears.value.map(Number).sort((a, b) => a - b);
      const summary = yearsAsc.length > 4
        ? `${yearsAsc[0]}–${yearsAsc[yearsAsc.length - 1]}`
        : yearsAsc.join(", ");
      active.push({ type: "date", key: "date", label: `${yearLabel.value}${summary}` });
    }
    if (hasRangeFilter.value) {
      const from = rangeFrom.value || "…";
      const to = rangeTo.value || "…";
      active.push({ type: "date", key: "date", label: `${rangeLabel.value}${from} – ${to}` });
    }
    // Tag pills carry the same +/− markers as the chips themselves, with the
    // same breathing room between marker and name. The display name must come
    // from the localized tag list: the raw key stays the filter identity.
    const tagLabels = new Map(tagList.value.map((item) => [item.tag, item.label]));
    for (const [tag, state] of Object.entries(tagStates.value)) {
      const marker = state === "not" ? "−" : state === "and" ? "+" : "";
      const name = tagLabels.get(tag) || tag;
      active.push({ type: "tag", key: tag, state, label: marker ? `${marker} ${name}` : name });
    }
    return active;
  });

  function recordTagKeys(recordTags) {
    return recordTags?.length ? recordTags.map((tag) => tag.key) : ["Untagged"];
  }

  // ── search ─────────────────────────────────────────────────
  // Free-text fields use `normalizedIncludes` for the first pass and
  // `fuzzyMatch` only for the typo-rescue pass. Structured fields (file names)
  // always use the strict normalized check, exactly like the legacy catalogs.
  function fieldsMatch(record, fields, needle, matcher) {
    for (const getter of fields) {
      const value = typeof getter === "function" ? getter(record) : record[getter];
      if (value == null) continue;
      if (Array.isArray(value)) {
        if (value.some((item) => item != null && matcher(item, needle))) return true;
      } else if (matcher(value, needle)) {
        return true;
      }
    }
    return false;
  }

  // Every picture a record ships, its logo banner excluded. `galleryImages` is
  // the work's full set (every version's title screen plus the showcases) and is
  // preferred over `images`, which a multi-version record keeps for the selected
  // build only.
  function imageList(record) {
    if (!record) return [];
    const list = Array.isArray(record.galleryImages) && record.galleryImages.length
      ? record.galleryImages
      : (Array.isArray(record.images) ? record.images : []);
    const logo = record.logoImage || null;
    const urls = list.filter((url) => url && url !== logo);
    if (!urls.length && record.image && record.image !== logo) urls.push(record.image);
    return urls;
  }

  // One switch for "has pictures / exactly one / several / none", as a single
  // choice so the four states cannot contradict each other.
  function matchesImageFilter(record) {
    const mode = imageFilter.value;
    if (mode === "all") return true;
    const count = imageList(record).length;
    if (mode === "none") return count === 0;
    if (mode === "single") return count === 1;
    if (mode === "multi") return count > 1;
    return count > 0;
  }

  function collectMatches(states, { ignoreFacet, ignoreYears = false, facetOverrides = null } = {}) {
    const titleNeedle = query.value.trim();
    const authorNeedle = authorQuery.value.trim();
    const activeFacetEntries = [];
    for (const facet of facetDefs.value) {
      if (facet.key === ignoreFacet) continue;
      // `facetOverrides` lets option counts evaluate a facet with only some of
      // its states (e.g. AND narrows counts while OR / NOT do not).
      const selection = (facetOverrides && facetOverrides[facet.key])
        || facetStates.value[facet.key] || {};
      if (Object.keys(selection).length) {
        activeFacetEntries.push({ facet, selection });
      }
    }
    const applyDateFilter = !ignoreYears || !hasYearFilter.value;

    const hasTextSearch = !!titleNeedle || !!authorNeedle;
    const tagConfig = resolveTags();
    const hasTagFilter = tagConfig && Object.keys(states).length > 0;
    return searchWithFuzzyFallback(records.value, (record, fuzzy) => {
      const textMatcher = fuzzy ? fuzzyMatch : normalizedIncludes;
      if (titleNeedle
        && !fieldsMatch(record, titleFields, titleNeedle, textMatcher)
        && !fieldsMatch(record, exactFields, titleNeedle, normalizedIncludes)) return false;
      if (authorNeedle && !fieldsMatch(record, authorFields, authorNeedle, textMatcher)) return false;
      for (const { facet, selection } of activeFacetEntries) {
        if (!matchTriStates(selection, (value) => facet.test(record, value))) return false;
      }
      if (!matchesImageFilter(record)) return false;
      if (hasTagFilter) {
        const recordTags = recordTagsFor(record, tagConfig);
        if (recordTags == null || !matchTagStates(recordTagKeys(recordTags), states)) return false;
      }
      if (applyDateFilter && !matchesDate(record)) return false;
      return true;
    }, { enabled: hasTextSearch }).items;
  }

  const matchingRecords = computed(() => collectMatches(tagStates.value));
  const filtered = computed(() => {
    let list = matchingRecords.value;

    const field = sort.value.field;
    if (field) {
      const sorter = sorters.find((s) => s.field === field);
      if (sorter) {
        const direction = sort.value.asc ? 1 : -1;
        const compareDescending = sort.value.asc ? null : sorter.compareDescending;
        list = [...list].sort((a, b) => {
          const primary = compareDescending ? compareDescending(a, b) : direction * sorter.compare(a, b);
          if (primary !== 0) return primary;
          // A sorter may name its own tie-break (e.g. "keep the default order
          // inside a group"). It runs in its own direction, not the toggled one:
          // flipping the primary column must not also flip the ties.
          return sorter.tiebreak ? sorter.tiebreak(a, b) : 0;
        });
      }
    }
    return list;
  });

  function recordsForFacetCount(facet) {
    if (facet.as === "chips" && facetHasSelection(facet.key)) {
      // Only AND narrows option counts; OR and NOT keep the other counts intact.
      const andOnly = Object.fromEntries(
        Object.entries(facetStates.value[facet.key] || {}).filter(([, state]) => state === "and"),
      );
      if (!Object.keys(andOnly).length) {
        return collectMatches(tagStates.value, { ignoreFacet: facet.key });
      }
      return collectMatches(tagStates.value, {
        facetOverrides: { [facet.key]: andOnly },
      });
    }
    return matchingRecords.value;
  }

  const filteredYearCounts = computed(() => countYears(hasYearFilter.value
    ? collectMatches(tagStates.value, { ignoreYears: true })
    : matchingRecords.value));
  const filteredTagCounts = computed(() => {
    const counts = new Map();
    // 标签计数只受“与”状态约束；“或”状态不参与收窄，保持其他标签的原数字。
    // 仅当存在“与”标签（或“非”标签）时才重算，否则直接复用当前匹配结果。
    const hasOrTag = Object.values(tagStates.value).includes("or");
    const baseStates = {};
    for (const [tag, state] of Object.entries(tagStates.value)) {
      if (state === "or") continue;
      baseStates[tag] = state;
    }
    const baseRecords = hasOrTag ? collectMatches(baseStates) : matchingRecords.value;
    for (const record of baseRecords) {
      const recordTags = recordTagsFor(record);
      if (recordTags == null) continue;
      for (const tag of new Set(recordTagKeys(recordTags))) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    for (const [tag, state] of Object.entries(tagStates.value)) {
      if (state !== "not") continue;
      const remainingStates = { ...tagStates.value };
      delete remainingStates[tag];
      const excluded = collectMatches(remainingStates)
        .filter((record) => {
          const recordTags = recordTagsFor(record);
          return recordTags != null && recordTagKeys(recordTags).includes(tag);
        });
      counts.set(tag, excluded.length);
    }
    return counts;
  });

  // ── mutators ───────────────────────────────────────────────
  function setQuery(value) {
    query.value = value;
  }

  function setAuthorQuery(value) {
    authorQuery.value = value;
  }

  function toggleFacet(key, value) {
    const facet = facetDefs.value.find((item) => item.key === key);
    const current = facetStates.value[key] || {};
    // Exclude-capable facets use the full tri-state cycle; others toggle OR on/off.
    const options = facet && facet.excludeable ? undefined : { allowAnd: false, allowNot: false };
    const next = cycleTriState(current, value, options);
    facetStates.value = { ...facetStates.value, [key]: next };
  }

  function setFacet(key, value) {
    facetStates.value = { ...facetStates.value, [key]: value ? { [value]: "or" } : {} };
  }

  // Remove one value without cycling (used by result pills).
  function removeFacet(key, value) {
    const next = { ...(facetStates.value[key] || {}) };
    delete next[value];
    facetStates.value = { ...facetStates.value, [key]: next };
  }

  function clearFacet(key) {
    facetStates.value = { ...facetStates.value, [key]: {} };
  }

  function setView(value) {
    view.value = value === "cards" ? "cards" : "list";
    // Remembered across catalogs, reloads and browser restarts through the
    // shared setting both designs read, so each visitor keeps their own view.
    if (view.value === "cards") setDisplayModeCard();
    else setDisplayModeLine();
  }

  function toggleView() {
    setView(view.value === "cards" ? "list" : "cards");
  }

  function setActive(id) {
    activeId.value = id == null ? null : id;
  }

  function clearAll() {
    query.value = "";
    authorQuery.value = "";
    facetStates.value = Object.fromEntries(facetDefs.value.map((facet) => [facet.key, {}]));
    tagStates.value = {};
    imageFilter.value = "all";
    clearDate();
  }

  function clearFacets() {
    facetStates.value = Object.fromEntries(facetDefs.value.map((facet) => [facet.key, {}]));
  }

  function toggleSort(field) {
    const sorter = sorters.find((s) => s.field === field);
    // Most columns read best smallest-first (A→Z, oldest→newest). A sorter can ask
    // for the opposite with `firstAsc: false`, which the version-count column does:
    // "which work has the most builds" is the question it answers. The cycle is
    // still the same three steps — first direction, reversed, back to the default.
    const firstAsc = !(sorter && sorter.firstAsc === false);
    // Third click returns to the default order. When the current order already
    // *is* the default (the default setting can be a descending sort such as
    // date_desc), that would be a no-op, so the click falls back to the first
    // direction instead of appearing dead.
    const fallback = configuredDefaultSort()
      || (defaultSort ? { field: defaultSort.field, asc: defaultSort.asc } : { field: null, asc: true });
    sort.value = getNextCatalogSort(sort.value, fallback, field, firstAsc);
  }

  function cycleTag(tag) {
    tagStates.value = cycleTriState(tagStates.value, tag);
  }

  function removeTag(tag) {
    if (!(tag in tagStates.value)) return;
    const next = { ...tagStates.value };
    delete next[tag];
    tagStates.value = next;
  }

  function clearTags() {
    tagStates.value = {};
  }

  const isFiltered = computed(() => !!query.value.trim()
    || !!authorQuery.value.trim()
    || imageFilter.value !== "all"
    || activeFacets.value.length > 0
    || hasDateFilter.value);

  const count = computed(() => filtered.value.length);
  const total = computed(() => records.value.length);

  // ── pagination ─────────────────────────────────────────────
  const { page, pageSize, pageCount, paged: pageRecords, setPage, resetForList, clampPage } = usePaginationState(filtered);

  // The page a record sits on, so an opened record can be kept in view.
  function pageOfRecord(list, id) {
    if (!pageSize.value) return 1;
    const index = list.findIndex((record) => record.id === id);
    return index < 0 ? 1 : Math.floor(index / pageSize.value) + 1;
  }

  // Keep the address in step with the visible page so a reload or a copied link
  // returns to the same page (both designs read it back through UrlParams.js).
  watch(page, writePageParam);
  watch(pageSize, clampPage);

  // Keep the address in step with the topbar searches too; an emptied box drops
  // its parameter so a shared link never carries a stale keyword.
  watch(query, (value) => writeSearchParam("q", value));
  watch(authorQuery, (value) => writeSearchParam("author", value));

  // Closing a drawer from the UI unwinds its back-guard sentinel with
  // history.back(). That traversal restores the URL its page entry carried
  // before the drawer opened, rolling back search params written while the
  // drawer was open — e.g. "View all works by this author" empties the title box
  // and sets `?author=`, yet the address bar would end up with the old `?q=`
  // and no `?author=`. Once the traversal has landed, write the current search
  // state back so the address bar matches the results on screen.
  let searchUrlTimer = null;
  const pagePath = typeof window === "undefined" ? "" : window.location.pathname;
  function syncSearchUrl() {
    if (typeof window === "undefined" || window.location.pathname !== pagePath) return;
    if (searchUrlTimer !== null) clearTimeout(searchUrlTimer);
    searchUrlTimer = setTimeout(() => {
      searchUrlTimer = null;
      if (window.location.pathname !== pagePath) return;
      writeSearchParam("q", query.value);
      writeSearchParam("author", authorQuery.value);
    }, 0);
  }
  if (typeof window !== "undefined") {
    window.addEventListener("popstate", syncSearchUrl);
    onScopeDispose(() => {
      window.removeEventListener("popstate", syncSearchUrl);
      if (searchUrlTimer !== null) {
        clearTimeout(searchUrlTimer);
        searchUrlTimer = null;
      }
    });
  }

  // Deep links and the random button can open a record from any page; showing
  // its page makes the highlighted row findable in the list behind the drawer.
  watch(activeId, (id) => {
    if (id == null) return;
    page.value = pageOfRecord(filtered.value, id);
  });

  // A filtered-out record must not stay open with stale content.
  watch(filtered, (list) => {
    resetForList(list);
    if (activeId.value == null) return;
    if (!list.some((record) => record.id === activeId.value)) {
      activeId.value = null;
    } else {
      page.value = pageOfRecord(list, activeId.value);
    }
  });

  return {
    uid,
    // search
    query,
    authorQuery,
    setQuery,
    setAuthorQuery,
    // facets & tags
    facetStates,
    facetState,
    facetDefs,
    recordsForFacetCount,
    tagStates,
    tagList,
    tagLabel,
    tagHint,
    filteredTagCounts,
    activeTagCount,
    activeFacets,
    toggleFacet,
    setFacet,
    removeFacet,
    clearFacet,
    cycleTag,
    removeTag,
    clearTags,
    clearFacets,
    // date
    imageFilter,
    imageCount: (record) => imageList(record).length,
    dateFilter,
    dateMode,
    filterYears,
    rangeFrom,
    rangeTo,
    yearOptions,
    yearCounts,
    filteredYearCounts,
    dateBounds,
    hasDateFilter,
    hasYearFilter,
    hasRangeFilter,
    setDateMode,
    toggleYear,
    setRange,
    clearDate,
    // sort / view / selection
    sort,
    toggleSort,
    view,
    setView,
    toggleView,
    activeId,
    setActive,
    // results
    filtered,
    pageRecords,
    page,
    pageCount,
    setPage,
    count,
    total,
    isFiltered,
    allRecords: records,
    clearAll,
  };
}
