---
title: "Query Parameters & Filtering with EF Core"
summary: "How ASP.NET Core reads optional query parameters with [FromQuery] and translates EF Core .Where() into SQL WHERE clauses."
domain: languages
level: beginner
tags: [aspnet-core, ef-core, linq, query-parameters]
order: 3
status: published
kind: stack
paths: 
  - name: build-railrush
    step: 13
area: backend
problems:
  - "Query parameter is always null in controller"
  - "Case-sensitive filter misses lowercase input"
related:
  - "languages/aspnet-core/controllers-and-routing"
  - "languages/ef-core/ef-core-basics"
---

# Query Parameters & Filtering with EF Core

---

## 1. The Problem
An endpoint like `GET /api/items` returns **every** row in the table. As the database grows, downloading all rows and filtering them in the browser becomes slow. We want the client to pass optional search text in the URL (e.g., `GET /api/items?q=pen`) and let PostgreSQL filter the rows.

---

## 2. Reading Query Parameters (`[FromQuery]`)
In ASP.NET Core, `[FromQuery]` tells the framework to read a value from the URL's `?key=value` part:

```csharp
[HttpGet]
public IActionResult GetItems([FromQuery] string? q)
```

For example, if the user visits:
```text
https://localhost:7130/api/items?q=pen
```
ASP.NET Core passes `"pen"` into `q`, and only matching items are returned.

- **Why `string?` (nullable) instead of `string`?**
  Because `[ApiController]` treats non-nullable parameters as **required**. If `q` is `string` (not `string?`), calling `GET /api/items` without `?q=...` automatically fails with `400 Bad Request`. Making it `string?` makes `?q=...` optional.

---

## 3. Filtering in EF Core (`.Where(...)`)
`.Where(...)` is how you write a SQL `WHERE` clause in C#:

```csharp
if (string.IsNullOrWhiteSpace(q))
{
    return Ok(_db.Items.ToList());
}

var items = _db.Items
    .Where(i => i.Name.ToLower().Contains(q.ToLower()) ||
                i.Code.ToLower().Contains(q.ToLower()))
    .ToList();

return Ok(items);
```

### Exact Match (`==`) vs. Partial Search (`Contains`)
- `i.Code.ToLower() == q.ToLower()` only matches if the user types the **exact** full code.
- `.Contains(q.ToLower())` matches partial text anywhere in the name or code (e.g., `"del"` matches `"New Delhi"`).
