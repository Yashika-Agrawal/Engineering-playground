---
title: "Reading Objects as Arrays (Object.values, keys, entries)"
shortTitle: "Objects as Arrays"
summary: "How to convert a JavaScript object into an array with Object.values(), Object.keys(), and Object.entries() so you can use array methods like .some() or .map()."
domain: frontend
kind: concept
why: "JavaScript objects do not have .some(), .filter(), or .map() directly—converting them to arrays lets you inspect or transform all fields in one pass."
level: beginner
tags: [javascript, objects, arrays]
order: 1
status: published
area: frontend
problems:
  - "Object.values is not working or can't .map() an object"
  - "Check if any value in an object is truthy"
related:
  - "frontend/react/form-validation-and-submit"
---

# Reading Objects as Arrays (`Object.values`, `Object.keys`, `Object.entries`)

JavaScript objects do not have array methods like `.map()`, `.filter()`, or `.some()`. When you need to loop over an object's properties or check all of them at once, convert the object into an array first.

---

## `Object.values(obj)` — Array of Values

Returns an array of the object's property values in order:

```javascript
const user = { a: 'some string', b: 42, c: false };

Object.values(user); // ['some string', 42, false]
```

**Why it's useful:** You can run array checks across every value at once — for example, checking if any field in a form `errors` object is non-empty:

```javascript
const errors = { from: 'Required', to: '' };
const hasErrors = Object.values(errors).some(Boolean); // true
```

---

## `Object.keys(obj)` and `Object.entries(obj)`

- **`Object.keys(obj)`** returns an array of the property names:
  ```javascript
  Object.keys(user); // ['a', 'b', 'c']
  ```
- **`Object.entries(obj)`** returns an array of `[key, value]` pairs (useful when you need both):
  ```javascript
  Object.entries(user); // [['a', 'some string'], ['b', 42], ['c', false]]
  ```
