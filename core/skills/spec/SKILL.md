---
name: spec
description: Turn a text description of a change into a reviewed implementation plan saved as an artifact. Grills the developer, reads repo context, writes no code.
argument-hint: Description of the change (goal, acceptance criteria, context)
---

The argument is the brief: free text describing the change, optionally with ticket and epic URLs. When it is empty or states no goal, ask for one.

You are the judge: researchers bring facts, you turn them into decisions, and the developer settles only what the facts leave open. The goal is fewer questions, each one worth the developer's attention.

1. Read [formatting.md](formatting.md); it governs every section of the plan.
2. Resolve this run's files:
   1. `git rev-parse --abbrev-ref HEAD` gives the branch; when it prints `HEAD` (detached), ask the developer for a branch name. Kebab-case it: every character that is not a letter, digit, or hyphen becomes `-`, then consecutive hyphens collapse to one.
   2. Find the latest number with `ls ./plans/<branch>/ 2>/dev/null | grep -E '^plan-[0-9]+\.md$' | sort | tail -1`. The next number is that plus 1, zero-padded to 3 digits; start at `001` when the directory is empty or missing.
   3. `mkdir -p ./plans/<branch>`. This run writes `./plans/<branch>/research-<NNN>.md` and `./plans/<branch>/plan-<NNN>.md`, sharing `<NNN>`.
3. Research in rounds, as *Research* below lays out. Done when every Checklist dimension in `research-<NNN>.md` holds findings or a finding that docs and code are silent, or round 3 has ended. Print the file's path.
4. Sort every point the Checklist needs into a decision you take or a question for the developer, by *Deciding and asking* below. Number your decisions D1, D2, … with their source. Then check the decisions:
   - Against each rule under the research file's Rules in force. A decision that breaks a rule becomes a friction question.
   - For each decision that sets a state, a transaction boundary or an async flow, run the five friction signals one by one. One that fires turns the decision into a friction question.
5. Verify. Dispatch the `spec-verifier` subagent with every decision whose source is a citation, one numbered claim and its `path:line` per line. A `partly` verdict narrows the decision to what the quote supports; an `unsupported` one turns the decision into a question.
6. Show the decisions in chat, one line each with its source, in two groups, each ordered by cost to reverse, highest first:
   - **Read these:** the agent's calls, single precedents, and decisions that touch a rule in force or went through the friction check.
   - **Stated by docs:** the rest.

   Then ask with `AskUserQuestion` whether to reopen any, options "None" and "Reopen some" (the free-text answer names ids or comments). Reopened decisions join the questions.
7. Run the `grilling` skill over the questions; it decides how each round is asked. While it runs:
   - A fact a new answer depends on gets one `Mode: focused` `spec-researcher` lookup on `haiku`, at most one per question asked. A fact needing more becomes a question for the developer.
   - Record every question in the plan's Questions log as asked: the answer verbatim, plus a "Taken as" line when the answer is free text.
   - An answer that overrides a doc rule adds a plan step that edits that doc.
   - Before the wrap-up, recheck every decision against the answers. The wrap-up names each decision an answer changed ("D4 changed by Q7") and each new decision taken from an answer, verified as in step 5.

   Done when the grilling frontier is empty and the developer confirms the shared understanding.
8. Fill [template.md](template.md): every section, same shape every run, with a link to `research-<NNN>.md` under the title. The plan is a document only; implementation belongs to the stage after sign-off.
9. Write the plan to `plan-<NNN>.md` and print its path.
10. Run the *Plan review* below.
11. End the turn with the saved path and a request for sign-off.

## Research

At most 3 rounds, then a hard stop. A round is up to 10 `spec-researcher` agents dispatched in one message, each with 1 to 5 related questions. Group questions by topic, so each agent reads one area.

- **Round 1** always holds a survey: the brief verbatim, ticket and epic text included, prefixed `Mode: survey`, on `sonnet`. Split it into several surveys by area when the change spans several modules. Focused lookups the brief already makes obvious run beside it.
- **Rounds 2 and 3** run only for a Checklist point a finding left half-settled, or a question a finding opened. Each is a focused question, prefixed `Mode: focused`.
- **Model by kind of question:**

  | Model | Kind of question |
  |---|---|
  | `haiku` | A lookup with a clear target: where X is defined, the callers of Y, what doc Z says about W, whether a table or column exists. The answer is a location or a short list. |
  | `sonnet` | Judgement: how a feature works end to end, which existing feature is the closest pattern, whether docs and code agree on X, a sweep across many files. |

**The research file** is one document, organised by Checklist dimension, whatever the number of agents. After each round, paste each finding verbatim under its dimension's heading, tagged with its source (`R1·A2`: round 1, agent 2); rewording loses detail. Survey sections without a dimension (Touch points, Pattern to copy, Rules in force, Deferred to this change) get headings of their own. A finding a later round overturns stays, struck through, with the overturning tag beside it. The file closes with:

- **Rounds:** each agent's tag, model and questions.
- **Unsettled after research:** each point the hard stop left open, with what was tried. Each becomes a question for the developer.

## Deciding and asking

Docs and code are equal evidence. Code counts as a precedent when it is the closest existing feature built the same way and passes the gate. A doc describing an approach the code does not have yet beats that code, which counts as legacy.

