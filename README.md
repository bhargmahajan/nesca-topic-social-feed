# Topic Social Feed

[![Live](https://img.shields.io/badge/Live-Demo-blue)](https://nesca-topic-social-feed.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-149eca)](https://react.dev/)

Topic Social Feed is a live social discovery dashboard that combines recent content from YouTube, Bluesky, and Hacker News into one searchable, newest-first feed.

**Live application:** https://nesca-topic-social-feed.vercel.app/

## Features

- Search across multiple public content sources with one topic or keyword.
- Start quickly with suggested topics such as “latest AI updates” or “WebDev”.
- View a unified feed sorted by newest publication time.
- Filter results by YouTube, Bluesky, or Hacker News.
- Open the original post or article in a new tab.
- Display source-specific thumbnails and creator information where available.
- Continue showing partial results when a provider fails.
- Retry failed requests through the interface.
- Cache repeated topic searches to reduce external API usage.

## Main User Journey

1. Open the application.
2. Enter a topic or choose a suggested topic.
3. The client requests `/api/feed?topic=<topic>`.
4. The server searches YouTube, Bluesky, and Hacker News concurrently.
5. Provider-specific responses are normalized into one feed format.
6. The server combines the results and sorts them newest first.
7. The interface displays source filters, feed items, loading states, and source status.
8. The user can filter results or open an item on the original platform.

## Live Deployment

The deployed application is available at:

https://nesca-topic-social-feed.vercel.app/

The deployed feed API can be tested with:

```text
https://nesca-topic-social-feed.vercel.app/api/feed?topic=latest%20AI%20updates
```

At the time of verification, a request for “latest AI updates” returned HTTP 200 with 16 results: 8 from YouTube and 8 from Hacker News. Bluesky was unavailable in that environment and returned HTTP 403. The app correctly displayed the available sources as a partial feed.

## Technology

- **Framework:** Next.js 16 with the App Router
- **Frontend:** React 19
- **Styling:** Tailwind CSS 4
- **Language:** JavaScript
- **Data sources:**
  - YouTube Data API v3
  - Bluesky public search API
  - Hacker News Algolia API
- **Testing:** Node.js built-in test runner
- **Deployment:** Vercel

## Project Structure

```text
src/
├── app/
│   ├── api/feed/route.js       # Server-side feed API
│   ├── globals.css             # Global styles
│   ├── layout.js               # Application layout and metadata
│   └── page.js                 # Search interface and feed UI
└── lib/
    ├── cache.js                # TTL cache and timeout helper
    ├── feed.js                 # Topic, URL, and response normalization
    └── sources.js              # External provider integrations
tests/
├── cache.test.mjs              # Cache and timeout tests
└── feed.test.mjs               # Feed normalization tests
```

## Getting Started

### Requirements

- Node.js 20 or newer
- npm
- A YouTube Data API v3 key for YouTube results

Bluesky and Hacker News do not require API keys for the public endpoints currently used.

### Installation

```bash
git clone https://github.com/bhargmahajan/nesca-topic-social-feed.git
cd nesca-topic-social-feed
npm install
```

### Environment configuration

Create `.env.local` in the project root:

```text
YOUTUBE_API_KEY=your_youtube_api_key
```

Keep the key server-side. Do not add it to client JavaScript or commit it to source control.

If a YouTube key is not configured, YouTube results are reported as unavailable while the remaining providers can still supply results.

### Run checks

```bash
npm test
npm run lint
npm run build
```

## API

### `GET /api/feed`

Fetches and combines live content for a topic.

**Query parameters**

| Parameter | Required | Description |
| --- | --- | --- |
| `topic` | Yes | Topic, keyword, hashtag, or comma-separated search phrase |

**Example**

```text
/api/feed?topic=latest%20AI%20updates
```

**Successful response**

```json
{
  "items": [],
  "sources": {
    "youtube": { "ok": true, "count": 8, "error": null },
    "bluesky": { "ok": true, "count": 10, "error": null },
    "hn": { "ok": true, "count": 8, "error": null }
  },
  "meta": {
    "topic": "latest AI updates",
    "total": 26,
    "cached": false,
    "fetchedAt": "2027-01-01T00:00:00.000Z"
  }
}
```

The `sources` object reports provider status independently. A 400 response is returned for an empty topic, and a 502 response is returned if every provider fails.

## Architecture and Decisions

### Parallel provider requests

The API uses `Promise.allSettled()` so one provider timeout or quota failure does not remove successful results from the other providers.

### Provider normalization

YouTube, Bluesky, and Hacker News return different fields and data structures. Their responses are converted into a shared item format containing:

- `id`
- `source`
- `creator`
- `title`
- `text`
- `mediaUrl`
- `link`
- `publishedAt`

This keeps the UI independent of provider-specific response details.

### URL safety

The app only accepts HTTP and HTTPS URLs for external feed links and media. Unsafe URL schemes are discarded.

### Request timeouts

Provider requests use an eight-second fetch timeout. Slow or stalled requests are reported as provider failures instead of blocking the rest of the application indefinitely.

### Caching

The server keeps a bounded in-memory TTL cache for 30 minutes. Responses are cached only when at least two providers succeed, preventing one transient provider failure from being stored as the complete feed.

The cache is suitable for a prototype or single-instance deployment. It is not shared between server instances and is cleared when the process restarts.

## Deployment

The application is deployed on Vercel.

When deploying, add `YOUTUBE_API_KEY` in the Vercel project environment settings for the appropriate environment. The key must remain on the server and should use the least permissions and host restrictions available.

A typical Vercel deployment includes:

1. Push the project to a Git repository.
2. Import the repository into Vercel.
3. Configure `YOUTUBE_API_KEY`.
4. Build with `npm run build`.
5. Deploy the project.

## Testing

The automated suite covers:

- Topic normalization.
- Unsafe URL filtering.
- YouTube, Bluesky, and Hacker News response normalization.
- Newest-first sorting.
- Cache expiration and eviction.
- Request timeout behavior.

Test verification:

- Unit tests: 10 passed.
- Production build: passed.
- Live deployment: homepage and feed API returned HTTP 200.

## Current Limitations

- Bluesky may return 403 or be blocked from some hosting environments.
- YouTube requires a valid key and available API quota.
- The cache is local to one server process.
- The app has no accounts, saved topics, bookmarks, or notifications.
- The UI does not currently support pagination.
- Provider-level rate limits and quota conditions are not displayed historically.
- Results may differ by provider API coverage and search behavior.
- No moderation, ranking model, personalization, or relevance tuning is included yet.

## Recommended Next Improvements

- Add a shared Redis or managed cache.
- Add account authentication and saved searches.
- Add scheduled topic alerts through email or push notifications.
- Add pagination and advanced source filtering.
- Add provider health and quota monitoring.
- Add integration tests for the live API and UI journey.
- Add accessibility and mobile browser testing.
- Improve metadata and content detail pages.
- Add analytics for source usage and outbound content clicks.
- Support operator configuration for provider limits and fetch intervals.

## Potential Users

- Students and researchers following rapidly changing topics.
- Developers tracking AI, software, security, and open-source news.
- Journalists and community managers monitoring public discussions.
- Professionals who want a combined view of several social and technology sources.

This product solves the problem of checking multiple platforms separately. A future premium model could include saved topics, alerts, team dashboards, API access, or private enterprise topic collections.

## Security

- Do not commit API keys or credentials.
- Store provider credentials in environment variables or a secrets manager.
- Restrict the YouTube key where possible.
- Rotate a key immediately if it may have been exposed.
- Validate and normalize external URLs before rendering them.
