import { readList } from "./ReadList.js";
import { buildSmwpCatalog } from "./SmwpCatalog.js";

export const smwpEditor = {
  name: "Super Mario Worker Project",
  author: "Innovation Leap",
  type: "editor",
  source_url: "https://smwp.marioforever.net/",
  repo: "https://github.com/InnovationLeap/Super-Mario-Worker-Project-GM82",
};

let catalogPromise;

export function loadSmwpCatalog() {
  catalogPromise ??= readList("smwp-versions.yaml").then(buildSmwpCatalog).catch((error) => {
    catalogPromise = null;
    console.warn("Unable to load SMWP versions", error);
    return null;
  });
  return catalogPromise;
}
