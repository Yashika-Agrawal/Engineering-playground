# Engineering Playground — Agent Instructions

## Purpose

Engineering Playground is a personal engineering knowledge base.

Its purpose is to help readers understand technical concepts, how they work, why they exist, and how to reason about them when building real software.

It is not:
- A diary of project development.
- A collection of copied documentation.
- A collection of code snippets without explanations.
- A tutorial generated for every problem encountered.
- A place to document every implementation detail of another project.

Every note should preserve meaningful technical understanding.

## 1. Repository structure

- Every note lives at `<domain>/<topic>/<note>.md`.
- Every note must have valid frontmatter.
- Every topic folder has a `_topic.md` containing `title`, `summary`, and `order`.
- Diagrams belong in `<domain>/diagrams/` or `<domain>/assets/`.
- Use diagrams when they genuinely improve understanding.
- Follow the existing repository structure and naming conventions.

## 2. Choosing what to document

Before creating a note:

1. Understand what concept or lesson was discovered.
2. Determine whether it is reusable beyond the project where it was discovered.
3. Search for existing notes covering the same subject.
4. Update an existing note when appropriate.
5. Create a new note only when it adds meaningful knowledge.

Do not create notes for routine implementation, trivial syntax fixes, temporary errors, or project-specific configuration.

### Project-specific information

When a concept is discovered while working on another project:

- Keep project-specific implementation details in that project's repository.
- Extract only the reusable engineering lesson into Engineering Playground.
- Do not make the reader depend on knowledge of the original project.
- Use generic examples where they communicate the concept better.
- Mention the original project only when its context genuinely helps explain the discovery.

A note about HTTP requests should make sense to someone who has never seen RailRush.

## 3. Writing philosophy

Write like an engineer explaining something they investigated and understood.

Prefer a natural explanation:

- What problem made this concept relevant?
- What did we initially misunderstand?
- How did we investigate it?
- What did we discover?
- How does the underlying mechanism work?
- When is this understanding useful?

These are guiding questions, not mandatory headings.

Let the subject determine the structure of the note.

Do not force every note into:
- A fixed problem/solution template.
- A predefined sequence of headings.
- A mandatory introduction, conclusion, or takeaway section.
- A mandatory list of interview questions.
- A mandatory diagram.
- Artificially separated concept and implementation sections.

A practical guide may combine conceptual reasoning and framework-specific examples when that makes the explanation clearer.

## 4. Explain reasoning, not just implementation

Do not merely describe what a line of code does.

For important operations, explain:

- What problem does this operation solve?
- What value or object do we currently have?
- Why do we need another operation?
- How would a developer discover the correct method or API?
- What would happen if we skipped it?

For example, when explaining `fetch()` and `response.json()`, do not simply show two `await` statements.

Explain why the first operation produces a Response, why its body still needs to be read, why JSON parsing is asynchronous, and how a developer discovers the available response-reading methods.

Teach the reasoning that leads to the code.

## 5. Code examples

Code should support the explanation, not dominate it.

- Introduce code when it becomes necessary to understand the concept.
- Prefer small, focused snippets.
- Explain important lines in context.
- Avoid large unexplained code blocks.
- Avoid hardcoded examples that depend on an unknown project.
- Do not add code just to make a note look practical.
- Use complete examples only when they help the reader connect the individual pieces.

Do not assume that showing working code means the concept has been explained.

## 6. Note types

`kind: concept` and `kind: stack` are optional metadata.

Use them when they genuinely help organize the knowledge base.

Do not split one explanation into multiple notes simply because it contains both conceptual understanding and implementation details.

A practical guide can explain a general concept and demonstrate it using React, ASP.NET Core, SQL, or another technology.

Create a separate short reference note only when it provides independent value.

## 7. Accuracy and completeness

- Write only what was actually investigated or established.
- Do not invent observations, conclusions, or debugging discoveries.
- Distinguish verified behaviour from assumptions.
- Explain unfamiliar terminology when it first appears.
- Include trade-offs when they matter.
- Avoid repeating explanations already covered elsewhere.
- Link related notes when the connection helps the reader.
- Leave unresolved questions open rather than pretending they are answered.

## 8. Site and automation rules

- Agents maintaining the site must not rewrite note prose unless explicitly asked.
- Adding a note should require no code changes: one Markdown file should make it appear in the sidebar, search, and homepage.
- A new domain needs one entry in `site/src/data/domains.json`.
- A planned note needs a row in `Backlog.md` and a planned step in `site/src/data/paths.json`.
- Run `npm run check` and `npm run build` inside `site/` before every commit.

## Final quality check

Before publishing a note, ask:

1. Does this teach something reusable?
2. Can someone understand it without knowing the original project?
3. Does it explain why, not just what?
4. Does the code help explain the idea?
5. Does the structure feel natural rather than forced?
6. Is this adding knowledge rather than duplicating existing notes?

A good note should help someone reconstruct the reasoning behind a technical concept months or years later.