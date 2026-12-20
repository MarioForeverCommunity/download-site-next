import { formatLocalDateTime } from "../DateUtil.js";

let manifestPromise;

function readManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch("/manifest.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);
  }
  return manifestPromise;
}

export async function getDataPublishedAt() {
  const manifest = await readManifest();
  return formatLocalDateTime(manifest?.dataPublishedAt || manifest?.createdAt);
}
