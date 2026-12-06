---
title: EF Core Migrations
summary: How EF Core Migrations evolve database tables safely using versioned schema snapshots.
domain: languages
topic: C#
level: beginner
tags: [csharp, ef-core, migrations, database]
order: 2
status: published
---

# EF Core Migrations (Quick Revision)

## Problem: How do we safely evolve database tables as our app grows?
If you edit a C# model (e.g., add a column), Postgres doesn't automatically update. Dropping and recreating tables would wipe all your data.

**What EF Core gives us:** **Migrations** — versioned snapshots of your schema changes tracked in Git (just like Git commits for your database).

---

## The Two Commands (Run inside `backend/`)

| Command | What It Does | Needs Postgres Running? |
| :--- | :--- | :--- |
| `dotnet ef migrations add <Name>` | Compares your C# models to the last snapshot and generates a `Migrations/` C# file. | **No** (offline) |
| `dotnet ef database update` | Runs any pending migrations against Postgres to actually create/alter tables. | **Yes** (connects to DB) |

---

## Common Gotchas
- **`Failed to connect to 127.0.0.1:5432`** → Your Docker `postgres` container isn't running. Start it with `docker compose up -d postgres` from the repo root.
- **Do I need to run the `.NET` app (`dotnet run`)?** → **No**, `dotnet ef` runs on its own.
- **Commit `Migrations/` to Git:** Yes, so teammates and production get the exact same table history.
