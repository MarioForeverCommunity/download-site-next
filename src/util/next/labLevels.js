import {
  distinctValues,
  makeFacet,
  sourceFacetOptions,
  sourceFacetValue,
} from "./records.js";

const MW_TYPE_OPTIONS = ["mfl", "smwl", "mfs", "smws", "smwp"];
const MWR_TYPE_OPTIONS = ["mfel", "mfes", "mlws", "mfs", "cml", "mfsc", "mwws", "mfem"];
const MWR_TYPE_UNKNOWN = "mwr:__unspecified__";
const MWR_VERSION_ORDER = ["3.0", "2.5", "2.1", "2.0", "1.7", "1.2"];
const MWR_NAMED_VERSION_ORDER = ["Android", "MCM"];
const MW_VERSION_ORDER = ["4.4", "4.0", "1.1"];

const MW_TYPE_LABEL_KEYS = {
  mfl: "facet.mwTypeMfl",
  smwl: "facet.mwTypeSmwl",
  mfs: "facet.mwTypeMfs",
  smws: "facet.mwTypeSmws",
  smwp: "facet.mwTypeSmwp",
};

/**
 * Collapse SMWP's patch/beta releases to the major.minor value used by the
 * unified lab filter. Record-level version labels keep their original detail.
 */
export function smwpMinorVersion(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const match = /^v?(\d+)\.(\d+)/i.exec(text);
  return match ? `${match[1]}.${match[2]}` : text;
}

export function labVersionFacetValue(record, locale) {
  if (!record) return null;
  if (record.kind === "mwr") {
    const version = String(record.mwrVer || "").trim();
    return version ? `mwr:${version}` : null;
  }

  const versions = Array.isArray(record.smwpVersions) && record.smwpVersions.length
    ? record.smwpVersions
    : (record.smwpVersion ? [record.smwpVersion] : []);
  const values = [];
  for (const rawValue of versions) {
    const raw = String(rawValue || "").trim();
    if (!raw) continue;
    let value;
    const mwMatch = /^MW\s+([\d.]+)$/i.exec(raw);
    if (mwMatch) {
      const version = mwMatch[1];
      // Mirror the established display rule: MW 4.0 and MW 4.4 are separate in
      // Simplified Chinese and collapse to MW 1.1 elsewhere.
      value = locale !== "zh-Hans" && (version === "4.0" || version === "4.4")
        ? "mw:1.1"
        : `mw:${version}`;
    } else {
      value = `smwp:${smwpMinorVersion(raw)}`;
    }
    if (!values.includes(value)) values.push(value);
  }
  return values.length ? values : null;
}

function labVersionFamily(key) {
  const separator = key.indexOf(":");
  return separator === -1 ? "" : key.slice(0, separator);
}

function labVersionGroupOrder(key, locale) {
  const family = labVersionFamily(key);
  if (locale === "zh-Hans") {
    if (family === "smwp") return 0;
    if (family === "mw") return 1;
    if (family === "mwr") return 2;
    return 3;
  }
  if (family === "mwr") return 0;
  if (family === "mw") return 1;
  if (family === "smwp") return 2;
  return 3;
}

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

function mwrVersionSortRank(version) {
  const numericIndex = MWR_VERSION_ORDER.indexOf(version);
  if (numericIndex !== -1) return numericIndex;
  if (/^\d+(?:\.\d+)*$/.test(version)) return MWR_VERSION_ORDER.length;
  const namedIndex = MWR_NAMED_VERSION_ORDER.indexOf(version);
  return MWR_VERSION_ORDER.length + 1
    + (namedIndex === -1 ? MWR_NAMED_VERSION_ORDER.length : namedIndex);
}

function compareMwrVersions(left, right) {
  const leftRank = mwrVersionSortRank(left);
  const rightRank = mwrVersionSortRank(right);
  if (leftRank !== rightRank) return leftRank - rightRank;
  if (/^\d+(?:\.\d+)*$/.test(left) && /^\d+(?:\.\d+)*$/.test(right)) {
    return compareNumericVersionsDescending(left, right);
  }
  return left.localeCompare(right);
}

