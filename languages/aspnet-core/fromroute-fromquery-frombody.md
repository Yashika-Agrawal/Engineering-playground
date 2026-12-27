---
title: "ASP.NET Core Parameter Binding: [FromRoute], [FromQuery], and [FromBody]"
shortTitle: "Route vs Query vs Body"
summary: "How to decide whether an ASP.NET Core endpoint should read input from [FromRoute], [FromQuery], or [FromBody] based on the HTTP method and data shape."
domain: languages
kind: concept
why: "Choosing the right binding source keeps URLs clean, supports nested JSON payloads on POST/PUT, and prevents null-parameter binding bugs."
level: beginner
tags: [aspnet-core, http, routing, post, dto]
order: 5
status: published
area: backend
problems:
  - "Should I use [FromBody], [FromQuery], or [FromRoute]"
  - "POST endpoint receives null or empty object in controller"
related:
  - "languages/aspnet-core/controllers-and-routing"
  - "languages/aspnet-core/query-params-and-filtering"
  - "languages/aspnet-core/action-results"
---

# ASP.NET Core Parameter Binding: `[FromRoute]`, `[FromQuery]`, and `[FromBody]`

When building an API endpoint in ASP.NET Core, you tell the framework **where in the HTTP request** to read each parameter from:

| Attribute | Where it lives in HTTP | When to use it | Example |
| --- | --- | --- | --- |
| **`[FromRoute]`** | Part of the URL path (`/trains/12951/schedule`) | Identifying **which** specific resource (required ID/code). | `[HttpGet("{code}/schedule")]` |
| **`[FromQuery]`** | After `?` (`?from=MMCT&to=NDLS&date=2026-12-09`) | **Filtering, searching, or sorting** flat key-value params on `GET`. | `[HttpGet("search")]` |
| **`[FromBody]`** | JSON inside the HTTP request body | **Creating or updating** a resource with structured or nested data (`POST`/`PUT`). | `[HttpPost]` with a DTO class |

---

## Why `POST` Uses `[FromBody]` Instead of `[FromQuery]`

1. **Nested or list data:** Creating a booking or order often sends an object containing a list (for example, `{ trainCode, journeyDate, passengers: [...] }`). Query strings are flat `key=value` pairs and are awkward for arrays of objects.
2. **URL limits & privacy:** URLs have length limits and are stored in browser history and server access logs—user details belong in the request body.
3. **HTTP semantics:** `GET` requests should not carry a body (use `[FromRoute]` / `[FromQuery]`), while `POST`, `PUT`, and `PATCH` carry their payload in `[FromBody]`.

```csharp
[HttpPost]
public IActionResult Create([FromBody] CreateOrderRequest request)
{
    return Ok(request);
}
```
