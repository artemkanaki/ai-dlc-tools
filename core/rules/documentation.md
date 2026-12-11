---
paths:
  - "docs/**/*.md"
---

# Documentation rules

1. Use the `writing-for-agents` skill when writing docs.
2. Avoid line wraps inside paragraphs.
3. When creating, updating or deleting docs, update `docs/docs-map.md` to list the doc file and its topic.
4. Docs describe the current state and future possibilities. Previous decisions and their context live in ADRs (`docs/adr/`), so tech mistakes and wrong assumptions are not repeated; otherwise they are removed.
5. Headers are not numbered.
6. Every doc starts with an h1 header followed by meta-fields: `Last updated: DD-MM-YYYY`, `Status: Draft | Active | Archived`, and optionally `References:` with one `- [doc](path) - section "…"` line per reference.
7. A doc the agent creates starts as `Draft`.
8. Docs leave out what the code makes discoverable: function signatures, type definitions, port numbers.
