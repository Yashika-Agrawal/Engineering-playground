---
title: "Calling a Backend API with fetch() (The Response Object)"
shortTitle: "fetch() & Response"
summary: "How fetch() sends an HTTP request, why await fetch() returns a Response stream instead of JSON, and how to inspect 400 errors with res.ok and DevTools."
domain: frontend
kind: concept
why: "Knowing why fetch() resolves to a Response object—and why it does not throw on 400/500 errors—lets you debug API calls from first principles."
level: beginner
tags: [react, fetch, http, async, debugging]
order: 1
status: published
---

# Calling a Backend API with `fetch()`

Once a form is validated and ready to submit, the next step is asking the backend for data. In the browser, the built-in tool for sending HTTP requests is `fetch(url)`.

---

## Sending Query Parameters with `fetch()`

By default, `fetch(url)` sends a `GET` request. When an endpoint expects query parameters (like `from`, `to`, and `date`), they go in the URL after `?`, separated by `&`:

```tsx
const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const res = await fetch(
    `https://example.com/api/search?from=${values.from}&to=${values.to}&date=${values.date}`
  );
  console.log(res);
};
```

Because talking to a server over the network takes time, `fetch()` cannot return the server's reply immediately. Instead, it returns a **Promise** (a placeholder for a future result). Marking `handleSubmit` as `async` lets you use `await` to pause until the server responds.

*(Make sure the protocol matches what your backend actually listens on — e.g., `https://` vs `http://` — otherwise the browser will fail to connect before any HTTP status is returned.)*

---

## Why `await fetch()` Gives a `Response`, Not JSON

If you log `res` right after `await fetch(...)`, you do **not** get your array of results. You get a **`Response`** object:

![Logging fetch() shows a Response object with body: ReadableStream and bodyUsed: false](../assets/fetch-response-object.png)

Notice two clues in that output: `body: ReadableStream` and `bodyUsed: false`.

`fetch()` resolves to a `Response` instead of raw JSON for two reasons:

1. **HTTP arrives in two phases.** The server sends the **status code and headers** first (`status: 200`, `ok: true`), and the **body** streams in afterward. `fetch()` resolves as soon as the headers arrive — the body stream hasn't been read yet (`bodyUsed: false`).
2. **`fetch()` is a general HTTP client.** A URL might return JSON, plain text, HTML, or an image. `fetch()` can't assume every response is JSON, so it hands you the `Response` wrapper first.

---

## Why `400 Bad Request` Doesn't Jump to `catch`

`fetch()` only throws an error if the **network itself fails** (for example, the server is offline or unreachable).

If the server receives your request and replies with `400 Bad Request` or `500 Internal Server Error`, the HTTP exchange *did* succeed — so `await fetch(...)` still resolves normally, just with `res.ok === false`.

### How to debug a `400 Bad Request`
1. Open browser **DevTools → Network** and trigger the request again.
2. Click the failed red request and check:
   - **Payload** (or **Headers → Request URL**): verify the exact query parameters the frontend sent.
   - **Response** (or **Preview**): read the exact error message the backend returned (for example, a missing/case-sensitive parameter or a date format mismatch).
3. In code, always check `if (!res.ok)` before trying to read the response as JSON — a `400` endpoint often returns plain text instead of JSON.
