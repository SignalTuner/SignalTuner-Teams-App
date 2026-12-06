const test = require("node:test"), assert = require("node:assert/strict");
const { trackDownload } = require("./loadTabModule.cjs")("analyticsClient.ts");
test("installer actions send platform and optional bearer identity without personal fields", async () => {
  const original = global.fetch, calls = [];
  global.fetch = async (...args) => { calls.push(args); return { ok: true }; };
  try {
    trackDownload("https://api.example.test/", "synthetic-token", "teams", "Windows");
    trackDownload("https://api.example.test/", "", "teams", "macOS");
    trackDownload("https://api.example.test/", "", "teams", "Launch");
    await Promise.resolve();
    assert.equal(calls.length, 2);
    assert.equal(calls[0][0], "https://api.example.test/api/analytics/events");
    const first = JSON.parse(calls[0][1].body), second = JSON.parse(calls[1][1].body);
    assert.equal(first.source, "teams"); assert.equal(first.platform, "windows"); assert.equal(second.platform, "macos");
    assert.notEqual(first.eventId, second.eventId);
    assert.deepEqual(Object.keys(first).sort(), ["eventId", "kind", "platform", "source"]);
    assert.equal(calls[0][1].headers.Authorization, "Bearer synthetic-token");
    assert.equal(calls[1][1].headers.Authorization, undefined);
    assert.equal(calls[0][1].referrerPolicy, "no-referrer");
  } finally { global.fetch = original; }
});
test("unavailable analytics never interrupts the installer action", async () => {
  const original = global.fetch;
  global.fetch = () => { throw new Error("offline"); };
  try { assert.doesNotThrow(() => trackDownload("https://api.example.test", "", "teams", "Windows")); }
  finally { global.fetch = original; }
});

