---
title: "Scaling to Millions: Full Architecture Map"
shortTitle: "Full Scaling Roadmap"
summary: "End-to-end revision map of how DNS, CDN, load balancers, stateless web servers, caches, queues, multi-DCs, and sharded DBs fit together."
domain: hld
kind: concept
why: "Seeing every scaling layer in one architecture makes it easy to trace bottlenecks and revise Chapter 1 in 60 seconds."
level: beginner
tags: [hld, architecture, scaling, revision]
order: 8
status: published
area: deploy
problems:
  - "How all system design building blocks fit together at millions of users"
  - "Checklist for scaling a web application from 1 user to millions"
related:
  - "hld/scale-from-zero-to-millions/load-balancer"
  - "hld/scale-from-zero-to-millions/database-replication"
  - "hld/scale-from-zero-to-millions/cache-tier"
  - "hld/scale-from-zero-to-millions/cdn"
  - "hld/scale-from-zero-to-millions/stateless-web-tier"
  - "hld/scale-from-zero-to-millions/message-queues-and-async"
  - "hld/scale-from-zero-to-millions/database-sharding"
quiz:
  question: "Which mechanism routes users to the closest data center in a multi-data-center setup?"
  options:
    - "Database sharding"
    - "GeoDNS"
    - "Cache eviction (LRU)"
    - "Sticky sessions"
  answer: 1
---

# Scaling to Millions: Full Architecture Map

```mermaid
flowchart TB
    U["Users"] -->|Static assets| CDN["CDN Edge"]
    U -->|GeoDNS| LB["Load Balancer"]
    LB --> W1["Stateless Web Server 1"]
    LB --> W2["Stateless Web Server 2"]
    W1 & W2 <--> C[("Cache (Redis)")]
    W1 & W2 <--> S[("Session Store")]
    W1 & W2 -->|Publish| Q[["Message Queue"]]
    Q --> WK["Async Workers"]
    W1 & W2 -->|Writes| DBM[("DB Primary / Shards")]
    DBM -.->|Replicate| DBR[("DB Read Replicas")]
    W1 & W2 -->|Reads| DBR
```

## The Step-by-Step Scaling Checklist

1. **Single Server + DNS:** Start simple — web app, DB, and cache on one box; DNS maps domain to IP.
2. **Separate Web & DB Tiers:** Let application and database scale independently.
3. **Load Balancer + Multiple Web Servers:** Eliminate web SPOF and scale horizontally.
4. **Database Replication:** Route writes to Primary, reads to Replicas.
5. **Cache + CDN:** Cache hot DB results in RAM and static assets at edge servers.
6. **Stateless Web Tier:** Move sessions to a shared store so web servers auto-scale cleanly.
7. **Multi-Data Centers (GeoDNS):** Route users to the nearest DC; failover if a region goes down.
8. **Message Queues:** Decouple slow async work from HTTP requests.
9. **Logging, Metrics & Automation:** Centralize logs/metrics and automate CI/CD & tests.
10. **Database Sharding:** Split data across shards when a single DB hits storage/write limits.

**Revision takeaway:** Scale one bottleneck at a time — start simple, decouple tiers, cache aggressively, and shard only when necessary.
