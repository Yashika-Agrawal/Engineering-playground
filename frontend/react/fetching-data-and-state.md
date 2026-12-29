---
title: "JavaScript Fetch API: Understanding the Response Object and Reading JSON"
shortTitle: "Fetch API & Response"
summary: "Why await fetch() resolves to a Response object instead of raw JSON, what its properties mean, how to read JSON asynchronously, and why checking response.ok matters."
domain: frontend
kind: concept
why: "Understanding the two-step fetch() -> Response -> .json() flow—and why 400/500 responses still resolve—lets you read API data and debug HTTP calls reliably."
level: beginner
tags: [javascript, react, fetch, http, json, async, debugging]
order: 1
status: published
area: frontend
problems:
  - "fetch gives Response, not data"
  - "400 error doesn't go to catch"
  - "res.json() on plain text crashes"
related:
  - "frontend/javascript/promises-and-async-await"
  - "backend/aspnet-core/cors"
---

# JavaScript Fetch API: Understanding the Response Object and Reading JSON

When connecting a frontend to a backend API, a common surprise happens the first time you log `fetch()`:

```javascript
const response = await fetch('https://localhost:7130/api/train/search?from=mmct&to=ndls&date=2026-12-09');
console.log(response);
```

Instead of seeing the JSON array returned by your backend, the browser console prints a `Response` object:

![Logged Response object from fetch() showing type: cors, status: 200, ok: true, body: ReadableStream, and bodyUsed: false](../assets/fetch-response-object.png)

Nothing is broken here. To understand why, it helps to separate the **HTTP envelope** from the **data inside it**.

---

## 1. What Does `fetch()` Return?

`fetch(url)` sends an HTTP request over the network and returns a **Promise** that resolves to a **`Response` object**.

- **`Response`** is the HTTP wrapper: it holds the status code, headers, URL, and a stream for the body.
- **The API data** (such as a JSON array of trains) lives *inside* that body stream and has not been read or parsed yet.

HTTP arrives in two phases: the server sends the **status and headers** first, and the **body bytes** stream in afterward. `fetch()` resolves as soon as the headers arrive, and because a URL might return JSON, plain text, HTML, or an image, `fetch()` leaves it to you to decide how to read the body.

### One `fetch()` Function for All HTTP Methods

The browser Fetch API has **only `fetch(url, options?)`**—there is no separate `get()`, `post()`, or `delete()` function.

- **`options` is optional.** When you omit it (`fetch(url)`), the request defaults to **`GET`**.
- **For `POST` (or `PUT` / `PATCH` / `DELETE`),** pass an options object as the second argument:

```javascript
const response = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
```

- **`Content-Type: application/json`** tells the server the body is JSON so it knows how to parse it.
- **`JSON.stringify(payload)`** converts a JavaScript object into a JSON string because HTTP sends text/bytes, not live objects.

---

## 2. Understanding `Response` Properties

| Property | What it means |
| --- | --- |
| `status` | The HTTP status code returned by the server (e.g. `200`, `400`, `404`, `500`). |
| `ok` | `true` when `status` is in the `200–299` success range; `false` for `4xx`/`5xx` errors. |
| `type` | How the browser fetched the resource: `basic` (same origin), `cors` (different origin allowed by [CORS](../../backend/aspnet-core/cors.md) headers), or `opaque` (cross-origin `no-cors` response whose body JavaScript cannot read). |
| `body` | A `ReadableStream` representing the incoming bytes of the response body, not yet decoded. |
| `bodyUsed` | `false` before you read the body; flips to `true` once `.json()`, `.text()`, etc. consumes the stream. |
| `url` | The final URL that produced this response. |
| `redirected` | `true` if the server sent an HTTP redirect before reaching the final URL; otherwise `false`. |
| `statusText` | The HTTP reason phrase (such as `"OK"`). Often `""` on HTTP/2 and HTTP/3 because those protocols do not send text phrases. |

---

## 3. Reading JSON from the Response

Compare logging `response` directly versus reading its JSON body:

```javascript
// Logs the Response metadata (status, headers, ReadableStream)
const response = await fetch(url);
console.log(response);
```

