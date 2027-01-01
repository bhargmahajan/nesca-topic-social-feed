import { fetchWithTimeout } from "@/lib/cache";
import {
    normalizeYouTubeItem,
    normalizeBlueskyItem,
    normalizeHnItem,
} from "@/lib/feed";

const YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";
const BLUESKY_SEARCH_URL = "https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts";
const HN_SEARCH_URL = "https://hn.algolia.com/api/v1/search_by_date";

/**
 * Fetches recent YouTube videos via YouTube Data API v3.
 * Requires YOUTUBE_API_KEY in server environment variables.
 */
export async function fetchYouTube(topic, limit = 8) {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
        throw new Error("YOUTUBE_API_KEY is not configured");
    }

    const params = new URLSearchParams({
        part: "snippet",
        type: "video",
        order: "date",
        maxResults: String(limit),
        q: topic,
        key: apiKey,
    });

    const res = await fetchWithTimeout(`${YOUTUBE_SEARCH_URL}?${params.toString()}`, {}, 8000);
    if (!res.ok) {
        if (res.status === 403) {
            throw new Error("YouTube API quota exceeded or key restricted");
        }
        throw new Error(`YouTube API returned HTTP ${res.status}`);
    }

    const data = await res.json();
    return (data.items || []).map(normalizeYouTubeItem).filter(Boolean);
}

/**
 * Fetches recent public Bluesky posts using the cached public API host (no key required).
 */
export async function fetchBluesky(topic, limit = 10) {
    const params = new URLSearchParams({
        q: topic,
        sort: "latest",
        limit: String(limit),
    });

    const res = await fetchWithTimeout(
        `${BLUESKY_SEARCH_URL}?${params.toString()}`,
        { headers: { Accept: "application/json" } },
        8000
    );

    if (!res.ok) {
        throw new Error(
            res.status === 429
                ? "Bluesky rate limit reached"
                : `Bluesky API returned HTTP ${res.status}`
        );
    }

    const data = await res.json();
    return (data.posts || []).map(normalizeBlueskyItem).filter(Boolean);
}

/**
 * Fetches recent Hacker News stories via Algolia's free zero-auth search API.
 */
export async function fetchHackerNews(topic, limit = 8) {
    const params = new URLSearchParams({
        query: topic,
        tags: "story",
        hitsPerPage: String(limit),
    });

    const res = await fetchWithTimeout(
        `${HN_SEARCH_URL}?${params.toString()}`,
        { headers: { Accept: "application/json" } },
        8000
    );

    if (!res.ok) {
        throw new Error(`Hacker News API returned HTTP ${res.status}`);
    }

    const data = await res.json();
    return (data.hits || []).map(normalizeHnItem).filter(Boolean);
}