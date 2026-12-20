import test from "node:test";
import assert from "node:assert/strict";
import {
  readStoredJson,
  readStoredString,
  writeStoredJson,
  writeStoredString,
} from "../src/util/StorageUtil.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

test("storage helpers round-trip strings and JSON", () => {
  const previousWindow = globalThis.window;
  globalThis.window = { localStorage: memoryStorage() };
  try {
    assert.equal(readStoredString("missing"), null);
    assert.equal(writeStoredString("mode", "card"), true);
    assert.equal(readStoredString("mode"), "card");
    assert.equal(writeStoredJson("options", { hideInvalid: true }), true);
    assert.deepEqual(readStoredJson("options"), { hideInvalid: true });
  } finally {
    globalThis.window = previousWindow;
  }
});

test("storage helpers tolerate unavailable or malformed storage", () => {
  const previousWindow = globalThis.window;
  try {
    globalThis.window = undefined;
    assert.equal(readStoredString("missing"), null);
    assert.equal(writeStoredString("mode", "card"), false);
    assert.equal(readStoredJson("options"), null);
    assert.equal(writeStoredJson("options", {}), false);

    globalThis.window = {
      localStorage: {
        getItem: () => "{broken",
        setItem: () => {
          throw new Error("private mode");
        },
      },
    };
    assert.equal(readStoredJson("options"), null);
    assert.equal(writeStoredString("mode", "card"), false);
  } finally {
    globalThis.window = previousWindow;
  }
});
