---
title: "Inheritance, Constructors & Generics"
summary: How inheritance, base constructors, and generics work together in object-oriented code.
domain: languages
level: beginner
tags: [oop, inheritance, constructors, generics]
order: 2
status: published
kind: stack
---

# Inheritance, Constructors & Generics (Quick Revision)

---

## 1. Inheritance (`Child : Parent`)
**What it means:** A new class borrows all powers of an existing class so you don't rewrite everything from scratch.

```csharp
public class AppDbContext : DbContext
```
- `DbContext` already knows how to talk to a database.
- `AppDbContext` inherits all of that, and just adds *your* tables (`Trains`, `Stations`, etc.).

---

## 2. Constructor & `: base(...)`
**What a constructor is:** A special setup method that runs the moment an object is created. Its name matches the class name.

**What `: base(options)` does:** Hands setup info from your child class up to the parent class.
```csharp
public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
{
}
```
- `Program.cs` gives `options` (like your Postgres password/host) to `AppDbContext`.
- `: base(options)` passes those options up to `DbContext` so it can actually connect.

---

## 3. `override` (Customizing Parent Behavior)
**What it means:** The parent class has a default empty method; `override` lets your child class plug in its own rules.
- Example: `protected override void OnModelCreating(...)` lets you add `UNIQUE` rules on top of `DbContext`'s default behavior.

---

## 4. Generics (`<T>`)
**What it means:** A reusable box that works with *any* type you pass inside `<...>`.
- `List<string>` → a list of strings.
- `DbSet<Train>` → a database table of `Train` rows.
- `DbSet<Station>` → a database table of `Station` rows.
