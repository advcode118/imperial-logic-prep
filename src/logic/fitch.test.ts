import { describe, expect, it } from 'vitest';
import { parseJustification, parseTextProof, ProofLine, verifyProof } from './fitch';

describe('fitch natural deduction verifier', () => {
  it('parses Imperial citation formats and ASCII aliases', () => {
    expect(parseJustification('→I(2–5)').ok).toBe(true);
    expect(parseJustification('→I(2-5)').ok).toBe(true);
    expect(parseJustification('→I(2, 5)').ok).toBe(true);
    expect(parseJustification('->I(2-5)').ok).toBe(true);
    expect(parseJustification('impI(2, 5)').ok).toBe(true);
    expect(parseJustification('∨E(1, 2–3, 4–5)').ok).toBe(true);
    expect(parseJustification('orE(1, 2-3, 4-5)').ok).toBe(true);
    expect(parseJustification('✓(3)').ok).toBe(true);
    expect(parseJustification('tick(3)').ok).toBe(true);
    expect(parseJustification('R(3)').ok).toBe(true);
    expect(parseJustification('reit(3)').ok).toBe(true);
    expect(parseJustification('Lemma').ok).toBe(true);
    expect(parseJustification('LEM').ok).toBe(true);
    expect(parseJustification('⊥I(1, 2)').ok).toBe(true);
    expect(parseJustification('notE(1, 2)').ok).toBe(true);
    expect(parseJustification('botE(4)').ok).toBe(true);
  });

  it('verifies a complete proof using ∧E, ∧I, →I, →E, ✓', () => {
    const lines: ProofLine[] = [
      { depth: 0, formula: 'p ∧ q → r', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 2, formula: 'q', justification: 'asm' },
      { depth: 2, formula: 'p ∧ q', justification: '∧I(2, 3)' },
      { depth: 2, formula: 'r', justification: '→E(1, 4)' },
      { depth: 1, formula: 'q → r', justification: '→I(3-5)' },
      { depth: 0, formula: 'p → (q → r)', justification: '→I(2, 6)' },
    ];
    const res = verifyProof(lines, { premises: ['(p ∧ q) → r'], conclusion: 'p → (q → r)' });
    expect(res.allLinesOk).toBe(true);
    expect(res.complete).toBe(true);
  });

  it('verifies a proof with ∨E (two adjacent sibling boxes) and ¬I', () => {
    const lines: ProofLine[] = [
      { depth: 0, formula: '¬p ∨ ¬q', justification: 'premise' },
      { depth: 1, formula: 'p ∧ q', justification: 'asm' },
      { depth: 2, formula: '¬p', justification: 'asm' },
      { depth: 2, formula: 'p', justification: '∧E(2)' },
      { depth: 2, formula: '⊥', justification: '¬E(4, 3)' },
      { depth: 2, formula: '¬q', justification: 'asm' },
      { depth: 2, formula: 'q', justification: '∧E(2)' },
      { depth: 2, formula: '⊥', justification: '⊥I(7, 6)' },
      { depth: 1, formula: '⊥', justification: '∨E(1, 3–5, 6–8)' },
      { depth: 0, formula: '¬(p ∧ q)', justification: '¬I(2-9)' },
    ];
    const res = verifyProof(lines, { premises: ['¬p ∨ ¬q'], conclusion: '¬(p ∧ q)' });
    expect(res.allLinesOk).toBe(true);
    expect(res.complete).toBe(true);
  });

  it('verifies derived rules: MT, PC, ¬¬I, ↔I, ↔E, Lemma/LEM, ⊤I, ⊥E', () => {
    // Prove p → q ⊢ ¬p ∨ q using Lemma and ∨E
    const lemProof: ProofLine[] = [
      { depth: 0, formula: 'p → q', justification: 'premise' },
      { depth: 0, formula: 'p ∨ ¬p', justification: 'Lemma' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'q', justification: '→E(1, 3)' },
      { depth: 1, formula: '¬p ∨ q', justification: '∨I(4)' },
      { depth: 1, formula: '¬p', justification: 'asm' },
      { depth: 1, formula: '¬p ∨ q', justification: '∨I(6)' },
      { depth: 0, formula: '¬p ∨ q', justification: '∨E(2, 3–5, 6–7)' },
    ];
    expect(verifyProof(lemProof, { premises: ['p → q'], conclusion: '¬p ∨ q' }).complete).toBe(true);

    // Prove ¬¬p ⊢ p and p ⊢ ¬¬p, plus MT, PC, ↔I, ↔E
    const bicProof: ProofLine[] = [
      { depth: 0, formula: 'p ↔ q', justification: 'premise' },
      { depth: 1, formula: '¬p', justification: 'asm' },
      { depth: 2, formula: 'q', justification: 'asm' },
      { depth: 2, formula: 'p', justification: '↔E(1, 3)' },
      { depth: 2, formula: '⊥', justification: '¬E(4, 2)' },
      { depth: 1, formula: '¬q', justification: '¬I(3–5)' },
      { depth: 0, formula: '¬p → ¬q', justification: '→I(2–6)' },
      { depth: 1, formula: '¬q', justification: 'asm' },
      { depth: 2, formula: 'p', justification: 'asm' },
      { depth: 2, formula: 'q', justification: '↔E(1, 9)' },
      { depth: 2, formula: '⊥', justification: '¬E(10, 8)' },
      { depth: 1, formula: '¬p', justification: '¬I(9–11)' },
      { depth: 0, formula: '¬q → ¬p', justification: '→I(8–12)' },
      { depth: 0, formula: '¬p ↔ ¬q', justification: '↔I(7, 13)' },
    ];
    expect(verifyProof(bicProof, { premises: ['p ↔ q'], conclusion: '¬p ↔ ¬q' }).complete).toBe(true);

    // Prove ⊢ p ∨ ¬p using PC
    const pcProof: ProofLine[] = [
      { depth: 1, formula: '¬(p ∨ ¬p)', justification: 'asm' },
      { depth: 2, formula: 'p', justification: 'asm' },
      { depth: 2, formula: 'p ∨ ¬p', justification: '∨I(2)' },
      { depth: 2, formula: '⊥', justification: '¬E(3, 1)' },
      { depth: 1, formula: '¬p', justification: '¬I(2–4)' },
      { depth: 1, formula: 'p ∨ ¬p', justification: '∨I(5)' },
      { depth: 1, formula: '⊥', justification: '¬E(6, 1)' },
      { depth: 0, formula: 'p ∨ ¬p', justification: 'PC(1–7)' },
    ];
    expect(verifyProof(pcProof, { premises: [], conclusion: 'p ∨ ¬p' }).complete).toBe(true);

    // MT + ¬¬I + ⊤I + ⊥E
    const mtProof: ProofLine[] = [
      { depth: 0, formula: 'p → q', justification: 'premise' },
      { depth: 0, formula: '¬q', justification: 'premise' },
      { depth: 0, formula: '¬p', justification: 'MT(1, 2)' },
      { depth: 0, formula: '¬¬¬p', justification: '¬¬I(3)' },
      { depth: 0, formula: '⊤', justification: '⊤I' },
      { depth: 0, formula: '¬p', justification: '¬¬E(4)' },
    ];
    expect(verifyProof(mtProof, { premises: ['p → q', '¬q'], conclusion: '¬p' }).complete).toBe(true);
  });

  it('rejects citing a line inside a closed box with a specific message', () => {
    const lines: ProofLine[] = [
      { depth: 0, formula: 'p ∨ q', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p', justification: '✓(2)' },
      { depth: 1, formula: 'q', justification: 'asm' },
      { depth: 1, formula: 'p', justification: '✓(3)' }, // ILLEGAL: line 3 is in closed box 2–3!
    ];
    const res = verifyProof(lines);
    expect(res.lines[4]?.ok).toBe(false);
    expect(res.lines[4]?.message).toContain('inside the box 2–3');
    expect(res.lines[4]?.message).toContain('closed at line 3');
  });

  it('rejects citing a line from a closed inner box after leaving it', () => {
    const lines: ProofLine[] = [
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p', justification: '✓(1)' },
      { depth: 0, formula: 'p → p', justification: '→I(1–2)' },
      { depth: 0, formula: 'p', justification: '✓(2)' }, // ILLEGAL!
    ];
    const res = verifyProof(lines);
    expect(res.lines[2]?.ok).toBe(true);
    expect(res.lines[3]?.ok).toBe(false);
    expect(res.lines[3]?.message).toContain('inside the box 1–2');
    expect(res.lines[3]?.message).toContain('nothing inside a closed box can be cited afterwards');
  });

  it('rejects citing an unclosed box or wrong box range on →I', () => {
    const lines: ProofLine[] = [
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p', justification: '✓(1)' },
      { depth: 0, formula: 'p → p', justification: '→I(1–1)' },
    ];
    const res = verifyProof(lines);
    expect(res.lines[2]?.ok).toBe(false);
    expect(res.lines[2]?.message).toContain('needs line 1 to be the box\'s asm and line 1 its last line');
  });

  it('rejects →I when box did not close immediately before the line', () => {
    const lines: ProofLine[] = [
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p', justification: '✓(1)' },
      { depth: 0, formula: '⊤', justification: '⊤I' },
      { depth: 0, formula: 'p → p', justification: '→I(1–2)' },
    ];
    const res = verifyProof(lines);
    expect(res.lines[3]?.ok).toBe(false);
    expect(res.lines[3]?.message).toContain('immediately after the box closes');
  });

  it('rejects ∨E with wrong first box assumption or mismatched endings', () => {
    const wrongAsm: ProofLine[] = [
      { depth: 0, formula: 'p ∨ q', justification: 'premise' },
      { depth: 1, formula: 'r', justification: 'asm' },
      { depth: 1, formula: 'r', justification: '✓(2)' },
      { depth: 1, formula: 'q', justification: 'asm' },
      { depth: 1, formula: 'r', justification: '✓(4)' },
      { depth: 0, formula: 'r', justification: '∨E(1, 2–3, 4–5)' },
    ];
    const r1 = verifyProof(wrongAsm);
    expect(r1.lines[5]?.ok).toBe(false);
    expect(r1.lines[5]?.message).toContain('first box must assume p (left disjunct of line 1)');

    const onlyOneBox: ProofLine[] = [
      { depth: 0, formula: 'p ∨ q', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p', justification: '✓(2)' },
      { depth: 0, formula: 'p', justification: '∨E(1, 2–3)' },
    ];
    const r2 = verifyProof(onlyOneBox);
    expect(r2.lines[3]?.ok).toBe(false);
    expect(r2.lines[3]?.message).toContain('two box ranges');
  });

  it('rejects forward citation, unclosed boxes, and wrong goal', () => {
    const forward: ProofLine[] = [
      { depth: 0, formula: 'p', justification: '✓(2)' },
      { depth: 0, formula: 'p', justification: 'premise' },
    ];
    expect(verifyProof(forward).lines[0]?.ok).toBe(false);
    expect(verifyProof(forward).lines[0]?.message).toContain('only cite earlier lines');

    const unclosed: ProofLine[] = [
      { depth: 1, formula: 'p', justification: 'asm' },
    ];
    const resOpen = verifyProof(unclosed, { premises: [], conclusion: 'p' });
    expect(resOpen.complete).toBe(false);
    expect(resOpen.summary).toContain('still open');
  });

  it('enforces primitiveOnly option when requested', () => {
    const lines: ProofLine[] = [
      { depth: 0, formula: 'p → q', justification: 'premise' },
      { depth: 0, formula: '¬q', justification: 'premise' },
      { depth: 0, formula: '¬p', justification: 'MT(1, 2)' },
    ];
    const res = verifyProof(lines, { premises: ['p → q', '¬q'], conclusion: '¬p' }, { primitiveOnly: true });
    expect(res.lines[2]?.ok).toBe(false);
    expect(res.lines[2]?.message).toContain('derived rule');
  });

  it('parses pasted plain-text proofs with bars or indentation', () => {
    const pasted = `
1. p ∧ q    premise
2. | p      asm
3. | q      ∧E(1)
4. p → q    →I(2-3)
    `;
    const parsed = parseTextProof(pasted);
    expect(parsed).toEqual([
      { depth: 0, formula: 'p ∧ q', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'q', justification: '∧E(1)' },
      { depth: 0, formula: 'p → q', justification: '→I(2-3)' },
    ]);
    expect(verifyProof(parsed, { premises: ['p ∧ q'], conclusion: 'p → q' }).complete).toBe(true);
  });

  it('accepts the slide comma-range forms ¬I(1, 3) and →I(2, 5) as well as en-dash/hyphen ranges', () => {
    const negComma: ProofLine[] = [
      { depth: 1, formula: 'p ∧ ¬p', justification: 'asm' },
      { depth: 1, formula: 'p', justification: '∧E(1)' },
      { depth: 1, formula: '¬p', justification: '∧E(1)' },
      { depth: 1, formula: '⊥', justification: '¬E(2, 3)' },
      { depth: 0, formula: '¬(p ∧ ¬p)', justification: '¬I(1, 4)' },
    ];
    expect(verifyProof(negComma, { premises: [], conclusion: '¬(p ∧ ¬p)' }).complete).toBe(true);
    const body = (j: string): ProofLine[] => [
      { depth: 0, formula: 'p → q', justification: 'premise' },
      { depth: 1, formula: 'q → r', justification: 'asm' },
      { depth: 2, formula: 'p', justification: 'asm' },
      { depth: 2, formula: 'q', justification: '→E(1, 3)' },
      { depth: 2, formula: 'r', justification: '→E(2, 4)' },
      { depth: 1, formula: 'p → r', justification: '→I(3–5)' },
      { depth: 0, formula: '(q → r) → (p → r)', justification: j },
    ];
    const seq = { premises: ['p → q'], conclusion: '(q → r) → (p → r)' };
    for (const j of ['→I(2–6)', '→I(2-6)', '→I(2, 6)', '->I(2-6)', 'impI(2, 6)']) {
      expect(verifyProof(body(j), seq).complete, j).toBe(true);
    }
  });

  it('accepts ASCII formula aliases (~ ! & | -> <-> bot top F T) in proof lines', () => {
    const lines: ProofLine[] = [
      { depth: 0, formula: 'p & q', justification: 'premise' },
      { depth: 0, formula: 'q', justification: 'andE(1)' },
      { depth: 0, formula: 'q | ~r', justification: 'orI(2)' },
      { depth: 0, formula: 'top', justification: 'topI' },
      { depth: 1, formula: '!q', justification: 'asm' },
      { depth: 1, formula: 'bot', justification: 'notE(2, 5)' },
      { depth: 0, formula: '!q -> F', justification: '->I(5-6)' },
      { depth: 0, formula: '(p <-> p) | T', justification: 'orI(4)' },
    ];
    const res = verifyProof(lines, { premises: ['p ∧ q'], conclusion: '(p ↔ p) ∨ ⊤' });
    expect(res.allLinesOk, res.summary).toBe(true);
    expect(res.complete).toBe(true);
  });

  it('∨E: rejects citing the first case box from inside the second (sibling boxes)', () => {
    const lines: ProofLine[] = [
      { depth: 0, formula: 'p ∨ q', justification: 'premise' },
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p ∨ q', justification: '∨I(2)' },
      { depth: 1, formula: 'q', justification: 'asm' },
      { depth: 1, formula: 'p', justification: '✓(2)' },
    ];
    const res = verifyProof(lines);
    expect(res.lines[4]?.ok).toBe(false);
    expect(res.lines[4]?.message).toMatch(/Line 2 is inside the box 2–3, which closed at line 3/);
  });

  it('reports “complete” only at depth 0 with every box closed', () => {
    const open: ProofLine[] = [
      { depth: 1, formula: 'p', justification: 'asm' },
      { depth: 1, formula: 'p', justification: '✓(1)' },
    ];
    const r1 = verifyProof(open, { premises: [], conclusion: 'p' });
    expect(r1.allLinesOk).toBe(true);
    expect(r1.complete).toBe(false);
    expect(r1.summary).toMatch(/still open/);
    const done = [...open, { depth: 0, formula: 'p → p', justification: '→I(1–2)' }];
    expect(verifyProof(done, { premises: [], conclusion: 'p → p' }).complete).toBe(true);
    expect(verifyProof(done, { premises: [], conclusion: 'p → q' }).complete).toBe(false);
  });

  it('gives human-readable messages for common rule misuse', () => {
    const msg = (lines: ProofLine[]) => verifyProof(lines).lines[lines.length - 1]!.message;
    expect(
      msg([
        { depth: 0, formula: 'p → q', justification: 'premise' },
        { depth: 0, formula: 'q', justification: 'premise' },
        { depth: 0, formula: 'p', justification: '→E(1, 2)' },
      ]),
    ).toMatch(/needs an implication φ → ψ and its antecedent φ/);
    expect(
      msg([
        { depth: 0, formula: 'p', justification: 'premise' },
        { depth: 0, formula: 'p', justification: '✓(2)' },
      ]),
    ).toMatch(/line 2|later|itself|forward/i);
    expect(msg([{ depth: 0, formula: 'p', justification: 'magic(1)' }])).toMatch(/rule|justification/i);
  });
});
