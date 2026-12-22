import test from "node:test";
import assert from "node:assert/strict";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

test("lab switches load and persist independently", async () => {
  const previousWindow = globalThis.window;
  const storage = memoryStorage();
  storage.setItem("labMergedLevels", "true");
  storage.setItem("labSingleColumnCards", "true");
  globalThis.window = { localStorage: storage };

  try {
    const lab = await import("../src/util/Lab.js?lab-settings-test");
    assert.equal(lab.getLabMergedLevels().value, true);
    assert.equal(lab.getLabSingleColumnCards().value, true);

    lab.setLabMergedLevels(false);
    assert.equal(storage.getItem("labMergedLevels"), "false");
    assert.equal(lab.getLabSingleColumnCards().value, true);

    lab.setLabSingleColumnCards(false);
    assert.equal(storage.getItem("labSingleColumnCards"), "false");
    assert.equal(lab.getLabMergedLevels().value, false);
  } finally {
    globalThis.window = previousWindow;
  }
});
