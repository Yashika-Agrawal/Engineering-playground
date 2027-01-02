---
title: "Database Transactions and Race Conditions"
shortTitle: "Transactions & Race Conditions"
summary: "Why check-then-act code double-books seats under concurrent load, what a database transaction guarantees, and why atomicity alone does not prevent race conditions."
domain: database
kind: concept
why: "Understanding the difference between atomicity and isolation explains why SaveChangesAsync() alone cannot stop two concurrent requests from booking the same seat."
level: beginner
tags: [database, postgresql, transactions, concurrency, race-condition, ef-core]
order: 1
status: published
area: data
problems:
  - "Two concurrent requests booked the same seat"
  - "Why doesn't SaveChangesAsync() prevent race conditions?"
  - "Difference between atomicity and isolation in databases"
related:
  - "database/transactions-and-concurrency/transaction-isolation-levels"
  - "database/transactions-and-concurrency/database-locking-and-mvcc"
  - "frontend/javascript/concurrent-requests-and-promise-all"
  - "languages/ef-core/ef-core-basics"
---

# Database Transactions and Race Conditions

When you test a booking endpoint with one request at a time, everything looks right. The bug only shows up when two users click **Book** at the exact same moment (for example, using a [concurrent `Promise.all()` test](../../frontend/javascript/concurrent-requests-and-promise-all.md)).

---

## 1. The Check-Then-Act Race Condition

Imagine a train route **Bhopal → Delhi → Jaipur** and physical seat **`B1-5`**:

- **Request A** wants **Bhopal → Delhi**, seat `B1-5`.
- **Request B** wants **Bhopal → Jaipur**, seat `B1-5`.

These two journeys **overlap** on the Bhopal → Delhi segment, so only one of them should get seat `B1-5`. (By contrast, **Bhopal → Delhi** and **Delhi → Jaipur** do *not* overlap — two passengers can validly share the same physical seat on separate legs of the trip.)

Now look at typical "check-then-act" booking logic in C#:

```csharp
// 1. CHECK: Is seat B1-5 already booked for an overlapping segment?
var isTaken = await _db.Bookings.AnyAsync(b =>
    b.SeatId == seatId &&
    b.FromOrder < request.ToOrder &&
    b.ToOrder > request.FromOrder);

if (isTaken)
    return Conflict("Seat already booked.");

// 2. ACT: Create and save the booking
_db.Bookings.Add(new Booking { SeatId = seatId, /* ... */ });
await _db.SaveChangesAsync();
```

When Request A and Request B arrive at the same time, their steps interleave:

```mermaid
sequenceDiagram
  participant A as Request A (Bhopal → Delhi)
  participant DB as PostgreSQL
  participant B as Request B (Bhopal → Jaipur)

  A->>DB: SELECT (is B1-5 taken?)
  B->>DB: SELECT (is B1-5 taken?)
  DB-->>A: false (available)
  DB-->>B: false (available)
  A->>DB: INSERT booking for B1-5
  B->>DB: INSERT booking for B1-5
  Note over DB: Both bookings succeed — double booked!
```

Both requests read the database *before* either one writes. Both see `isTaken == false`, and both insert a booking for `B1-5`.

### Why checking availability a second time before saving is still unsafe

A common first instinct is to run the `AnyAsync(...)` check again right before `SaveChangesAsync()`. That only shrinks the timing window from milliseconds to microseconds — it does **not** eliminate it. As long as there is *any* gap between reading and writing without concurrency control, two requests can still pass the second check together and both write.

---

## 2. What Is a Database Transaction?

A **transaction** groups one or more SQL statements into a single logical unit of work:

```sql
BEGIN;
  -- Statement 1: insert booking
  -- Statement 2: insert payment record
COMMIT;
```

If every statement succeeds, `COMMIT` makes all changes permanent together. If anything fails midway, `ROLLBACK` undoes every change made since `BEGIN`, leaving the database as if the transaction never started.

That all-or-nothing guarantee is called **Atomicity** (the **A** in ACID).

---

## 3. Why `SaveChangesAsync()` Alone Doesn't Solve Concurrency

In EF Core, calling `await _db.SaveChangesAsync()` automatically wraps all pending `INSERT` / `UPDATE` / `DELETE` commands in a transaction if you haven't started one yourself.

So why did our seat still get double-booked?

1. **The `AnyAsync()` read happened *outside* `SaveChangesAsync()`.** Each call ran as its own separate statement.
2. **Even if you put `AnyAsync()` and `SaveChangesAsync()` inside one explicit transaction (`BeginTransactionAsync()`), atomicity alone still doesn't stop the race condition.**

```csharp
await using var tx = await _db.Database.BeginTransactionAsync();

var isTaken = await _db.Bookings.AnyAsync(/* ... */); // Both A and B can still read false!
if (isTaken) return Conflict("Seat already booked.");

_db.Bookings.Add(booking);
await _db.SaveChangesAsync();
await tx.CommitAsync();
```

### Atomicity vs. Isolation

- **Atomicity** answers: *"If this single transaction crashes halfway through, will the database be left half-updated?"* (All-or-nothing for **one** transaction.)
- **Isolation** answers: *"While two transactions are running at the same time, what can they see of each other's reads and writes?"* (Coordination between **concurrent** transactions.)

Putting check-then-act inside a transaction gives you atomicity, not automatic protection against concurrent reads. To control what concurrent transactions see — or to coordinate who writes first — you need **isolation levels** and/or **locks**.

Next: [Transaction Isolation Levels](./transaction-isolation-levels.md).
