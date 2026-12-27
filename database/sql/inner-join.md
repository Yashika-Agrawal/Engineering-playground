---
title: "SQL INNER JOIN"
shortTitle: "SQL INNER JOIN"
summary: "How INNER JOIN combines rows from two tables only when a matching key exists in both."
domain: database
kind: concept
why: "Normalized tables split data across tables; INNER JOIN lets you recombine matching rows without duplicating data."
level: beginner
tags: [sql, joins, postgresql]
order: 1
status: published
area: data
problems:
  - "How to combine rows from two tables in SQL"
  - "Joining foreign keys without duplicate rows"
related:
  - "database/sql/self_join"
  - "languages/ef-core/ef-core-basics"
---

# SQL `INNER JOIN`

![SQL INNER JOIN diagram](../diagrams/inner-join.jpg)

---

## The Problem
Normalized tables keep data separate — `Orders` has `emp_id`, while `Employee` has `emp_id` and `name`.

**Question:** Find all orders processed by an employee, along with that employee's details.

---

## How `INNER JOIN` Works
```sql
SELECT *
FROM orders AS o
INNER JOIN employee AS e
  ON o.emp_id = e.emp_id;
```

- **`o` and `e`** are short aliases for `orders` and `employee`.
- **`ON o.emp_id = e.emp_id`** is the matching rule.
- **Strict matching:** If an order has `emp_id = NULL` (or an `emp_id` that doesn't exist in `employee`), `INNER JOIN` **drops** that row. Only rows that match on **both** tables appear in the result.
