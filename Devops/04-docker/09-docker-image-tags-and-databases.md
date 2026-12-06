---
title: Docker Image Tags & Running Databases
summary: "Immutable image tags in CI/CD and running persistent databases in Docker."
domain: cloud-devops
topic: Docker & Reverse Proxy
level: intermediate
tags: [docker, databases, tagging]
order: 9
status: published
---

# Docker Image Tags & Running Databases in Docker

## 1. Why Run Databases in Docker?
- **No environment mismatch:** Teammates & production run the exact same DB version.
- **Per-project isolation:** Different projects can use different DB versions without port/service conflicts.
- **Clean & repeatable:** Defined in `docker-compose.yml`; easy to reset (`docker compose down -v`).

---

## 2. Reading Docker Hub Tags (`<major>.<minor>-<os>`)
Each line under *Supported tags* is a set of aliases pointing to the **same image build**:
```text
18.7, 18, 18.7-trixie, 18-trixie  →  same build
```

### Quick Rules
| Rule | Reason | Example |
| :--- | :--- | :--- |
| **Never use `latest` for DBs** | Major version jumps change on-disk format and can break startup. | ❌ `postgres:latest` |
| **Pin major, not minor** | Gets safe security/bug patches (`18.7` → `18.8`) automatically. | ✅ `postgres:18-...` |
| **Skip brand-new `.0` releases** | Pick **N-1** for stability and driver/ORM compatibility. | ✅ `18` over `19.0` |
| **Pin the OS** | Prevents silent OS upgrades (e.g., `glibc` changes that affect DB text indexes). | ✅ `18-trixie`, `18-alpine3.24` |

### Debian (`trixie`/`bookworm`) vs. Alpine (`alpine3.24`)
- **Debian (`trixie`):** ~400 MB, `glibc`. Best default for production DBs (strict locale sorting, C extensions, `bash`). Pick current (`trixie`), not previous (`bookworm`).
- **Alpine (`alpine3.24`):** ~90 MB, `musl`. Best when disk/bandwidth is tight and no custom C extensions are needed.

---

## 3. Postgres in Docker Compose (Cheat Sheet)

```yaml
services:
  postgres:
    image: postgres:18-alpine3.24
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-appuser}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-dev_password}
      POSTGRES_DB: ${POSTGRES_DB:-appdb}
    ports:
      - "127.0.0.1:5432:5432"      # Localhost-only; never expose 5432 publicly
    volumes:
      - postgres_data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-appuser} -d ${POSTGRES_DB:-appdb}"]
      interval: 5s
      timeout: 5s
      retries: 5
    networks:
      - internal-net
```

