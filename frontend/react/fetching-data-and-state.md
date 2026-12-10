---
title: "Building a Search Form: Fetching API Data & React State"
shortTitle: "Fetching Data & State"
summary: "How form submission, controlled inputs, async fetch(), and typed useState work together to render live API results."
domain: frontend
kind: concept
why: "Connecting a React form to a backend API requires stopping page reloads, awaiting both the HTTP response and JSON parsing, and storing typed results in state so React re-renders."
level: beginner
tags: [react, typescript, fetch, usestate, async]
order: 1
status: published
---

# Building a Search Form: Fetching API Data & React State

In RailRush's `Home.tsx`, we had a static search form (`From`, `To`, `Date`, and a **Search Trains** button) and a live `.NET` endpoint (`GET https://localhost:7130/api/train/search`). Here is how each piece became necessary as we wired them together.

---

## 1. Stopping the Browser's Default Form Reload
```tsx
const handleSearch = async (e: React.FormEvent) => {
  e.preventDefault();
```
- **Why it's needed:** By default, submitting an HTML `<form>` reloads the entire page and wipes all React state.
- **Without it:** Clicking **Search Trains** refreshes the tab before `fetch()` can finish or update the screen.

---

## 2. Capturing Input: Controlled State vs. `e.target[0]`
Initially, it's tempting to read inputs directly from the form event (`e.target[0].value`, `e.target[1].value`).
- **The problem with `e.target[0]`:** It depends on DOM order — if you add or reorder an input later, the wrong value is read.
- **What we used instead:** `from`, `to`, and `date` were already **controlled** by `useState` (`value={from}` + `onChange`), so `handleSearch` reads those state variables directly.

---

## 3. Fetching Data & Why We `await` Twice
```tsx
const res = await fetch(
  `https://localhost:7130/api/train/search?from=${from}&to=${to}&date=${date}`
);
const data = await res.json();
```
- **First `await` (`fetch`):** Sends the HTTP request and waits for the server's `Response` object (headers + status like `200 OK`), **not** the JSON body yet. Logging `res` directly only prints the `Response` wrapper.
- **Second `await` (`res.json()`):** Reads the response stream and parses the JSON text into a JavaScript array.

---

## 4. Storing Results in Typed `useState`
A normal `let trains = []` variable won't trigger a React re-render when `fetch()` finishes. We need `useState` so `setTrains(data)` tells React to update the UI.

- **What bit us (`never[]` error):** Writing `useState([])` without a type made TypeScript infer `never[]`, causing `Property 'departureTime' does not exist on type 'never'` when rendering.
- **The fix:** Define an interface matching the `.NET` response:
  ```tsx
  interface TrainResult {
    code: string;
    name: string;
    departureTime: string;
    arrivalTime: string;
  }

  const [trains, setTrains] = useState<TrainResult[]>([]);
  ```

---

## 5. Rendering Results with `.map()` and `key`
```tsx
{trains.map((train) => (
  <Card key={train.code} className="max-w-3xl">
    <p className="font-bold">{train.code} — {train.name}</p>
    <p>{train.departureTime} → {train.arrivalTime}</p>
  </Card>
))}
```
- **Why `key={train.code}`:** React uses `key` to track which item is which when the list updates.
- **Debugging observation:** Searching `2026-12-08` returned `[]` (empty array) — not a bug in React, but because `2026-12-08` was a Tuesday and the seeded train only ran on Mon/Wed/Fri. Switching to `2026-12-09` returned the train.

---

## Complete Implementation (`Home.tsx` Search Flow)
```tsx
interface TrainResult {
  code: string;
  name: string;
  departureTime: string;
  arrivalTime: string;
}

const [from, setFrom] = useState('MMCT');
const [to, setTo] = useState('NDLS');
const [date, setDate] = useState('2026-12-09');
const [trains, setTrains] = useState<TrainResult[]>([]);

const handleSearch = async (e: React.FormEvent) => {
  e.preventDefault();
  const res = await fetch(
    `https://localhost:7130/api/train/search?from=${from}&to=${to}&date=${date}`
  );
  const data = await res.json();
  setTrains(data);
};
```
