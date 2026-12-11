# ai-dlc-tools

A Claude Code workflow for shipping changes that follow your standards: plan a change with the developer, cut it into tickets that each fit one session, implement a ticket at a time test-first, and review the result against both the plan and the standards.

It is a set of skills, subagents, a rule and a hook you copy into a project's `.claude/`.

## The pipeline

```
[ticket] ──→ spec ──→ split-spec ──→ implement (× ticket) ──→ review-changes
              │                              │
           grilling                         tdd
        spec-researcher
         spec-verifier
```

| Stage | What it does | Writes |
|---|---|---|
| `ticket` | Optional. Drafts the change as a ticket with testable acceptance criteria; the ticket's text, or one from your tracker, becomes `spec`'s brief. | a ticket to paste |
| `spec` | Researches the repo with `spec-researcher` subagents, decides what docs and code settle (citations checked by `spec-verifier`), grills the developer on the rest with `grilling`, reviews the plan for feasibility, security and coverage. Writes no code. | `plans/<branch>/research-NNN.md`, `plan-NNN.md` |
| `split-spec` | Estimates the context each step needs from its Files line and cuts the plan into tickets on deliverable boundaries, each one mergeable and within one session's budget. | `plans/<branch>/plan-NNN-tickets/*.md` |
| `implement` | Implements one ticket step by step: reads only what the step lists, writes (rules test-first with `tdd`), proves, marks, then runs the gate and writes a handoff for the next ticket. | code, ticket status and Handoff |
| `review-changes` | Two subagents review the branch, one against the plan and one against the standards; the main thread fixes every violation and runs the gate. Invoked by hand. | code fixes |

## Contents

| Path | Kind | Use |
|---|---|---|
| `core/skills/spec` | skill | `/spec <description of the change>` |
| `core/skills/split-spec` | skill + Node scripts | `/split-spec [plan]` |
| `core/skills/implement` | skill | `/implement plan-001 ticket 1` |
| `core/skills/tdd` | skill | red → green → refactor at each rule's owner; also used by `implement` |
| `core/skills/review-changes` | skill, user-invoked | `/review-changes [base]` |
| `core/skills/grilling` | skill | interview rounds that settle a decision tree; used by `spec` and `adr` |
| `core/skills/ticket` | skill | draft a ticket with testable acceptance criteria |
| `core/skills/adr` | skill | write an Architecture Decision Record to `docs/adr/` |
| `core/skills/writing-for-agents` | skill | reference for writing skills, `CLAUDE.md` and docs agents read |
| `core/agents/spec-researcher.md` | subagent | cited facts for `spec` |
| `core/agents/spec-verifier.md` | subagent | checks each cited claim against its lines, on `haiku` |
| `core/hooks/check-on-stop.sh` | Stop hook | the agent cannot finish while the gate fails; gives up after 3 tries |
| `core/settings.json` | settings | registers the Stop hook; replace the placeholder with your gate command |
| `core/rules/documentation.md` | rule | conventions for files under `docs/`; `review-changes` walks it as a checklist |
| `boilerplate/` | example | a project laid out for the core: `CLAUDE.md` contract, `docs/`, `plans/` |

## Install

Requirements: Claude Code, git, Node 18+ (for `split-spec`'s scripts), bash.

Copy `core/agents`, `core/hooks`, `core/rules` and `core/skills` into the project's `.claude/`. Copy `core/settings.json` to `.claude/settings.json` when the project has none; otherwise merge its `hooks.Stop` entry into the existing file rather than overwriting it.

Then wire the project, as [boilerplate/](boilerplate/) shows:

1. **`CLAUDE.md`**: add the sections in *The project contract* below.
2. **`.claude/settings.json`**: replace `[put your gate command here]` in the Stop hook's command with the project's gate command.
3. **`.gitignore`**: add `.claude/*.local.json`, where `split-spec` keeps per-machine calibration.

## The project contract

The skills carry no project specifics. They read them from `CLAUDE.md`. Here is an example of CLAUDE.md structure that works best with these skills:

```md
## Docs

Read `docs/docs-map.md` before looking for project knowledge: it lists every docs file and what it covers.

## Gate

- Gate: `[put your gate command here]`. Work is done when it is green; the Stop hook runs it before the agent may finish.
- Specs: `[put your test command here]` runs the specs a step touched.

## Code standards

Read `docs/standards/code-standards.md` in full before writing or reviewing code, once per session. Also read in full, when the change involves:

- tests: `docs/standards/testing.md`
```

| Section | Holds | Read by |
|---|---|---|
| `## Gate` | The gate command (the one check that must be green), the command that runs a few specs, and the main branch (`main` when it names none). | `implement`, `review-changes` |
| `## Code standards` | The standards docs, each with the condition under which to read it ("tests: `docs/standards/testing.md`"). | `spec-researcher`, `split-spec`, `implement`, `tdd`, `review-changes` |
| `## Docs` | Optional: a pointer to a docs index that maps each doc to its topic. | `spec-researcher` |

A skill that finds no Gate section asks the developer for the gate. A project with no Code standards section still runs the pipeline; the reviews then check the plan and the gate alone.

Conventions shared across skills:

- Plans live in `plans/<branch>/`, with the branch kebab-cased; the skills find the latest plan from the current branch.
- Every path a skill names is relative to the repo root; run Claude Code from the root.
- `.claude/rules/*.md` files with `paths:` frontmatter are checklists `review-changes` walks for the files they match.

## Boilerplate

[boilerplate/](boilerplate/) shows a repository structure that works best with these skills.

## Tuning `split-spec`

`split-spec` estimates tokens from file sizes and coefficients in `core/skills/split-spec/defaults.json`. Each ticket records its Estimate and, once implemented, the Actual the developer reads from `/context`. When Actuals drift from Estimates, override `explorationFactor` or `safetyFactor` in `.claude/split-spec.local.json`. Set `windowTokens` there to the context window of the model you implement with.

## Credits

`grilling`, `tdd`, `review-changes` and `writing-for-agents` are adapted from [Matt Pocock's skills](https://github.com/mattpocock/skills), used under the MIT License. `tdd` and `review-changes` were reworked to fit this workflow: seams at the rule's owner, a plan axis beside the standards axis.

## License

[MIT](LICENSE)
