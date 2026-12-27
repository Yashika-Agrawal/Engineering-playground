---
title: "Creating a DI Scope for Startup Seeding (CreateScope)"
shortTitle: "DI Scope at Startup"
summary: "Why you cannot resolve a scoped DbContext directly from app.Services in Program.cs, and how CreateScope() gives you a temporary lifetime for idempotent startup seeding."
domain: languages
kind: concept
why: "Resolving a scoped service like DbContext from the root container throws at startup—CreateScope() safely manages its lifetime outside an HTTP request."
level: beginner
tags: [aspnet-core, dependency-injection, ef-core, seeding]
order: 4
status: published
area: backend
problems:
  - "Cannot resolve scoped service AppDbContext from root provider"
  - "How to run database seeder in Program.cs on startup"
related:
  - "backend/how-an-api-is-built/getting-db-in-controller"
  - "languages/ef-core/ef-core-basics"
---

# Creating a DI Scope for Startup Seeding (`CreateScope`)

Inside a controller, ASP.NET Core automatically creates a **dependency injection (DI) scope** for each HTTP request and passes `AppDbContext` into your constructor.

At application startup in `Program.cs`, there is **no HTTP request** yet. If you try to grab `AppDbContext` directly from `app.Services`:

```csharp
// Throws: Cannot resolve scoped service 'AppDbContext' from root provider
var db = app.Services.GetRequiredService<AppDbContext>();
```

ASP.NET Core blocks this on purpose.

---

## Why `DbContext` Is Scoped

A `DbContext` tracks entity changes and manages a database connection for **one short unit of work** (like one HTTP request). It is **not** thread-safe, so ASP.NET Core registers `AddDbContext<AppDbContext>` with a **Scoped** lifetime rather than a **Singleton** lifetime. Resolving a scoped service from the root container would keep it alive forever like a singleton.

---

## Using `CreateScope()` in `Program.cs`

To use `AppDbContext` during startup (for example, to seed initial rows), create a temporary scope after `var app = builder.Build();`:

```csharp
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    DbSeeder.Seed(db);
}
```

- **`app.Services.CreateScope()`** starts a temporary lifetime (just like one HTTP request).
- **`scope.ServiceProvider.GetRequiredService<AppDbContext>()`** resolves `AppDbContext` inside that scope.
- **`using (...)`** disposes the scope—and closes/releases `AppDbContext`—as soon as seeding finishes.

---

## Keep Startup Seeders Idempotent

Because `Program.cs` runs on **every** server restart, a startup seeder must be **idempotent** (safe to run 1 time or 100 times): check `if (db.Coaches.Any()) return;` before inserting so restarts never fail on unique constraints or create duplicate rows.
