import test from "node:test";
import assert from "node:assert/strict";
import { createCachedResource } from "../src/util/ReadList.js";

test("cached resource deduplicates concurrent loads and keeps the result", async () => {
  let calls = 0;
  const resource = createCachedResource(async () => {
    calls += 1;
    await Promise.resolve();
    return { value: calls };
  });
  const [left, right] = await Promise.all([resource.load(), resource.load()]);
  assert.equal(calls, 1);
  assert.equal(left, right);
  assert.deepEqual(resource.peek(), { value: 1 });
  assert.equal(resource.isLoaded(), true);
});

test("failed loads are not cached permanently", async () => {
  let calls = 0;
  const resource = createCachedResource(async () => {
    calls += 1;
    if (calls === 1) throw new Error("temporary failure");
    return "ok";
  });
  await assert.rejects(resource.load(), /temporary failure/);
  assert.equal(resource.isLoaded(), false);
  assert.equal(await resource.load(), "ok");
  assert.equal(calls, 2);
});

test("reset and refresh replace cached state and clear old indexes", async () => {
  let calls = 0;
  let resets = 0;
  const resource = createCachedResource(async () => ++calls, {
    onReset: () => { resets += 1; },
  });
  assert.equal(await resource.load(), 1);
  assert.equal(resource.peek(), 1);
  resource.reset();
  assert.equal(resourcesLoaded(resource), false);
  assert.equal(await resource.load(), 2);
  assert.equal(await resource.refresh(), 3);
  assert.equal(resets, 2);
});

function resourcesLoaded(resource) {
  return resource.isLoaded();
}
