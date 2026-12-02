# Phase 2 status

Scope: propositional logic only (COMP40018 Autumn term). No Discrete Maths, no First-Order Logic.
`npm run check` (typecheck + Vitest + build + Playwright/axe) passes locally and runs in CI on PRs and `main`.

## Drill bank: 42 top-level drills

| Module | Total | By type |
| --- | ---: | --- |
| M1 Syntax, Binding & Translation | 8 | bracket 2 · mc 2 · translate 4 |
| M2 Truth Tables, Semantics & Validity | 8 | truthtable 3 · countermodel 2 · mc 1 · translate (↑-only) 2 |
| M3 Direct Arguments, Equivalences & Normal Forms | 8 | equivalence (laws / full DNF / full CNF / simplified) 5 · mc 2 · countermodel 1 |
| M4 ND I: Primitive Rules & Boxes | 9 | proof 4 · justify 2 · spot-bug 3 |
| M5 ND II: Derived Rules & Exam Practice | 9 | proof 6 · spot-bug 1 · exam 2 |
| **Total** | **42** | proof 10 · translate 6 · equivalence 5 · mc 5 · spot-bug 4 · truthtable 3 · countermodel 3 · bracket 2 · justify 2 · exam 2 |

The two M5 exam-style questions (10 and 12 marks) contain 6 auto-graded parts:
translate 1 · countermodel 1 · truthtable 1 · equivalence (CNF) 1 · proof 2.

Drills live in `src/content/drills/m1.ts` … `m5.ts`; lessons in `src/content/modules.ts`
(each 300–600 words, with tables, Fitch examples and an "Exam traps" callout).

## Tests

| Suite | Count |
| --- | ---: |
| Vitest `src/content/content.test.ts` | 62 |
| Vitest `src/logic/fitch.test.ts` | 17 |
| Vitest `src/logic/parser.test.ts` | 12 |
| Vitest `src/logic/semantics.test.ts` | 6 |
| **Vitest total** | **97** |
| Playwright axe (11 pages × light/dark) | 22 |
| Playwright functional (route smoke, prover, drills) | 15 |
| **Playwright total** | **37** |

### What Vitest machine-verifies (every drill, including exam parts)
- Proofs: each reference passes the Fitch verifier, is complete at depth 0, uses exactly the stated
  premises and ends on the stated conclusion; the sequent is also semantically valid. Primitive-only
  drills use no derived rules; every primitive and derived rule appears in some reference proof.
- Justify drills: the filled-in reference proof verifies.
- Spot-the-bug: the verifier rejects the buggy proof first at the claimed line, with the claimed message.
- Truth tables / classifications: recomputed by the semantic engine.
- Countermodels: satisfy every premise and falsify the conclusion; the sequent is really invalid.
- Equivalence / CNF / DNF: reference is equivalent, in the target form, and canonical "full" when required;
  each worked step-chain line is equivalent to the source. Translations parse and match `equivalentTo`.
  ↑-only drills use only `↑`.
- Banned content: every sequent in all content (structured and free text) is parsed, normalised up to
  atom renaming and premise order, and compared against the Exercise 3 PMT list in `docs/scientia-and-ed.md`.
- Scope: all text is scanned for Discrete Maths / First-Order Logic vocabulary.
- Verifier units: closed-box citations, sibling boxes in ∨E, comma and en-dash ranges (`¬I(1, 3)`, `→I(2–5)`),
  ASCII aliases, completion only at depth 0, human-readable errors.

### Playwright
- Smoke: Home (5 modules, 42 drills), every module (lesson + exam traps + first drill), Prover, Rules, 404.
- Prover: types a valid proof with keyboard box controls → "✓ Proof complete"; cites a line in a closed box →
  "Line 4 is inside the box 3–6, which closed at line 6 — nothing inside a closed box can be cited afterwards."
- Drills: truth-table graded correct; translation graded correct (equivalent form accepted), wrong one rejected;
  progress persists; `]` navigation.
- axe (serious/critical fail) in light and dark: Home, M1–M5, Prover, Rules, an exam drill, a spot-bug drill.

## Design changes
- Fitch proofs rebuilt as stacked box slices: every box has all four borders, a heavy left rule, an
  assumption bar under its `asm` line, and nests correctly when several boxes close on one line.
- Justifications moved to a dedicated column outside the boxes, so they align at every depth (static and editor).
- Line-number gutter with tabular numerals and a rule; highlighted lines get a left bar as well as a tint.
- Prover: neutral "○ Not started" state instead of an error on an empty proof; cheat sheet is sticky and
  scrolls independently beside the editor on wide screens.
- Exam questions: mark totals and live score, parts rendered as indented sub-cards with an accent rule.
- Lesson code blocks (formation trees, worked chains) styled as captioned panels.
- Mobile: two-row header (brand + theme / nav), tighter Fitch indents, row controls on their own line.
- Status pills never wrap; all statuses carry a symbol or word, never colour alone.