```javascript
// Reads and parses the body stream into a JavaScript value
const response = await fetch(url);
const data = await response.json();
console.log(data);
```

- **Why `response.json()` is asynchronous:** Reading the remaining body stream over the network and parsing it into JavaScript objects takes time, so `response.json()` also returns a **Promise** and needs `await`.
- **Why the body is consumed only once:** A `ReadableStream` is a one-way pipe of bytes. Once `response.json()` (or `response.text()`) reads it, `bodyUsed` becomes `true`, and calling `.json()` a second time throws an error.

### Choosing `response.json()` vs `response.text()` by `Content-Type`

Check the response's **`Content-Type`** header in DevTools (**Network → Headers → Response Headers**) to know which reader to use:
- **`application/json`** → use **`await response.json()`** (reads the stream and parses it into JS objects/arrays).
- **`text/plain` or `text/html`** → use **`await response.text()`** (reads the stream as a plain string — useful for plain-text error messages).

Calling `response.json()` on plain text throws a `SyntaxError`, while calling `response.text()` on JSON leaves you with a raw string instead of a usable array or object.

---

## 4. Checking `response.ok` for HTTP Errors

`fetch()` **only** rejects its Promise when the network itself fails (for example, the server is offline or unreachable).

If the backend replies with `400 Bad Request`, `404 Not Found`, or `500 Internal Server Error`, the HTTP exchange still succeeded — so `await fetch()` **resolves normally**, just with `response.ok === false`. Calling `response.json()` on a plain-text `400` error would crash JSON parsing, so always check `response.ok` first:

```javascript
try {
  const response = await fetch(url);

  if (!response.ok) {
    const errorMessage = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorMessage}`);
  }

  const data = await response.json();
  console.log(data);
} catch (err) {
  console.error('Request failed:', err);
}
```

---

## 5. Reading the RailRush Console Log

Looking back at the logged `Response` from RailRush (`localhost:5173` calling `https://localhost:7130/api/train/search`):

- **`type: "cors"` is not an error.** Because the frontend (`5173`) and backend (`7130`) run on different ports, it is a cross-origin request. Seeing `type: "cors"` with `status: 200` means [CORS](../../backend/aspnet-core/cors.md) succeeded.
- **`status: 200` and `ok: true`** confirm the ASP.NET Core endpoint accepted the query and succeeded.
- **`body: ReadableStream` and `bodyUsed: false`** simply mean the JSON hasn't been read yet with `await response.json()` — not that the backend returned an empty or broken payload.
- **Inspecting both in DevTools:** Use the **Network** tab (click the request → **Headers** and **Response**/**Preview**) to inspect the raw HTTP metadata and returned JSON, and log `data` after `await response.json()` to inspect the parsed JavaScript array in **Console**.

---

## 6. Saving Fetched Data in `useState` to Re-Render the UI

A local variable like `const data = await response.json()` only exists while `handleSubmit` is running — it disappears when the function finishes, and mutating a regular variable does **not** tell React to re-render the screen.

To keep the fetched data and display it in JSX, store it in **React state**:

```tsx
const [items, setItems] = useState<Item[]>([]);
// inside handleSubmit after await response.json():
setItems(data);
```

Calling `setItems(data)` saves the array across renders and tells React to re-run the component so the UI updates. You can then render each item with `.map()` and a unique `key`:

```tsx
{items.map((item) => (
  <div key={item.id}>{item.name}</div>
))}
```

### Gotcha: Initializing Object State with `{}` vs `null`

When storing a single fetched object (like a confirmation or profile) to conditionally render UI later, do **not** initialize state to an empty object `{}`:

```tsx
// Bug: Boolean({}) is true, so `if (result)` runs immediately on first render
const [result, setResult] = useState({});

// Fix: initialize to null so `if (result)` stays false until data arrives
const [result, setResult] = useState<Result | null>(null);
```

In JavaScript, **every object—even an empty `{}`—is truthy**. Using `null` explicitly represents "no data yet" and lets TypeScript know you must check `result` before reading its properties.
