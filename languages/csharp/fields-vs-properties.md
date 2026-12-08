---
title: Fields vs. Properties
summary: The difference between private fields and public properties with getters and setters in OOP.
domain: languages
level: beginner
tags: [oop, csharp, encapsulation]
order: 1
status: published
kind: stack
---

# Fields vs. Properties (Quick Revision)

---

## 1. What is the difference?

| | **Field** | **Property** |
| :--- | :--- | :--- |
| **Syntax** | `private int _age;` | `public int Age { get; set; }` |
| **What it is** | A raw variable inside a class. | A controlled doorway (`get` / `set`) to read or write data. |
| **Visibility** | Usually `private` (hidden inside the class). | Usually `public` (exposed to outside code). |

---

## 2. When to Use Which? (Simple Rule)

- **Use a `public` Property (`{ get; set; }` or `=> ...`)** whenever **outside code, EF Core, or JSON** needs to access it:
  - **Models** (`Train.Name`, `Station.Code`): EF Core and JSON serializers only look at **properties**, not fields.
  - **`DbContext` tables** (`public DbSet<Train> Trains => Set<Train>();`): EF Core scans `DbSet<T>` **properties** to discover your tables.
- **Use a `private` Field (`_something`)** only for internal helper variables that **nothing outside the class should touch**.

---

## 3. Quick Cheat: How to Know
> If it's `public` → make it a **Property** (`{ get; set; }` or `=> ...`).  
> If it's `private` → make it a **Field** (`private ...;`).
