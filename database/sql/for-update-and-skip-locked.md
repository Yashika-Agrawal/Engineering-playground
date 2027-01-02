---
title: "PostgreSQL Row Locking: FOR UPDATE and SKIP LOCKED"
shortTitle: "FOR UPDATE & SKIP LOCKED"
summary: "How database transactions and PostgreSQL row locks (FOR UPDATE vs FOR UPDATE SKIP LOCKED) prevent double-booking race conditions."
domain: database
kind: concept
why: "Without row-level locking inside a transaction, two concurrent requests can read the same free seat before either writes—causing double bookings."
level: beginner
tags: [postgresql, sql, concurrency, transactions, locking]
order: 3
status: published
area: data
problems:
  - "Two concurrent requests double-book the same seat"
  - "Difference between FOR UPDATE and FOR UPDATE SKIP LOCKED"
related:
  - "database/sql/inner-join"
  - "languages/ef-core/ef-core-basics"
---

# PostgreSQL Row Locking: `FOR UPDATE` and `SKIP LOCKED`

When two users click **Book** at the exact same millisecond, both requests can run `SELECT` to check available seats *before* either request finishes `INSERT`. Both see the same seat as free and both book it — a **Read → Check → Write race condition**.

---

## 1. Why You Need a Transaction (`BEGIN ... COMMIT / ROLLBACK`)

By default, PostgreSQL runs every SQL statement in **auto-commit** mode (open → execute 1 query → immediately release). A row lock only stays held for the lifetime of an open **transaction** (`BEGIN` until `COMMIT` or `ROLLBACK`).

---

## 2. `FOR UPDATE` — Lock the Row and Make Others Wait

```sql
BEGIN;

SELECT "Id", "SeatNumber"
FROM "Seats"
LIMIT 1
FOR UPDATE;
```

- Transaction 1 acquires an **exclusive row lock** on that seat row.
- If Transaction 2 runs the same `FOR UPDATE` query while Transaction 1 is still open, Transaction 2 **pauses and waits** until Transaction 1 runs `COMMIT` or `ROLLBACK`.
- The moment Transaction 1 commits or rolls back, the lock is released and Transaction 2 resumes.

---

## 3. `FOR UPDATE SKIP LOCKED` — Skip Locked Rows Without Waiting

```sql
BEGIN;

SELECT "Id", "SeatNumber"
FROM "Seats"
LIMIT 1
FOR UPDATE SKIP LOCKED;
```

- Transaction 1 locks Seat #1.
- Transaction 2 arrives at the same time, sees Seat #1 is locked, **skips it without waiting**, and immediately locks Seat #2.
- Multiple bookings can run **in parallel** on the same train with zero double-bookings and zero waiting.

---

## 4. Use `FOR UPDATE OF s` When Joining Tables

If your query joins `"Seats" s` with `"Coaches" c`, specify **`FOR UPDATE OF s SKIP LOCKED`**:

- `OF s` tells PostgreSQL to lock **only the `Seat` row (`s`)**, not the shared `Coach` row (`c`).
- Locking `c` as well would cause concurrent requests to skip the entire coach.
