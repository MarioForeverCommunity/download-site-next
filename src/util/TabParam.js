// 首页（简体中文）的 tab 以 `?tab=<id>` 同步到地址：用户点击 tab 时才写入，
// 因此直接打开首页（默认 tab）地址保持干净。写入一律用 replaceState 并保留
// design / lang / id 等其它查询参数，避免冲掉直达链接或设计选择。其它语言
// 没有 tab，页面切到非简体中文时用 `clearTabParam()` 清掉遗留参数。
const TAB_PARAM = "tab";

/**
 * URL 指定的 tab，缺省或不是当前页面的合法 id 时返回 fallback。
 *
 * @param {string[]} validIds - 当前页面拥有的 tab id
 * @param {string} fallback - 默认 tab
 * @returns {string}
 */
export function readTabParam(validIds, fallback) {
  if (typeof window === "undefined") return fallback;
  const value = new URLSearchParams(window.location.search).get(TAB_PARAM);
  return validIds.includes(value) ? value : fallback;
}

/**
 * 把当前 tab 写回地址。包括默认 tab，因为这是用户主动选择的结果；值未变化
 * 时不触碰历史记录。
 *
 * @param {string} tabId - 当前显示的 tab
 */
export function writeTabParam(tabId) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (url.searchParams.get(TAB_PARAM) === tabId) return;
  url.searchParams.set(TAB_PARAM, tabId);
  window.history.replaceState(window.history.state, "", url.toString());
}

/**
 * 移除 tab 参数：切到非简体中文界面（没有 tab）时调用，让地址与内容一致。
 */
export function clearTabParam() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has(TAB_PARAM)) return;
  url.searchParams.delete(TAB_PARAM);
  window.history.replaceState(window.history.state, "", url.toString());
}
