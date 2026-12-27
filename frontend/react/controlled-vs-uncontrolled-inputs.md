---
title: "Controlled vs Uncontrolled Inputs (and What e.target.value Means)"
shortTitle: "Controlled vs Uncontrolled"
summary: "How React input events work (e, e.target, e.target.value), how to read uncontrolled inputs, and how controlled inputs use value and onChange."
domain: frontend
kind: concept
why: "Knowing who owns an input's value—the browser DOM or React state—prevents frozen inputs, sync bugs, and confusion around form events."
level: beginner
tags: [react, forms, events, usestate, dom]
order: 2
status: published
area: frontend
problems:
  - "Input value is frozen or not typing"
  - "What is e.target.value"
  - "One state object for multiple inputs"
related:
  - "frontend/react/form-validation-and-submit"
  - "frontend/react/fetching-data-and-state"
---

# Controlled vs Uncontrolled Inputs (and What `e.target.value` Means)

When you render an `<input>` in React, someone has to store what the user types: either the **browser DOM** (uncontrolled) or **React state** (controlled).

---

## What `e`, `e.target`, and `e.target.value` Mean

When you attach `onChange` to an input:

```tsx
<input placeholder="Origin" onChange={(e) => console.log(e.target.value)} />
```

- **`e`** is the event object (just a parameter name, short for *event*). When the user types, React wraps the browser's native event in a `SyntheticEvent` and passes it to your function.
- **`e.target`** is the actual `<input>` DOM element that fired the event.
- **`e.target.value`** is the `.value` property on that `<input>` DOM node — the current string inside the box.

![Logging e.target shows the input DOM element with name and value](../assets/event-target-dom-element.png)

### `onChange={handleChange}` vs `onChange={(e) => handleChange(e)}`

Both pass `e` to `handleChange` the same way, because `onChange` expects a **function reference** — **React** calls it later with `e` when the user types.

- `onChange={handleChange}` hands `handleChange` directly to React.
- `onChange={(e) => handleChange(e)}` hands React a wrapper that calls `handleChange(e)`.

Use the `(e) => ...` arrow form only when you need extra arguments (e.g. `(e) => handleChange('from', e)`) or an inline expression (e.g. `(e) => setFrom(e.target.value)`). Avoid `onChange={handleChange()}` — adding `()` calls the function during render instead of passing it.

---

## Uncontrolled Inputs (Browser Owns the Value)

Without a `value` prop, the browser DOM stores the input's text on its own. You can still read it in two ways:

1. **On every keystroke:** attach `onChange={(e) => console.log(e.target.value)}` without passing `value`.
2. **On form submit (`FormData`):** give each input a `name` attribute and read all fields at once when submitted:

```tsx
const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const formData = new FormData(e.currentTarget);
  const from = formData.get('from');
};
```

---

## Controlled Inputs (React Owns the Value)

To make an input **controlled**, you must pass **`value`** from React state — `value` is what puts React in control of what the input displays — paired with **`onChange`** to update that state:

```tsx
const [from, setFrom] = useState('');

<input value={from} onChange={(e) => setFrom(e.target.value)} />
```

- **`value` without `onChange`** freezes the input: React forces the DOM back to `from` on every keystroke.
- **`onChange` without `value`** leaves it uncontrolled: the DOM still owns what's on screen.
- On `<select>`, replace `defaultValue` (uncontrolled) with `value` (controlled) — don't keep both.

---

## One State Object vs. Separate State per Field

- **Separate `useState` per field** (`from`, `to`, `date`) is cleanest for **2–5 fields** or when fields behave differently.
- **One state object** is useful when many fields update the exact same way. Give each field a `name` matching its key in state, and share one handler:

```tsx
const [values, setValues] = useState({ from: '', to: '', class: '3A' });

const handleFormChange = (
  e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
) => {
  setValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));
};

<input name="from" value={values.from} onChange={handleFormChange} />
```

How this updates the right field as the user types:
- **`name="from"`** identifies which field changed (`e.target.name` reads `"from"`).
- **`...prev`** copies all existing keys (`to`, `class`, etc.) so updating `from` doesn't erase the rest of the object.
- **`[e.target.name]: e.target.value`** uses JavaScript's computed property syntax — the square brackets tell JS to use the *value* of `e.target.name` (`"from"`) as the key name, rather than literally creating a key called `"e.target.name"`.
- **`HTMLInputElement | HTMLSelectElement`** lets TypeScript share one handler across both `<input>` and `<select>`.
- **`value={values.from}`** takes the string from state; **`onChange={handleFormChange}`** takes the handler function.

---

## Which One to Use

- **Uncontrolled (`FormData`)**: simplest when you only need values on submit.
- **Controlled (`useState`)**: better when the UI needs to react while typing (live validation, disabling submit, formatting input, or updating fields from code).
