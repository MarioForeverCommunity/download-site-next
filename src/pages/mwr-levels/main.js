import { bootNext } from "../../boot/next.js";

// The MWR (Mario Worker Database) catalog only exists in the redesigned UI: the
// legacy design's page set predates this catalog and is frozen, so there is no
// legacy counterpart to hand over to. Following `about.html`'s precedent, this
// entry boots the new design directly instead of going through `startPage`.
// The router applies the merged-catalog redirect in-place, so direct visits do
// not need a second document load.
await bootNext({ pageId: "mwr-levels" });
