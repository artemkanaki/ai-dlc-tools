# Test doubles

The project's testing standard (`CLAUDE.md`, Code standards) holds the rules; this is the short version for the loop. Examples are pseudocode; the shapes carry to any stack.

## Fakes for external dependencies

An **external dependency** is an interface over the outside world: storage, the network, the filesystem, a clock, another service. Replace it with a small hand-written fake kept beside the real implementation: `InMemoryLoanRepository`, `FakeIsbnCatalog`. Set the fake's state in arrange, assert on outcomes through the dependency's interface in assert.

```
# GOOD: state in, outcome out
catalog.known = { "9780132350884" }
expect registerBook(draft(isbn: "9781234567897"), catalog) fails with UnknownIsbn
```

A fake missing for a dependency you need is written as part of the slice, beside the real implementation.

## Real objects for the rules

Values, stateful objects and the functions that hold rules are always real in tests. A rule across objects under test gets real objects and the fakes of its storage and other dependencies.

## Mocks only for what cannot run

A library that cannot run in a test (a framework runtime, native bindings) is mocked at its import. Time is controlled with fake timers or an injected clock rather than mocked per call.

## Designing for doubles

Pass dependencies in rather than creating them internally: a service receives its dependencies in its constructor; a function or method that asks the outside world receives the dependency as a parameter.

```
# Easy to fake
registerBook(draft, catalog):
  …

# Hard to fake
registerBook(draft):
  catalog = new OpenLibraryIsbnCatalog()
  …
```

Dependencies expose one method per question (`isKnown`, `findEdition`), so each fake returns one specific shape with no conditional logic in test setup.
