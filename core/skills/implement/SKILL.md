---
name: implement
description: Implement one ticket of a signed-off plan, or a whole plan that has no tickets, step by step. Use when asked to implement, build or continue a plan or a plan's ticket.
argument-hint: Ticket file, or plan and ticket number (e.g. `plan-009 ticket 2`)
---

Context is the budget. `split-spec` sizes a ticket to fit one session on the assumption that each step reads what its Files line lists and little else. The Files line is a starting map: the implementation may need changes it does not list. Work in a tight loop, one step at a time: read what the step lists, write, prove, mark it done, then take the next step. A step's reading happens when that step starts, never up front for the whole ticket.

`CLAUDE.md` (Gate) names the gate command and the command that runs a few specs. When it has no Gate section, ask the developer for these before step 2.

1. **Load the ticket.** Resolve the paths: a bare plan number means `./plans/<branch>/plan-<NNN>.md`, with the branch kebab-cased as the `spec` skill does, and ticket N of it is `./plans/<branch>/plan-<NNN>-tickets/*-<NN>.md` (N zero-padded to 2 digits). Read in full:
   - the ticket file: its steps, whose Delivers lines say what the ticket delivers and which ACs it proves;
   - the plan: goal, ACs, Approach, Domain model, Out of scope, Decisions and Questions, shared by every ticket;
   - the Handoff section of each ticket under Blocked by: what those sessions changed from the plan;
   - the standards the ticket's steps involve, each in full, by the list in `CLAUDE.md` (Code standards). They stay in context for the whole session; a step never rereads them.

   A plan with no tickets folder is one ticket: its own Steps section holds the steps and every AC is proved here.

   Done when these are in context, you know which steps are already marked ✓, and the ticket's Status reads In Progress.

2. **Steps.** Run this loop for each unmarked step, in order:
   1. **Read the step's Files.**
      - A `pattern` entry is the shape to copy: read it whole, once.
      - A `read` entry with symbols in parentheses: `grep -n` for each symbol, then read the range around it.
      - An `edit` file under 300 lines: read it whole; a longer one: read the parts the step changes.

      A file read earlier this session is still in context; reuse that read.
   2. **Look up what Files leaves out**, narrowly: `grep -rn` the symbol, then read the range around the hit.
   3. **Write.** Business rules go test-first with the `tdd` skill. Infrastructure code, wiring, schema and fixtures go straight in.
   4. **Prove.** Run the specs the step touched with the spec command from `CLAUDE.md` (Gate).
   5. **Mark** the step ✓ where it lives (the ticket file, or the plan when it has no tickets). Add a one-line note when the code diverged from the step.

   A step is done when its Delivers line holds (if it has one), its specs pass, and it is marked.

3. **Gate.** After the last step, run the gate command exactly as `CLAUDE.md` (Gate) gives it. Make it green by fixing the code. When green seems to need a looser config, a disabled check, a skipped test or a suppression without a reason, stop and ask the developer.

   Done when the gate is green.

4. **Hand off.** Write the ticket's Handoff section for the sessions that implement the tickets it blocks: each divergence from the plan, each name that changed from the one the plan uses, and anything left undone with the reason. "None" when the code matches the plan. Set Status to Done.

   Done when a later session could rely on the plan plus this section without reading this session's diff.

5. **Report.** Ask the developer to run `/context` and tell you the total, and record it as the ticket's Actual; the difference from Estimate is how `split-spec` gets tuned. End the turn with:
   - each AC the ticket proves and its proof (spec name, or the construction that guarantees it);
   - the step notes, the missing Files entries among them.
