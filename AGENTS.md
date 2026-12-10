# Repository Guidelines

## Structure
- Every note lives at `<domain>/<topic>/<note>.md`, starts from a template, and must have valid frontmatter.
- Every topic folder has a `_topic.md` with `title`, `summary`, and `order`. A topic title names a need ("How an API is built"), not a tool.
- Diagrams live in `<domain>/diagrams/` or `<domain>/assets/`. Use diagrams when they add value, not just to satisfy a template.

## Note Kinds
- `kind: concept` and `kind: stack` are useful optional metadata, not rigid walls.
- A practical guide can naturally combine conceptual explanations (*why* something exists) with framework-specific code (*how* it's implemented).
- Use `kind: stack` with `concept:` when writing a genuinely small, standalone syntax/command reference that points back to a broader concept.

## Writing Notes
Follow the natural flow of solving a real development problem:
1. Start with the concrete problem or feature being built.
2. Introduce each concept and code snippet incrementally at the exact point where it becomes necessary.
3. For every important piece of code, explain what it does, why it's needed, what would happen without it, and any key trade-off.
4. Preserve actual observations, mistakes, and debugging discoveries relevant to the main problem.
5. Do not force every note into a fixed set of headings or artificially split one implementation journey into multiple notes.
6. Write only from what was actually discussed or explored. Leave out anything not covered, or mark it `TODO`.
7. Keep genuinely small reference notes concise; allow longer practical guides when full reasoning and working code are needed.
8. Plain words: explain terms the first time they appear.

## Site and Automation
- Agents that maintain the site never write or rewrite note prose unless asked. They may change frontmatter and approved text.
- Adding a note must require no code changes: one markdown file is enough for it to appear in the sidebar, search, and homepage.
- A new domain needs one entry in `site/src/data/domains.json`.
- A planned note needs a row in `Backlog.md` and a planned step in `site/src/data/paths.json`.
- Run `npm run check` and `npm run build` inside `site/` before every commit.
