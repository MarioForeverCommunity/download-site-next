import axios from "axios";
import { load, YAML11_SCHEMA } from "js-yaml";

// js-yaml v5 defaults to CORE_SCHEMA (YAML 1.2) which no longer parses
// !!timestamp dates into Date objects. Use YAML11_SCHEMA to restore this.
export async function readList(fname) {
  const res = await axios.get(`./data/${fname}`);
  return load(res.data, { schema: YAML11_SCHEMA });
}

export function normalizeDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function normalizeListKey(value) {
  return String(value || "").trim().toLowerCase();
}

export function buildNameIndex(entries, nameField, alternateNameField) {
  const index = new Map();
  for (const entry of entries) {
    const alias = entry.alias;
    const aliases = Array.isArray(alias) ? alias : typeof alias === "string" ? [alias] : [];
    for (const name of [entry[nameField], entry[alternateNameField], ...aliases]) {
      const key = normalizeListKey(name);
      if (!key) continue;
      const matches = index.get(key);
      if (matches) matches.push(entry);
      else index.set(key, [entry]);
    }
  }
  return index;
}
