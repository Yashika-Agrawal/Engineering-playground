---
title: "LINQ: Query Syntax vs Method Syntax"
shortTitle: "LINQ Query vs Method Syntax"
summary: "The two ways to write LINQ queries in C# and when to use each."
domain: languages
kind: concept
why: "LINQ lets you query lists and databases in C# without writing raw SQL strings; knowing both syntaxes makes joins and filters easy to read."
level: beginner
tags: [csharp, linq, ef-core]
order: 1
status: published
---

# LINQ: Query Syntax vs. Method Syntax

```text
  Query Syntax (SQL-like)   ──┐
                              ├──▶  Same C# compiler output  ──▶  SQL (in EF Core)
  Method Syntax (.Where())  ──┘
```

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
| `SELECT *` | `select new { a.Id, b.Name }` | No `*`; pick the exact columns you want in `new { ... }`. |
| *(executes)* | `(...).ToList()` | Without `.ToList()`, LINQ only builds a plan and never hits the DB. |

---

## `.Where().ToList()` vs. `.FirstOrDefault()`
- **`.Where(...).ToList()`** → Returns a **list** of all matching rows (even if only 1 matches). You can't read `.Id` directly from a list.
- **`.FirstOrDefault(...)`** → Returns **1 single object** (the first match), or **`null`** if nothing matched. Always check `if (item == null) return NotFound();` before using it.

---

## When to Use Which?
- **Method Syntax (`.Where()`, `.FirstOrDefault()`, `.ToList()`):** Single-table filters or fetching 1 row.
- **Query Syntax (`from ... join ...`):** Multi-table joins or self-joins (reads just like SQL).
- **Both compile to the exact same code** — pick whichever is easier to read.
