import { ref, computed, watch } from "vue";
import { getPageSize } from "./GlobalSettingsUtil.js";
import { readPageParam, writePageParam } from "./UrlParams.js";

/** Shared page state. Each catalog registers its watchers in catalog order. */
export function usePaginationState(list, options = {}) {
  const pageSize = options.pageSize || getPageSize();
  const syncUrl = options.syncUrl !== false;
  // The list is filled asynchronously after the page mounts, so the page named
  // by the URL is held here until the first non-empty result arrives.
  const requestedPage = syncUrl ? readPageParam() : 1;
  const page = ref(requestedPage);
  let pageFromUrlPending = requestedPage > 1;

  const total = computed(() => list.value.length);

  const pageCount = computed(() => {
    if (!pageSize.value) return 1;
    return Math.max(1, Math.ceil(total.value / pageSize.value));
  });

  const paged = computed(() => {
    if (!pageSize.value) return list.value;
    const start = (page.value - 1) * pageSize.value;
    return list.value.slice(start, start + pageSize.value);
  });

  function setPage(value) {
    const next = Math.floor(Number(value) || 1);
    page.value = Math.min(Math.max(1, next), pageCount.value);
  }

  // A new filter, search or sort result starts over from the first page — but
  // the list arriving for the first time keeps the page the URL asked for.
  function resetForList(items) {
    if (pageFromUrlPending && items.length > 0) {
      pageFromUrlPending = false;
      page.value = Math.min(requestedPage, pageCount.value);
    } else {
      page.value = 1;
    }
  }

  // A larger page size can leave the index past the end of the list.
  function clampPage() {
    page.value = Math.min(page.value, pageCount.value);
  }

  return { page, pageSize, pageCount, paged, setPage, resetForList, clampPage };
}

/** Client-side pagination for the classic catalog pages. */
export function usePagination(list, options = {}) {
  const { page, pageSize, pageCount, paged, setPage, resetForList, clampPage } = usePaginationState(list, options);
  watch(list, resetForList);
  watch(pageSize, clampPage);
  if (options.syncUrl !== false) watch(page, writePageParam);

  return { page, pageCount, paged, setPage };
}
