---
title: "Content Delivery Network (CDN)"
shortTitle: "CDN"
summary: "Geographically distributed edge servers that cache static files close to users to cut latency and offload origin servers."
domain: hld
kind: concept
why: "Serving large static assets (images, JS, CSS, video) from a single origin server is slow for distant users and wastes backend bandwidth."
level: beginner
tags: [hld, cdn, caching, networking]
order: 4
status: published
area: frontend
problems:
  - "Images, JS, and CSS load slowly for users far from the server"
  - "Static asset traffic overwhelms backend servers"
related:
  - "networking/web-basics/browser-page-load"
  - "hld/scale-from-zero-to-millions/cache-tier"
quiz:
  question: "What happens when a user requests a static image that is not yet cached on the nearest CDN edge server?"
  options:
    - "The CDN returns an error until an admin uploads the image"
    - "The CDN fetches the image from the origin server, caches it with a TTL, and returns it to the user"
    - "The user's browser is redirected to a database replica"
    - "The CDN asks another user's browser for a copy"
  answer: 1
---

# Content Delivery Network (CDN)

```mermaid
sequenceDiagram
    participant U1 as User A (Nearby)
    participant U2 as User B (Nearby)
    participant CDN as CDN Edge Server
    participant O as Origin Server (S3 / Web)

    U1->>CDN: 1. GET /logo.png
    CDN-->>CDN: Cache Miss
    CDN->>O: 2. Fetch /logo.png
    O-->>CDN: 3. Return file + Cache-Control TTL
    CDN-->>U1: 4. Return /logo.png
    U2->>CDN: 5. GET /logo.png
    CDN-->>U2: 6. Cache Hit (served directly from edge!)
```

## What a CDN Does

A **CDN** is a network of geographically distributed edge servers used to cache and serve **static content** — images, videos, CSS, and JavaScript files. The closer the edge server is to the user, the lower the network latency.

## How Request Flow Works

1. User A requests `logo.png` via a CDN URL (e.g., `https://mysite.cloudfront.net/logo.png`).
2. If the nearest CDN edge server **doesn't have** the file (cache miss), it fetches it from your **origin** (like S3 or your web server).
3. The origin returns the file with an HTTP header such as `Cache-Control` / `Time-to-Live (TTL)`.
4. The CDN caches the file until the TTL expires and serves it to User A.
5. User B in the same region requests `logo.png` and gets it **immediately** from the edge cache.

## Key Considerations

- **Cost:** CDNs charge per data transfer, so avoid caching infrequently accessed assets.
- **TTL & invalidation:** Set TTL carefully — too long serves stale assets; too short causes repeated origin fetches. You can explicitly **invalidate** or version filenames (e.g., `app.v2.js`) on deploy.
- **Fallback:** If the CDN is unreachable, clients should be able to fall back to the origin.

**Revision takeaway:** Offload static files to edge servers near users; use TTLs or versioned filenames to keep assets fresh.
