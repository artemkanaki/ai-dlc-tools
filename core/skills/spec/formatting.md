# Document formatting

Write every plan and research file to read like a careful engineer wrote it, not a chat assistant.

## Rules

- **Bold** marks structure only: labels, list-item lead-ins, and severity or status words (**Title:**, **HIGH**, **MISSING**). Never bold or italicize an ordinary word for stress. Illustrative, unrelated to any real task: write "the webhook is rarely retried", not "the webhook is **rarely** retried"; "a deprecated parameter", not "a **deprecated** parameter"; "5 unrelated warnings", not "**5 unrelated** warnings".
- **Inline code** is for single identifiers, symbols, paths, columns, and commit hashes only. Never wrap a whole sentence in backticks. Status one-liners such as "Plan review: nothing blocking." are plain prose.
- **Multi-token code or SQL** goes in a fenced block, never inline in a sentence. Elsewhere, refer to it in plain words. Illustrative, unrelated to any real task: "a `count(*)` over `orders` for the billing period".
- **Never put a fenced block or multi-line code inside a table cell.** Markdown can't render it. Table cells hold prose plus single backticked identifiers. If a cell needs to reference a query, describe it in words.
- **Tables** are the canonical form for structured content, such as files to touch, acceptance criteria, entities, and automated checks. Don't render the same kind of content as a list in one document and a table in another.
- **Line numbers** are prose (`lines ~269–285`), never link anchors, because they are approximate.
- **Shared basenames.** When two or more referenced files share a basename (for example a `constants` file in different modules), qualify every mention of those files, in link text and plain code alike, with the shortest leading path that makes each unique (`billing/constants.ext` vs `auth/constants.ext`).
- Keep sentences short. Avoid stacked em-dashes and run-on clauses.

## File references

A file reference is a repo-relative path in inline code (`src/lending/loan.ext`), so `split-spec` and the implementer can read it as written. Links are for documents in the plan's own folder: the research file and ticket files.
