export function getSoftendoWorkerBase(gameName, language) {
  if (!/Mario Worker/i.test(gameName)) return null;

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
