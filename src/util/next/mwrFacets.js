import {
  distinctValues,
  makeFacet,
  runtimeFacetValue,
  sourceFacetOptions,
  sourceFacetValue,
} from "./records.js";

export const MWR_TYPE_OPTIONS = ["mfel", "mfes", "mlws", "mfs", "cml", "mfsc", "mwws", "mfem"];
const MWR_TYPE_UNKNOWN = "__mwr_type_unspecified__";
export const MWR_TYPE_UNKNOWN_NAMESPACED = "mwr:__unspecified__";
const MWR_VERSION_ORDER = ["3.0", "2.5", "2.1", "2.0", "1.7", "1.2"];
const MWR_NAMED_VERSION_ORDER = ["Android", "MCM"];

function compareNumericVersionsDescending(left, right) {
  const a = String(left).split(".").map((part) => Number(part) || 0);
  const b = String(right).split(".").map((part) => Number(part) || 0);
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index++) {
    const delta = (b[index] || 0) - (a[index] || 0);
    if (delta !== 0) return delta;
  }
  return String(right).localeCompare(String(left), undefined, { numeric: true });
}

function compareMwrVersions(left, right) {
  const ia = MWR_VERSION_ORDER.indexOf(left);
  const ib = MWR_VERSION_ORDER.indexOf(right);
  if (ia !== -1 || ib !== -1) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  return String(right).localeCompare(String(left), undefined, { numeric: true });
}

export function compareNamespacedMwrVersions(left, right) {
  const rank = (version) => {
    const numericIndex = MWR_VERSION_ORDER.indexOf(version);
    if (numericIndex !== -1) return numericIndex;
    if (/^\d+(?:\.\d+)*$/.test(version)) return MWR_VERSION_ORDER.length;
    const namedIndex = MWR_NAMED_VERSION_ORDER.indexOf(version);
    return MWR_VERSION_ORDER.length + 1
      + (namedIndex === -1 ? MWR_NAMED_VERSION_ORDER.length : namedIndex);
  };
  const leftRank = rank(left);
  const rightRank = rank(right);
  if (leftRank !== rightRank) return leftRank - rightRank;
  if (/^\d+(?:\.\d+)*$/.test(left) && /^\d+(?:\.\d+)*$/.test(right)) {
    return compareNumericVersionsDescending(left, right);
  }
  return String(left).localeCompare(String(right));
}

export function mwrTypeValues(record, { namespaced = false } = {}) {
  const rawTypes = record?.mwrType;
  const types = Array.isArray(rawTypes) ? rawTypes : (rawTypes ? [rawTypes] : []);
  if (!types.length) return [namespaced ? MWR_TYPE_UNKNOWN_NAMESPACED : MWR_TYPE_UNKNOWN];
  return namespaced ? types.map((type) => `mwr:${String(type).toLowerCase()}`) : types;
}

function standaloneVersionLabel(value) {
  return /^[\d.]+$/.test(String(value)) ? `v${value}` : String(value);
}

export function buildMwrFacets(records, locale, t) {
  const list = records || [];
  const versions = distinctValues(list, (record) => record.mwrVer)
    .sort(compareMwrVersions);

  return [
    makeFacet({
      key: "mwrVer",
      label: t("facet.mwrVer"),
      as: "chips",
      getter: (record) => record.mwrVer,
      options: {
        records: list,
        list: versions.map((value) => ({
          value,
          label: standaloneVersionLabel(value),
        })),
      },
    }),
    makeFacet({
      key: "mwrType",
      label: t("facet.mwrType"),
      getter: (record) => mwrTypeValues(record),
      options: {
        records: list,
        list: [
          ...MWR_TYPE_OPTIONS.filter((value) => list.some((record) => (
            (record.mwrType || []).includes(value)
          ))).map((value) => ({
            value,
            label: t(`mwrType.${value.toLowerCase()}`),
          })),
          ...(list.some((record) => !(record.mwrType && record.mwrType.length))
            ? [{ value: MWR_TYPE_UNKNOWN, label: t("facet.mwrTypeUnknown") }]
            : []),
        ],
      },
    }),
    makeFacet({
      key: "runtime",
      label: t("facet.runtime"),
      getter: runtimeFacetValue,
      options: {
        records: list,
        list: [
          { value: "bundled", label: t("facet.runtimeBundled") },
          { value: "download", label: t("facet.runtimeDownload") },
          { value: "bgm", label: t("facet.runtimeBgmIncluded") },
        ],
      },
    }),
    makeFacet({
      key: "source",
      label: t("facet.source"),
      as: "chips",
      excludeable: true,
      hint: t("filter.excludeHint"),
      getter: sourceFacetValue,
      options: {
        records: list,
        list: sourceFacetOptions(list, locale),
      },
    }),
  ];
}
