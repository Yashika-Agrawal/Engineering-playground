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
2. **Enable it** (after `builder.Build()`, before `app.MapControllers()`):
   ```csharp
   app.UseCors("AllowFrontend");
   ```

### What Each Part Means
- **Named Policy (`"AllowFrontend"`):** Lets an app define multiple CORS rules (e.g., one for your frontend, another for public read-only APIs) and choose which one to apply in `UseCors(...)`.
- **`AllowAnyMethod()`:** Allows `GET`, `POST`, `PUT`, `DELETE`, etc. (not just basic `GET`).
- **`AllowAnyHeader()`:** Allows the frontend to send headers like `Content-Type: application/json` or `Authorization`.

---

## 3. Trade-off: CORS vs. Same-Origin Proxy
- **CORS (`UseCors`):** Great for learning and when frontend & backend live on separate domains.
- **Reverse Proxy (e.g. Caddy / Vite proxy):** Serves both from the same origin, avoiding CORS altogether.
