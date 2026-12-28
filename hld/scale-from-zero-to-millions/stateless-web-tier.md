---
title: "Stateless Web Tier"
shortTitle: "Stateless Web Tier"
summary: "Moving user session state out of web servers into a shared data store so any server can handle any request and auto-scale freely."
domain: hld
kind: concept
why: "Storing session data in web server memory ties users to one machine and breaks horizontal auto-scaling."
level: beginner
tags: [hld, stateless, sessions, scaling]
order: 5
status: published
area: backend
problems:
  - "User gets logged out when load balancer routes them to a different server"
  - "Cannot auto-scale web servers cleanly because each server holds local session state"
related:
  - "hld/scale-from-zero-to-millions/load-balancer"
  - "hld/scale-from-zero-to-millions/cache-tier"
quiz:
  question: "Why is a stateless web tier easier to auto-scale than a stateful one?"
  options:
    - "Stateless servers do not need a database at all"
    - "Any server can handle any request because state lives in a shared external store, so servers can be added or removed anytime"
    - "Stateless servers store all session data in the user's browser URL"
    - "Load balancers are not needed for stateless servers"
  answer: 1
---

# Stateless Web Tier

```mermaid
flowchart LR
    U["Users"] --> LB["Load Balancer"]
    LB --> W1["Web Server 1 (Stateless)"]
    LB --> W2["Web Server 2 (Stateless)"]
    W1 <--> S[("Shared State Store\n(Redis / NoSQL / DB)")]
    W2 <--> S
```

## The Problem with Stateful Servers

A **stateful** server remembers client data (like login sessions or shopping carts) in its own local memory or disk.

- User A logs in on Server 1.
- If the load balancer sends User A's next request to Server 2, **authentication fails** because Server 2 doesn't have User A's session.
- Workarounds like **sticky sessions** (pinning a user to one server) add overhead and make it hard to add, remove, or replace servers when traffic changes.

## How a Stateless Web Tier Fixes It

Move all persistent state (sessions, user preferences) **out of the web servers** into a **shared data store** (such as Redis, Memcached, or a NoSQL database):

1. Every web server is identical and holds **no user state**.
2. Any server can fetch session data from the shared store and handle any user's request.
3. **Auto-scaling becomes trivial:** spin servers up during peak traffic and terminate them when traffic drops without breaking active user sessions.

**Revision takeaway:** Keep web servers stateless by externalizing session data to a shared store so your web tier can scale elastically.