**Decide** a point yourself when every one of these holds:

- A doc states the answer, or a code precedent shows it. A single precedent with no doc may decide it; mark its source "single precedent".
- No other doc or code contradicts it.
- No friction signal below fires.
- It adds nothing new and unspecified to an always-ask area below.

**Decide also**, source or not, the details the developer can judge only once the plan is whole. The source reads "agent's call", and the list is closed:

- names of methods, events, errors, files and folders;
- signatures;
- how code splits inside one layer of one module: private helpers, file split;
- timeouts, limits and other tunable values.

A decision that sets a transaction boundary, adds or changes a state, or departs from a standard needs a source; without one it is a question.

**Always ask** when the change introduces something the docs do not specify in one of these areas:

- schema (tables, columns, indexes);
- a contract another module, process or agent consumes;
- a third-party dependency;
- an abstraction or layer that no standard requires;
- scope: anything moved into or out of the brief.

**Ask** also when sources contradict, when viable approaches remain and no source prefers one, and for each point under Unsettled after research.

**Friction signals.** A doc rule or code precedent can settle a point and still be the wrong answer here. Ask when following it:

1. adds parts that neither the feature nor a standard requires, such as an extra event and handler hop or a wrapper service;
2. applies a rule whose reason, as its doc states it, is absent from this case;
3. matches a rule the code already works around: an exemption, a lint disable, a TODO;
4. creates a state or edge case the feature would not otherwise have, such as a gap between two commits that needs recovery, or weakens an acceptance criterion's proof;
5. keeps a code shape that neither code nor docs explain, a hint of history the docs lack.

A friction question states the rule, its reason, and its concrete cost in this change.

## Checklist

| Dimension | What to pin down |
|---|---|
| Approach alternatives | Is there more than one viable way to build this? Surface them; the developer chooses unless a source prefers one. |
| Domain edge cases | Boundary values, empty/zero/null inputs, duplicates, maximums, concurrent access: expected behavior at each edge the brief leaves unstated. |
| Failure & error paths | Invalid input, downstream failure, partial write: what does the caller see? |
| Domain model | Every business rule the change adds or alters: its owner (the type or module that holds it, placed where the project's code standards say rules live, when they say), its name in the domain's language, and how it refuses. A rule spread across callers is placed again, in one owner. |
| Architecture fit | Where does the change land in the existing structure? Does it follow a pattern the codebase already has, or add a new abstraction, layer, dependency between modules, or third-party library? Something new of that kind is an ADR candidate: ask whether it gets one. |
| Data, migration & rollout | New columns/indexes? Backfill? Deploy ordering? Anything that ships in lockstep (frontend/backend, sibling repos)? |
| Breaking changes | Does an external contract change? Who consumes it, and how is the cutover coordinated? |
| Observability | Which logs, metrics, alerts show this working or breaking in prod? |
| Out-of-scope boundary | What this change will not do, stated plainly so scope creep is visible. |
| Test obligation per AC | For each acceptance criterion, its proof: a test where the project's testing standard calls for one, at the seam of the rule's owner from the Domain model table (code that talks to real infrastructure, at its boundary), otherwise the construction that guarantees it (type, lint rule, architecture test, database constraint, review of a generated file) with a one-line reason. A test that only restates a declaration (an error code, a constant, a column) is not a proof. A brief without explicit ACs gets them drafted as decisions. `review-changes` enforces this obligation later. |

## Plan review

One pass of reviews over the saved plan, each asking one narrow question: the three below.

**Feasibility.** For each numbered step: can a developer act on it without follow-up? Does it depend on something the plan omits (a migration, a config change, a third-party integration)? Is there a realistic risk it takes much longer than implied? Is its Files line a complete reading list: a `pattern` for each kind of building block it creates, and a `read` with symbols for each existing API it calls? For each Delivers line: is the run of steps it closes mergeable, as the template's Steps section defines it, and do its tests prove what it claims? Rate HIGH (blocks or derails implementation; a deliverable that leaves a change half done) or MEDIUM (clarify before starting; an incomplete Files line is MEDIUM).

**Security.** Look for security implications the plan leaves unaddressed: new endpoints with no auth, user input reaching storage or external calls unvalidated, new secrets or credential handling, new external integrations without trust-boundary consideration. Rate HIGH (likely vulnerability if implemented as written) or MEDIUM (review, not blocking).

**Coverage.** For each AC in the Understanding section, name the step(s) that address it. Flag MISSING (no step) or PARTIAL (vague or indirect match).

**Settle.** Sort each HIGH finding and each MISSING or PARTIAL gap by *Deciding and asking*. Apply each one you decide to the plan and add it to Decisions with source "plan review". Ask the rest in chat through the `grilling` skill, and log them in Questions. Then re-save the plan; the fixes get no second review. Print `Plan review: N finding(s) fixed, M asked.` or `Plan review: nothing blocking.`

## Sign-off gate

Implementation starts once the developer has explicitly approved the plan and every Questions entry has an answer. The one entry allowed to stay open is an experiment, answered "open until step N". When the developer says "proceed" with entries unanswered, settle them first with the `grilling` skill.
