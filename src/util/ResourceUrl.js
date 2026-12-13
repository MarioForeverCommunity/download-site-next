const fileHub = "https://file.marioforever.net/";

export function encodeResourceUrl(url, explicit = false) {
  if (!url?.startsWith(fileHub)) return url;
  const rest = url.slice(fileHub.length);
  const boundary = explicit ? rest.search(/[?#]/) : -1;
  const path = boundary < 0 ? rest : rest.slice(0, boundary);
  const suffix = boundary < 0 ? "" : rest.slice(boundary);
  return fileHub + path.replace(/%[\da-f]{2}|[^/%]+|%/gi, part =>
    part.startsWith("%") && part.length === 3 ? part : encodeURIComponent(part)) + suffix;
}
