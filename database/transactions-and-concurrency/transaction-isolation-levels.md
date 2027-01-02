---
title: "Transaction Isolation Levels (SQL Standard vs. PostgreSQL)"
shortTitle: "Transaction Isolation Levels"
summary: "How Read Uncommitted, Read Committed, Repeatable Read, and Serializable control what concurrent transactions see, and how PostgreSQL implements them with MVCC and SSI."
domain: database
kind: concept
why: "Knowing what each isolation level actually prevents in PostgreSQL stops you from assuming a transaction automatically prevents double-booking."
level: intermediate
tags: [database, postgresql, transactions, isolation-levels, mvcc, concurrency]
order: 2
status: published
area: data
problems:
  - "What are the 4 SQL transaction isolation levels?"
  - "Does Repeatable Read or Serializable prevent double-booking in PostgreSQL?"
  - "Why does PostgreSQL throw serialization failures (40001)?"
related:
  - "database/transactions-and-concurrency/transactions-and-race-conditions"
  - "database/transactions-and-concurrency/database-locking-and-mvcc"
  - "database/transactions-and-concurrency/connecting-concurrency-tools"
---

# Transaction Isolation Levels (SQL Standard vs. PostgreSQL)

Running transactions one-by-one would prevent all concurrency bugs, but it would make a busy database painfully slow. **Isolation levels** let you choose the trade-off between **strict correctness** and **concurrent throughput**.

To understand the four levels, it helps to name the anomalies they guard against:
- **Dirty read:** reading uncommitted changes from another transaction that might later roll back.
- **Non-repeatable read:** reading the same row twice inside one transaction and getting different values because another transaction updated and committed it in between.
- **Phantom read:** running the same range/filter query twice inside one transaction and seeing new rows appear (or disappear) because another transaction inserted/deleted matching rows and committed.
- **Serialization anomaly (e.g. write skew):** two concurrent transactions each read data and make decisions that are valid individually, but together produce a result that could never happen if they had run one after the other.

---

## 1. Read Uncommitted

- **SQL standard:** A transaction may see uncommitted changes made by other transactions (**dirty reads allowed**).
- **Example:** Request A inserts a booking for seat `B1-5` (not yet committed). Request B reads it and rejects the user, then Request A's payment fails and rolls back — Request B acted on data that never existed.
- **PostgreSQL behaviour:** PostgreSQL **does not support dirty reads**. If you request `READ UNCOMMITTED`, PostgreSQL silently treats it as **`READ COMMITTED`**.

---

## 2. Read Committed (PostgreSQL Default)

- **What a transaction sees:** Only data that was already committed.
- **Anomalies prevented:** Dirty reads.
- **Anomalies allowed:** Non-repeatable reads, phantom reads, and write skew.
- **PostgreSQL behaviour:** Takes a **fresh snapshot at the start of each SQL statement**. If Transaction B commits between Transaction A's first `SELECT` and second `SELECT`, Transaction A's second `SELECT` will see B's new data.
- **Seat-booking example:**
  - Request A (`Bhopal → Delhi`, `B1-5`) runs `SELECT` → sees seat available.
  - Request B (`Bhopal → Jaipur`, `B1-5`) runs `SELECT` → also sees seat available (A hasn't committed yet).
  - Both insert and commit → **double-booked**.

---

## 3. Repeatable Read

- **What a transaction sees:** A consistent view of the database as it existed when the transaction began (specifically, when its first non-transaction-control statement runs in PostgreSQL).
- **SQL standard:** Prevents dirty reads and non-repeatable reads, but *allows* phantom reads.
- **PostgreSQL behaviour:** Uses a **transaction-level MVCC snapshot**, which is stronger than the SQL standard minimum — **PostgreSQL's `REPEATABLE READ` also prevents phantom reads**.
  - If two transactions try to `UPDATE` or `DELETE` the *same* existing row concurrently, PostgreSQL aborts the second one with a serialization error.
  - However, **write skew / insert races are still possible**.
- **Seat-booking example (why `REPEATABLE READ` still allows double-booking on `INSERT`):**
  - Request A (`Bhopal → Delhi`) and Request B (`Bhopal → Jaipur`) both start `REPEATABLE READ` transactions.
  - Both snapshots show **no existing booking** for `B1-5`.
  - Both insert a *new* row into `bookings` (neither updates the same existing row).
  - Both commit cleanly → **still double-booked**!

---

## 4. Serializable

- **What a transaction sees:** Behaves *as if* concurrent transactions ran strictly one after another in some serial order — even though they execute concurrently.
- **Anomalies prevented:** Dirty reads, non-repeatable reads, phantom reads, and serialization anomalies (like our overlapping `INSERT` race).
- **PostgreSQL behaviour:** Uses **Serializable Snapshot Isolation (SSI)**. Rather than locking entire tables, PostgreSQL lets transactions run concurrently on snapshots while tracking read/write dependencies (`SIRead` locks). If it detects a dangerous cycle that violates serializability, it **aborts one of the transactions** with a serialization failure (`SQLSTATE 40001: could not serialize access due to read/write dependencies among transactions`).
- **Seat-booking example:**
  - Request A (`Bhopal → Delhi`, `B1-5`) and Request B (`Bhopal → Jaipur`, `B1-5`) both query overlapping bookings and both try to insert.
  - PostgreSQL detects that A's insert invalidates B's earlier query (and vice versa).
  - One commits; the other is aborted with error `40001`.

### Applications must retry on serialization failures

Because `SERIALIZABLE` (and sometimes `REPEATABLE READ`) resolves conflicts by aborting a transaction rather than blocking forever, **your application code must catch `40001` errors and retry the entire transaction** from the beginning (re-reading fresh data, where the retry will now see the seat is taken and return `409 Conflict`).

```sql
BEGIN TRANSACTION ISOLATION LEVEL SERIALIZABLE;
  -- 1. Check overlapping bookings for B1-5
  -- 2. Insert booking if available
COMMIT;
-- If PostgreSQL returns SQLSTATE 40001, roll back and retry the whole transaction.
```

---

## Summary: SQL Standard vs. PostgreSQL

| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom Read | Serialization Anomaly | PostgreSQL Implementation Note |
| --- | --- | --- | --- | --- | --- |
| **Read Uncommitted** | Allowed (SQL) / **Prevented (PG)** | Allowed | Allowed | Allowed | Treated identically to `READ COMMITTED` |
| **Read Committed** *(default)* | Prevented | Allowed | Allowed | Allowed | Fresh MVCC snapshot per **statement** |
| **Repeatable Read** | Prevented | Prevented | Allowed (SQL) / **Prevented (PG)** | Allowed | Single MVCC snapshot per **transaction** |
| **Serializable** | Prevented | Prevented | Prevented | Prevented | Uses **SSI**; can abort with `40001` (requires app retries) |

Next: [Database Locking and MVCC](./database-locking-and-mvcc.md).
