---
title: "Sequential vs. Concurrent Requests and Promise.all()"
shortTitle: "Concurrent Requests & Promise.all()"
summary: "Why back-to-back await calls run one after another, how starting Promises first enables concurrency, how Promise.all() coordinates them, and how to test API race conditions."
domain: frontend
kind: concept
why: "Knowing when await runs sequentially versus concurrently prevents slow waterfalls and lets you fire simultaneous requests to test race conditions."
level: beginner
tags: [javascript, promises, async, await, concurrency, promise-all, fetch]
order: 3
status: published
area: frontend
problems:
  - "My multiple await fetch() calls are slow and run one by one"
  - "Does Promise.all() start the requests?"
  - "What happens when one Promise in Promise.all() rejects?"
  - "How do I send 20 concurrent API requests in JavaScript?"
related:
  - "frontend/javascript/promises-and-async-await"
  - "frontend/react/fetching-data-and-state"
---

# Sequential vs. Concurrent Requests and `Promise.all()`

Once you understand [Promises and `async`/`await`](./promises-and-async-await.md), a common trap shows up as soon as you need to make **more than one API request**.

---

## 1. Sequential Execution (One After Another)

If you put `await` directly in front of each `fetch()` call:

```javascript
const trainsRes = await fetch('/api/trains');
const stationsRes = await fetch('/api/stations');
```

Because `await` pauses the current `async` function until the first Promise settles, `/api/stations` does **not even start** until `/api/trains` has completely finished.

If each request takes 300ms, the total wait is **600ms**. That makes sense when the second request *depends* on the first (for example, using a train ID from the first response), but it wastes time when the requests are independent.

---

## 2. Concurrent Execution (In Flight Together)

Remember that calling `fetch()` **starts the request immediately** and returns a Promise. If you start both requests first and `await` them afterward, they run concurrently:

```javascript
const trainsPromise = fetch('/api/trains');     // Starts immediately
const stationsPromise = fetch('/api/stations'); // Starts immediately

const trainsRes = await trainsPromise;
const stationsRes = await stationsPromise;
```

Now both requests travel over the network at the same time, so the total wait is closer to **300ms** instead of 600ms.

```mermaid
flowchart LR
  subgraph Sequential["Sequential (await each)"]
    direction LR
    S1["fetch /trains (300ms)"] --> S2["fetch /stations (300ms)"]
  end
  subgraph Concurrent["Concurrent (start both, then await)"]
    direction TB
    C1["fetch /trains (300ms)"]
    C2["fetch /stations (300ms)"]
  end
```

---

## 3. Coordinating Many Promises with `Promise.all()`

Starting two Promises in separate variables works for 2 requests, but what if you have 5, 20, or a dynamic array of requests?

`Promise.all(promises)` takes an array (or any iterable) of Promises and returns **one single Promise** that:
- **Fulfills** with an array of resolved values (in the same order as the input) once **every** Promise in the list has fulfilled.
- **Rejects** immediately as soon as **any** Promise in the list rejects.

```javascript
const [trainsRes, stationsRes] = await Promise.all([
  fetch('/api/trains'),
  fetch('/api/stations'),
]);
```

### Common misconception: Does `Promise.all()` start the requests?
**No.** The `fetch()` calls inside the array start the requests *before* `Promise.all()` even runs. By the time `Promise.all()` receives the array, it is just receiving an array of already-pending Promises. Its job is purely **coordination**: tracking them and resolving when all of them finish.

### What happens if one Promise rejects?
If one Promise rejects, `Promise.all()` rejects immediately with that first error (a "fail-fast" behavior).

Importantly, **it does not cancel the other in-flight requests**. Those other network calls still finish on the server and over the wire — `Promise.all()` simply stops waiting for their results.

---

## 4. Practical Example: Testing Concurrent Bookings (RailRush)

Concurrent requests are not just for speed — they are also how you test whether a backend API handles **race conditions** safely.

In a train booking API (like RailRush), suppose only one seat is left and 20 users click "Book" at the exact same moment. You can simulate that in JavaScript with `Array.from()` and `Promise.all()`:

```javascript
const requests = Array.from({ length: 20 }, () =>
  fetch('http://localhost:5000/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trainId: 1, seatNumber: 'A1' }),
  }).then((response) => response.text())
);

const results = await Promise.all(requests);
console.log(results);
```

Here is what each piece is doing:

1. **`Array.from({ length: 20 }, () => ...)`** creates an array of 20 items by calling the callback function 20 times in a tight loop.
2. **`fetch(...)` inside the callback** fires a new HTTP `POST` request on each iteration — so all 20 booking requests are started almost simultaneously, without waiting for each other.
3. **`.then((response) => response.text())`** chains reading the response body onto each `fetch()` Promise. Instead of an array of `Response` objects, `requests` becomes an array of 20 Promises that each resolve to the response text.
4. **`await Promise.all(requests)`** waits until all 20 requests have finished and their response bodies have been read, returning an array of 20 strings in `results`.
5. **Detecting duplicate seat assignments:** by inspecting `results` (for example, counting how many responses report a successful booking for seat `A1`), you can immediately see if more than one request succeeded.

If two or more requests succeed for the same seat, the test has exposed a **race condition** in the booking API: multiple concurrent requests read "seat is available" before any of them wrote the booking to the database.

---

## 5. Connecting JavaScript and C#

If you also write C# backend code, these concepts map cleanly:

| JavaScript | C# (.NET) | Shared idea |
| --- | --- | --- |
| `Promise` | `Task` | Represents an async operation that will complete in the future. |
| `await promise` | `await task` | Pauses the current `async` function/method without blocking the whole app. |
| `Promise.all(promises)` | `Task.WhenAll(tasks)` | Coordinates multiple already-started async operations and completes when all finish. |

They are not identical under the hood — JavaScript schedules continuations on a single-threaded event loop, while C# `Task` runs on the .NET Task scheduler and thread pool — but the coordination pattern (`start work first → await all together`) is the same.
