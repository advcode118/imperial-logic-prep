import { ProofLine } from '../../logic/fitch';

/** Compact proof-line constructor: depth, formula, justification. */
export const l = (depth: number, formula: string, justification: string): ProofLine => ({
  depth,
  formula,
  justification,
});
