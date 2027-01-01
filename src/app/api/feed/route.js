import { NextResponse } from "next/server";
import { TtlCache } from "@/lib/cache";
import { normalizeTopic, sortFeedItems } from "@/lib/feed";
import { fetchYouTube, fetchBluesky, fetchHackerNews } from "@/lib/sources";

const feedCache = new TtlCache(30 * 60 * 1000, 100); // 30 minutes

function summarizeResult(result) {
    if (result.status === "fulfilled") {
        return {
            ok: true,
            count: result.value.length,
            error: null,
        };
    }
    return {
        ok: false,
        count: 0,
        error: result.reason?.message || "Source temporarily unavailable",
    };
}

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const rawTopic = searchParams.get("topic") || "";
    const topic = normalizeTopic(rawTopic);

    if (!topic) {
        return NextResponse.json(
            { error: "Please enter a topic or keyword (for example: latest AI updates)." },
            { status: 400 }
        );
    }

    const cacheKey = topic.toLowerCase();
    const cached = feedCache.get(cacheKey);
    if (cached) {
        return NextResponse.json(
            { ...cached, meta: { ...cached.meta, cached: true } },
            { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800" } }
        );
    }

    // Parallel fan-out: if one platform fails/hits quota, the others still succeed
    const [ytResult, bskyResult, hnResult] = await Promise.allSettled([
        fetchYouTube(topic),
        fetchBluesky(topic),
        fetchHackerNews(topic),
    ]);

    const combined = [
        ...(ytResult.status === "fulfilled" ? ytResult.value : []),
        ...(bskyResult.status === "fulfilled" ? bskyResult.value : []),
        ...(hnResult.status === "fulfilled" ? hnResult.value : []),
    ];

    const items = sortFeedItems(combined);
    const sources = {
        youtube: summarizeResult(ytResult),
        bluesky: summarizeResult(bskyResult),
        hn: summarizeResult(hnResult),
    };

    const allFailed = !sources.youtube.ok && !sources.bluesky.ok && !sources.hn.ok;
    if (allFailed) {
        return NextResponse.json(
            {
                error: "All content sources are temporarily unavailable. Please try again shortly.",
                sources,
            },
            { status: 502 }
        );
    }

    const payload = {
        items,
        sources,
        meta: {
            topic,
            total: items.length,
            cached: false,
            fetchedAt: new Date().toISOString(),
        },
    };

    // Only cache when at least two sources succeeded so transient hiccups don't stick
    const successCount = [sources.youtube.ok, sources.bluesky.ok, sources.hn.ok].filter(Boolean).length;
    if (successCount >= 2) {
        feedCache.set(cacheKey, payload);
    }

    return NextResponse.json(payload, {
        headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800" },
    });
}