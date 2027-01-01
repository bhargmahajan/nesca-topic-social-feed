import { test } from "node:test";
import assert from "node:assert/strict";
import {
    normalizeTopic,
    safeExternalUrl,
    normalizeYouTubeItem,
    normalizeBlueskyItem,
    normalizeHnItem,
    sortFeedItems,
} from "../src/lib/feed.js";

test("normalizeTopic cleans hashtags, commas, and extra spaces", () => {
    assert.equal(normalizeTopic("  #AI,  #Tech   updates "), "AI Tech updates");
    assert.equal(normalizeTopic("   "), "");
});

test("safeExternalUrl permits http/https and blocks unsafe schemes", () => {
    assert.equal(safeExternalUrl("https://example.com/a"), "https://example.com/a");
    assert.equal(safeExternalUrl("javascript:alert(1)"), null);
    assert.equal(safeExternalUrl("not-a-url"), null);
});

test("normalizeYouTubeItem maps API response to unified schema", () => {
    const item = normalizeYouTubeItem({
        id: { videoId: "abc123" },
        snippet: {
            title: "AI &amp; Agents",
            description: "Latest updates",
            channelTitle: "Tech Channel",
            publishedAt: "2027-01-01T10:00:00Z",
            thumbnails: { high: { url: "https://i.ytimg.com/vi/abc123/hqdefault.jpg" } },
        },
    });

    assert.equal(item.source, "youtube");
    assert.equal(item.title, "AI & Agents");
    assert.equal(item.link, "https://www.youtube.com/watch?v=abc123");
});

test("normalizeBlueskyItem builds web link and extracts image", () => {
    const item = normalizeBlueskyItem({
        cid: "cid1",
        uri: "at://did:plc:123/app.bsky.feed.post/xyz789",
        author: { handle: "alice.bsky.social", displayName: "Alice" },
        record: { text: "New AI model dropped", createdAt: "2027-01-01T11:00:00Z" },
        embed: { images: [{ thumb: "https://cdn.bsky.app/img/thumb.jpg" }] },
    });

    assert.equal(item.source, "bluesky");
    assert.equal(item.creator, "Alice");
    assert.equal(item.link, "https://bsky.app/profile/alice.bsky.social/post/xyz789");
    assert.equal(item.mediaUrl, "https://cdn.bsky.app/img/thumb.jpg");
});

test("normalizeHnItem falls back to HN item URL when external url is absent", () => {
    const item = normalizeHnItem({
        objectID: "42",
        title: "Ask HN: AI tools",
        author: "pg",
        created_at: "2027-01-01T09:00:00Z",
    });

    assert.equal(item.source, "hn");
    assert.equal(item.link, "https://news.ycombinator.com/item?id=42");
});

test("sortFeedItems orders newest items first", () => {
    const sorted = sortFeedItems([
        { id: "old", publishedAt: "2027-01-01T08:00:00Z" },
        { id: "new", publishedAt: "2027-01-01T12:00:00Z" },
        { id: "missing", publishedAt: null },
    ]);

    assert.deepEqual(
        sorted.map((i) => i.id),
        ["new", "old", "missing"]
    );
});