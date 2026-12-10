---
title: "Fetching API Data & React State"
shortTitle: "Fetching Data & State"
summary: "How to reason through fetch(), the Response object, res.ok, two-step await, and React state when building a search feature."
domain: frontend
kind: concept
why: "Understanding why fetch() returns a Response stream instead of raw JSON—and how React state triggers re-renders—lets you debug and build any API integration from scratch."
level: beginner
tags: [react, typescript, fetch, usestate, async]
order: 1
status: published
---

# Fetching API Data & React State

Suppose you are building a **User Directory**: a user types a name, clicks **Search**, and sees matching users from `https://example.com/api/users?q=...`.

Instead of memorizing boilerplate, here is how you figure out each piece as the problem demands it.

---

## 1. Stopping the Browser's Default Form Reload
You start with an HTML `<form>` and an `onSubmit` handler. The first thing you notice when clicking **Search** is that the entire page refreshes and wipes everything.
```tsx
const handleSearch = async (e: React.FormEvent) => {
  e.preventDefault();
```
- **Why:** HTML forms reload the page by default. `e.preventDefault()` hands control to JavaScript.

---

## 2. Capturing Input Without Fragile DOM Lookups
You need the text the user typed. Reading `e.target[0].value` works until you add or reorder an input. Instead, you keep the input in React state (**controlled input**):
```tsx
const [query, setQuery] = useState('');
```
```tsx
<input
  value={query}
  onChange={(e) => setQuery(e.target.value)}
  placeholder="Search by name"
/>
```
- **Why:** Every keystroke updates `query`, so `handleSearch` always has the latest value.

---

## 3. Making the Request: Why `fetch()` Returns a `Response`, Not JSON
Next, you call `fetch()` and log what comes back:
```tsx
const res = await fetch(`https://example.com/api/users?q=${query}`);
console.log(res);
```
You expect an array of users, **but `console.log(res)` prints a `Response` object**:
`Response { status: 200, ok: true, headers: Headers, body: ReadableStream }`

### Why doesn't `fetch()` just give you the JSON?
1. **HTTP arrives in two phases:** The server sends the **status & headers** first; the **body** streams in after. `fetch()` resolves as soon as the headers arrive.
2. **Not every URL returns JSON:** `fetch()` is a general HTTP client — a URL might return HTML, plain text, or an image. It can't assume JSON.

---

## 4. Checking `res.ok` Before Reading the Body
Before trying to parse the body, check whether the server actually succeeded:
```tsx
if (!res.ok) {
  throw new Error(`Request failed with status ${res.status}`);
}
```
- **Why:** `fetch()` only throws on network failure (like no internet). A `404 Not Found` or `500 Server Error` still resolves `res` — `res.ok` is `true` only for `200–299` status codes.

---

## 5. Discovering How to Read the Body (`res.json()` vs. `text()` vs. `blob()`)
You have a `Response` whose `body` is a `ReadableStream`. How do you know which method to call?
- **Check DevTools (Network tab) or API docs:** Look at the `Content-Type` response header:
  - `application/json` → `res.json()` (parses JSON text into a JS object/array)
  - `text/plain` or `text/html` → `res.text()` (returns a raw string)
  - `image/png`, `application/pdf` → `res.blob()` (returns binary file data)
- **Editor autocomplete:** Typing `res.` in your editor lists these body-reading methods.

### Why does `res.json()` also need `await`?
Reading the rest of the body stream over the network takes time, so `res.json()` returns a `Promise`:
```tsx
const data = await res.json();
```
- **If you skip the second `await`:** `data` will be `Promise { <pending> }` instead of your array, and `data.map(...)` will crash.

---

## 6. Storing Results in Typed `useState`
A normal `let users = []` variable won't tell React to re-render the screen when `data` arrives. `useState` stores the data **and** triggers a UI update:
```tsx
interface User {
  id: number;
  name: string;
  email: string;
}

const [users, setUsers] = useState<User[]>([]);
```
- **Why `<User[]>`?** In TypeScript, `useState([])` without a type infers `never[]` (an array that can never hold items), causing `Property 'name' does not exist on type 'never'` when rendering.

---

## 7. Rendering the List (`.map()` and `key`)
```tsx
{users.map((user) => (
  <div key={user.id}>
    <strong>{user.name}</strong> — {user.email}
  </div>
))}
```
- **Why `key={user.id}`?** React needs a stable, unique `key` on each item to track updates efficiently.

---

## Complete Example
Supply any API endpoint returning `{ id, name, email }[]` and this component runs end-to-end:

```tsx
import React, { useState } from 'react';

interface User {
  id: number;
  name: string;
  email: string;
}

export function UserSearch() {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`https://example.com/api/users?q=${query}`);
    if (!res.ok) {
      throw new Error(`Request failed with status ${res.status}`);
    }
    const data = await res.json();
    setUsers(data);
  };

  return (
    <div>
      <form onSubmit={handleSearch}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name"
        />
        <button type="submit">Search</button>
      </form>

      {users.map((user) => (
        <div key={user.id}>
          <strong>{user.name}</strong> — {user.email}
        </div>
      ))}
    </div>
  );
}
```
