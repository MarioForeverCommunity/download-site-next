import test from "node:test";
import assert from "node:assert/strict";
import {
  formatIsoDate,
  formatLocalDate,
  formatLocalDateTime,
  isRecentCatalogDate,
} from "../src/util/DateUtil.js";
import {
  formatCommitDate,
  formatLatestCommitDate,
} from "../src/util/next/docUpdated.js";

test("local date helpers preserve calendar and local-time semantics", () => {
  const value = new Date(2026, 0, 2, 3, 4, 5);
  assert.equal(formatLocalDate(value), "2026-01-02");
  assert.equal(formatIsoDate(value), "2026-01-02");
  assert.equal(formatLocalDateTime(value), "2026-01-02 03:04");
  assert.equal(formatLocalDateTime(value, { seconds: true }), "2026-01-02 03:04:05");
});

test("commit date helpers select the newest valid timestamp", () => {
  const older = new Date(2026, 0, 2, 3, 4, 5);
  const newer = new Date(2026, 0, 3, 4, 5, 6);
  assert.equal(formatCommitDate(older), "2026-01-02 03:04:05");
  assert.equal(formatLatestCommitDate(["invalid", older.toISOString(), newer.toISOString()]), "2026-01-03 04:05:06");
  assert.equal(formatCommitDate(null), null);
});

test("recent catalog dates change at the visitor's local midnight", () => {
  const release = new Date("2026-01-01");
  assert.equal(isRecentCatalogDate(release, { now: new Date(2026, 0, 1, 0, 30) }), true);
  assert.equal(isRecentCatalogDate(release, { now: new Date(2025, 11, 31, 23, 59) }), false);
  assert.equal(isRecentCatalogDate(release, { now: new Date(2026, 0, 2, 0, 0) }), true);
});

test("recent catalog dates use 30 calendar days and accept local date values", () => {
  const now = new Date(2026, 0, 31, 0, 30);
  assert.equal(isRecentCatalogDate(new Date("2026-01-02"), { now }), true);
  assert.equal(isRecentCatalogDate(new Date("2026-01-01"), { now }), false);
  assert.equal(isRecentCatalogDate(new Date(2026, 0, 2, 12), { now }), true);
  assert.equal(isRecentCatalogDate(null, { now }), false);
});
