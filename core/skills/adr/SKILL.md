---
name: adr
description: Write an Architecture Decision Record from an inline description, a file, or a directory of notes and artifacts.
argument-hint: Decision description, or a path to a file or directory
---

The argument is the input: an inline description of the decision, a path to a file, or a path to a directory. In a directory, the description is `README.md`, `NOTES.md`, `description.md`, or failing those any `.md` file; everything else is a supporting artifact (diagrams, exports, images). Provided files and artifacts stay read-only for the whole run.

ADRs live in `docs/adr/`.

1. Read the input.
2. Check it covers all four areas:

   - **Title**: a clear, specific decision title.
   - **Problem**: the constraint or situation that forced the decision.
   - **Options**: at least two, each with its trade-offs.
   - **Solution**: the chosen option and the reason for it.

   Run the `grilling` skill on every area that is missing or ambiguous. Done when all four are answered. Draft only from complete answers: an ADR drafted around gaps tends to need a rewrite, not a fill-in, once the full picture arrives.
3. Find the latest number with `ls docs/adr 2>/dev/null | grep -E '^[0-9]+' | sort | tail -1`. The next ADR is that number plus 1, zero-padded to 3 digits; start at `001` when the folder is empty or missing.
4. Write `docs/adr/<NNN>-<short-title>.md`, where `<short-title>` is the title lowercased, spaces as hyphens, special characters removed. Fill [template.md](template.md) from the step 2 answers: every section filled (References only when the ADR builds on other docs), every claim traceable to the input or the developer.
5. Print the saved path.
