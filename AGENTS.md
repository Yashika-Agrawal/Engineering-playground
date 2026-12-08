# Repository Guidelines

## Structure
- Every note lives at `<domain>/<topic>/<note>.md`, starts from a template, and must have valid frontmatter.
- Every topic folder has a `_topic.md` with `title`, `summary`, and `order`. A topic title names a need ("How an API is built"), not a tool.
- Diagrams live in `<domain>/diagrams/` or `<domain>/assets/`. Mermaid blocks are also fine.

## Two kinds of notes
Ask: "Would this note still be true if I switched from C# to Java or Node?"
- Yes: concept note (`kind: concept`), in a concept domain (backend, database, networking, lld, devops, ...). It carries the why and the diagram. Start from `_template.md`.
- No: stack note (`kind: stack`), in the `languages` domain (C#, ASP.NET Core, EF Core syntax, commands, snippets, gotchas). Start from `_template-stack.md`. Set `concept:` to the path of its concept note.
- If a lesson had both, write two short notes and link them. Never mix them in one note.

## Writing notes
These apply to any agent that writes note text. The ten-step teaching sequence in the RailRush instructions is for teaching in conversation; a note is the short result.
1. A concept note has: a title that is the need or question; `why` (one or two lines: why this exists, why we are doing it in RailRush); one diagram I could redraw from memory; the problem in 3 or 4 lines using a RailRush moment; the idea; how it works as a short flow; what it costs and what else I could have done; three recall questions answerable from the diagram; open questions; `nextQuestion`.
2. Code lives in stack notes. No code block over 10 lines in a concept note.
3. Write only from what was actually discussed. Include what I got wrong at first and what is still open. Leave out anything not covered, or mark it `TODO`. Never invent conclusions.
4. One note per concept. Check for an existing note first and extend it instead of duplicating.
5. Teach in the order problems arise in RailRush. The note's `nextQuestion` names the next problem.
6. Only change this repo when I ask.

## Site and automation
- Agents that maintain the site never write or rewrite note prose. They may change frontmatter and the text I approve.
- Adding a note must require no code changes: one markdown file is enough for it to appear in the sidebar, search, and homepage.
- A new domain needs one entry in `site/src/data/domains.json`.
- A planned note needs a row in `Backlog.md` and a planned step in `site/src/data/paths.json`.
- A published note needs `why` and `kind`. A concept note needs a diagram before its first `##` heading.
- Run `npm run check` and `npm run build` inside `site/` before every commit.

## Keep it short
This is a place to understand, not documentation.
- Concept note: about 300 words of prose, hard cap 350, not counting the diagram, recall questions or code. Stack note: about 150 words, hard cap 200, plus one snippet of 10 lines or fewer.
- Say why first. Show one example. Do not list every option, method, flag or setting; link the official docs for the rest.
- If a note outgrows its cap, split it or cut it. Do not add sections.
- Plain words. Define a term the first time it appears. If a non-programmer could not follow the first paragraph, rewrite it.