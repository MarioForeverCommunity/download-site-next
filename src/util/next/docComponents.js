// Component registry for the redesigned documentation pages.
//
// The markdown files reference `<MfGamesEntry>` / `<MwLevelsEntry>` /
// `<AssetsEntry>` / `<SoftendoEntry>` and expect them to be globally available
// (the legacy pages inject them into `appContext.components`). For the
// redesigned pages the same names are registered here: single-record previews
// for the first, third and fourth, and a small searchable list for MW levels,
// so the markdown stays untouched and remains the single source of written
// content.
import MfGamesEntry from "../../components/next/NxEntryMf.vue";
import MwLevelsEntry from "../../components/next/NxEntryMw.vue";
import MwCupLevelsEntry from "../../components/next/NxEntryMwCup.vue";
import AssetsEntry from "../../components/next/NxEntryAsset.vue";
import SmwpEntry from "../../components/next/NxSmwpEntry.vue";
import SoftendoEntry from "../../components/next/NxEntrySoftendo.vue";

export const docComponents = {
  MfGamesEntry,
  MwLevelsEntry,
  MwCupLevelsEntry,
  AssetsEntry,
  SmwpEntry,
  SoftendoEntry,
};
