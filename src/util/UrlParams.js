function readParam(key) {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(key);
}

function replaceParam(key, value, remove = false) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (url.searchParams.get(key) === (remove ? null : value)) return;
  if (remove) url.searchParams.delete(key);
  else url.searchParams.set(key, value);
  window.history.replaceState(window.history.state, "", url.toString());
}

/**
 * 移除已应用的隐式参数（design / lang 等），保留其余查询参数、hash 与历史状态。
 * 这些参数只用于进入页面时传递设置，应用后不应留在地址栏。
 */
export function clearImplicitParams(keys) {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    let changed = false;
    for (const key of keys) {
      if (!url.searchParams.has(key)) continue;
      url.searchParams.delete(key);
      changed = true;
    }
    if (!changed) return;
    window.history.replaceState(window.history.state, "", url.toString());
  } catch (_e) {
    // 非 http(s) 环境：忽略地址栏清理，设置仍已生效。
  }
}

/** 新版顶部搜索框的关键词（标题 / 作者），空字符串表示未填写。 */
export function readSearchParam(key) {
  return (readParam(key) || "").trim();
}

/** 搜索词写入地址栏以便分享；空值移除参数，其余查询参数与历史状态保留。 */
export function writeSearchParam(key, value) {
  const text = String(value ?? "").trim();
  replaceParam(key, text, !text);
}

/** 目录页码缺省或非法时按第 1 页处理。 */
export function readPageParam() {
  const value = Math.floor(Number(readParam("page")));
  return Number.isFinite(value) && value >= 1 ? value : 1;
}

/** 第 1 页省略参数，其它查询参数和历史状态保留。 */
export function writePageParam(page) {
  const next = Math.max(1, Math.floor(Number(page) || 1));
  replaceParam("page", String(next), next === 1);
}

/** 只接受当前页面提供的标签页 ID。 */
export function readTabParam(validIds, fallback) {
  if (typeof window === "undefined") return fallback;
  const value = readParam("tab");
  return validIds.includes(value) ? value : fallback;
}

/** 用户主动选择默认标签页时也写入参数。 */
export function writeTabParam(tabId) {
  replaceParam("tab", tabId);
}

/** 切到没有标签页的语言时移除该参数。 */
export function clearTabParam() {
  replaceParam("tab", null, true);
}
