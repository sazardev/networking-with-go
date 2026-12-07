# Translation rules (mandatory)

Each translated chapter is copied from `docs/` to `docs-<lang>/`, keeping the
relative path. The build validates these rules, so a chapter that breaks one
is incomplete.

1. **Frontmatter**: keep exactly the same `id` (for example `[1.1.0]`) and the
   same YAML shape; translate only the `title` value.
2. **Code blocks**: every fenced block (go, sh, yaml, mermaid, http...) stays
   byte-for-byte identical to the original. Never translate code or the
   comments inside code.
3. **MDX components** (`<DeepDive title="...">`, `<Warning title="...">`,
   `<Axiom>`): translate their text and `title` attributes, and keep each
   component's content on **one physical line**, with its closing tag on that
   same line.
4. **Headings**: maximum depth h3, with the same structure as the original.
5. **No emoji.**
6. **Markdown links**: keep the URLs; translate only the visible text.
7. **Do not add, remove or reorder** sections, paragraphs, tables or list
   items. Translate tables cell by cell, keeping the structure.
8. **Technical terms**: keep in English the ones developers use that way:
   goroutine, channel, socket, deadline, payload, handshake, buffer,
   middleware, framework, timeout, header. For the rest use the settled term
   in your language.
9. **Complete file**: no summaries, omissions or "...".

Write natural, conversational prose in the target language assigned to you,
keeping the book's warm voice and its informal address of the reader.
