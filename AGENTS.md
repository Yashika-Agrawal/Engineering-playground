# Repository Guidelines

- Every new note lives at `<domain>/<topic>/<note>.md`, starts from `_template.md`, and must have valid frontmatter.
- Every topic folder (`<domain>/<topic>/`) must have a `_topic.md` with `title`, `summary`, and `order`.
- Never edit note text unless explicitly asked. Diagrams live in `<domain>/diagrams/` or `<domain>/assets/`.
- Adding a note must require no code changes: one markdown file is enough for it to appear in the sidebar, search, and homepage.
- A new domain needs one entry in `site/src/data/domains.json`. A planned path step needs one entry in `site/src/data/paths.json`.
- Run `npm run check` and `npm run build` inside `site/` before every commit.
