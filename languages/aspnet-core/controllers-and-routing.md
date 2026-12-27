---
title: "Controllers and Routing"
summary: "How ASP.NET Core maps incoming HTTP requests to controller classes and action methods."
domain: languages
level: beginner
tags: [aspnet-core, controllers, routing, http]
order: 1
status: published
kind: stack
paths: 
  - name: build-railrush
    step: 2
area: backend
problems:
  - "Endpoint returns 404 even though controller exists"
  - "How [Route] and [HttpGet] map URLs"
related:
  - "languages/aspnet-core/query-params-and-filtering"
  - "languages/aspnet-core/action-results"
---

# Controllers and Routing

---

## 1. The Problem
A client (like RailRush's React frontend) sends an HTTP request such as `GET /api/station`. Inside your backend, there may be dozens of C# classes (`Train`, `Station`, `AppDbContext`, `StationController`).

**How does ASP.NET Core know which C# class and method should handle that incoming HTTP request?**

---

## 2. Before the Solution
Without a controller-based framework, you would have to write one giant `if / else` router yourself:
```text
if (method == "GET" && path == "/api/station") { ... }
else if (method == "GET" && path == "/api/trains") { ... }
else if (method == "POST" && path == "/api/bookings") { ... }
```
As an app grows to 50+ endpoints, manually parsing URLs, HTTP methods, query strings, and JSON responses in one place becomes unreadable and error-prone.

---

## 3. Mental Model
A **Controller** is the **receptionist** of your API:
```text
HTTP Request (GET /api/station)
       │
       ▼
  Routing Layer (matches URL + HTTP method)
       │
       ▼
  Controller (StationController)  ──▶  reads request, calls DB/logic, returns HTTP response
       │
       ▼
HTTP Response (200 OK + JSON)
```

---

## 4. Underlying C# Concepts (Language vs. Framework)
Before reading the controller code, separate what **C#** provides from what **ASP.NET Core** provides:
- **Namespaces & `using`:** `namespace` organizes classes into logical addresses; `using` imports types from another namespace (like `import` in JS).
- **Classes:** `public class StationController` defines a blueprint. By convention, controller names end with `Controller`.
- **Inheritance (`: ControllerBase`):** A C# OOP feature where a child class reuses methods from a parent class. See [inheritance-and-constructors.md](../csharp/inheritance-and-constructors.md).
- **Attributes (`[...]`):** Square-bracket syntax `[ApiController]` is a **C# language feature** for attaching metadata to classes or methods. C# itself doesn't know what `ApiController` means — it just stores the metadata so ASP.NET Core can read it at startup.

---

## 5. Code Walkthrough
```csharp
using Microsoft.AspNetCore.Mvc;
namespace RailRush.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StationController : ControllerBase
{
    [HttpGet]
    public IActionResult GetStations()
    {
        return Ok("Stations endpoint works!");
    }
}
```
- `using Microsoft.AspNetCore.Mvc;` — imports ASP.NET Core's MVC/API types (`ControllerBase`, `[ApiController]`, `[Route]`, `[HttpGet]`).
- `namespace RailRush.Api.Controllers;` — places `StationController` in a logical group.
- `[ApiController]` — **ASP.NET Core attribute** enabling API conventions (automatic `400 Bad Request` on invalid input, automatic parameter binding).
- `[Route("api/[controller]")]` — **ASP.NET Core attribute routing**. `[controller]` is a token: ASP.NET Core strips `Controller` from `StationController` → `api/station`.
- `: ControllerBase` — **ASP.NET Core base class** for JSON APIs, providing HTTP helpers like `Ok()`, `NotFound()`, and `BadRequest()`.
- `[HttpGet]` — **ASP.NET Core attribute** mapping HTTP `GET` requests to the action method below it.
- `public IActionResult GetStations()` — the **action method** that runs when `GET /api/station` arrives and returns an HTTP `200 OK` response via `Ok(...)`.

---

## 6. What Happens Internally
When your `.NET` app starts (`Program.cs` calls `app.MapControllers()`):
1. ASP.NET Core scans your assembly for public classes inheriting from `ControllerBase` (or ending in `Controller`).
2. It reads `[Route]` and `[Http*]` attributes via reflection.
3. It builds a routing table mapping `(HTTP Method + URL)` → `(Controller + Action Method)`.
4. When a request arrives, the routing middleware looks up the match, creates an instance of `StationController`, and invokes the matching method.

---

## 7. Common Confusions & Trade-offs
- **C# Attributes vs. ASP.NET Core Behavior:** `[...]` syntax is pure C#; what `[ApiController]` or `[HttpGet]` *does* is ASP.NET Core.
- **`Controller` vs. `ControllerBase`:** `ControllerBase` is for JSON APIs. `Controller` adds HTML View support (for Razor MVC pages), which APIs don't need.
- **Controller vs. Action:** The **Controller** is the class (`StationController`); an **Action** is a public method inside it (`GetStations()`).
- **Trade-off (Controllers vs. Minimal APIs):** Controllers organize larger APIs cleanly by resource (`StationsController`, `TrainsController`), whereas Minimal APIs (`app.MapGet(...)` in `Program.cs`) are lighter for tiny microservices.

---

## 8. Knowledge Check
1. Why is `[ApiController]` considered an ASP.NET Core feature even though `[...]` is C# syntax?
2. If you rename `StationController` to `StationsController` without changing `[Route("api/[controller]")]`, what happens to the URL?
3. Why do we inherit from `ControllerBase` instead of `Controller` for a React + `.NET` API?
4. What is the difference between a **controller** and an **action**?
