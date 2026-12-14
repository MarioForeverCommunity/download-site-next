export function parseVer(ver) {
  return ver[Object.keys(ver)[0]];
}

// A version can override its game's authoring software.
export function getMfSoftware(entry, version) {
  return version?.software || entry?.software || "mmf";
}

// Markdown 说明里的外部链接（http / https / 协议相对地址）需要新窗口打开
export function isExternalHref(href) {
  return typeof href === "string" && /^(?:https?:)?\/\//i.test(href.trim());
}
