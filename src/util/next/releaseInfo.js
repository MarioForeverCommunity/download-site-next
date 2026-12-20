let manifestPromise;

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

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
  return formatDate(manifest?.dataPublishedAt || manifest?.createdAt);
}
