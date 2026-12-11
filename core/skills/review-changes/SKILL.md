---
name: review-changes
description: Review the branch's changes against its plan and the code standards in two parallel subagents, then fix every violation they return.
argument-hint: Optional base ref (defaults to the merge-base with the main branch)
disable-model-invocation: true
---

Two **axes**, each reviewed by its own subagent so neither masks the other: code can follow every standard and build the wrong thing, or build exactly what the plan asks and break the conventions.

- **Plan**: does the change do what the branch's plan says?
- **Standards**: does the change follow the project's standards?

Each subagent returns **violations**; you fix them.

`CLAUDE.md` (Gate) names the gate command and the main branch; the main branch is `main` when it names none.

## 1. Pin the diff

1. The base is the argument when given, otherwise `git merge-base HEAD <main branch>`. Confirm it resolves with `git rev-parse <base>`.
2. The review covers the working tree against the base, so uncommitted work counts: `git diff <base>` for tracked files, plus the untracked files from `git status --porcelain`. Note the commits with `git log <base>..HEAD --oneline`.
3. When the diff is empty or the base does not resolve, stop and say so.

## 2. Find the plan

`git rev-parse --abbrev-ref HEAD` gives the branch. Kebab-case it: every character that is not a letter, digit, or hyphen becomes `-`, then consecutive hyphens collapse to one. The plan is the highest-numbered `plans/<branch>/plan-*.md`. A split plan keeps its steps in `plan-<NNN>-tickets/`, each ticket file with a Handoff section that records its divergences.

When there is none, ask the developer for its path. When they say there is no plan, skip the Plan subagent and say so in the report.

## 3. Dispatch both subagents

Spawn two `general-purpose` subagents in one message, in the foreground. Each prompt carries the base SHA, the diff command, the untracked files, the commit list, its brief below verbatim, and the violation format. The Standards prompt also carries the gate command.

**Plan brief**

> Read the plan at `<path>` in full: Understanding, every AC, Approach, Domain model, Out of scope, Steps (or the ticket files and their Handoff sections). Read each changed file whole, not only its hunks. Report a violation for each:
>
> - **Missing**: an AC, a Domain model row or a step the diff leaves out or implements partly.
> - **Wrong**: implemented differently from the plan: another owner, error, event name or payload, or behaviour at an edge the AC states.
> - **Unproven**: an AC whose "How to verify" names a test the diff lacks.
> - **Unplanned**: behaviour the plan does not ask for, or puts Out of scope.
>
> A step's divergence note and a ticket's Handoff are part of the plan; check the code against them. Done when every AC, every Domain model row and every step has been checked against the code.

**Standards brief**

> Read `CLAUDE.md`, then each standards doc its Code standards section names for what this diff touches. Walk each `.claude/rules/*.md` file whose `paths` match a changed file as a checklist. Read each changed file whole, not only its hunks. Report a violation for each place the diff breaks a rule written in those docs. Leave out what the gate command enforces (formatting, types, lint and whatever else its checks cover) and taste no doc states. Done when every rule of every doc you read has been applied to every changed file.

**Violation format**, for both:

```
### <P|S><n>: <one-line title>
- Where: `path:line`
- Rule: <doc, section> or <plan, AC n / Step n / Domain model row>, with the line quoted
- Problem: what the code does
- Fix: the change that resolves it
```

Return only the violations, or `No violations.` when there are none.

## 4. Fix

Print both lists as returned, under `## Plan` and `## Standards`. Then work through every violation:

- Fix it where it points, the way the plan and the standards ask.
- **Unplanned**: ask the developer whether to remove the behaviour, or keep it and add it to the plan; act on the answer.
- When fixing one axis would break the other (the plan asks for what a standard forbids), ask the developer.
- When the subagent misread the code or the rule, leave the code and record why.

Then run the gate until it passes. Done when every violation is fixed, settled by the developer, or rejected with a reason, and the gate is green.

## 5. Report

One line per violation: its id, and fixed, settled (the developer's choice), or rejected (the reason). Then the gate result.
