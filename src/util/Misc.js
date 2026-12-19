export function parseVer(ver) {
  return ver[Object.keys(ver)[0]];
}

function normalizeSoftware(software) {
  if (Array.isArray(software)) {
    const values = [...new Set(software.map((value) => typeof value === "string" ? value.trim() : "").filter(Boolean))];
    return values.length ? values : undefined;
  }
  return typeof software === "string" ? software.trim() || undefined : undefined;
}

// A version can override its game's authoring software. Scalar values stay
// strings; arrays are normalized to a deduplicated list of software names.
export function getMfSoftware(entry, version) {
  return normalizeSoftware(version?.software) || normalizeSoftware(entry?.software) || "mmf";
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

export const KNOWN_PLATFORMS = ["Windows", "Linux", "macOS", "Android", "iOS", "J2ME", "Flash"];

// 版本级 platform 字段只认已知平台名（忽略大小写与首尾空白），未知值回退到自动检测。
export function normalizePlatform(platform) {
  if (typeof platform !== "string") return null;
  const value = platform.trim().toLowerCase();
  if (!value) return null;
  return KNOWN_PLATFORMS.find((name) => name.toLowerCase() === value) || null;
}

export function hasJ2meFile(fileName) {
  const fileNames = Array.isArray(fileName) ? fileName : [fileName];
  return fileNames.some((name) => {
    const lowerName = String(name || "").toLowerCase();
    return lowerName.includes("j2me") || lowerName.endsWith(".jar");
  });
}

// 平台判定（版本级），全站唯一实现：旧版目录页的平台筛选、新版记录模型
// （src/util/next/records.js）、静态 API 与卡片 / 列表的平台角标都调用它，避免规则漂移。
// 版本级手动指定的已知平台强制覆盖后续的版本号 / 扩展名检测。
// 自动检测：版本号或文件名含 linux / macOS / android / ios（含 ipados），或对应的压缩包 /
// 镜像 / 移动端安装包扩展名。iOS 作品尚未收录，规则先留好，后续放上 .ipa 即可识别。
// Flash 作品按 .swf 扩展名识别。
export function detectPlatform(verKey, fileName, manualPlatform) {
  const manual = normalizePlatform(manualPlatform);
  if (manual) {
    return manual;
  }
  const verLower = String(verKey || "").toLowerCase();
  const fileNames = Array.isArray(fileName) ? fileName : [fileName];
  if (hasJ2meFile(fileNames)) {
    return "J2ME";
  }
  if (fileNames.some((name) => String(name || "").toLowerCase().endsWith(".swf"))) {
    return "Flash";
  }
  const rawName = fileNames[0];
  const fileLower = String(rawName || "").toLowerCase();
  // iOS 标记必须是独立词（"iOS"、"iOS 版"、"(iOS)"）：文件名里的 "Marios"、
  // "studios" 只是恰好含 ios 三个字母，不能算 iOS 作品。
  const iosWord = /(^|[^a-z])(ios|ipados)([^a-z]|$)/;
  if (verLower.includes("linux") || fileLower.includes("linux") ||
      fileLower.endsWith(".tar.xz") || fileLower.endsWith(".tar.gz") || fileLower.endsWith(".tgz")) {
    return "Linux";
  }
  if (verLower.includes("macos") || fileLower.includes("macos") || fileLower.endsWith(".dmg") || fileLower.endsWith(".app")) {
    return "macOS";
  }
  if (verLower.includes("android") || fileLower.includes("android") || fileLower.endsWith(".apk")) {
    return "Android";
  }
  // iOS / iPadOS：版本号或文件名带独立标记，或 App Store 安装包（.ipa）。
  if (iosWord.test(verLower) || iosWord.test(fileLower) || fileLower.endsWith(".ipa")) {
    return "iOS";
  }
  return "Windows";
}

export const MOBILE_PLATFORMS = ["Android", "iOS", "J2ME"];

// 手机游戏平台（Android / iOS / J2ME）：统一复用 detectPlatform 的判定结果，
// 版本级手动指定的 platform 覆盖同样生效。
export function isMobilePlatform(verKey, fileName, manualPlatform) {
  return MOBILE_PLATFORMS.includes(detectPlatform(verKey, fileName, manualPlatform));
}

// 游玩说明分类：与平台判定共用同一规则，版本级 platform 覆盖同样生效。
// 有专属说明的平台直接返回其类型；J2ME 不显示说明；Windows 再按文件形态区分
// 安装程序 / 可执行文件 / 压缩包。
export function getMfPlayNoteType(verKey, fileName, manualPlatform) {
  const platform = detectPlatform(verKey, fileName, manualPlatform);
  if (platform === "J2ME") return null;
  if (platform === "Flash") return "flash";
  if (platform === "iOS") return "ios";
  if (platform === "macOS") return "macos";
  if (platform === "Linux") return "linux";
  if (platform === "Android") return "apk";
  const fileNames = (Array.isArray(fileName) ? fileName : [fileName])
    .filter(Boolean)
    .map((name) => String(name).toLowerCase());
  if (fileNames.some((name) => name.includes("install") || name.includes("setup") || name.includes("安装"))) {
    return "installer";
  }
  if (fileNames.some((name) => name.endsWith(".exe"))) return "exe";
  return "archive";
}

// 是否为手机设备（按 User Agent 判断，窄窗口的桌面浏览器不算手机）。
// 侧边栏抽屉与游玩说明共用同一判定。
export function isPhoneDevice() {
  if (typeof navigator === "undefined") return true;
  const data = navigator.userAgentData;
  if (data && typeof data.mobile === "boolean") return data.mobile;
  const ua = navigator.userAgent || "";
  if (/iPhone|iPod|Windows Phone/i.test(ua)) return true;
  if (/Android/i.test(ua)) return /Mobile/i.test(ua);
  return false;
}

// Markdown 说明里的外部链接（http / https / 协议相对地址）需要新窗口打开
export function isExternalHref(href) {
  return typeof href === "string" && /^(?:https?:)?\/\//i.test(href.trim());
}
