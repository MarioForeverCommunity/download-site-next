// Brand marks for release posts.
//
// Font Awesome Free only ships a handful of the sites in config.js's
// `sourceName` table, so this is a whitelist: a host that is not listed keeps
// the generic link icon rather than guessing a lookalike glyph. Both designs
// resolve the name through src/components/icons/iconMap.js.
const SOURCE_BRANDS = [
  { icon: "youtube", hosts: ["youtube.com", "youtu.be"] },
  { icon: "bilibili", hosts: ["bilibili.com", "b23.tv"] },
  { icon: "x", hosts: ["x.com", "twitter.com"] },
];

function sourceHost(url) {
  const value = String(url || "");
  try {
    return new URL(value).hostname.toLowerCase();
  } catch (_e) {
    return value.toLowerCase();
  }
}

// Icon name for a release-post URL, or null when the host has no brand glyph.
export function getSourceIcon(url) {
  const host = sourceHost(url);
  if (!host) return null;
  for (const entry of SOURCE_BRANDS) {
    if (entry.hosts.some((domain) => host === domain || host.endsWith(`.${domain}`))) {
      return entry.icon;
    }
  }
  return null;
}
