export const MIN_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 300;
export const PAGE_SIZE_STEP = 5;
export const PAGE_SIZE_PRESETS = [50, 100, 200];

export function isSelectablePageSize(value) {
  return Number.isInteger(value)
    && value >= MIN_PAGE_SIZE
    && value <= MAX_PAGE_SIZE
    && (value - MIN_PAGE_SIZE) % PAGE_SIZE_STEP === 0;
}

export function isValidStoredPageSize(value) {
  return value === 0 || isSelectablePageSize(value);
}

export function normalizePageSize(value) {
  if (value == null || typeof value === "boolean") return null;
  if (typeof value === "string" && value.trim() === "") return null;

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;

  const clamped = Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, numeric));
  return MIN_PAGE_SIZE + Math.round((clamped - MIN_PAGE_SIZE) / PAGE_SIZE_STEP) * PAGE_SIZE_STEP;
}