export function compareLabVersions(left, right, locale = "zh-Hans") {
  const leftGroup = labVersionGroupOrder(left, locale);
  const rightGroup = labVersionGroupOrder(right, locale);
  if (leftGroup !== rightGroup) return leftGroup - rightGroup;

  const leftFamily = labVersionFamily(left);
  const rightFamily = labVersionFamily(right);
  if (leftFamily !== rightFamily) {
    return left.localeCompare(right, undefined, { numeric: true });
  }

  if (leftFamily === "mw") {
    const leftVersion = left.slice(left.indexOf(":") + 1);
    const rightVersion = right.slice(right.indexOf(":") + 1);
    const leftIndex = MW_VERSION_ORDER.indexOf(leftVersion);
    const rightIndex = MW_VERSION_ORDER.indexOf(rightVersion);
    if (leftIndex !== -1 || rightIndex !== -1) {
      return (leftIndex === -1 ? 99 : leftIndex) - (rightIndex === -1 ? 99 : rightIndex);
    }
    return compareNumericVersionsDescending(leftVersion, rightVersion);
  }

  if (leftFamily === "smwp") {
    return compareNumericVersionsDescending(
      left.slice(left.indexOf(":") + 1),
      right.slice(right.indexOf(":") + 1),
    );
  }

  if (leftFamily === "mwr") {
    return compareMwrVersions(
      left.slice(left.indexOf(":") + 1),
      right.slice(right.indexOf(":") + 1),
    );
  }

  return left.localeCompare(right, undefined, { numeric: true });
}

function labVersionLabel(key) {
  const separator = key.indexOf(":");
  const family = key.slice(0, separator);
  const version = key.slice(separator + 1);
  if (family === "mw") return `MW ${version}`;
  if (family === "smwp") {
    return /^v/i.test(version) ? `SMWP ${version}` : `SMWP v${version}`;
  }
  if (family === "mwr") {
    if (version === "Android") return "MW Android";
    if (version === "MCM") return "MCM";
    return /^\d+(?:\.\d+)*$/.test(version) ? `MWR v${version}` : `MWR ${version}`;
  }
  return key;
}

function labTypeFacetValue(record) {
  if (!record) return null;
  if (record.kind === "mwr") {
    const types = (record.mwrType || [])
      .filter(Boolean)
      .map((type) => `mwr:${String(type).toLowerCase()}`);
    return types.length ? types : [MWR_TYPE_UNKNOWN];
  }
  return (record.levelTypes || [])
    .filter(Boolean)
    .map((type) => `mw:${String(type).toLowerCase()}`);
}

function labTypeOptions(t) {
  return [
    ...MW_TYPE_OPTIONS.map((type) => ({
      value: `mw:${type}`,
      label: type === "mfs"
        ? t("lab.typeMfsMw")
        : t(MW_TYPE_LABEL_KEYS[type]),
    })),
    ...MWR_TYPE_OPTIONS.map((type) => ({
      value: `mwr:${type}`,
      label: type === "mfs"
        ? t("lab.typeMfsMwr")
        : t(`mwrType.${type}`),
    })),
    {
      value: MWR_TYPE_UNKNOWN,
      label: t("facet.mwrTypeUnknown"),
    },
  ];
}

function labRuntimeFacetValue(record) {
  if (!record) return null;
  if (record.kind === "mwr") return "download";
  const values = [record.bundled ? "bundled" : "download"];
  if (record.hasBgm) values.push("bgm");
  return values;
}

export function buildLabLevelFacets(records, locale, t) {
  const versionValues = distinctValues(
    records,
    (record) => labVersionFacetValue(record, locale),
  ).sort((left, right) => compareLabVersions(left, right, locale));
  const typeValues = new Set(distinctValues(records, labTypeFacetValue));
  const typeOptions = labTypeOptions(t)
    .filter((option) => typeValues.has(option.value))
    .sort((left, right) => left.label.localeCompare(
      right.label,
      locale,
      { numeric: true, sensitivity: "base" },
    ) || left.value.localeCompare(right.value));

  return [
    makeFacet({
      key: "version",
      label: t("facet.smwp"),
      as: "chips",
      getter: (record) => labVersionFacetValue(record, locale),
      options: {
        records,
        list: versionValues.map((value) => ({ value, label: labVersionLabel(value) })),
      },
    }),
    makeFacet({
      key: "type",
      label: t("facet.mwrType"),
      getter: labTypeFacetValue,
      options: {
        records,
        list: typeOptions,
      },
    }),
    makeFacet({
      key: "runtime",
      label: t("facet.runtime"),
      getter: labRuntimeFacetValue,
      options: {
        records,
        list: [
          { value: "bundled", label: t("facet.runtimeBundled") },
          { value: "download", label: t("facet.runtimeDownload") },
          { value: "bgm", label: t("facet.runtimeBgm") },
        ],
      },
    }),
    makeFacet({
      key: "source",
      label: t("facet.source"),
      getter: sourceFacetValue,
      options: {
        records,
        list: sourceFacetOptions(records, locale),
      },
    }),
  ];
}
