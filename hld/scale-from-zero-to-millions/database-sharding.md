---
title: "Database Sharding (Horizontal Partitioning)"
shortTitle: "Database Sharding"
summary: "Splitting large datasets across multiple independent databases (shards) and handling shard keys, resharding, hotspots, and joins."
domain: hld
kind: concept
why: "When data outgrows a single database's storage and write capacity, sharding distributes rows across multiple databases."
level: intermediate
tags: [hld, database, sharding, partitioning]
order: 7
status: published
area: data
problems:
  - "Single primary database runs out of disk space or write throughput"
  - "How to partition data across multiple databases and avoid hotspots"
related:
  - "hld/scale-from-zero-to-millions/database-replication"
quiz:
  question: "What is the celebrity (hotspot) problem in database sharding?"
  options:
    - "A shard runs out of read replicas"
    - "Excessive traffic for one popular entity (like a celebrity's posts) overloads the single shard storing that key"
    - "Two shards accidentally get the same IP address"
    - "SQL joins run faster across multiple shards than on one shard"
  answer: 1
---

# Database Sharding (Horizontal Partitioning)

```mermaid
flowchart TB
    W["Web Servers"] -->|"hash(user_id) % 2 == 0"| S0[("Shard 0\n(Even user_ids)")]
    W -->|"hash(user_id) % 2 == 1"| S1[("Shard 1\n(Odd user_ids)")]
```

## Vertical vs. Horizontal Scaling of Databases

- **Vertical scaling:** Bigger DB machine (more CPU/RAM/disk). Hits hardware limits, costs rise sharply, and remains a SPOF.
- **Horizontal scaling (Sharding):** Split one large database into smaller, independent parts called **shards**. Every shard shares the same schema, but each holds a **unique subset of rows** (e.g., `user_id % 4`).

## Choosing a Shard Key

The **shard key** (partition key) determines which shard a row lives on. Pick a key that **distributes data and traffic evenly** across shards (e.g., `user_id` for user-scoped data).

## Key Challenges You Must Handle

1. **Resharding data:** When a shard fills up or traffic grows unevenly, you need to move data between shards. **Consistent hashing** minimizes how many keys must move.
2. **Celebrity (Hotspot) problem:** If Justin Bieber and Katy Perry land on the same shard, that shard gets overwhelmed. Fix: allocate dedicated shards for high-traffic entities or sub-partition further.
3. **Joins & denormalization:** Joining tables across different shards is slow and complex. Common workaround: **denormalize** data so queries hit a single table/shard.

**Revision takeaway:** Shard only when replication and caching aren't enough — it solves write/storage scale at the cost of cross-shard joins and resharding complexity.
