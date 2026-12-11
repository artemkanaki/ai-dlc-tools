# Good and Bad Tests

The examples use a small library-lending domain, written as pseudocode; the shapes carry to any stack.

## Good tests

**At the rule's owner**: each rule is proved in the spec of the code that holds it.

```
# GOOD: a rule on one value, no doubles
test "refuses a title longer than 200 characters":
  expect BookTitle("a" × 201) fails with InvalidBookTitle

# GOOD: a state transition, at the object's method
test "refuses to return a loan twice":
  loan = openLoan()
  loan.return(today)

  expect loan.return(today) fails with LoanAlreadyReturned

# GOOD: a rule that asks the outside world, with the dependency's fake
test "refuses an ISBN the catalog does not know":
  catalog.known = { "9780132350884" }

  expect registerBook(draft(isbn: "9781234567897"), catalog) fails with UnknownIsbn

# GOOD: a rule across several objects, with the storage fake
test "refuses a fourth open loan":
  loans.saveAll(three open loans for MEMBER)

  expect lending.lend(MEMBER, BOOK) fails with LoanLimitReached
```

**At the use case, composition only**: the entry point stores what the rules returned and stores nothing when they refuse.

```
# GOOD: proves the wiring, not the rule
test "stores nothing when the loan is refused":
  loans.saveAll(three open loans for MEMBER)

  expect lendBook(member: MEMBER, book: BOOK) fails with LoanLimitReached
  expect loans.openFor(MEMBER) has 3 items
```

Characteristics:

- Lives in the spec of the rule's owner
- Uses public API only
- Survives internal refactors
- Describes WHAT, not HOW
- One logical assertion per test

## Bad tests

**Rule tested only through a caller**: the refusal belongs to its owner, so its proof does too.

```
# BAD: every refusal asserted at the use case; the owner's spec has none
test "refuses a fourth loan":
  lendBook(…); lendBook(…); lendBook(…)
  expect lendBook(…) fails with LoanLimitReached
```

**Implementation-detail tests**: coupled to internal structure.

```
# BAD: asserts on calls instead of the outcome
test "lend counts the open loans":
  spy on loans.countOpenFor
  lending.lend(MEMBER, BOOK)
  expect loans.countOpenFor was called with MEMBER
```

Red flags:

- Mocking internal collaborators
- Testing private methods
- Asserting on call counts/order
- Test breaks when refactoring without behaviour change
- Test name describes HOW not WHAT
- Verifying through external means instead of the interface

**Bypassing the interface to verify**:

```
# BAD: reads the table to check the save
test "lendBook saves to the database":
  lendBook(command())
  expect database rows in loan table has 1 item

# GOOD: verifies through the repository's interface
test "stores the new loan":
  id = lendBook(command())
  expect ids of loans.openFor(MEMBER) equals [id]
```

**Tautological tests**: the expected value restates the implementation, so the test passes by construction.

```
# BAD: restates the event's declaration
test "carries its book":
  expect BookLent(…, bookId: BOOK).bookId equals BOOK

# BAD: expected value recomputed the way the code computes it
test "lateFee sums the overdue days":
  days = [1, 2, 3]
  expect lateFee(days) equals sum of (d × DAILY_FEE for d in days)

# GOOD: an independent, known literal
test "charges 0.50 per overdue day":
  expect lateFee(3) equals 1.50
```
