import { getLabMergedLevels } from "../../util/Lab.js";

// The MWR (Mario Worker Database) catalog only exists in the redesigned UI: the
// legacy design's page set predates this catalog and is frozen, so there is no
// legacy counterpart to hand over to. Following `about.html`'s precedent, this
// entry boots the new design directly instead of going through `startPage`.
if (getLabMergedLevels().value) {
  const target = new URL("./mw-levels.html", window.location.href);
  target.search = window.location.search;
  target.hash = window.location.hash;
  window.location.replace(target.href);
} else {
  const { bootNext } = await import("../../boot/next.js");
  await bootNext({ pageId: "mwr-levels" });
}
