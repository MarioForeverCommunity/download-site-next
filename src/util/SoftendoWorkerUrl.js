// Softendo titles whose files live in the Mario Worker trees. Shared by the
// URL builder and the placeholder badge so both agree on what counts as MW.
export function isSoftendoWorkerGame(gameName) {
  return /Mario Worker/i.test(String(gameName || ""));
}

export function getSoftendoWorkerBase(gameName, language) {
  if (!isSoftendoWorkerGame(gameName)) return null;

  const base = language === "zh"
    ? "https://file.marioforever.net/Mario Worker/原版 Mario Worker 下载/"
    : "https://file.marioforever.net/mario-worker/original-mw/";

  return {
    installer: base,
    portable: base,
    portable_exe: base,
    portable_swf: base,
    portable_zip: base,
    kliktopia: base,
  };
}
