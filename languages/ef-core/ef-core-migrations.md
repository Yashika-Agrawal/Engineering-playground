---
title: EF Core Migrations
summary: How EF Core Migrations evolve database tables safely using versioned schema snapshots.
domain: languages
level: beginner
tags: [csharp, ef-core, migrations, database]
order: 2
status: published
kind: stack
paths: 
  - name: build-railrush
    step: 11
area: data
problems:
  - "Database table missing after adding model"
  - "Pending model changes error in EF Core"
related:
  - "languages/ef-core/ef-core-basics"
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


