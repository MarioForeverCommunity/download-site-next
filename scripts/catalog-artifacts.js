import { generateImageIndex } from "./generate-image-index.js";
import { generateApi } from "./generate-api.js";

export async function generateCatalogArtifacts({
  dataDir,
  imageIndexPath,
  apiDir,
  siteOrigin,
}) {
  await generateImageIndex({ dataDir, outputFile: imageIndexPath });
  await generateApi({
    dataDir,
    apiDir,
    imageIndexPath,
    ...(siteOrigin ? { siteOrigin } : {}),
  });
  return { imageIndexPath, apiDir };
}
