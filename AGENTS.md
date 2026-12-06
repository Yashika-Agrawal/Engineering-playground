# Repository Guidelines

- Every new note starts from `_template.md` and must have valid frontmatter.
- Never edit note text unless explicitly asked. Diagrams live in `<domain>/diagrams/`.
- Adding a note must require no code changes: one markdown file is enough for it to appear in the sidebar, search, and homepage.
- A new domain needs one entry in `site/src/data/domains.json`. A planned path step needs one entry in `site/src/data/paths.json`.
- Run `npm run check` and `npm run build` inside `site/` before every commit.
