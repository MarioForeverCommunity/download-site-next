import test from "node:test";
import assert from "node:assert/strict";
import {
  isSelectablePageSize,
  isValidStoredPageSize,
  normalizePageSize,
} from "../src/util/PageSizeRules.js";

test("selectable page sizes cover 20–300 in steps of 5", () => {
  assert.equal(isSelectablePageSize(20), true);
  assert.equal(isSelectablePageSize(35), true);
  assert.equal(isSelectablePageSize(300), true);
  assert.equal(isSelectablePageSize(19), false);
  assert.equal(isSelectablePageSize(305), false);
  assert.equal(isSelectablePageSize(22), false);
  assert.equal(isSelectablePageSize(35.5), false);
});

test("stored page sizes also accept the legacy show-all value", () => {
  assert.equal(isValidStoredPageSize(0), true);
  assert.equal(isValidStoredPageSize(35), true);
  assert.equal(isValidStoredPageSize(25), true);
  assert.equal(isValidStoredPageSize(22), false);
  assert.equal(isValidStoredPageSize(null), false);
});

test("custom page size inputs clamp and snap to the nearest step", () => {
  assert.equal(normalizePageSize("20"), 20);
  assert.equal(normalizePageSize("23"), 25);
  assert.equal(normalizePageSize("7"), 20);
  assert.equal(normalizePageSize("305"), 300);
  assert.equal(normalizePageSize(""), null);
  assert.equal(normalizePageSize(null), null);
});
