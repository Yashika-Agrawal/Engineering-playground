---
title: "Database Replication (Primary-Replica)"
shortTitle: "Database Replication"
summary: "Separating writes to a primary database and reads across replicas for performance, availability, and failover."
domain: hld
kind: concept
why: "Most apps are read-heavy; replicating data to read-only nodes prevents the database from becoming a bottleneck or single point of failure."
level: beginner
tags: [hld, database, replication, failover]
order: 2
status: published
area: data
problems:
  - "Database CPU/IOPS maxed out from too many read queries"
  - "Single database crash takes down the entire application"
related:
  - "hld/scale-from-zero-to-millions/load-balancer"
quiz:
  question: "What happens if the primary (master) database goes offline in a primary-replica setup?"
  options:
    - "All writes are permanently lost and replicas shut down"
    - "A replica is promoted to become the new primary, and a new replica replaces it"
    - "Web servers automatically write directly to all replicas"
    - "The load balancer buffers writes until the primary restarts"
  answer: 1
---

# Database Replication (Primary-Replica)

```mermaid
flowchart TB
    W["Web Servers"] -->|Writes: INSERT, UPDATE, DELETE| P["Primary DB (Master)"]
    W -->|Reads: SELECT| R1["Replica DB 1"]
    W -->|Reads: SELECT| R2["Replica DB 2"]
    P -.->|Async replication| R1
    P -.->|Async replication| R2
```

## Why One Database Isn't Enough

Once you scale out the web tier, a single database becomes both a **performance bottleneck** and a **single point of failure**. Since most applications have a much higher ratio of reads to writes, you can split the workload.

## How Primary-Replica Replication Works

- **Primary (Master) DB:** Handles all **write/data-modifying** operations (`INSERT`, `UPDATE`, `DELETE`) and replicates changes to replicas.
- **Replica (Slave) DBs:** Receive copies of the data from the primary and handle **read** (`SELECT`) operations only.

## Key Benefits

1. **Better performance:** Read queries spread across multiple replicas instead of competing with writes on one node.
2. **Reliability (data safety):** Data is copied across multiple locations, protecting against disk or machine failure.
3. **High availability & failover:**
   - If a **replica** goes down, reads route to the remaining replicas while a new replica spins up.
   - If the **primary** goes down, a replica is **promoted** to be the new primary (though if replication was asynchronous, the most recent un-replicated writes may need recovery).

## Trade-off to Remember

Replication is usually **asynchronous**, which introduces **replication lag** — a user might write data and immediately read stale data from a replica if they don't read from the primary right after writing.

**Revision takeaway:** Route writes to the primary and reads to replicas; promote a replica if the primary fails.
