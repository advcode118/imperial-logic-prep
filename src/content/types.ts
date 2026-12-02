import { ProofLine, ProofSequent } from '../logic/fitch';
import { Classification, Valuation } from '../logic/semantics';

export interface LessonTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export type LessonBlock =
  | { type: 'p'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'callout'; tone: 'tip' | 'warn' | 'note'; title: string; text: string }
  | { type: 'table'; table: LessonTable }
  | { type: 'fitch'; caption?: string; sequent?: string; lines: ProofLine[] }
  | { type: 'code'; caption?: string; content: string };

export interface LessonSection {
  heading: string;
  blocks: LessonBlock[];
}

export interface ModuleDef {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  tagline: string;
  estimatedMinutes: number;
  objectives: string[];
  sections: LessonSection[];
}

export interface BaseDrill {
  id: string;
  moduleId: string;
  title: string;
  prompt: string;
  hints: string[];
  explanation: string;
}

export interface McDrill extends BaseDrill {
  kind: 'mc';
  options: string[];
  correctIndex: number;
}

export interface TranslateDrill extends BaseDrill {
  kind: 'translate';
  atomsLegend?: Array<{ atom: string; meaning: string }>;
  reference: string;
  allowNand?: boolean;
  /** For ↑-only drills: the formula the answer must be equivalent to (machine-checked). */
  equivalentTo?: string;
}

export interface BracketDrill extends BaseDrill {
  kind: 'bracket';
  sourceFormula: string;
  reference: string;
  allBinaryRightAssoc?: boolean;
}

export interface TruthTableDrill extends BaseDrill {
  kind: 'truthtable';
  formulas: string[];
  includeSubformulas?: boolean;
  classifyTarget?: Classification;
}

export interface CountermodelDrill extends BaseDrill {
  kind: 'countermodel';
  premises: string[];
  conclusion: string;
  referenceValuation: Valuation;
}

export interface EquivalenceDrill extends BaseDrill {
  kind: 'equivalence';
  sourceFormula: string;
  targetForm: 'cnf' | 'dnf';
  /** Require the full (canonical) normal form: every clause/term mentions every atom. */
  full?: boolean;
  reference: string;
  /** Equivalence chain, one law per step: "≡ formula  [Law]". Each step is machine-checked. */
  stepsExplanation: string[];
  /** Simplification drills: at most this many atom/constant occurrences. */
  maxLiterals?: number;
}

export interface ProofDrill extends BaseDrill {
  kind: 'proof';
  sequent: ProofSequent;
  initialLines?: ProofLine[];
  referenceProof: ProofLine[];
  primitiveOnly?: boolean;
  /** Canonical rule names (as in the verifier, e.g. 'PC', 'MT', 'LEM') the proof must use. */
  requiredRules?: string[];
}

export interface JustifyLine {
  depth: number;
  formula: string;
  justification: string;
  editable?: boolean;
}

export interface JustifyDrill extends BaseDrill {
  kind: 'justify';
  sequent: ProofSequent;
  lines: JustifyLine[];
  referenceProof: ProofLine[];
}

export interface SpotBugDrill extends BaseDrill {
  kind: 'spot-bug';
  sequent: ProofSequent;
  lines: ProofLine[];
  bugLine: number; // 1-based
  /** Substring the verifier's error message at bugLine must contain. */
  verifierMessageIncludes: string;
  options: string[];
  correctIndex: number;
}

export type ExamPartDrill =
  | McDrill
  | TranslateDrill
  | TruthTableDrill
  | CountermodelDrill
  | EquivalenceDrill
  | ProofDrill;

export interface ExamPart {
  label: string;
  marks: number;
  drill: ExamPartDrill;
}

export interface ExamDrill extends BaseDrill {
  kind: 'exam';
  totalMarks: number;
  parts: ExamPart[];
}

export type Drill =
  | McDrill
  | TranslateDrill
  | BracketDrill
  | TruthTableDrill
  | CountermodelDrill
  | EquivalenceDrill
  | ProofDrill
  | JustifyDrill
  | SpotBugDrill
  | ExamDrill;

export interface ProverPreset {
  id: string;
  title: string;
  difficulty: 'Warm-up' | 'Standard' | 'Exam-level';
  sequent: ProofSequent;
  note: string;
  referenceProof: ProofLine[];
}
