"use client";

import { useState, useCallback, useEffect } from "react";

const QUICK_TOPICS = [
  "latest AI updates",
  "WebDev",
  "Open Source",
  "Cybersecurity",
];

const SOURCE_META = {
  youtube: {
    label: "YouTube",
    badge: "bg-red-100 text-red-800 border-red-200",
    action: "Watch on YouTube",
  },
  bluesky: {
    label: "Bluesky",
    badge: "bg-sky-100 text-sky-800 border-sky-200",
    action: "View on Bluesky",
  },
  hn: {
    label: "Hacker News",
    badge: "bg-orange-100 text-orange-800 border-orange-200",
    action: "Read on HN / Link",
  },
};

function formatRelativeTime(isoString) {
  if (!isoString) return "Recently";
  const ts = Date.parse(isoString);
  if (!Number.isFinite(ts)) return "Recently";

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString();
}

export default function Home() {
  const [topicInput, setTopicInput] = useState("latest AI updates");
  const [activeTopic, setActiveTopic] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const [items, setItems] = useState([]);
  const [sources, setSources] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchFeed = useCallback(async (targetTopic) => {
    const cleaned = targetTopic.trim();
    if (!cleaned) {
      setError("Please enter a keyword or tag (e.g., latest AI updates).");
      return;
    }

    setLoading(true);
    setError("");
    setActiveTopic(cleaned);
    setActiveFilter("all");

    try {
      const res = await fetch(`/api/feed?topic=${encodeURIComponent(cleaned)}`);
      const data = await res.json();

      if (!res.ok) {
        setItems([]);
        setSources(data.sources || null);
        setMeta(null);
        setError(data.error || "Failed to load feed. Please try again.");
        return;
      }

      setItems(data.items || []);
      setSources(data.sources || null);
      setMeta(data.meta || null);
    } catch {
      setItems([]);
      setMeta(null);
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load initial topic automatically on first visit
  useEffect(() => {
    fetchFeed("latest AI updates");
  }, [fetchFeed]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchFeed(topicInput);
  };

  const handleQuickTopic = (preset) => {
    setTopicInput(preset);
    fetchFeed(preset);
  };

  const filteredItems =
    activeFilter === "all"
      ? items
      : items.filter((item) => item.source === activeFilter);

  const failedSources = sources
    ? Object.entries(sources).filter(([, s]) => !s.ok)
    : [];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-3xl px-4 py-10">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Topic Social Feed
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live, recent posts across YouTube, Bluesky, and Hacker News in one unified feed.
          </p>
        </header>

        {/* Search Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <label
            htmlFor="topic"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Topic or Tags
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="topic"
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="e.g., latest AI updates, #React"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="shrink-0 rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Discover"}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_TOPICS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleQuickTopic(preset)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 hover:border-slate-400 hover:bg-slate-100"
              >
                {preset}
              </button>
            ))}
          </div>
        </form>

        {/* Partial-failure notice */}
        {!loading && failedSources.length > 0 && !error && (
          <div
            role="status"
            className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900"
          >
            <strong>Partial feed:</strong>{" "}
            {failedSources
              .map(
                ([key, info]) =>
                  `${SOURCE_META[key]?.label || key} (${info.error})`
              )
              .join(" · ")}
            . Showing live results from available sources.
          </div>
        )}

        {/* Full Error Banner */}
        {error && (
          <div
            role="alert"
            className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => fetchFeed(topicInput)}
              className="shrink-0 rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              Retry
            </button>
          </div>
        )}

        {/* Filter Pills & Meta */}
        {!loading && sources && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveFilter("all")}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${activeFilter === "all"
                    ? "bg-slate-900 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
              >
                All ({items.length})
              </button>
              {Object.entries(SOURCE_META).map(([key, info]) => {
                const count = sources[key]?.count || 0;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveFilter(key)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${activeFilter === key
                        ? "bg-slate-900 text-white"
                        : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                  >
                    {info.label} ({count})
                  </button>
                );
              })}
            </div>

            {meta && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Topic: &ldquo;{meta.topic}&rdquo;</span>
                {meta.cached && (
                  <span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                    Cached
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="mt-6 space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
              />
            ))}
          </div>
        )}

        {/* Unified Feed Cards */}
        {!loading && filteredItems.length > 0 && (
          <ul className="mt-4 space-y-4">
            {filteredItems.map((item) => {
              const sourceInfo = SOURCE_META[item.source] || {
                label: item.source,
                badge: "bg-slate-100 text-slate-800 border-slate-200",
                action: "View original",
              };

              return (
                <li
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-medium ${sourceInfo.badge}`}
                      >
                        {sourceInfo.label}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {item.creator}
                      </span>
                    </div>
                    <time
                      dateTime={item.publishedAt || undefined}
                      className="text-slate-500"
                    >
                      {formatRelativeTime(item.publishedAt)}
                    </time>
                  </div>

                  <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                    {item.mediaUrl && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0"
                      >
                        {/* Standard img avoids next.config remotePatterns lock-in across dynamic CDN hosts */}
                        <img
                          src={item.mediaUrl}
                          alt={item.title || `${sourceInfo.label} preview`}
                          loading="lazy"
                          className="h-32 w-full rounded-lg object-cover sm:h-24 sm:w-40"
                        />
                      </a>
                    )}

                    <div className="min-w-0 flex-1">
                      {item.title && (
                        <h2 className="text-base font-semibold leading-snug text-slate-900">
                          {item.title}
                        </h2>
                      )}
                      {item.text && (
                        <p className="mt-1 line-clamp-3 text-sm text-slate-700">
                          {item.text}
                        </p>
                      )}
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-xs font-medium text-blue-700 hover:underline"
                      >
                        {sourceInfo.action} &rarr;
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Empty State */}
        {!loading && activeTopic && !error && filteredItems.length === 0 && (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-800">
              No posts found for &ldquo;{activeTopic}&rdquo;
              {activeFilter !== "all" ? ` on ${SOURCE_META[activeFilter]?.label}` : ""}.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try a broader keyword or switch back to the All filter.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}