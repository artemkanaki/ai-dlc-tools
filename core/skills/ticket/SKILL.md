---
name: ticket
description: Draft a ticket (task, story, issue, work item) from a feature description, design notes, or conversation. Use whenever the developer wants something written up as a ticket, even when phrased casually.
argument-hint: Feature description, design link, or meeting notes
---

The argument is the input: a feature description, design link, meeting summary, or rough idea. A rough idea is enough to start. The audience is senior developers and QA: write only what they could not infer.

1. Read the input. Ask clarifying questions for every missing detail. Done when the value statement and every AC can be written without guessing.
2. When something seems worth flagging for implementers, ask: "I think it's worth flagging <X> — worth adding to dev notes?" Dev notes hold only what the developer confirms.
3. Fill [template.md](template.md), following the rules below.
4. Output the ticket in one markdown code block, ready to paste.

## Acceptance criteria

ACs state what the system does, the what and why. The how (schema, column and method names, code structure, a linked design's implementation steps) belongs to the design, not the ticket.

- One specific case per AC.
- Each AC is testable without a follow-up question.
- At 10 ACs, stop and propose splitting the ticket.

**Gherkin** fits a user action, a condition, branching logic, or a multi-step flow. Keywords are always bold:

```
**Given** <precondition or context>
**When**  <action or trigger>
**Then**  <expected outcome>
**And**   <additional outcome, optional>
**But**   <negative condition, optional>
```

**Plain narrative** fits system-level capabilities, constraints, and non-functional requirements:

```
The system <observable behaviour> when <condition>.
```

## Dev notes

- Race conditions, failure modes, and security concerns.
- Alternatives, each with a brief trade-off.
- Docs referenced by URL, never copied.
- Code samples only when they were in the original request.
