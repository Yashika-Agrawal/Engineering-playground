---
title: "Fetching API Data & React State"
shortTitle: "Fetching Data & State"
summary: "Why React needs useState, e.preventDefault(), and async fetch() to display live API data."
domain: frontend
kind: concept
why: "A normal JavaScript variable doesn't trigger a UI re-render when API data arrives; useState tells React to update the screen."
level: beginner
tags: [react, fetch, usestate, async]
order: 1
status: published
---

# Fetching API Data & React State

---

## 1. The Problem
When a user submits a search form in React, you want to call your backend API and show the results on the page.

---

## 2. Three Building Blocks

### A. `e.preventDefault()` (Stop Full Page Reload)
By default, submitting an HTML `<form>` reloads the entire browser tab and wipes your React state. Calling `e.preventDefault()` inside `onSubmit` stops the reload so React can handle the request smoothly.

### B. `async / await` + `fetch()` + `res.json()`
- `fetch(url)` sends the HTTP request and returns a `Promise` (it doesn't block the browser while waiting).
- `await fetch(url)` waits for the HTTP response headers.
- `await res.json()` reads the response body and parses the JSON string into a JavaScript array/object.

### C. `useState` (Triggering a UI Re-Render)
If you store API results in a normal `let items = []`, React has no idea the variable changed and **won't update the screen**.
Calling `setItems(data)` from `useState` updates the value **and** tells React to re-render the component with the new data.
