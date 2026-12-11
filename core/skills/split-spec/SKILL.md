---
name: split-spec
description: Split a signed-off plan into ticket files, each a mergeable deliverable that fits one implementation session. Use after the spec skill, or when a plan looks too big to implement in one go.
argument-hint: Path to a plan (defaults to the latest plan on the current branch)
---

The argument is a plan saved by the `spec` skill. When it is empty, take the latest `./plans/<branch>/plan-NNN.md`, with the branch kebab-cased as `spec` does. When there is none, ask for a path.

Two constraints shape a ticket, in this order:
- It is **mergeable**, as the `spec` template's Steps section defines it. A change split across two tickets is the failure this skill exists to prevent.
- It fits one session's budget.

The estimate comes from [estimate.mjs](estimate.mjs) and the coefficients in [defaults.json](defaults.json). The arithmetic is the script's; where to cut is your judgement. Run the scripts from the repo root.

1. **Baseline.** Measure the context a fresh session in this repo spends before any work (system prompt, tools, MCP and skill listings, CLAUDE.md), which differs per machine:

   ```
   node .claude/skills/split-spec/baseline.mjs
   ```

   It reads this repo's recent Claude Code transcripts and prints the smallest first-request context. Write its `baseOverheadTokens` to `.claude/split-spec.local.json` as `{ "baseOverheadTokens": <number> }`, keeping any other keys the file holds, and go on. When it prints `null` (no transcripts), go on: the estimate falls back to `fallbackBaseOverheadTokens` and reports `baseSource: "fallback"`.

2. **Files and Delivers lines.** The template's Steps section defines both. Run the script once (step 3) and:
   - fill the Files line of each step listed in `stepsWithoutFiles` from the step text and the codebase;
   - when `deliverables` is empty or the last step has no Delivers line, group the steps into deliverables and add the Delivers lines.

   Save the plan.

   Done when:
   - `stepsWithoutFiles` holds only steps that touch no file;
   - `warnings` holds no unparsed entry and no missing Delivers line, and each missing path is a file that an earlier step, or a plan this one builds on, creates;
   - every run of steps closed by a Delivers line is mergeable.

3. **Estimate.** Pass as `--context` the files the implementer reads in full once per session: the `implement` skill's `SKILL.md`, the `tdd` skill's `SKILL.md` when the plan's Domain model lists rules, and each standards doc the plan's steps involve by the list in `CLAUDE.md` (Code standards). Take the union over the plan; a ticket that needs fewer docs only comes in under its estimate.

   ```
   node .claude/skills/split-spec/estimate.mjs <plan> --context .claude/skills/implement/SKILL.md --context .claude/skills/tdd/SKILL.md --context docs/standards/testing.md …
   ```

   A step's estimate is `(file reads + step text + changed lines + verify runs) × explorationFactor × (1 + reasoningFactor)`. Exploration covers lookups beyond the Files line; reasoning covers the implementer's own thinking and text. A ticket's estimate is `overhead.total + safetyFactor × Σ step tokens`, where the overhead counts the plan without its Steps section.

4. **Decide** by `verdict`:
   - **`single`:** the plan fits one session and becomes one ticket.
   - **`oversized-deliverable`:** a ticket marked `overBudget` is one deliverable too big for a session. Narrow it into two deliverables that are each mergeable. Two ways to narrow:
     - fewer cases first, the rest second;
     - a lower layer proven by its own tests first, the layer that uses it second.

     Each new deliverable gets its own Delivers line. A cut that leaves the first half unused or unproven is no narrowing; when no mergeable cut exists, say so and leave the deliverable whole, over budget. Agree the change with the developer, edit the plan, and return to step 3.
   - **`split`:** the script packs whole deliverables greedily up to the budget. Review its cuts:
     - Move a cut when two adjacent deliverables read as one change to a reviewer.
     - Accept tickets of uneven size, since a cut only ever falls on a deliverable boundary.

     Recompute a moved ticket's estimate from `steps` and keep it within `budget`. A gate step that touches no file joins the ticket before it.

5. **Write the tickets.** Write a JSON file under `$TMPDIR`, ticket objects in implementation order:

   ```json
   { "tickets": [ { "slug": "loan-limit", "title": "Refuse a loan past the member's limit", "steps": [1, 2, 3], "blockedBy": [], "estimate": "177k" } ] }
   ```

   - **`title`:** what works after the ticket lands, in the imperative.
   - **`blockedBy`:** the ticket numbers whose code this one builds on; empty when none.

   What the ticket delivers and the ACs it proves stay in its steps' Delivers lines; the ticket file repeats neither.

   Then run:

   ```
   node .claude/skills/split-spec/write-tickets.mjs <plan> <json>
   ```

   It writes `plan-<NNN>-tickets/<slug>-<NN>.md` beside the plan, moves each step into its ticket file verbatim, and replaces the plan's Steps section with a Tickets index. Each ticket file carries its Estimate, an empty Actual for the implementer's `/context` total, and a Handoff section the implementer fills.

6. End the turn with the tickets (title, steps, the ACs their Delivers lines name, estimate), every remaining warning, and the command that starts the first one: `/implement <plan> ticket 1`.

## Tuning

`defaults.json` holds the coefficients; `.claude/split-spec.local.json` overrides any of them per machine, `windowTokens` included (set it to the context window of the model you implement with). Each ticket's Estimate and Actual pair is the calibration data: when Actuals run consistently above or below Estimates, adjust `explorationFactor` or `safetyFactor` in the local file.
