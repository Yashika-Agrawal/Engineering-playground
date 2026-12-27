---
title: "Action Results & HTTP Responses (IActionResult)"
summary: "Why ASP.NET Core actions return IActionResult and how helper methods like Ok() and NotFound() build HTTP responses."
domain: languages
level: beginner
tags: [aspnet-core, controllers, http, iactionresult]
order: 2
status: published
kind: stack
paths: 
  - name: build-railrush
    step: 4
area: backend
problems:
  - "How to return 400 BadRequest vs 200 Ok"
  - "Returning JSON vs plain text error from API"
related:
  - "languages/aspnet-core/controllers-and-routing"
  - "frontend/react/fetching-data-and-state"
---

# Action Results & HTTP Responses (`IActionResult`)

---

## 1. The Problem
In C#, a normal method returns **one** fixed type — for example, `List<Station>`.
```csharp
public List<Station> GetStations()
```
But an HTTP endpoint doesn't always return data! Sometimes:
- Everything works → **200 OK** with JSON data.
- Station doesn't exist → **404 Not Found** with an error message.
- User sent invalid input → **400 Bad Request**.

If your method's return type is locked to `List<Station>`, how can it return a `404` or `400` instead?

---

## 2. What ASP.NET Core Gives Us: `IActionResult`
`IActionResult` is a C# **interface** (a contract) that means:
> *"This method returns **some kind of HTTP response** — status code + optional JSON body."*

Because `Ok(...)`, `NotFound(...)`, and `BadRequest(...)` all implement `IActionResult`, one method can return any of them depending on what happened:
```csharp
[HttpGet("{code}")]
public IActionResult GetStation(string code)
{
    var station = FindStation(code);
    if (station == null)
        return NotFound("Station not found"); // 404

    return Ok(station); // 200 + JSON
}
```

---

## 3. Common Response Helpers (from `ControllerBase`)

| Helper Method | HTTP Status Code | When to Use |
| :--- | :--- | :--- |
| `Ok(data)` | `200 OK` | Request succeeded; sends `data` as JSON. |
| `Created(...)` | `201 Created` | New resource created (e.g., `POST /api/bookings`). |
| `BadRequest(err)` | `400 Bad Request` | Client sent invalid input. |
| `NotFound(err)` | `404 Not Found` | Requested item doesn't exist. |

---

## 4. What Happens Internally
1. Your action returns `Ok(stations)`.
2. ASP.NET Core's pipeline takes that `OkObjectResult`, sets the HTTP status code to `200`, serializes `stations` into JSON, and writes it to the HTTP response stream sent back to the browser.

---

## 5. Knowledge Check
1. Why is `IActionResult` more flexible than returning `string` or `List<Station>` directly?
2. Where do `Ok()` and `NotFound()` come from? *(Hint: look at `: ControllerBase`.)*
