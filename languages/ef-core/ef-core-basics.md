---
title: Entity Framework Core Basics
summary: Problem-first guide to how EF Core maps C# models to Postgres tables and queries.
domain: languages
level: beginner
tags: [csharp, ef-core, orm, postgres]
order: 1
status: published
kind: stack
paths: 
  - name: build-railrush
    step: 9
area: data
problems:
  - "DbSet LINQ query not running or returning stale data"
  - "How EF Core translates C# to SQL"
related:
  - "languages/ef-core/ef-core-migrations"
  - "backend/how-an-api-is-built/getting-db-in-controller"
---

# Entity Framework Core (EF Core) — Problem-First Guide

---

## Problem 1: How does C# know which tables exist in Postgres?

C# classes (`Train`, `Station`) are just code in memory. EF Core needs to know which classes should become actual database tables.

**What EF Core gives us:** `DbSet<T>` properties inside `AppDbContext`

```csharp
public class AppDbContext : DbContext
{
    public DbSet<Train> Trains { get; set; }
    public DbSet<Station> Stations { get; set; }
}
```

- Each `DbSet<T>` property tells EF Core: *"Make a table for `T`, and let me query it via `db.Trains`."*
- Must be a **property** (`{ get; set; }`), not a field — EF Core ignores fields.

---

## Problem 2: How does `AppDbContext` know *which* database to connect to?

Imagine you have PostgreSQL, SQL Server, or SQLite. If `AppDbContext()` has an empty constructor, it has no idea which database provider or connection string to use.

Hardcoding passwords inside `AppDbContext` is also bad (local dev uses `127.0.0.1`, production Docker uses `postgres`).

**What C# & EF Core give us:** `DbContextOptions<T>` + **Dependency Injection** + `: base(options)`

1. **`DbContextOptions<AppDbContext>`** — A configuration package holding *which DB provider* (PostgreSQL) and *which connection string* to use.
2. **Dependency Injection (DI)** — Instead of `AppDbContext` creating its own DB config, `Program.cs` builds it and hands it in automatically.
   *(JS analogy: `constructor(database) { this.database = database; }` — someone else supplies the dependency.)*
3. **`: base(options)`** — `AppDbContext` inherits from `DbContext`. The parent `DbContext` is what actually opens the DB connection, so `: base(options)` forwards the configuration up to it:
   ```csharp
   public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
   {
   }
   ```

> One-liner:** *"AppDbContext receives `DbContextOptions` through constructor injection and passes those options to the base `DbContext` constructor."*

---

## Problem 3: Who actually configures PostgreSQL & the connection string?

Even if `AppDbContext` accepts `options`, something has to create those `options` when the app starts.

**What ASP.NET Core gives us:** `Program.cs` + `AddDbContext<T>()` + `UseNpgsql()`

```text
App starts → Program.cs runs → UseNpgsql(connectionString) → AddDbContext registers it in DI → AppDbContext gets it automatically
```


| Piece                             | Job                                          |
| :-------------------------------- | :------------------------------------------- |
| `appsettings.Development.json`    | Stores local connection string (`127.0.0.1`) |
| `UseNpgsql(...)`                  | Tells EF Core to use PostgreSQL              |
| `AddDbContext<AppDbContext>(...)` | Registers`AppDbContext` in the DI container  |

---

## Problem 4: How does EF Core know our business rules & relationships?

C# classes alone don't tell Postgres things like *"Train.Code must be unique"* or *"No two stops on the same train can have the same Sequence."*

**What EF Core gives us:** `OnModelCreating(ModelBuilder modelBuilder)` inside `AppDbContext`

```csharp
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    // 1. Unique single column
    modelBuilder.Entity<Train>()
        .HasIndex(t => t.Code)
        .IsUnique();

    // 2. Unique combination of two columns (composite index)
    modelBuilder.Entity<TrainStop>()
        .HasIndex(ts => new { ts.TrainId, ts.Sequence })
        .IsUnique();
}
```

- **Why `protected override`?** `DbContext` already has an empty `OnModelCreating`; `override` lets you plug in your own rules.
- **Primary Keys (`HasKey`):** Any property named `Id` is **automatically** a Primary Key in EF Core. Only use `.HasKey(...)` if your PK has a custom name (e.g., `TrainCode`).
- **Unique Rules (`HasIndex(...).IsUnique()`):** EF Core's way to create a `UNIQUE` constraint in Postgres (for data correctness, not just speed).
  - **Combined (composite) unique:** `HasIndex()` only takes **1 argument**, so to make two columns unique *together* (e.g., `(TrainId, Sequence)` or `(TrainId, Day)`), wrap them in a C# anonymous object: `new { ts.TrainId, ts.Sequence }`. Each column can repeat on its own, but the **pair** cannot repeat.
- **Relationships (Foreign Keys):** If your model has navigation properties (e.g., `public Train Train { get; set; } = null!;` + `public Guid TrainId { get; set; }`), EF Core auto-detects the Foreign Key. You can also configure it explicitly with `HasOne(...).WithMany(...).HasForeignKey(...)`.
- **`IEntityTypeConfiguration<T>`:** When `AppDbContext` grows large, you can split each table's rules into its own file (`Configurations/TrainConfiguration.cs`).
