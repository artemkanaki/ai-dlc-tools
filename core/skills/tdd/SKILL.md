---
name: tdd
description: Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.
---

# Test-Driven Development

TDD is the red → green → refactor loop. This skill is the reference that makes the loop produce code with clear owners and tests worth keeping: where each test goes, what a good test is, the anti-patterns, and the rules of the loop. Every section applies on every cycle.

Before the first cycle, read the testing standard that `CLAUDE.md` (Code standards) names, unless it is already in context. Respect ADRs in the area you're touching. Where a standard and this skill disagree, the standard wins.

## Seams: where tests go

A **seam** is the public boundary you test at. The seam of a rule is its **owner**: the one place in the code that holds it.

| What is under test | Seam | Doubles |
| --- | --- | --- |
| a rule on one value, a pure calculation | the function, or the value type's constructor or method | none |
| a rule on one object's state, a transition | the object's public method | none |
| a rule that asks the outside world (network, disk, clock, another service) | the function or method that takes the dependency | a fake of the dependency |
| a rule across several objects (uniqueness, a limit across a set) | the function or service that loads the set | fakes of its storage and dependencies |
| a use case: stores what the rules returned, stores nothing on refusal | the module's entry point | fakes of its dependencies |
| code that talks to infrastructure (a database repository, an HTTP client) | that code, as an integration test | real infrastructure |

The plan's Domain model table names the owner of every rule; each owner is a seam. With no plan, write the seams and owners down first and confirm them with the user before the first test.

## Inside out

Build from the core outward: values and pure rules, then the objects that own state, then rules across objects, then the use case, then the entry point. Each layer's tests drive the next layer's needs, and by the time you reach the use case every rule already has a home, so the use case only composes.

## Rules of the loop

- **Red before green.** Write the failing test at the rule's seam, then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Green goes in the owner.** Make the test pass in the code the seam belongs to. A rule added to a caller to pass a test aimed at the owner is never a valid green, even temporarily.
- **Refactor on green.** After each green, with every test still passing: move any decision you find outside its owner into it (the test moves with it, to the owner's spec), name things in the domain's language, and remove duplication. Then rerun the tests. A cycle ends refactored.

## What a good test is

Tests verify behaviour through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "refuses a fourth open loan" tells you exactly which rule exists, and it survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for doubles.

## Anti-patterns

- **Rule tested only through a caller**: a refusal asserted only at the use case or the endpoint. The rule lives in the caller or is about to; move the rule and its test to the owner.
- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behaviour hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does, or restates a declaration (an event's fields, an error's code), so it passes by construction. Expected values come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Horizontal slicing**: writing all tests first, then all implementation. Work in **vertical slices** instead: one test → one implementation → refactor → repeat, each test a **tracer bullet** that responds to what the last cycle taught you.
