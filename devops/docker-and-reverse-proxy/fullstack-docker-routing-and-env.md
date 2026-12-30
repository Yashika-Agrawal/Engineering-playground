---
title: "Full-Stack Docker Deployment: Routing, Service DNS & Same-Origin APIs"
shortTitle: "Full-Stack Docker Routing"
summary: "How Caddy routes /api/* to a backend container and everything else to the frontend, how services find each other by name, and why empty VITE_API_BASE_URL avoids localhost bugs in production."
domain: devops
kind: concept
why: "Connecting a React frontend, backend API, and PostgreSQL inside Docker requires container DNS names, startup health checks, reverse-proxy path routing, and production-safe API URLs."
level: intermediate
tags: [docker, docker-compose, caddy, ci-cd, reverse-proxy, networking]
order: 6
status: published
area: deploy
related:
  - "devops/docker-and-reverse-proxy/cicd-docker-deployment-flow"
  - "devops/docker-and-reverse-proxy/docker-compose-and-caddy-setup"
  - "devops/ci-cd/monorepo-service-pipelines"
---

# Full-Stack Docker Deployment: Routing, Service DNS & Same-Origin APIs

When deploying only a frontend, a single reverse-proxy rule sends everything to Nginx. Once you add a **backend API** and **PostgreSQL**, all three containers live on a private Docker network (`internal-net`), and the reverse proxy needs to split traffic cleanly.

---

## 1. Request Flow Inside Docker

```mermaid
flowchart LR
    B["Browser"] -->|"HTTPS /"| C["Caddy (:80 / :443)"]
    B -->|"HTTPS /api/*"| C
    C -->|"handle (default)"| F["frontend:80 (Nginx)"]
    C -->|"handle /api/*"| A["backend:8080 (API)"]
    A -->|"Host=postgres:5432"| DB[("postgres:5432")]
```

- **Why `Host=postgres` (not `localhost`):** Inside a container, `localhost` always points to *that container itself*. Docker Compose registers each service name (`postgres`, `backend`, `frontend`) on the shared bridge network (`internal-net`) so containers find each other by name.
- **Why `depends_on: postgres: condition: service_healthy`:** Starting the container is not the same as Postgres being ready for connections. Waiting for the `pg_isready` healthcheck prevents the backend from crashing on startup.

---

## 2. Caddy Path Routing

```caddy
example.duckdns.org {
    tls internal

    handle /api/* {
        reverse_proxy backend:8080
    }

    handle {
        reverse_proxy frontend:80
    }
}
```

Caddy matches `/api/*` first and forwards those requests to `backend:8080`. All other requests fall through to `frontend:80` so React's SPA routes still work.

---

## 3. Why `VITE_API_BASE_URL=""` Fixes Production API Calls

In local dev, the frontend (`localhost:5173`) and backend (`localhost:7130`) run on different ports:

```ts
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'https://localhost:7130';
```

- **Local dev:** `VITE_API_BASE_URL` is `undefined`, so `??` (nullish coalescing) falls back to `'https://localhost:7130'`.
- **Docker production build:** Set `ENV VITE_API_BASE_URL=""` before `npm run build`. Because `??` only falls back on `null` or `undefined` (not `""`), requests become same-origin paths like `/api/booking`, which Caddy routes directly to `backend:8080`—no hardcoded `localhost` and no cross-origin CORS issue.

---

## 4. Separate CI/CD Pipelines per Service

```mermaid
flowchart TD
    P["git push origin main"] --> FP["frontend/** changed?"]
    P --> BP["backend/** changed?"]
    FP -->|"Yes"| FW["frontend.yml: lint, build, push frontend image"]
    BP -->|"Yes"| BW["backend.yml: dotnet test, multi-stage Docker build, push API image"]
    FW --> DF["deploy: docker compose up -d --no-deps frontend"]
    BW --> DB["deploy: docker compose up -d --no-deps backend"]
```

- **`paths:` filters** ensure changing only backend code doesn't rebuild and redeploy the frontend (and vice versa).
- **`--no-deps`** restarts only the updated service container without recreating Postgres or Caddy.
- **Multi-stage Docker builds + `.dockerignore`:** Restoring dependencies before copying source code keeps Docker layer caching fast, and `.dockerignore` (`bin/`, `obj/`, test projects) keeps the build context small.
