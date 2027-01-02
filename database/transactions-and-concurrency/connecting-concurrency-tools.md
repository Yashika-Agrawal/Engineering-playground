---
title: "Connecting Transactions, Isolation, Locks, and Constraints"
shortTitle: "Transactions vs. Isolation vs. Locks"
summary: "How transactions, isolation levels, locks, and database constraints solve related but distinct problems in concurrent systems."
domain: database
kind: concept
why: "Seeing how transactions, isolation, locks, and constraints each solve a different layer of the problem stops you from expecting one mechanism to do another's job."
level: intermediate
tags: [database, postgresql, transactions, isolation-levels, locking, constraints, concurrency]
order: 4
status: published
area: data
problems:
  - "Difference between transactions, isolation levels, locks, and constraints"
  - "Which database mechanism prevents double-booking?"
related:
  - "database/transactions-and-concurrency/transactions-and-race-conditions"
  - "database/transactions-and-concurrency/transaction-isolation-levels"
  - "database/transactions-and-concurrency/database-locking-and-mvcc"
---

# Connecting Transactions, Isolation, Locks, and Constraints

When debugging a race condition like two users booking seat `B1-5` at once, it is easy to blur **transactions**, **isolation levels**, **locks**, and **constraints** together. They work side by side, but each one solves a different problem.

---

## What Each Mechanism Actually Solves

| Mechanism | Question it answers | What it does **not** guarantee on its own |
| --- | --- | --- |
| **Transaction** (`BEGIN ... COMMIT`) | *"If step 2 fails, can we undo step 1 so the database isn't left half-updated?"* (Atomicity) | Does not stop two concurrent requests from reading the same stale availability under default `READ COMMITTED`. |
| **Isolation Level** (`READ COMMITTED`, `REPEATABLE READ`, `SERIALIZABLE`) | *"What can concurrent transactions see of each other's reads and writes?"* | `READ COMMITTED` and `REPEATABLE READ` still allow overlapping `INSERT` races; `SERIALIZABLE` detects them by aborting with `40001`, which requires application retries. |
| **Locks** (`SELECT ... FOR UPDATE`) | *"How do we make conflicting transactions take turns on specific rows?"* | Only coordinates transactions that actually acquire the conflicting lock inside a transaction; locking too coarse a row (like a physical seat) can make non-overlapping work wait. |
| **Database Constraints** (`UNIQUE`, `CHECK`, PostgreSQL `EXCLUDE`) | *"What invariants must the stored data ALWAYS obey, no matter what bug exists in application code?"* | Enforces data validity at write time (failing invalid writes), rather than coordinating multi-step business workflows by itself. |

---

## How They Fit Together on the RailRush Scenario

Consider our three requests for physical seat **`B1-5`**:
- **Request A:** `Bhopal → Delhi`
- **Request B:** `Bhopal → Jaipur` *(conflicts with A — overlapping segment)*
- **Request C:** `Delhi → Jaipur` *(valid alongside A — non-overlapping segment)*

Each tool plays a distinct role when designing a booking flow:

1. **Transaction** groups the check, the booking insert, and any related writes (like ticket or payment records) so they succeed or roll back together.
2. **Isolation level** defines the snapshot visibility rules for every query inside that transaction (and at `SERIALIZABLE`, can detect read/write cycles across concurrent transactions if the app handles retries).
3. **Locking** (such as locking a row with `SELECT ... FOR UPDATE`) explicitly serializes concurrent requests around a shared coordination point — though choosing *what* to lock matters, because locking the physical seat row makes Request C wait on Request A even though their segments don't overlap.
4. **Database constraints** act as the final guard rail inside PostgreSQL itself — ensuring that even if a code path forgets to lock or runs concurrently, the database rejects an invalid overlapping state instead of silently storing corrupted data.

Rather than one silver bullet, reliable concurrency control usually combines **transactions** with the right mix of **locking**, **isolation**, and **database constraints** based on the exact contention pattern of the domain.
