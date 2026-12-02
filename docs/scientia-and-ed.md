# Imperial 40018 Logic & Reasoning — Scientia & Ed Discussion Notes

## Scope (STRICTLY Logic & Reasoning — NO Discrete Maths)
- Module: COMP 40018 "Discrete Mathematics, Logic & Reasoning" (Ed course 106477).
- Autumn term = **Propositional Logic (PL)** only. First-Order Logic (FOL) is Spring term (not taught yet; Exercises 5–7 start 18 Jan).
- Reading list: Halbach, *The Logic Manual*.
- Assessment: April/May exam has a two-part logic question; L&R coursework is ~1/7 of module mark.
- Current deadline: **Exercise 3 (PMT: PL Natural Deduction)** due **Mon 7 Dec 19:00**.
  - The 4 PMT-marked parts to submit are Q2a, Q3d, Q3f, Q4b — DO NOT include verbatim solutions to those exact 4 PMT questions on the site!

## Exact Imperial 40018 Topics (Propositional Logic)
1. **Syntax, Binding & Translation**
   - Connectives: `¬`, `∧`, `∨`, `→`, `↔`, `⊥` (contradiction), `⊤` (verum).
   - Binding precedence: `¬` strongest > `∧` > `∨` > `→` > `↔` weakest. Use brackets freely; exam-style Q1 specifies right-associative `→` with standard binding.
   - Formation trees, principal connective, evaluation under a valuation.
   - English ↔ PL translation traps: "only if", "sufficient" vs "necessary", "unless", "neither...nor", ambiguous grouping with/without commas (state your reading!).
2. **Truth Tables, Semantics & Validity**
   - Semantic turnstile `⊨` (double turnstile): valid/tautology, satisfiable, contradiction, semantic entailment `ω₁,…,ωₙ ⊨ ε`, falsifying valuations (countermodels).
   - Sheffer stroke (`↑` / NAND) and functional completeness.
3. **Direct Arguments, Equivalences & Normal Forms**
   - Direct semantic argument (assume premises true, reason about valuations to show conclusion true without full truth table).
   - Equivalences (one law per step, law named): De Morgan, Double Negation, Implication (`p→q ≡ ¬p∨q`), Biconditional, Contraposition, Distributivity, Absorption, Idempotence, Commutativity, Associativity, Identity/Domination.
   - Full DNF/CNF from truth tables, and simplified CNF/DNF via equivalences.
4. **Natural Deduction (Fitch-Style Boxes — NO Pandora, NO Gentzen trees)**
   - Sequent form: `ω₁,…,ωₙ ⊢ ε`; `⊢ ε` means theorem; `⊣⊢` provable equivalence.
   - Fitch numbered lines: `n. formula  justification`. Premises labelled `premise`, first line of a box labelled `asm`.
   - **Box scoping rule**: nothing inside a closed box can ever be cited afterwards. The line immediately after a box must match the conclusion pattern of the rule closing the box. `∨E` uses two side-by-side boxes ending in the same formula.
   - **Primitive rules & exact Imperial citations**:
     - `∧I(m, n)` — from `φ` and `ψ` derive `φ ∧ ψ`
     - `∧E(m)` — from `φ ∧ ψ` derive `φ` or `ψ`
     - `→I(m-n)` — box assuming `φ` (line `m`) ending in `ψ` (line `n`) → derive `φ → ψ`
     - `→E(m, n)` — modus ponens: from `φ → ψ` and `φ` derive `ψ`
     - `∨I(m)` — from `φ` derive `φ ∨ ψ` or `ψ ∨ φ`
     - `∨E(k, m-n, p-q)` — from `φ ∨ ψ` (line `k`), box `m-n` (`φ` ... `χ`), box `p-q` (`ψ` ... `χ`) → derive `χ`
     - `¬I(m-n)` — box assuming `φ` ending in `⊥` → derive `¬φ`
     - `¬E(m, n)` (also called `⊥I`) — from `φ` and `¬φ` derive `⊥`
     - `¬¬E(m)` — from `¬¬φ` derive `φ`
     - `⊥E(m)` — from `⊥` derive any `φ`
     - `⊤I` — introduce `⊤` anywhere
     - `✓(n)` ("tick" / reiteration) — copy an available line from premise, earlier outer line, or still-open box (NEVER from a closed box!)
   - **Derived rules allowed on Exercise 3**:
     - `¬¬I(m)` — from `φ` derive `¬¬φ`
     - `MT(m, n)` — from `φ → ψ` and `¬ψ` derive `¬φ`
     - `PC(m-n)` — proof by contradiction: box assuming `¬φ` ending in `⊥` → derive `φ`
     - `↔I(m, n)` — from `φ → ψ` and `ψ → φ` derive `φ ↔ ψ`
     - `↔E(m, n)` — from `φ ↔ ψ` and `φ` derive `ψ` (or vice versa)
     - `LEM` ("Lemma") — quote `φ ∨ ¬φ` for any chosen `φ`
   - Note: Exercise 3 explicitly says NOT to use semantic equivalences to rewrite formulas inside ND proofs.
   - Proof strategy from slides: learn the rules, plan a direct argument first; if stuck, assume `¬goal` and aim for `⊥` (`PC`), or split by cases with `LEM`.

## Citation formats seen in the official material (verifier must accept all)
- Box ranges: `→I(2–5)`, `→I(2-5)`, and the slides' comma form `¬I(1, 3)` / `PC(1, 3)` / `→I(2, 5)` (for box rules the two numbers are first and last line of the box).
- `∨E(1, 2–3, 4–5)`; tick `✓(3)` (accept `tick(3)`, `R(3)`, `reit(3)`); lemma justified as `Lemma` or `LEM`.
- Primitive: `∧I ∧E →I →E ∨I ∨E ¬I ¬E (alias ⊥I) ¬¬E ⊥E ⊤I ✓`. Derived (allowed on Ex 3): `¬¬I MT PC ↔I ↔E Lemma (φ ∨ ¬φ)`.
- ASCII aliases for rule names are welcome (`andI`, `impE`, `notE`, `botE` …).

## BANNED CONTENT (Exercise 3 PMT parts — handed in for feedback by Mon 7 Dec 2026 19:00)
Never put on the site, as a drill, preset, example or solution:
- Q2a: the bogus "proof" of `p → q ⊢ q → p` (and the explanation of its error).
- Q3d: `p ↔ ¬q ⊢ ¬(p ↔ q)`.
- Q3f: `p → (q ∨ r), ¬q ⊢ p → r`.
- Q4b: `¬(φ → ψ) ⊢ φ` (also therefore do not solve Q5b `¬(p → q) ⊣⊢ p ∧ ¬q`).
Use different, original, closely-related sequents instead (e.g. `p → (q ∨ r), ¬r ⊢ p → q` is TOO close — rename/restructure more: e.g. `p → q ∨ r, ¬q, ¬r ⊢ ¬p`, `¬(p ∧ q) ⊢ p → ¬q`, `p ↔ q ⊢ ¬p ↔ ¬q`, `¬(p ∨ q) ⊢ ¬p`, `¬(p → q) ⊢ ¬q` is Q4c — also avoid copying Ex 3 practice parts verbatim).
Also don't copy the tutorial exam-style questions verbatim; write original ones in the same style.
