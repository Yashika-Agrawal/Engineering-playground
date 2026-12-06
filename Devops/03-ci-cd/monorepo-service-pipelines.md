---
title: Separate CI/CD Pipelines in a Monorepo
summary: "Structuring per-service CI/CD pipelines and docker-compose.yml in a multi-service monorepo."
domain: cloud-devops
topic: CI/CD
level: intermediate
tags: [monorepo, ci-cd, docker-compose]
order: 4
status: published
---

# Separate CI/CD Pipelines in a Monorepo (Multi-Service Docker Compose)

## The Question
When a single repo has multiple services (`frontend/`, `backend/`, `postgres`, `caddy`), should we use **one giant pipeline** or **separate pipelines per service**? And where should `docker-compose.yml` live?

---

## 1. Separate Pipelines per Service (with `paths:` Filters)

Keep one workflow file per deployable service:
- `.github/workflows/frontend.yml`
- `.github/workflows/backend.yml`

Use GitHub Actions **`paths:`** filters so each pipeline **only runs when its own files change**:

```yaml
on:
  push:
    branches:
      - main
    paths:
      - 'frontend/**'
      - '.github/workflows/frontend.yml'
  workflow_dispatch:   # Lets you manually trigger a deploy anytime from GitHub UI
```

### Benefits of Separate Pipelines
1. **Zero unnecessary downtime/restarts:** A tiny CSS fix in `frontend/` will never rebuild or restart your `backend` API or database.
2. **Faster deploys:** Only the changed service builds its Docker image (e.g., frontend takes ~30s instead of waiting for backend compile + tests).
3. **Smaller blast radius:** If a frontend build breaks, backend deployments still work independently (and vice versa).
4. **Cleaner logs & lower CI usage:** You immediately see which service failed without digging through one giant workflow, and you save GitHub Actions minutes.

---

## 2. One Root `docker-compose.yml` + Service-Scoped Deploys

Even though CI/CD pipelines are **separate**, keep **one** `docker-compose.yml` at the **repo root** for a single-server deployment.

### Why one root `docker-compose.yml`?
- All services (`frontend`, `backend`, `postgres`, `caddy`) share the same Docker network (`internal-net`).
- Single source of truth for how the whole system connects.

### How to deploy ONLY one service without touching the others
In `frontend.yml`:
```bash
cd /home/ubuntu/MyApp
docker compose pull frontend
docker compose up -d --no-deps frontend
```

- `pull frontend` → downloads only the updated `frontend` image.
- `up -d --no-deps frontend` → recreates **only** the `frontend` container; `backend`, `postgres`, and `caddy` keep running untouched.

In `backend.yml`, do the exact same thing targeting `backend`.
