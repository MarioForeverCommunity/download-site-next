export function parseVer(ver) {
  return ver[Object.keys(ver)[0]];
}

// A version can override its game's authoring software.
export function getMfSoftware(entry, version) {
  return version?.software || entry?.software || "mmf";
}

function normalizeEngine(engine) {
  if (Array.isArray(engine)) {
    const values = [...new Set(engine.map((value) => value.trim()).filter(Boolean))];
    return values.length ? values : undefined;
  }
  return engine?.trim();
}

export function getMfEngine(entry, version) {
  return normalizeEngine(version?.engine) || normalizeEngine(entry?.engine) || "other";
}

// Markdown 说明里的外部链接（http / https / 协议相对地址）需要新窗口打开
export function isExternalHref(href) {
  return typeof href === "string" && /^(?:https?:)?\/\//i.test(href.trim());
}
