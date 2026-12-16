import { ref } from "vue";

// Experimental features are opt-in and only read by the redesigned UI.
// Keeping them in their own module avoids pulling the language catalogue into
// bootstrap paths that only need to decide whether to redirect.
const LAB_MERGED_LEVELS_KEY = "labMergedLevels";

function readSetting(key) {
  try {
    return localStorage.getItem(key);
  } catch (_error) {
    return null;
  }
}

function writeSetting(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch (_error) {
    // The in-memory ref still applies for this page view.
  }
}

const labMergedLevels = ref(readSetting(LAB_MERGED_LEVELS_KEY) === "true");

export function getLabMergedLevels() {
  return labMergedLevels;
}

export function setLabMergedLevels(value) {
  const enabled = Boolean(value);
  labMergedLevels.value = enabled;
  writeSetting(LAB_MERGED_LEVELS_KEY, enabled);
}
