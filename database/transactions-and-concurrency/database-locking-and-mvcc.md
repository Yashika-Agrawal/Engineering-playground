---
title: "Database Locking, SELECT FOR UPDATE, and MVCC"
shortTitle: "Database Locking & MVCC"
summary: "How row-level locks coordinate concurrent writers, why normal SELECTs do not block in PostgreSQL (MVCC), why the availability check must come after locking, and the trade-off of locking a seat row."
domain: database
kind: concept
why: "Understanding how row-level locks and MVCC work in PostgreSQL prevents race conditions without accidentally causing unnecessary blocking."
level: intermediate
tags: [database, postgresql, locking, mvcc, select-for-update, concurrency]
order: 3
status: published
area: data
problems:
  - "How does SELECT ... FOR UPDATE prevent race conditions?"
  - "Why doesn't a normal SELECT wait for an exclusive row lock in PostgreSQL?"
  - "Should I check availability before or after acquiring a lock?"
related:
  - "database/transactions-and-concurrency/transactions-and-race-conditions"
  - "database/transactions-and-concurrency/transaction-isolation-levels"
  - "database/transactions-and-concurrency/connecting-concurrency-tools"
---

# Database Locking, `SELECT ... FOR UPDATE`, and MVCC

Instead of letting two concurrent requests race and hoping to catch a conflict at the end, **locks** coordinate access up front by making conflicting transactions wait their turn.

---

## 1. What Locks Are (and the Simplified Mental Model)

A **lock** is a database mechanism that temporarily reserves access to a resource (such as a row or a table) for one transaction so another transaction cannot step on it at the same time.

