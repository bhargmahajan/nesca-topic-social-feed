/**
 * Normalizes a topic string (trims whitespace, removes leading '#' and extra commas).
 */
export function normalizeTopic(rawTopic) {
    if (typeof rawTopic !== "string") return "";
    return rawTopic
        .replace(/#/g, "")
        .replace(/,/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Allows only http/https URLs so external links are always safe to render.
 */
export function safeExternalUrl(url) {
    if (typeof url !== "string" || !url.trim()) return null;
    try {
        const parsed = new URL(url);
        if (parsed.protocol === "https:" || parsed.protocol === "http:") {
            return parsed.toString();
        }
        return null;
    } catch {
        return null;
    }
}

/**
 * Decodes basic HTML entities returned by some APIs (like YouTube snippets).
 */
function decodeHtml(text) {
    if (typeof text !== "string") return "";
    return text
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
}

/**
 * Normalizes a YouTube Data API v3 search.list item.
 */
export function normalizeYouTubeItem(item) {
    const videoId = item?.id?.videoId;
    const snippet = item?.snippet;
    if (!videoId || !snippet) return null;

    return {
        id: `youtube-${videoId}`,
        source: "youtube",
        creator: decodeHtml(snippet.channelTitle || "YouTube Creator"),
        title: decodeHtml(snippet.title || "Untitled video"),
        text: decodeHtml(snippet.description || ""),
        mediaUrl:
            safeExternalUrl(snippet.thumbnails?.high?.url) ||
            safeExternalUrl(snippet.thumbnails?.medium?.url) ||
            safeExternalUrl(snippet.thumbnails?.default?.url),
        link: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
        publishedAt: snippet.publishedAt || null,
    };
}

/**
 * Converts an AT Protocol URI (at://did/app.bsky.feed.post/rkey) to a bsky.app web URL.
 */
function buildBlueskyUrl(authorHandle, uri) {
    if (!authorHandle || typeof uri !== "string") return null;
    const parts = uri.split("/");
    const rkey = parts[parts.length - 1];
    if (!rkey) return null;
    return `https://bsky.app/profile/${encodeURIComponent(authorHandle)}/post/${encodeURIComponent(rkey)}`;
}

/**
 * Normalizes a Bluesky public.api.bsky.app searchPosts item.
 */
export function normalizeBlueskyItem(post) {
    const uri = post?.uri;
    const author = post?.author;
    const record = post?.record;
    if (!uri || !author || !record) return null;

    const firstImage =
        post?.embed?.images?.[0]?.thumb ||
        post?.embed?.images?.[0]?.fullsize ||
        post?.embed?.media?.images?.[0]?.thumb ||
        null;

    return {
        id: `bluesky-${post.cid || uri}`,
        source: "bluesky",
        creator: author.displayName || `@${author.handle}`,
        title: "",
        text: record.text || "",
        mediaUrl: safeExternalUrl(firstImage),
        link: buildBlueskyUrl(author.handle, uri) || `https://bsky.app/profile/${encodeURIComponent(author.handle)}`,
        publishedAt: record.createdAt || post.indexedAt || null,
    };
}

/**
 * Normalizes a Hacker News Algolia API hit.
 */
export function normalizeHnItem(hit) {
    if (!hit?.objectID) return null;
    const fallbackLink = `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`;

    return {
        id: `hn-${hit.objectID}`,
        source: "hn",
        creator: hit.author || "HN User",
        title: hit.title || hit.story_title || "Hacker News discussion",
        text: hit.story_text || hit.comment_text || "",
        mediaUrl: null,
        link: safeExternalUrl(hit.url) || fallbackLink,
        publishedAt: hit.created_at || null,
    };
}

/**
 * Sorts normalized feed items newest-first by publishedAt timestamp.
 */
export function sortFeedItems(items) {
    return [...items].sort((a, b) => {
        const tA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
        const tB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
        return (Number.isFinite(tB) ? tB : 0) - (Number.isFinite(tA) ? tA : 0);
    });
}