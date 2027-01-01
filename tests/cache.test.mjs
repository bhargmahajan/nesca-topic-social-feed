import { test } from "node:test";
import assert from "node:assert/strict";
import { TtlCache, fetchWithTimeout } from "../src/lib/cache.js";

test("TtlCache stores and retrieves fresh entries", () => {
    const cache = new TtlCache(5000);
    cache.set("key1", { ok: true });
    assert.deepEqual(cache.get("key1"), { ok: true });
    assert.equal(cache.get("missing"), null);
});

test("TtlCache returns null for expired entries but preserves stale fallback", async () => {
    const cache = new TtlCache(20);
    cache.set("k", "value");

    await new Promise((r) => setTimeout(r, 35));

    assert.equal(cache.get("k"), null);
    assert.equal(cache.getStale("k"), "value");
});

test("TtlCache evicts oldest entry when maxEntries is reached", () => {
    const cache = new TtlCache(5000, 2);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);

    assert.equal(cache.get("a"), null);
    assert.equal(cache.get("b"), 2);
    assert.equal(cache.get("c"), 3);
});

test("fetchWithTimeout aborts slow requests", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (_url, { signal }) =>
        new Promise((_resolve, reject) => {
            signal.addEventListener("abort", () => {
                const err = new Error("Aborted");
                err.name = "AbortError";
                reject(err);
            });
        });

    try {
        await assert.rejects(
            () => fetchWithTimeout("https://example.com", {}, 20),
            (err) => err.name === "AbortError"
        );
    } finally {
        globalThis.fetch = originalFetch;
    }
});