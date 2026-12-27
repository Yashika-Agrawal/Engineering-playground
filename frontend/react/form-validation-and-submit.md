---
title: "Form Submission & Validating All Fields at Once"
shortTitle: "Form Validation & Submit"
summary: "How to handle form submission in React, collect all field errors into one object instead of failing one by one, and check if any errors exist before submitting."
domain: frontend
kind: concept
why: "Collecting errors into an object and checking them on submit lets users see every missing field at once instead of playing whack-a-mole one error per click."
level: beginner
tags: [react, forms, validation, onsubmit, usestate]
order: 3
status: published
area: frontend
problems:
  - "Form errors show one by one"
  - "Form submit reloads the whole page"
  - "Check if any field in errors object has a message"
related:
  - "frontend/react/controlled-vs-uncontrolled-inputs"
  - "frontend/javascript/ways-to-read-array"
---

# Form Submission & Validating All Fields at Once

When a user submits a form with multiple empty fields, showing only the *first* error forces them to click Submit repeatedly just to discover the next missing field. Instead, you want to validate every field in one pass and display all errors together.

---

## Why Early Returns Show Errors One by One

If your validation function returns as soon as it finds a problem:

```tsx
if (!values.from.trim()) {
  return 'Origin is required'; // stops here — never checks `to` or `date`
}
```

The rest of the checks never run. Even if you use `else if`, only one branch executes per submit.

---

## Collecting All Errors in an Object

To report every invalid field at once, start with a fresh errors object, run **independent `if` statements** (no `else if`, no early `return`), and return the whole object at the end:

```tsx
const handleValidate = (value: typeof values) => {
  const nextErrors = { from: '', to: '', date: '' };

  if (!value.from.trim()) {
    nextErrors.from = 'Origin station is required';
  }
  if (!value.to.trim()) {
    nextErrors.to = 'Destination station is required';
  }
  if (!value.date.trim()) {
    nextErrors.date = 'Travel date is required';
  }

  return nextErrors;
};
```

Because each `if` runs independently, `nextErrors` ends up holding every field's error (or `''` if valid), and `setErrors(nextErrors)` updates all fields in a single render.

---

## Checking Errors in `handleSubmit`

On `<form onSubmit={handleSubmit}>`:

```tsx
const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const nextErrors = handleValidate(values);
  setErrors(nextErrors);

  const hasErrors = Object.values(nextErrors).some(Boolean);
  if (hasErrors) return;

  // Safe to submit / call API
};
```

- **`e.preventDefault()`** stops the browser from reloading the page (the default HTML form behavior).
- **`Object.values(nextErrors)`** turns `{ from: '...', to: '', date: '...' }` into an array of its values: `['...', '', '...']`.
- **`.some(Boolean)`** checks whether *at least one* value is truthy (a non-empty error string). An empty string `''` is falsy, so if all fields are valid, `hasErrors` is `false`.

---

## Clearing Errors as the User Types

Inside your `onChange` handler, clear just the field being edited:

```tsx
setValues((prev) => ({ ...prev, [name]: value }));
setErrors((prev) => ({ ...prev, [name]: '' }));
```

That way, fixing one input immediately removes its red error message without hiding the errors on fields the user hasn't fixed yet.
