/**
 * Simple bounded in-memory TTL cache with optional stale-entry reads.
 * Keeps external API calls well inside free-tier rate limits.
 */
export class TtlCache {
    constructor(defaultTtlMs = 10 * 60 * 1000, maxEntries = 200) {
        this.defaultTtlMs = defaultTtlMs;
        this.maxEntries = maxEntries;
        this.store = new Map();
    }

    get(key) {
        const entry = this.store.get(key);
        if (!entry) return null;
        if (Date.now() > entry.expiresAt) return null;
        return entry.value;
    }

    /**
     * Returns cached value even if expired (useful as a fallback on 429/504).
     */
    getStale(key) {
        const entry = this.store.get(key);
        return entry ? entry.value : null;
    }

    set(key, value, ttlMs = this.defaultTtlMs) {
        if (this.store.size >= this.maxEntries && !this.store.has(key)) {
            // Evict oldest inserted entry to bound memory usage
            const oldestKey = this.store.keys().next().value;
            this.store.delete(oldestKey);
        }

        this.store.set(key, {
            value,
            expiresAt: Date.now() + ttlMs,
        });
    }
}

/**
 * Wraps fetch() with an AbortController timeout so slow APIs fail cleanly.
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        return await fetch(url, {
            ...options,
            signal: controller.signal,
        });
    } finally {
        clearTimeout(timer);
    }
}