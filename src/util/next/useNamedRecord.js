import { ref, watch } from "vue";
import { ensureMfList, findMfByName } from "../useMfList.js";
import { ensureAssetsList, findAssetsByName, resolveVariantRaw } from "../useAssetsList.js";
import { createCachedResource, readList } from "../ReadList.js";
import { normalizeSoftendoList, findSoftendoEntry, selectSoftendoDownloadVersion } from "../SoftendoUtil.js";
import { loadImageIndex } from "../ImageUtil.js";
import { buildAssetRecords, buildMfRecords, buildSoftendoRecords } from "./records.js";
import { localeNeedsConversion } from "../../i18n/index.js";
import { prepareConversion } from "../../i18n/convert.js";

/**
 * Resolve single named records for the documentation pages.
 *
 * The docs reference specific items by name (`<AssetsEntry name="Cloud Engine" />`,
 * `<MfGamesEntry name="Mario Forever Remake" />`). This module turns those names
 * into the same record shape the catalogs use, so a doc preview and a catalog row
 * show identical facts — no second implementation of "what is this game".
 */
export function useNamedRecord(kind, props, lan) {
  const record = ref(null);
  const loading = ref(true);
  let loadSequence = 0;
  const resource = createCachedResource(async () => {
    await loadImageIndex().catch(() => null);
    if (kind === "asset") return resolveAsset(props, lan.value);
    if (kind === "softendo") return resolveSoftendo(props, lan.value);
    return resolveMf(props, lan.value);
  });

  async function load({ force = false } = {}) {
    const sequence = ++loadSequence;
    loading.value = true;
    if (force) resource.reset();
    try {
      const next = await resource.load();
      if (sequence === loadSequence) record.value = next;
    } catch (error) {
      console.error(`Failed to resolve ${kind} record:`, error);
      if (sequence === loadSequence) record.value = null;
    } finally {
      if (sequence === loadSequence) loading.value = false;
    }
  }

  watch(lan, () => load({ force: true }));
  watch(() => [props.name, props.variant, props.ver, props.defaultVer, props.download, props.portableBranch], () => load({ force: true }));

  load();

  return { record, loading, reload: () => load({ force: true }) };
}

async function resolveMf(props, lan) {
  // Doc previews use the same record builder as the catalog, which converts MF
  // titles/descriptions for a Traditional interface.
  if (localeNeedsConversion(lan)) await prepareConversion(true);
  await ensureMfList();
  // An entry can be indexed under the same key by both its title and an alias.
  const matches = [...new Set(findMfByName(props.name))];
  if (matches.length === 0) return null;

  // Prefer a candidate with images, then the newest one — the same rule the
  // legacy entry components use to pick between same-named records. The count
  // covers the title image *and* the showcase shots: two records can both have
  // a title image while only one has screenshots, and picking by title alone
  // resolved a doc reference to the wrong author's work of the same name.
  const records = buildMfRecords(matches, lan);
  const scored = records.map((item) => ({
    item,
    imageCount: Array.isArray(item.images) ? item.images.length : (item.image ? 1 : 0),
    time: item.date ? item.date.getTime() : -1,
  }));
  scored.sort((a, b) => (b.imageCount - a.imageCount) || (b.time - a.time));
  const chosen = scored[0].item;

  const desired = props.ver || props.defaultVer;
  if (!desired) return chosen;

  const match = chosen.versions.find((v) => v.verKey === desired || v.label === desired);
  if (!match) return chosen;

  // The requested version must lead the list, because the preview's primary
  // download button reads `versions[0]`. Leaving the list in its original order
  // made the button point at the newest build instead of the pinned one.
  const rest = chosen.versions.filter((v) => v !== match);
  return {
    ...chosen,
    date: match.date,
    versionLabel: match.label,
    detailVersionKey: match.verKey,
    downloads: match.downloads,
    dataDownloads: match.dataDownloads,
    // `<... ver="x" />` locks to that version; `defaultVer` only preselects it.
    versions: props.ver ? [match] : [match, ...rest],
  };
}

async function resolveAsset(props, lan) {
  // Asset descriptions, variant names and version labels are converted for a
  // Traditional interface in the doc preview, just like in the catalog.
  if (localeNeedsConversion(lan)) await prepareConversion(true);
  // `ensureAssetsList` normalizes variants and inherits the entry-level download
  // fields onto each variant, which is what the legacy `<AssetsEntry>` relies on.
  await ensureAssetsList();
  const found = findAssetsByName(props.name);
  if (found.length === 0) return null;
  const entry = found[0];

  if (!props.variant && !props.ver) {
    return buildAssetRecords([entry], lan)[0] || null;
  }

  // Narrow the entry to the requested variant/version before building records,
  // so the preview's primary download points at that build rather than at
  // whichever variant happens to sort first.
  const variant = resolveVariantRaw(entry, props.variant, props.ver);
  if (variant) {
    const verKey = Object.keys(variant)[0];
    const verObj = variant[verKey] || {};
    const source = {
      ...entry,
      currentVer: { ...verObj },
      currentVerStr: verKey,
      _variantName: verKey,
      ver: [variant],
      variants: [variant],
    };
    const narrowed = buildAssetRecords([source], lan);
    if (narrowed.length) return narrowed[0];
  }

  // Fall back to the entry's own variants, but put the requested one first so
  // the card still shows the intended build when the exact match fails.
  const records = buildAssetRecords([entry], lan);
  if (props.variant) {
    const wanted = String(props.variant).trim().toLowerCase();
    const idx = records.findIndex((r) => String(r.variantLabel || "").trim().toLowerCase() === wanted);
    if (idx > 0) {
      const [hit] = records.splice(idx, 1);
      records.unshift(hit);
    }
  }
  return records[0] || null;
}

async function resolveSoftendo(props, lan) {
  const list = await readList("list-softendo.yaml");
  const normalized = normalizeSoftendoList(list, lan);
  const entry = findSoftendoEntry(normalized, props.name);
  if (!entry) return null;
  const [record] = buildSoftendoRecords([entry], lan);
  if (!props.ver && !props.defaultVer && !props.download && !props.portableBranch) return record;

  const version = selectSoftendoDownloadVersion(entry, props);
  const buttonDownloads = version
    ? buildSoftendoRecords([{ ...entry, ver: [version] }], lan)[0].downloads
    : [];
  return { ...record, buttonDownloads, detailVersionKey: props.ver || props.defaultVer };
}
