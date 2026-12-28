---
title: "Cache Tier (In-Memory Caching)"
shortTitle: "Cache Tier"
summary: "Using an in-memory cache like Redis or Memcached to serve frequent reads fast and shield the database from repeated queries."
domain: hld
kind: concept
why: "Disk-backed database queries are slow under heavy load; an in-memory cache serves frequent or expensive responses in microseconds."
level: beginner
tags: [hld, cache, redis, performance]
order: 3
status: published
area: backend
problems:
  - "Repeated database queries slow down page load times"
  - "How read-through / cache-aside caching works"
related:
  - "hld/scale-from-zero-to-millions/database-replication"
quiz:
  question: "In a cache-aside (read-through) flow, what does the web server do on a cache miss?"
  options:
    - "Returns a 404 error to the client"
    - "Queries the database, stores the result in the cache, and returns it"
    - "Asks the CDN to fetch the row from the database"
    - "Waits until the TTL expires and retries the cache"
  answer: 1
---

# Cache Tier (In-Memory Caching)

```mermaid
sequenceDiagram
    participant W as Web Server
    participant C as Cache (Redis / Memcached)
    participant D as Database

    W->>C: 1. Check if data exists
    alt Cache Hit
        C-->>W: Return cached data immediately
    else Cache Miss
        C-->>W: Not found
        W->>D: 2. Query database
        D-->>W: Return data
        W->>C: 3. Store in cache (with TTL)
    end
```

## Why Add a Cache Tier?

Every page load triggers one or more database queries. Repeatedly hitting disk-backed databases slows down response times and wastes DB capacity. A **cache** stores expensive or frequently accessed data **in memory** (RAM), which is orders of magnitude faster than disk.

## Cache-Aside (Read-Through) Flow

1. Web server checks the cache first.
2. **Cache hit:** Data is returned directly from memory — no DB call needed.
3. **Cache miss:** Web server queries the database, writes the result back into the cache, and returns it to the user.

## Practical Considerations

- **When to use:** Read-heavy, infrequently modified data (e.g., user profiles, product catalogs). Avoid caching critical data that must never be lost if the cache restarts.
- **Expiration (TTL):** Always set a Time-To-Live. Too short causes frequent DB queries; too long serves stale data.
- **Consistency:** Writes update the DB and invalidate/update the cache; async updates can briefly show stale values.
- **Eviction policy:** When memory fills up, evict old entries using **LRU** (Least Recently Used), LFU, or FIFO.
- **Avoid SPOF:** Deploy multiple cache nodes across data centers so a single cache crash doesn't flood the DB.

**Revision takeaway:** Check memory before disk, always set a TTL, and pick an eviction policy like LRU before cache memory fills up.
