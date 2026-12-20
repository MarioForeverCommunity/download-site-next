import { ref } from "vue";
import { readStoredString, writeStoredString } from "./StorageUtil.js";

// Experimental features are opt-in and only read by the redesigned UI.
// Keeping them in their own module avoids pulling the language catalogue into
// bootstrap paths that only need to decide whether to redirect.
const LAB_MERGED_LEVELS_KEY = "labMergedLevels";

const labMergedLevels = ref(readStoredString(LAB_MERGED_LEVELS_KEY) === "true");

export function getLabMergedLevels() {
  return labMergedLevels;
}

export function setLabMergedLevels(value) {
  const enabled = Boolean(value);
  labMergedLevels.value = enabled;
  writeStoredString(LAB_MERGED_LEVELS_KEY, enabled);
}
