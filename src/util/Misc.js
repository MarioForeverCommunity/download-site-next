export function listToText(list) {
  if (typeof list === "string") {
    return list;
  }
  return list.join("<br />");
}

export function parseVer(ver) {
  return ver[Object.keys(ver)[0]];
}

// Markdown 说明里的外部链接（http / https / 协议相对地址）需要新窗口打开
export function isExternalHref(href) {
  return typeof href === "string" && /^(?:https?:)?\/\//i.test(href.trim());
}
