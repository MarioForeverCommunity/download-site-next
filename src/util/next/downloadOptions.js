import { reactive, watch } from "vue";

const key = "nextDownloadOptions";

function readOptions() {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

const saved = readOptions();
export const downloadOptions = reactive({
  hideInvalid: saved?.hideInvalid === true,
  hideSources: saved?.hideSources === true,
  fileHubOnly: saved?.fileHubOnly === true,
});

watch(downloadOptions, (value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Keep the in-memory preferences when storage is unavailable.
  }
});

export function showDetailDownload(url, invalid) {
  if (!url || (downloadOptions.hideInvalid && (invalid || url.startsWith("~")))) return false;
  if (!downloadOptions.fileHubOnly) return true;
  try {
    return new URL(url.replace(/^~/, "")).hostname === "file.marioforever.net";
  } catch {
    return false;
  }
}

export function pickListLink(links) {
  const available = links.filter((link) => link.url);
  return available.find((link) => !link.invalid)
    || (downloadOptions.hideInvalid ? null : available[0])
    || null;
}
