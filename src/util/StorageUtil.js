function storage() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch (_e) {
    return null;
  }
}

export function readStoredString(key) {
  try {
    return storage()?.getItem(key) ?? null;
  } catch (_e) {
    return null;
  }
}

export function writeStoredString(key, value) {
  try {
    const target = storage();
    if (!target) return false;
    target.setItem(key, String(value));
    return true;
  } catch (_e) {
    return false;
  }
}

export function readStoredJson(key) {
  const raw = readStoredString(key);
  if (raw == null) return null;
  try {
    return JSON.parse(raw);
  } catch (_e) {
    return null;
  }
}

export function writeStoredJson(key, value) {
  return writeStoredString(key, JSON.stringify(value));
}
