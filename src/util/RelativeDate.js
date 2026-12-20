import { dataLangOf, tFor } from "../i18n/index.js";
import { toDate } from "./DateUtil.js";

/**
 * Age of a date in everyday words ("今天", "3 天前", "1 年 2 个月前").
 *
 * Details show this next to the exact date, so a reader can tell at a glance
 * whether a work is recent. The span is assembled from unit messages so each
 * language can inflect them on its own.
 */
function formatRelativeDate(date, locale) {
  const target = toDate(date);
  if (!target) return "";
  const today = new Date();
  const start = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffDays = Math.round((now - start) / 86400000);
  if (diffDays <= 0) return tFor(locale, "detail.relative.today");
  if (diffDays === 1) return tFor(locale, "detail.relative.yesterday");

  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const parts = [];
  if (years > 0) parts.push(tFor(locale, "detail.relative.years", { n: years }));
  if (months > 0) parts.push(tFor(locale, "detail.relative.months", { n: months }));
  if (years === 0 && days > 0) parts.push(tFor(locale, "detail.relative.days", { n: days }));
  const span = parts.join(" ").trim();
  return span ? tFor(locale, "detail.relative.ago", { span }) : tFor(locale, "detail.relative.today");
}

export function withRelativeDate(text, date, locale) {
  const relative = formatRelativeDate(date, locale);
  if (!relative) return text;
  return dataLangOf(locale) === "zh" ? `${text}（${relative}）` : `${text} (${relative})`;
}
