---
title: "Connecting a Controller to the Database (Without DI First)"
summary: "Why controllers use AppDbContext instead of Program.cs, and what happens when we create AppDbContext manually without Dependency Injection."
domain: backend
level: beginner
tags: [aspnet-core, ef-core, dbcontext, dependency-injection]
order: 1
status: published
kind: concept
paths: 
  - name: build-railrush
    step: 5
area: backend
problems:
  - "How to query Postgres inside an ASP.NET controller"
  - "Injecting AppDbContext into a controller"
related:
  - "languages/ef-core/ef-core-basics"
  - "languages/aspnet-core/controllers-and-routing"
---

# Connecting a Controller to the Database

---

## 1. The Problem
A controller can receive an HTTP request (e.g., `GET /api/items`), but it only returns a hardcoded string. We need it to fetch real records from PostgreSQL.

---

## 2. Why `AppDbContext` Instead of `Program.cs`?
- **`Program.cs`** only holds the **connection string** (the address & password for Postgres). It doesn't know what tables exist or how to run queries.
- **`AppDbContext`** is the actual **database manager** that knows your tables and translates C# into SQL.

> **Analogy:** `Program.cs` is your Contacts app (it has Postgres's phone number). `AppDbContext` is the person actually making the call to ask for data.

---

## 3. Approach 1: Creating `AppDbContext` Manually (Without DI)
If a controller doesn't use Dependency Injection, it has to build its own `AppDbContext` from scratch:

```csharp
[HttpGet]
public IActionResult GetItems()
{
    var options = new DbContextOptionsBuilder<AppDbContext>()
        .UseNpgsql("Host=127.0.0.1;Port=5432;Database=mydb;Username=...;Password=...")
        .Options;

    using var db = new AppDbContext(options);
    var items = db.Items.ToList();
    return Ok(items);
}
```

### Line-by-Line Explanation
- **`DbContextOptionsBuilder<AppDbContext>`:** Packs your database provider (`UseNpgsql`) and connection string into an `options` object.
- **`using var db = new AppDbContext(options);`:** Opens a database session. The `using` keyword ensures the connection is **automatically closed** when the method finishes (preventing connection leaks).
- **`db.Items.ToList()`:** Tells EF Core to run `SELECT * FROM "Items"` and load the rows into a C# list.
- **`return Ok(items);`:** Wraps the list in an HTTP `200 OK` response and serializes it to JSON.

### Why Open & Close a DB Session Per HTTP Request (Instead of Keeping One Forever)?
1. **Concurrent users don't collide:** If 1,000 users hit your API at the same time, sharing one `DbContext` would mix up their queries and transactions (`DbContext` is not thread-safe). Giving each HTTP request its own session keeps every user isolated.
2. **No memory leaks or stale data:** `DbContext` remembers every row it loads. A session that stays open forever would slowly eat up RAM and return outdated cached objects.
3. **Clean lifecycle:** Each request gets a fresh workspace: **open → query → close**.

### Why This Gets Painful Fast
1. **Repeated secrets:** Every new controller (`OrdersController`, `UsersController`) would copy-paste the same connection string.
2. **Environment mismatch:** Local dev uses `127.0.0.1`, Docker uses `postgres` — you'd have to handle that manually in every controller.
3. **Manual cleanup (`using`):** You have to remember `using var db = ...` everywhere so database connections close properly.

---

## 4. Approach 2: Dependency Injection (The ASP.NET Core Way)
Instead of the controller **creating** `AppDbContext`, it **asks** ASP.NET Core to hand it one via its constructor:

```csharp
[ApiController]
[Route("api/[controller]")]
public class ItemsController : ControllerBase
{
    private readonly AppDbContext _db;

    // Constructor: ASP.NET Core automatically passes AppDbContext here
    public ItemsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetItems()
    {
        var items = await _db.Items.ToListAsync();
        return Ok(items);
    }
}
```

### What Each Piece Means
- **`private readonly AppDbContext _db;`:** `private` keeps `_db` hidden inside this controller; `readonly` ensures it can only be set in the constructor.
- **Constructor (`public ItemsController(AppDbContext db)`):** Runs once per HTTP request when ASP.NET Core creates the controller, receives `db` from the DI container (registered in `Program.cs`), and stores it in `_db`. ASP.NET Core automatically closes `db` when the request finishes.
- **`await _db.Items.ToListAsync()`:**
  - `_db.Items` is just a **query plan** (it hasn't talked to Postgres yet).
  - **`ToListAsync()`** is what actually executes `SELECT * FROM "Items"` and returns a list. *(Use `FirstOrDefaultAsync()` when you only want 1 row.)*
  - **`async` / `await`** (just like JS `async`/`await` Promises) frees up the server thread while waiting for Postgres to reply.
