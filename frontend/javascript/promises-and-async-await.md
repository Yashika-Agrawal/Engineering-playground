---
title: "JavaScript Promises and async/await"
shortTitle: "Promises & async/await"
summary: "Why async operations like fetch() and res.text() return a Promise instead of blocking, how async/await pauses only the current function, and how Promises compare to C# Tasks."
domain: frontend
kind: concept
why: "Understanding Promises prevents Promise { <pending> } bugs whenever you call APIs, read response streams, or work with async functions."
level: beginner
tags: [javascript, promises, async, await, fetch]
order: 2
status: published
area: frontend
problems:
  - "I see Promise { <pending> } in console"
  - "res.text() or fetch() doesn't return value immediately"
  - "Does await block the whole JavaScript app?"
related:
  - "frontend/react/fetching-data-and-state"
  - "frontend/javascript/concurrent-requests-and-promise-all"
---

# JavaScript Promises and `async`/`await`

If you call an asynchronous method like `res.text()` without `await`:

```javascript
console.log(res.text()); // Promise { <pending> }
```

Instead of the text, you get a **`Promise`**.

---

## Why JavaScript Needs Promises

Operations that wait on the network or external I/O (such as `fetch()` or reading a `Response` stream with `res.text()` / `res.json()`) take time. JavaScript runs on a single main thread in the browser — if it stopped everything until the network finished, buttons would stop clicking and the page would freeze.

Instead, the function immediately returns a **`Promise`**: a placeholder object representing a value that is not ready yet.

Think of it like a **restaurant order buzzer**:
- You place your order and immediately get a buzzer (the **Promise**), not the food.
- While the kitchen cooks, you are free to sit down or talk — you are not stuck standing at the counter.
- Later, the buzzer either hands you your meal (**fulfilled**) or tells you the kitchen ran out (**rejected**).

A Promise is always in one of three states:
- **Pending:** still waiting for the work to finish.
- **Fulfilled:** finished successfully with a value.
- **Rejected:** failed with an error.

Once a Promise is fulfilled or rejected (settled), its state never changes again.

---

## Receiving a Promise vs. Receiving Its Value

Calling an async function **without `await`** gives you the Promise object itself. Putting **`await`** in front unwraps it once it settles:

```javascript
const responsePromise = fetch('/api/trains'); // Promise<Response> (pending)
const response = await fetch('/api/trains');  // Response (resolved value)
```

Expect a Promise whenever a function:
- Makes a network request (`fetch(...)`).
- Reads a response body stream (`res.json()`, `res.text()`).
- Is declared with `async`.

---

## What `async` and `await` Actually Do

### `async` on a function
Marking a function `async` does two things:
1. It allows you to use `await` inside that function.
2. It guarantees the function **always returns a Promise** — even if you return a plain value like `return 42`, JavaScript wraps it in a fulfilled Promise (`Promise<42>`).

### `await` inside an `async` function
`await` waits for a Promise to settle and gives you its resolved value (or throws the error into `try/catch` if the Promise rejects):

```javascript
async function loadTrains() {
  const response = await fetch('/api/trains'); // 1. Wait for HTTP headers (Response)
  const trains = await response.json();        // 2. Wait for body stream to finish & parse JSON
  return trains;
}
```

### Why `await fetch()` and `await response.json()` are two separate steps
`fetch()` resolves as soon as the server sends the **HTTP status and headers**, giving you a `Response` object. The response body is still a stream of bytes arriving over the network, so reading and parsing it with `response.json()` (or `response.text()`) is a second asynchronous operation. For a full breakdown of the `Response` object, see [Fetch API & Response](../react/fetching-data-and-state.md).

### Misconception: Does `await` block the entire application?
**No.** `await` only pauses **the current `async` function** at that line. The JavaScript event loop is completely free to keep handling clicks, rendering updates, timers, and other network requests while that Promise is pending. When the Promise settles, JavaScript resumes the paused function from where it left off.

---

## `.then()` / `.catch()` (Callback Style)

Before `async`/`await` existed — and still today when chaining a quick transformation onto a Promise — you can attach callbacks directly:

```javascript
fetch('/api/trains')
  .then((res) => res.text())
  .then((text) => console.log(text))
  .catch((err) => console.error(err));
```

---

## Coming from C#?

A JavaScript **`Promise`** plays the same conceptual role as a C# **`Task`**: both represent an asynchronous operation that will produce a value (or fail) in the future, and both use `async`/`await` so asynchronous code reads top-to-bottom.

They are not identical under the hood — JavaScript runs on a single-threaded event loop whereas C# `Task` runs on the .NET runtime and thread pool — so the mental model carries over cleanly without assuming the same threading implementation.

Next: see how to run multiple async operations at the same time in [Sequential vs. Concurrent Requests and Promise.all()](./concurrent-requests-and-promise-all.md).
