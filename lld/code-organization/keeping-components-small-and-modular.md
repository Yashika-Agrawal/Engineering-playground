---
title: "Keeping Code Modular: File Size Caps, Component Splitting, and API Helpers"
shortTitle: "Modular Code & API Helpers"
summary: "Why capping files around 150–200 lines, splitting pages into focused components and shared types, and centralizing your API base URL keep a growing app maintainable."
domain: lld
kind: concept
why: "A single 300-line page mixing forms, API calls, and result cards becomes fragile fast—splitting responsibilities early makes every future change smaller and safer."
level: beginner
tags: [architecture, clean-code, react, refactoring, api]
order: 1
status: published
---

# Keeping Code Modular: File Size Caps, Component Splitting, and API Helpers

When building a new feature, it is natural to put everything into one page file first. As soon as that file handles form inputs, validation, multiple `fetch()` calls, loading/error states, and result cards, it crosses 200–300 lines and becomes hard to read or change safely.

---

## 1. Set a ~150–200 Line Cap per File

Treating **~150 lines** as a soft target (and **~200 lines** as a hard cap) is a simple early-warning signal:

- If a component grows past 200 lines, it is usually doing **more than one job**.
- Splitting before it grows further keeps each file focused on one clear responsibility.

---

## 2. Split Pages into Focused Components & Shared Types

Instead of one large `Home.tsx`, separate responsibilities by folder:

- **`pages/`** — orchestrates page-level data (fetching search results, showing loading/error/empty states) and composes child components.
- **`components/`** — owns self-contained UI and local state:
  - A **form component** owns input values, validation, and calls `onSearch(values)` when valid.
  - A **result card component** renders one item and owns its own local toggle/detail fetch (so the parent page doesn't have to track which card is expanded).
- **`types/`** — holds TypeScript interfaces shared between the page and its components so types aren't duplicated.

---

## 3. Centralize Your API Base URL and `fetch` Helper

Repeating the full server URL (`https://localhost:7130/api/...`) and `if (!res.ok)` checks in every component creates two problems:
1. Changing the backend port or deploying to production requires editing every `fetch()` call.
2. Error-handling logic gets copy-pasted everywhere.

Instead, put the base URL (reading from an environment variable with a local fallback) and the shared `res.ok` check in one helper (`lib/api.ts`):

```ts
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'https://localhost:7130';

export async function apiFetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`);
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}
```

Now components only pass the endpoint path:

```ts
const stations = await apiFetchJson<Station[]>('/api/station');
```

If you later add authentication headers or change the backend URL, you update **one** file instead of every component.
