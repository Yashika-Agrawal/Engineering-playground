---
title: "SQL Self Join"
shortTitle: "SQL Self Join"
summary: "How a self join pairs two rows from the same table by treating it as two temporary copies."
domain: database
kind: concept
why: "A single SELECT can only inspect one row at a time; self join lets you compare two different rows inside the same table."
level: beginner
tags: [sql, joins, self-join, postgresql]
order: 2
status: published
---

# SQL Self Join

![SQL Self Join diagram](../diagrams/self-join.jpg)

---

## The Problem (With Real Rows)
Suppose you have a **junction table** called `Study` that connects **Students** (`s_id`: `S1`, `S2`) to **Courses** (`c_id`: `C1`, `C2`):

| s_id (Student) | c_id (Course) | since |
| :--- | :--- | :--- |
| `S1` | `C1` | 2020 |
| `S2` | `C1` | 2021 |
| `S1` | `C2` | 2022 |

**When to use a Self Join:** Whenever you need to compare **two different rows inside the same table** — most commonly in **junction tables** (like `Study(s_id, c_id)` or `TrainStops(train_id, station_id)`) or **hierarchy tables** (like `Employees(emp_id, manager_id)`).

**Question:** Find the `s_id` of students enrolled in **at least two different courses**.

If you only look at `Study` one row at a time, you see `(S1, C1)` — you have no way to check if `S1` also appears on *another* row with a *different* `c_id`.

---

## The Mental Trick: Two Copies (`T1` and `T2`)
Imagine placing **two copies** of `Study` side-by-side (`T1` and `T2`):

1. **Match the same student:** `T1.s_id = T2.s_id`
2. **Ensure different courses:** `T1.c_id <> T2.c_id`

Now trace every pair:
- `(S1, C1)` paired with `(S1, C1)` → same `c_id` → ❌ dropped
- `(S1, C1)` paired with `(S1, C2)` → same `s_id`, different `c_id` → ✅ **kept!**
- `(S2, C1)` paired with `(S2, C1)` → same `c_id` → ❌ dropped

```sql
SELECT DISTINCT T1.s_id
FROM Study AS T1
INNER JOIN Study AS T2
  ON T1.s_id = T2.s_id
WHERE T1.c_id <> T2.c_id;
```

- **Result:** `S1` (the only student with two different courses).
- **In RailRush:** The exact same trick pairs two stops (`t1` and `t2`) of the same train where `t1.TrainId = t2.TrainId` and `t1.Sequence < t2.Sequence`.
- **Related:** [SQL INNER JOIN](inner_join.md)
