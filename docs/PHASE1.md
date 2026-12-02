# Phase 1 scope (Antigravity)

Ship a working, deployable app. Phase 2 (Devin) will polish design and fill content to 35–42 drills.

## Stack & chrome
- Vite + React 19 + TS + react-router-dom 7 HashRouter, `base: '/imperial-logic-prep/'`.
- Self-hosted fonts via `@fontsource-variable/source-serif-4`, `inter`, `jetbrains-mono`.
- Tokens from `docs/design-tokens.css` -> `src/styles/tokens.css`; light/dark/system toggle; skip link; focus rings.
- `localStorage` progress (prefix `ilp:`): drill solved/attempted, module mastery %, shown on Home and module cards.
- Routes: `#/` Home (5 module cards with progress, "continue" link, short "how to use"),
  `#/m/:moduleId` module page (quick lesson then drills), `#/m/:moduleId/d/:drillId` single drill (prev/next with `[` `]`),
  `#/prover` sandbox, `#/rules` full rules cheat sheet, 404.

## Logic engine (`src/logic/`, all with Vitest tests)
1. `parser.ts`: tokenizer + Pratt parser. Unicode `¬ ∧ ∨ → ↔ ⊥ ⊤` and ASCII `~ ! - (neg)`, `& /\ ^`, `| \/ v`(careful: only as operator, not atom—prefer `|`, `\/`), `->`, `<->`, `F`/`bot`/`_|_`, `T`/`top`. Atoms: lowercase letters with optional digits/primes. Precedence `¬ > ∧ > ∨ > → > ↔`; `→` right-assoc; `∧ ∨` left-assoc (associativity doesn't matter semantically) ; `↔` right-assoc. Option for "all binary right-assoc" (exam convention). Pretty printer with minimal brackets + fully-bracketed printer. Formation tree data + principal connective.
2. `semantics.ts`: evaluate, truth table, classify (valid/satisfiable/contradiction), entails(premises, conclusion) with countermodel, equivalent, full DNF/CNF from truth table, CNF/DNF checkers (is formula in CNF/DNF), NAND (`↑`) support in parser for the Sheffer stroke drill.
3. `fitch.ts`: proof model = list of lines `{depth, formula, justification}` where `asm` opens a box at depth+1. Verifier returns per-line `{ok, message}` and `complete` (no open boxes, last line at depth 0 equals goal, premises match sequent). Rules: premise, asm, ✓, ∧I, ∧E, →I, →E, ∨I, ∨E (two boxes, both ending in χ, assumptions match disjuncts), ¬I, ¬E/⊥I, ¬¬E, ⊥E, ⊤I, ¬¬I, MT, PC, ↔I, ↔E, Lemma/LEM. Citation parsing as in `docs/scientia-and-ed.md`. Scoping: a line is citable from line k iff it is before k and its box is still open at k (closed boxes are dead; a box citation m–n must be a complete box that closed immediately before the current line — directly enclosed in the current scope). Error messages must be human and specific, e.g. "Line 4 is inside the box 3–5, which closed at line 5 — nothing inside a closed box can be cited afterwards."; "→I(2–5) needs line 2 to be the box's asm and line 5 its last line"; "∨E: the first box must assume p (left disjunct of line 1)". Rule-name aliases (ASCII). Lots of tests: valid proofs pass, every common illegal move fails with the right message.

## Components
- `FormulaInput` with symbol toolbar (¬ ∧ ∨ → ↔ ⊥ ⊤ ⊢), live parse/pretty preview + error.
- `TruthTableBuilder`: given formula(s), user fills T/F cells (sub-formula columns optional), Check marks wrong cells; also "classify" answer.
- `FitchProver`: line editor (add line, indent = open box with asm, close box/outdent, delete, move), formula + justification fields, live per-line verification with icons + text, nested box rendering, Goal status "Proof complete ✓". Keyboard: Enter new line, Tab indent(asm) / Shift+Tab outdent. Presets dropdown in sandbox. Accepts paste of a whole text proof (`1. p ∧ q  premise` with `|` or indentation for boxes) — nice-to-have.
- `RulesCheatSheet`: collapsible panel (primitive + derived, each with schema in Fitch layout and citation format). Shown next to the prover and in ND drills.
- `DrillRunner` handling drill types: `mc`, `translate` (enter PL formula, graded by semantic equivalence to reference), `bracket` (fully bracket; graded by AST equality), `truthtable`, `countermodel` (enter valuation that falsifies), `equivalence` (enter equivalent formula in CNF/DNF: graded by equivalence + form check), `proof` (Fitch prover with goal sequent), `justify` (fill missing justifications of a given proof), `spot-bug` (pick the illegal line + reason MC). Each drill: prompt, hint(s), reveal reference answer with short explanation, mark solved.

## Content in Phase 1
- All 5 module quick lessons (short! ~300–500 words each, with tables/Fitch examples) — modules listed in docs/scientia-and-ed.md topics 1–4, where ND is split into Module 4 (core primitive rules & box scoping) and Module 5 (derived rules, ⊣⊢, strategy, exam practice).
- At least 3 drills per module (15+), mixed types. Original only. Respect BANNED list.
- Prover sandbox with 8+ preset sequents (non-banned).

## CI
`.github/workflows/deploy.yml`: on push to main + PR + workflow_dispatch; node 22, `npm ci`, install playwright chromium, `npm run check`, upload `dist` as Pages artifact, deploy job (pages: write, id-token: write) only on non-PR. Playwright smoke + axe (`@axe-core/playwright`, fail on serious/critical) on Home, a module, prover, rules, in light and dark.

When done: `npm install`, `npm run check` must pass. Write `docs/PHASE1-STATUS.md`. Commit to local git (do not push, do not change git config).
