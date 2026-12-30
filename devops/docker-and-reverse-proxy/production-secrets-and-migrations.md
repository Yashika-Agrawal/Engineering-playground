---
title: "Production Secrets & Safe Startup Migrations"
shortTitle: "Secrets & Migrations"
summary: "Why default fallback passwords in docker-compose are unsafe, how :? fails fast, and when running EF Core migrations on startup is safe."
domain: devops
kind: concept
why: "A single forgotten .env file or unmigrated production database can silently weaken security or crash your container on startup."
level: beginner
tags: [docker, docker-compose, secrets, env, ef-core, migrations, production]
order: 7
status: published
area: deploy
related:
  - "devops/docker-and-reverse-proxy/fullstack-docker-routing-and-env"
  - "languages/ef-core/ef-core-migrations"
---

# Production Secrets & Safe Startup Migrations

Two small production traps that often hide until the first real deploy: **fallback passwords** in `docker-compose.yml` and **unmigrated databases** on startup.

---

## 1. Remove Default Password Fallbacks (`:-` vs `:?`)

In Docker Compose, writing a fallback looks convenient:

```yaml
# Risky: silently boots with a known password if .env is missing
POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-railrush_dev_password}
```

**Why this is insecure:**
- The fallback password is **committed to Git** where anyone with repo access can see it.
- If someone forgets to create `.env` on the server, the app **still starts**—quietly using a weak password instead of alerting you.

**Better: fail fast with `:?`**

```yaml
# Safe: stops immediately with a clear error if .env is missing
POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?POSTGRES_PASSWORD must be set}
```

Put real secrets only in the server's `.env` file (gitignored), and keep only fake placeholders in `.env.example`.

---

## 2. Run Migrations Before Seeding on Startup

On a **brand-new production database**, no tables exist yet. If your app runs seeding (`DbSeeder`) before migrations, the container crashes on startup.

```csharp
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();           // 1. ensure schema is up to date
    DbSeeder.SeedCoachesAndSeats(db); // 2. idempotent seed data
}
```

### Trade-off to Remember

- **Single API instance (fine today):** `db.Database.Migrate()` on startup is simple and prevents empty-DB crashes.
- **Multiple API replicas (later):** Don't let multiple containers race to migrate at the same time—move migrations into a separate CI/CD step (for example, an EF Core migration bundle) before starting the new app containers.
