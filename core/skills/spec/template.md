# <imperative one-line summary of the change>

**Branch:** `<branch>`
**Status:** <Review | In Progress | Done>
**Source:** <[TICKET-ID](url)>
**Parent epic:** <[EPIC-ID](url) or "none">
**Task:**
<task description>

<!-- Keep these labels and this order every run. A brief with a ticket URL gets Source and Parent epic and no Task; a brief pasted as text gets Task only. -->

## Understanding

<Goal in your own words: what success looks like for the user.>

### AC 1

<!--
- One specific case per AC.
- Each AC is testable without a follow-up question.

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
-->

**How to verify:** <Name one proof. **Test:** the spec of the rule's owner from the Domain model table (the loan's spec asserts `LoanAlreadyReturnedError`), an integration test against real infrastructure, a manual flow covering the multi-entity case; only behaviour the project's testing standard accepts. **By construction:** the type, lint rule, architecture test or engine constraint that already guarantees it, with a one-line reason. Never a test that restates a declaration. An AC with neither is a question for the developer.>

<!-- Add more ACs as needed -->

## Approach

<One paragraph: the key design choices and why. When several approaches were viable, name the one the developer chose while grilling, and the reason. A multi-token expression or SQL statement appears here once, as a fenced block; every other section refers to it in plain words.>

## Domain model

The business rules this change adds or alters, listed before the steps. Take names from the brief's domain language and from existing code; a genuine conflict between the two is a question for the developer. Each rule has one owner, placed where the project's code standards say rules live.

| Rule | Owner | Refuses with |
|---|---|---|
| <the rule in one line> | <the type or module that holds it: `Loan`, `lending/limits.ext`> | <`LoanLimitReachedError` or —> |

A purely mechanical change (config tweak, dependency bump) gets "No domain model impact."

## Out of scope

<What this change will not do, one bullet each: what a reader could reasonably assume is included but is not, as the Checklist's Out-of-scope boundary settled it. "None." when nothing borders the change.>

## Steps

<Numbered implementation sequence, grouped into deliverables. Each step is one unit of work that commits on its own.>

<!--
A deliverable is a run of consecutive steps that is mergeable: if work stopped after it, the codebase is coherent. The gate is green, the behaviour it adds is proven by tests at its seam, and no change is left half done (a rename in some callers, a field written but never read, an interface with nothing calling it). A deliverable may stay within one layer (schema only, backend only, frontend only) when tests prove what it does; one that reaches from the user's action to storage is better when the steps allow it. Order deliverables so the first one is the thinnest path that works, and later ones widen it (more cases, error paths, the next screen). Prefactoring that later deliverables need (a rename, an extracted interface) is a deliverable of its own, proven by the existing tests staying green.

The last step of each deliverable ends with a Delivers line after its Files line: what works once it lands, the tests that prove it, and the ACs it proves (`—` for none):

   **Delivers:** a member can borrow a book up to the loan limit; the lending service's spec covers the limit and the book-already-lent refusal. AC 1, AC 2

Tickets are cut only after a Delivers line, so the plan's last step always carries one.
-->

<!--
Every step that touches files ends with a Files line. `split-spec` measures the work from it, and the implementer reads what it lists and little else, so it is the step's complete reading list:

   **Files:** pattern `src/lending/loan.ext` (state transitions and their spec); read `src/a.ext` (`findById`, `countOpen`); edit `src/b.ext` (+40); new `src/c.spec.ext` (+80)

- `pattern`: the closest existing file built the same way, taken from the research file's Pattern to copy, with what to copy in parentheses. One per kind of building block the step creates.
- `read`: every existing file whose API the step calls or whose rule it relies on, with the symbols it needs in parentheses, comma-separated.
- `edit` a file changed, `new` a file created; `(+N)` is the lines added or changed.

Paths are repo-relative; entries are separated by `;`.
-->

1. **<Step title.>** <What to do.>
   **Files:** <pattern/read/edit/new entries>
   **Delivers:** <on the last step of a deliverable: what works, the tests that prove it, the ACs>


## Decisions

<The decisions the agent took, shown to the developer in chat before grilling. One numbered entry each, ordered by cost to reverse, highest first. The source is a citation `path:line` (verified), "single precedent `path`", "agent's call", or "plan review". A decision the developer reopened moves to Questions.>

- **D1.** <decision>. **Source:** <source>

## Questions

<Every question asked during the run, in the order asked: grilling rounds, reopened decisions, plan review findings. "Taken as" appears only when the answer is free text. An experiment that only implementation can settle is answered "open until step N" and says what it settles.>

**Q1.** <question as asked>
**A:** <the developer's answer, verbatim>
**Taken as:** <how the plan reads the answer>

---
_Living document. Mark each step ✓ when done. Add a one-line note if implementation diverged from what was planned._
