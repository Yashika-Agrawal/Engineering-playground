---
title: "LINQ: Query Syntax vs Method Syntax"
shortTitle: "LINQ Query vs Method Syntax"
summary: "The two ways to write LINQ queries in C#, how deferred execution works, and database vs. in-memory queries."
domain: languages
kind: concept
why: "LINQ lets you query lists and databases in C# without writing raw SQL strings; knowing both syntaxes and when a query hits the DB vs. memory prevents subtle bugs."
level: beginner
tags: [csharp, linq, ef-core]
order: 1
status: published
---

# LINQ: Query Syntax vs. Method Syntax

![LINQ Query Syntax vs Method Syntax execution diagram](../diagrams/linq-execution.jpg)

---

## The Two Syntaxes

### 1. Method Syntax (Chaining `.Where()`, `.Select()`, `.ToList()`)
- **Best for:** Single-table filters, sorting, or fetching 1 row.
```csharp
var items = _db.Items
    .Where(i => i.Price > 100)
    .ToList();
```

### 2. Query Syntax (`from ... in ... where ... select ...`)
- **Best for:** **Joins** (including self-joins), because it reads almost like SQL.
```csharp
var pairs = (
    from a in _db.Orders
    join b in _db.Employees on a.EmpId equals b.Id
    select new { a.Id, b.Name }
).ToList();
```

---

## SQL → C# Query Syntax Cheat Sheet

- **Order is flipped:** C# Query Syntax **starts with `from` and ends with `select`** (opposite of SQL).

| SQL | C# LINQ Query Syntax | Why / Rule |
| :--- | :--- | :--- |
| `FROM a, b` | `from a in ...` + `join b in ...` | No commas in `from`; use `join` to bring in a second table. |
| `ON a.Id = b.Id` | `on a.Id equals b.Id` | `join` **must** use `equals` (never `==`). |
| `WHERE x = 1 AND y = 2` | `where x == 1 && y == 2` | `where` uses normal C# `==` and `&&` (not `AND`). |
| `ORDER BY x ASC` | `orderby x` *(or `orderby x descending`)* | Must come **before** `select` — `select` is always the final line in Query Syntax. |
| `SELECT *` | `select new { a.Id, b.Name }` | No `*`; pick the exact columns you want in `new { ... }`. |
| *(executes)* | `(...).ToList()` | Executes the query immediately and stores the results in a `List<T>` in memory. |

---

## `.Where().ToList()` vs. `.FirstOrDefault()`
- **`.Where(...).ToList()`** → Returns a **list** of all matching rows (even if only 1 matches). You can't read `.Id` directly from a list.
- **`.FirstOrDefault(...)`** → Returns **1 single object** (the first match), or **`null`** if nothing matched. Always check `if (item == null) return NotFound();` before using it.

---

## Deferred Execution, `ToList()`, and Database vs. In-Memory LINQ

### 1. `IQueryable` vs. `IEnumerable` vs. `List<T>`
| Type | What It Represents | Where It Runs |
| :--- | :--- | :--- |
| **`IQueryable<T>`** | A query plan that a provider (like EF Core) can translate into SQL. | **Database** (PostgreSQL) |
| **`IEnumerable<T>`** | Anything C# can loop over (`foreach`). | **Application memory** (LINQ to Objects) |
| **`List<T>`** | Results already loaded into a concrete list in memory. | **Application memory** |

### 2. What Is Deferred Execution?
Methods like `Where()` and `Select()` **only build a query** — they do not run it yet.
Execution happens only when you **materialize** the query with methods like `ToList()`, `FirstOrDefault()`, `Count()`, or `Any()`, or when something loops over it.

### 3. Database Query vs. In-Memory Join (RailRush Example)
```csharp
var stopsList = _db.TrainStops
    .Where(t => t.TrainId == train.Id)
    .ToList();

var stationList = (
    from stop in stopsList
    join station in _db.Stations
        on stop.StationId equals station.Id
    orderby stop.Sequence
    select new
    {
        station.Code,
        station.Name,
        stop.ArrivalTime,
        stop.DepartureTime,
        stop.Sequence
    }
).ToList();

return Ok(stationList);
```

What happens here:
1. **First `.ToList()`:** Executes `WHERE "TrainId" = ...` in Postgres and loads `stopsList` into memory as a `List<TrainStop>`.
2. **In-memory join:** Because `stopsList` is already a `List`, the `join` runs in **C# memory** (`Enumerable.Join`), not as a SQL `JOIN` — and `_db.Stations` is enumerated into memory too.
3. **Second `.ToList()`:** Executes that in-memory query explicitly inside the controller. *(If you omit it, ASP.NET Core still produces JSON by enumerating the result later during response serialization — `ToList()` just makes execution happen explicitly in your controller.)*

### 4. Keeping the `JOIN` in PostgreSQL
If you start directly from `_db.TrainStops` (still an `IQueryable`) and move `where` inside the same query, EF Core translates the entire `JOIN`, `WHERE`, `ORDER BY`, and `SELECT` into **one SQL query**:

```csharp
var stationList = (
    from stop in _db.TrainStops
    join station in _db.Stations on stop.StationId equals station.Id
    where stop.TrainId == train.Id
    orderby stop.Sequence
    select new
    {
        station.Code,
        station.Name,
        stop.ArrivalTime,
        stop.DepartureTime,
        stop.Sequence
    }
).ToList();
```

---

## When to Use Which?
- **Method Syntax (`.Where()`, `.FirstOrDefault()`, `.ToList()`):** Single-table filters or fetching 1 row.
- **Query Syntax (`from ... join ...`):** Multi-table joins or self-joins (reads just like SQL).
- **Both compile to the exact same method calls** — pick whichever is easier to read.