Conceptually, people often start with a simplified two-mode model:
- **Shared lock:** multiple transactions can hold it at the same time (typically for reading / ensuring a row isn't modified underneath them).
- **Exclusive lock:** only **one** transaction can hold it at a time (typically for writing/updating a row); other conflicting lock requests must wait.

*(Note: PostgreSQL does not have just two lock modes — it actually has **multiple table-level lock modes** and **four row-level lock modes** like `FOR UPDATE`, `FOR NO KEY UPDATE`, `FOR SHARE`, and `FOR KEY SHARE`. The shared vs. exclusive split is a useful mental model, not the full PostgreSQL lock matrix.)*

---

## 2. Row-Level Locking with `SELECT ... FOR UPDATE`

Locking an entire `seats` table would stall every train and every coach in the system. Instead, PostgreSQL lets you lock **just the specific row(s)** you care about using `SELECT ... FOR UPDATE`:

```sql
BEGIN;

-- 1. Acquire an exclusive row-level lock on seat B1-5
SELECT id
FROM seats
WHERE id = 42
FOR UPDATE;

-- 2. NOW check if any overlapping booking exists for seat 42
SELECT EXISTS (
  SELECT 1
  FROM bookings
  WHERE seat_id = 42
    AND from_order < 3
    AND to_order > 1
);

-- 3. Insert only if available
INSERT INTO bookings (seat_id, from_order, to_order)
VALUES (42, 1, 3);

COMMIT; -- Lock is released here
```

In C# with EF Core, this means starting an explicit transaction first, running the locking query, and only then checking availability and saving:

```csharp
await using var tx = await _db.Database.BeginTransactionAsync();

// 1. Lock the physical seat row first
await _db.Database.ExecuteSqlInterpolatedAsync(
    $"SELECT id FROM seats WHERE id = {seatId} FOR UPDATE");

// 2. Check overlapping bookings AFTER holding the lock
var isTaken = await _db.Bookings.AnyAsync(b =>
    b.SeatId == seatId &&
    b.FromOrder < request.ToOrder &&
    b.ToOrder > request.FromOrder);

if (isTaken)
    return Conflict("Seat already booked.");

// 3. Save and commit (which releases the lock)
_db.Bookings.Add(booking);
await _db.SaveChangesAsync();
await tx.CommitAsync();
```

### Two critical rules for row locks

1. **Locks are held until the transaction ends (`COMMIT` or `ROLLBACK`).**
   Running `SELECT ... FOR UPDATE` outside an explicit transaction is useless — the single-statement transaction ends immediately and releases the lock before your next query runs.
2. **The availability check MUST happen *after* acquiring the lock, not before.**
   If you check availability first and lock second, Request A and Request B can both pass the check before either acquires the lock — leaving the exact same check-then-act race condition.

```mermaid
sequenceDiagram
  participant A as Request A (Bhopal → Delhi)
  participant DB as PostgreSQL (Seat B1-5)
  participant B as Request B (Bhopal → Jaipur)

  A->>DB: BEGIN + SELECT seat B1-5 FOR UPDATE
  DB-->>A: Lock acquired
  B->>DB: BEGIN + SELECT seat B1-5 FOR UPDATE
  Note over B,DB: B waits until A finishes
  A->>DB: Check overlap → false, INSERT, COMMIT
  Note over DB: Lock released
  DB-->>B: Lock acquired
  B->>DB: Check overlap → true (sees A's commit!)
  B->>DB: ROLLBACK (returns 409 Conflict)
```

---

### Seeing `FOR UPDATE` Block Live in `psql`

You can observe row-level locking directly with **two `psql` terminals** connected to the same PostgreSQL database (if Postgres runs in Docker, use `docker exec -it <container> psql -U <user> -d <db>`):

1. **Terminal 1:** Start a transaction (`BEGIN;`) and lock one row without committing yet:
   ```sql
   BEGIN;
   SELECT "Id", "SeatNumber", "BerthType" FROM "Seats" LIMIT 1 FOR UPDATE;
   ```
   *(Notice the prompt changes from `=#` to `=*#` — the `*` means you are inside an open transaction holding the lock.)*
2. **Terminal 2:** Run the exact same `BEGIN;` and `SELECT ... LIMIT 1 FOR UPDATE;`. Terminal 2 **hangs**, waiting for Terminal 1's lock.
3. **Terminal 1:** Run `ROLLBACK;` (or `COMMIT;`). The lock releases and Terminal 2 immediately wakes up and returns the row.

![Running BEGIN, SELECT FOR UPDATE, and ROLLBACK in psql](../assets/select-for-update-psql.png)

---

## 3. Why a Normal `SELECT` Doesn't Wait in PostgreSQL (MVCC)

If Request A holds an exclusive row-level lock on seat `B1-5` (via `UPDATE` or `SELECT ... FOR UPDATE`), what happens if a third user just browses the seat map with a **normal `SELECT`**?

In PostgreSQL, **the normal `SELECT` does not wait.**

That is because PostgreSQL uses **MVCC (Multi-Version Concurrency Control)**:
- Instead of overwriting a row in place while readers are looking at it, PostgreSQL keeps row versions tagged with transaction IDs.
- A plain `SELECT` reads the last **committed** version visible to its snapshot — so **readers don't block writers, and writers don't block readers**.
- Only another statement that also requests a **conflicting lock** on that row (like another `UPDATE`, `DELETE`, or `SELECT ... FOR UPDATE`) has to wait.

---

## 4. Trade-Off in the RailRush Seat-Booking Scenario

Locking the physical seat row (`B1-5`) is a simple starting strategy to reason about:
- **Request A (`Bhopal → Delhi`, `B1-5`)** and **Request B (`Bhopal → Jaipur`, `B1-5`)** both try to lock `B1-5`, so one waits for the other and the overlapping double-booking is prevented.

However, notice the trade-off:
- Suppose **Request A** wants **Bhopal → Delhi** (`B1-5`) and **Request C** wants **Delhi → Jaipur** (`B1-5`).
- Those two journeys **do not overlap** — sharing physical seat `B1-5` is completely valid.
- Yet if both lock the same physical seat row, Request C is forced to wait until Request A commits, even though their segments never conflict.

*(Note: this locking pattern is documented here as a conceptual starting point to understand row locks and their trade-offs — not as a final architectural choice for RailRush.)*

Next: [Connecting Transactions, Isolation, Locks, and Constraints](./connecting-concurrency-tools.md).
