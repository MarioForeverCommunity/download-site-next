import { createCachedResource, readList } from "./ReadList.js";
import { buildSmwpCatalog } from "./SmwpCatalog.js";

export const smwpEditor = {
  name: "Super Mario Worker Project",
  author: "Innovation Leap",
  type: "editor",
  source_url: "https://smwp.marioforever.net/",
  repo: "https://github.com/InnovationLeap/Super-Mario-Worker-Project-GM82",
};

const catalogCache = createCachedResource(async () => buildSmwpCatalog(await readList("smwp-versions.yaml")));

export function loadSmwpCatalog() {
  return catalogCache.load().catch((error) => {
    console.warn("Unable to load SMWP versions", error);
    return null;
  });
}
