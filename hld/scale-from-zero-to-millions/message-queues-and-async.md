---
title: "Message Queues & Async Processing"
shortTitle: "Message Queues"
summary: "Decoupling slow or heavy tasks from web requests using a message queue so producers and consumers scale independently."
domain: hld
kind: concept
why: "Long-running work like image processing or email sending blocks HTTP responses; queues let servers reply immediately and process work asynchronously."
level: beginner
tags: [hld, message-queue, async, decoupling]
order: 6
status: published
area: backend
problems:
  - "HTTP requests time out because background tasks like image resizing or emails take too long"
  - "How to decouple web servers from slow worker processes"
related:
  - "hld/scale-from-zero-to-millions/stateless-web-tier"
quiz:
  question: "What is the main architectural advantage of placing a message queue between web servers and worker services?"
  options:
    - "It eliminates the need for a database"
    - "Producers and consumers are decoupled and can scale independently, even if one side is temporarily down"
    - "It guarantees every HTTP request finishes in under 1 millisecond"
    - "It replaces the load balancer for incoming user traffic"
  answer: 1
---

# Message Queues & Async Processing

```mermaid
flowchart LR
    W["Web Servers (Producers)"] -->|Publish job| Q[["Message Queue"]]
    Q -->|Consume job| C1["Worker 1"]
    Q -->|Consume job| C2["Worker 2"]
```

## What a Message Queue Is

A **message queue** is a durable buffer stored in memory that supports **asynchronous communication**.

- **Producers** (e.g., web servers) publish messages/jobs to the queue and immediately return a response to the user.
- **Consumers** (e.g., worker servers) subscribe to the queue, pull jobs when ready, and execute the heavy work.

## Why It Matters at Scale

Consider photo customization (cropping, blurring, sharpening) or sending confirmation emails:

1. **Faster user responses:** The web server doesn't block the HTTP request waiting for heavy processing to finish.
2. **Decoupling & resilience:** If the consumer service goes down, producers can still enqueue jobs; if producers are busy, consumers keep draining existing jobs.
3. **Independent scaling:** If the queue grows too large, you add more **workers** without touching the web tier. If the queue is empty, you can scale workers down.

**Revision takeaway:** Use a message queue whenever work doesn't need to finish before the HTTP response is sent.
