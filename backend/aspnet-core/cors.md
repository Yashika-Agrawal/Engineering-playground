---
title: "CORS (Cross-Origin Resource Sharing)"
shortTitle: "CORS in ASP.NET Core"
summary: "Why browsers block requests across different ports/domains and how ASP.NET Core allows them."
domain: backend
kind: concept
why: "Frontend apps (e.g. localhost:5173) and backend APIs (e.g. localhost:5062) run on different origins during development, so browsers block requests unless the backend explicitly allows them."
level: beginner
tags: [aspnet-core, cors, http, security]
order: 5
status: published
area: frontend
problems:
  - "Browser blocks my API call"
  - "CORS policy: No 'Access-Control-Allow-Origin' header"
related:
  - "frontend/react/fetching-data-and-state"
  - "devops/docker-and-reverse-proxy/duckdns-caddy-and-ssl"
---

# CORS (Cross-Origin Resource Sharing)

![CORS flow diagram](../diagrams/cors.jpg)

---

## 1. The Problem
An **Origin** is `scheme + host + port` (e.g., `http://localhost:5173`).
If your frontend (`:5173`) calls your backend (`:5062`), the browser sees **two different origins** and blocks the response for safety — so random websites can't silently call your APIs.

---

## 2. How ASP.NET Core Solves It
The backend must send an HTTP header (`Access-Control-Allow-Origin`) telling the browser: *"I trust `http://localhost:5173`."*

In `Program.cs`:
1. **Register a CORS policy** (before `builder.Build()`):
   ```csharp
   builder.Services.AddCors(options =>
   {
       options.AddPolicy("AllowFrontend", policy =>
           policy.WithOrigins("http://localhost:5173")
                 .AllowAnyHeader()
                 .AllowAnyMethod());
   });
   ```
2. **Enable it** (after `builder.Build()`, **before** `app.UseHttpsRedirection()` and `app.MapControllers()`):
   ```csharp
   app.UseCors("AllowFrontend");
   ```
   *(Middleware order matters: if `UseHttpsRedirection()` runs first, `http://localhost:5062` sends a `307 Redirect` to `https://localhost:7130` — and browsers block cross-origin redirects. Either call the `https://` port directly or skip `UseHttpsRedirection()` in local dev.)*

### What Each Part Means
- **Named Policy (`"AllowFrontend"`):** Lets an app define multiple CORS rules (e.g., one for your frontend, another for public read-only APIs) and choose which one to apply in `UseCors(...)`.
- **`AllowAnyMethod()`:** Allows `GET`, `POST`, `PUT`, `DELETE`, etc. (not just basic `GET`).
- **`AllowAnyHeader()`:** Allows the frontend to send headers like `Content-Type: application/json` or `Authorization`.

---

## 3. Why `.NET` Redirects `http://` → `https://` (and Breaks CORS)
- **Security & Production Parity:** Plain HTTP sends data unencrypted, so ASP.NET Core enables `app.UseHttpsRedirection()` by default.
- **Why the port changes (`5062` → `7130`):** HTTP and HTTPS cannot share the exact same port on one server.
- **Why `307 Temporary Redirect`:** A server cannot upgrade an existing plain-text TCP connection to TLS mid-request — so it tells the browser to close the HTTP connection and make a new encrypted request to `https://`.
- **How to avoid the CORS redirect error:** Call the `https://` port directly from your frontend (or skip `UseHttpsRedirection()` in local dev).

---

## 4. Trade-off: CORS vs. Same-Origin Proxy
- **CORS (`UseCors`):** Great for learning and when frontend & backend live on separate domains.
- **Reverse Proxy (e.g. Caddy / Vite proxy):** Serves both from the same origin, avoiding CORS altogether.
