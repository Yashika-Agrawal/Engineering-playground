---
title: "JavaScript Promises and async/await"
shortTitle: "Promises & async/await"
summary: "Why async operations like fetch() and res.text() return a Promise instead of blocking, when to expect one, and how to unwrap it with await or .then()."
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
related:
  - "frontend/react/fetching-data-and-state"
---

# JavaScript Promises and `async`/`await`

If you call an asynchronous method like `res.text()` without `await`:

```javascript
console.log(res.text()); // Promise { <pending> }
```

Instead of the text, you get a **`Promise`**.

---

## Why a Promise Is Returned

Operations that wait on the network or external I/O (such as `fetch()` or reading a `Response` stream with `res.text()` / `res.json()`) take time. JavaScript runs on a single main thread in the browser — if it paused everything until the network finished, the page would freeze.

Instead, the function immediately returns a **`Promise`**: a placeholder for a future result.

A Promise is always in one of three states:
- **Pending:** still waiting for the work to finish.
- **Fulfilled:** finished with a value.
- **Rejected:** failed with an error.

---

## When to Expect a Promise

Expect a Promise whenever a function:
- Makes a network request (`fetch(...)`).
- Reads a response body stream (`res.json()`, `res.text()`).
- Is declared with `async` (every `async` function always returns a Promise).

*(In VS Code or TypeScript, hover over a function — if its return type is `Promise<T>`, you need to unwrap it.)*

---

## How to Resolve (Unwrap) a Promise

### 1. `async` / `await` (most common)
Mark the enclosing function `async` and put `await` in front of the Promise:

```javascript
const text = await res.text();
console.log(text);
```

`await` pauses that function until the Promise settles and gives you the resolved value (or throws into `try/catch` if rejected).

### 2. `.then()` / `.catch()`
Attach callbacks directly to the Promise:

```javascript
res.text()
  .then((text) => console.log(text))
  .catch((err) => console.error(err));
```
