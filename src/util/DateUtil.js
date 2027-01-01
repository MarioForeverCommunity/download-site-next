export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatLocalDate(value) {
  const date = toDate(value);
  if (!date) return "";
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatLocalDateTime(value, { seconds = false } = {}) {
  const date = toDate(value);
  if (!date) return "";
  const pad = (part) => String(part).padStart(2, "0");
  const datePart = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const timePart = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return seconds ? `${datePart} ${timePart}:${pad(date.getSeconds())}` : `${datePart} ${timePart}`;
}

export function formatIsoDate(value) {
  return formatLocalDate(value);
}

const RECENT_CATALOG_DAYS = 30;

function calendarDayNumber(year, month, day) {
  return Math.floor(Date.UTC(year, month, day) / (24 * 60 * 60 * 1000));
}

function isUtcMidnight(date) {
  return date.getUTCHours() === 0
    && date.getUTCMinutes() === 0
    && date.getUTCSeconds() === 0
    && date.getUTCMilliseconds() === 0;
}

export function isRecentCatalogDate(value, { now = new Date() } = {}) {
  const date = toDate(value);
  const today = toDate(now);
  if (!date || !today) return false;

  const dateOnly = isUtcMidnight(date);
  const targetDay = dateOnly
    ? calendarDayNumber(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
    : calendarDayNumber(date.getFullYear(), date.getMonth(), date.getDate());
  const currentDay = calendarDayNumber(today.getFullYear(), today.getMonth(), today.getDate());
  const age = currentDay - targetDay;
  return age >= 0 && age < RECENT_CATALOG_DAYS;
}
