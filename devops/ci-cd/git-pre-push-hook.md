---
title: "Git pre-push Hooks: Catching Broken Builds Before CI"
shortTitle: "Git pre-push Hooks"
summary: "How version-controlled Git pre-push hooks run local build and test checks before code leaves your machine, and why CI still matters."
domain: devops
kind: concept
why: "Dev servers often skip full type checks and tests—catching failures before git push gives faster feedback than waiting for GitHub Actions to fail."
level: beginner
tags: [git, hooks, ci-cd, testing, dx]
order: 5
status: published
area: deploy
related:
  - "devops/ci-cd/intro-to-ci-cd"
---

# Git `pre-push` Hooks: Catching Broken Builds Before CI

It's easy for an app to run fine in local dev mode (for example, Vite's dev server skips strict TypeScript checking) and still fail in CI when `npm run build` (`tsc -b && vite build`) runs on GitHub Actions.

Instead of pushing first and waiting for CI to turn red, you can run fast checks locally **right before `git push` sends commits to the remote** using a Git **`pre-push` hook**.

---

## How Git Hooks Work

Git executes scripts at specific lifecycle events (`pre-commit`, `commit-msg`, `pre-push`, etc.).

- If the script exits with **`0`**, Git continues.
- If the script exits with a **non-zero** code, Git **aborts** the action.

By default, Git looks in `.git/hooks/`, which is **not** tracked by Git. To share a hook with your repo, put it in a tracked folder like `.githooks/` and point Git at it once per clone:

```bash
chmod +x .githooks/pre-push
git config core.hooksPath .githooks
```

---

## Example `pre-push` Script

```sh
#!/usr/bin/env sh
set -e

echo "Running pre-push checks..."

cd frontend
npm run build
cd ..

dotnet test backend/MyApp.Tests/MyApp.Tests.csproj --no-restore
```

- **`set -e`** tells the shell to stop immediately on the first failing command—so if the build fails, `git push` is cancelled and no broken commits are uploaded.
- Keeping `pre-push` focused on fast checks (type-checking, build, unit tests) avoids slowing down every commit the way heavy `pre-commit` hooks can.

---

## Trade-offs: Local Hook vs. CI

A local `pre-push` hook is a **convenience guardrail**, not a replacement for CI:

- Anyone can skip it with `git push --no-verify`.
- New clones don't activate `.githooks/` automatically until `git config core.hooksPath .githooks` is run.
- CI still guarantees every commit is checked in a clean environment.

Think of it as: **local hook for fast feedback, CI as the source of truth.**
