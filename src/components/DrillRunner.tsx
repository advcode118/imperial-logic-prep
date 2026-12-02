import React, { useEffect, useState } from 'react';
import { Drill, ExamDrill, JustifyDrill, SpotBugDrill } from '../content/types';
import { ProofLine, rulesUsed, verifyProof } from '../logic/fitch';
import {
  formatFormula,
  formatFullyBracketed,
  formulaEquals,
  getAtoms,
  hasExplicitBracketing,
  parseFormula,
  parseFormulaOrThrow,
} from '../logic/parser';
import {
  collectAtoms,
  countLeaves,
  equivalent,
  evaluate,
  formatValuation,
  isCNF,
  isDNF,
  isFullNormalForm,
  truthTable,
  usesOnlyNand,
  Valuation,
} from '../logic/semantics';
import { useAppState } from '../state/progress';
import { FitchProver } from './FitchProver';
import { FormulaInput } from './FormulaInput';
import { RulesCheatSheet } from './RulesCheatSheet';
import { computeBoxEdges, FitchBoxSegments, StaticFitchProof } from './StaticFitchProof';
import { TruthTableBuilder } from './TruthTableBuilder';

export interface DrillRunnerProps {
  drill: Drill;
  headingLevel?: 'h1' | 'h2' | 'h3';
  /** Set when rendered as one part of an exam question: progress is reported to the parent. */
  embedded?: { label: string; marks: number; onSolved: () => void; onAttempted: () => void };
}

interface Feedback {
  ok: boolean;
  message: string;
}

export const DrillRunner: React.FC<DrillRunnerProps> = (props) =>
  props.drill.kind === 'exam' ? (
    <ExamRunner drill={props.drill} headingLevel={props.headingLevel === 'h1' ? 'h1' : 'h2'} />
  ) : (
    <SingleDrillRunner {...props} />
  );

const SingleDrillRunner: React.FC<DrillRunnerProps> = ({ drill, headingLevel = 'h2', embedded }) => {
  const {
    progress,
    markAttempted: markAttemptedGlobal,
    markSolved: markSolvedGlobal,
    markPartSolved,
  } = useAppState();
  const isSolved = Boolean(progress.solved[drill.id]);
  const [ruleWarning, setRuleWarning] = useState<string | null>(null);
  const markSolved = (id: string, moduleId: string) => {
    if (embedded) {
      markPartSolved(id);
      embedded.onSolved();
    } else markSolvedGlobal(id, moduleId);
  };
  const markAttempted = (id: string, moduleId: string) => {
    if (embedded) embedded.onAttempted();
    else markAttemptedGlobal(id, moduleId);
  };

  const [hintsShown, setHintsShown] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // Per-drill interactive state
  const [mcChoice, setMcChoice] = useState<number | null>(null);
  const [formulaText, setFormulaText] = useState('');
  const [valChoice, setValChoice] = useState<Valuation>({});
  const [justifyInputs, setJustifyInputs] = useState<Record<number, string>>({});
  const [bugLineChoice, setBugLineChoice] = useState<number | null>(null);

  useEffect(() => {
    setHintsShown(0);
    setRevealed(false);
    setFeedback(null);
    setMcChoice(null);
    setFormulaText('');
    setBugLineChoice(null);

    if (drill.kind === 'countermodel') {
      const atoms = collectAtoms([
        ...drill.premises.map((p) => parseFormulaOrThrow(p)),
        parseFormulaOrThrow(drill.conclusion),
      ]);
      const init: Valuation = {};
      for (const a of atoms) init[a] = true;
      setValChoice(init);
    } else {
      setValChoice({});
    }

    if (drill.kind === 'justify') {
      const init: Record<number, string> = {};
      drill.lines.forEach((l, i) => {
        if (l.editable) init[i] = l.justification;
      });
      setJustifyInputs(init);
    } else {
      setJustifyInputs({});
    }
  }, [drill]);

  const succeed = (msg: string) => {
    setFeedback({ ok: true, message: msg });
    markSolved(drill.id, drill.moduleId);
  };

  const fail = (msg: string) => {
    setFeedback({ ok: false, message: msg });
    markAttempted(drill.id, drill.moduleId);
  };

  const checkMc = () => {
    if (drill.kind !== 'mc') return;
    if (mcChoice === null) {
      fail('Choose an option first.');
      return;
    }
    if (mcChoice === drill.correctIndex) {
      succeed('Correct! Well spotted.');
    } else {
      fail('Not that one — check the hint or compare each option carefully.');
    }
  };

  const checkTranslate = () => {
    if (drill.kind !== 'translate') return;
    const parsed = parseFormula(formulaText);
    if (!parsed.ok) {
      fail(`Syntax error: ${parsed.error}`);
      return;
    }
    const ref = parseFormulaOrThrow(drill.reference);
    if (drill.allowNand && !usesOnlyNand(parsed.formula)) {
      fail('Use only the Sheffer stroke ↑ and atoms — no ¬, ∧, ∨, →, ↔, ⊤ or ⊥.');
      return;
    }
    const eq = equivalent(parsed.formula, ref);
    if (eq.equivalent) {
      succeed(`Correct! ${formatFormula(parsed.formula)} is logically equivalent to the reference translation.`);
    } else {
      const cm = eq.countermodels[0]!;
      fail(
        `Not equivalent. Under ${formatValuation(cm)}, your formula evaluates to ${evaluate(parsed.formula, cm) ? 'T' : 'F'} while the target evaluates to ${evaluate(ref, cm) ? 'T' : 'F'}.`,
      );
    }
  };

  const checkBracket = () => {
    if (drill.kind !== 'bracket') return;
    const opts = { allBinaryRightAssoc: drill.allBinaryRightAssoc };
    const parsed = parseFormula(formulaText, opts);
    if (!parsed.ok) {
      fail(`Syntax error: ${parsed.error}`);
      return;
    }
    if (!hasExplicitBracketing(formulaText)) {
      fail('Add explicit parentheses around every nested binary subformula so the grouping is unambiguous.');
      return;
    }
    const ref = parseFormulaOrThrow(drill.reference, opts);
    if (formulaEquals(parsed.formula, ref)) {
      succeed(`Correct! Grouping matches ${formatFullyBracketed(ref)}.`);
    } else {
      fail('The bracketed grouping changes the parse tree. Check binding precedence (¬ > ∧ > ∨ > → > ↔) and associativity.');
    }
  };

  const checkCountermodel = () => {
    if (drill.kind !== 'countermodel') return;
    const premises = drill.premises.map((p) => parseFormulaOrThrow(p));
    const conc = parseFormulaOrThrow(drill.conclusion);
    const premValues = premises.map((p) => evaluate(p, valChoice));
    const concVal = evaluate(conc, valChoice);

    if (premValues.every(Boolean) && !concVal) {
      succeed(`Valid countermodel! Under ${formatValuation(valChoice)}, every premise is T and the conclusion is F.`);
    } else if (!premValues.every(Boolean)) {
      const badIdx = premValues.findIndex((v) => !v);
      fail(
        `Under ${formatValuation(valChoice)}, premise ${badIdx + 1} (${drill.premises[badIdx]}) is F — a countermodel must make ALL premises T.`,
      );
    } else {
      fail(
        `Under ${formatValuation(valChoice)}, all premises are T, but the conclusion (${drill.conclusion}) is also T — a countermodel must make the conclusion F.`,
      );
    }
  };

  const checkEquivalence = () => {
    if (drill.kind !== 'equivalence') return;
    const parsed = parseFormula(formulaText);
    if (!parsed.ok) {
      fail(`Syntax error: ${parsed.error}`);
      return;
    }
    const source = parseFormulaOrThrow(drill.sourceFormula);
    const eq = equivalent(parsed.formula, source);
    const formOk = drill.targetForm === 'cnf' ? isCNF(parsed.formula) : isDNF(parsed.formula);
    const formName = drill.targetForm.toUpperCase();
    if (eq.equivalent && formOk && drill.full && !isFullNormalForm(parsed.formula, drill.targetForm, getAtoms(source))) {
      fail(`Equivalent and in ${formName}, but not FULL: every ${drill.targetForm === 'cnf' ? 'clause' : 'term'} must mention every atom (${getAtoms(source).join(', ')}) exactly once, one per ${drill.targetForm === 'cnf' ? 'F' : 'T'} row.`);
      return;
    }

    if (eq.equivalent && formOk && drill.maxLiterals !== undefined && countLeaves(parsed.formula) > drill.maxLiterals) {
      fail(
        `Equivalent and in ${formName}, but not simplified: aim for at most ${drill.maxLiterals} literal${drill.maxLiterals === 1 ? '' : 's'}. Keep applying laws (Distributivity, Contradiction, Identity, Absorption).`,
      );
      return;
    }

    if (eq.equivalent && formOk) {
      succeed(`Correct! ${formatFormula(parsed.formula)} is in ${formName} and logically equivalent to ${drill.sourceFormula}.`);
    } else if (!eq.equivalent) {
      const cm = eq.countermodels[0]!;
      fail(
        `Not logically equivalent to ${drill.sourceFormula}. Under ${formatValuation(cm)}, your formula is ${evaluate(parsed.formula, cm) ? 'T' : 'F'} instead of ${evaluate(source, cm) ? 'T' : 'F'}.`,
      );
    } else {
      fail(
        `Logically equivalent, but NOT in ${formName}. ${
          drill.targetForm === 'cnf'
            ? 'CNF must be a conjunction (∧) of clauses (∨ of literals) with no →, ↔, or outer ¬.'
            : 'DNF must be a disjunction (∨) of conjunctions (∧ of literals) with no →, ↔, or outer ¬.'
        }`,
      );
    }
  };

  const checkJustify = (jDrill: JustifyDrill) => {
    const assembled: ProofLine[] = jDrill.lines.map((l, i) => ({
      depth: l.depth,
      formula: l.formula,
      justification: l.editable ? (justifyInputs[i] ?? '') : l.justification,
    }));
    const res = verifyProof(assembled, jDrill.sequent);
    if (res.complete) {
      succeed('Every justification verified — proof complete ✓.');
    } else {
      const firstBad = res.lines.find((l) => !l.ok);
      fail(firstBad ? `Line ${firstBad.lineNumber}: ${firstBad.message}` : res.summary);
    }
  };

  const checkSpotBug = (sDrill: SpotBugDrill) => {
    if (bugLineChoice === null) {
      fail('Select which line number contains the illegal step.');
      return;
    }
    if (mcChoice === null) {
      fail('Select the reason why that step is illegal.');
      return;
    }
    if (bugLineChoice === sDrill.bugLine && mcChoice === sDrill.correctIndex) {
      succeed(`Spot on! Line ${sDrill.bugLine} is the illegal move.`);
    } else if (bugLineChoice !== sDrill.bugLine) {
      fail(`Line ${bugLineChoice} is actually fine here — re-check which line breaks the rule or box scoping.`);
    } else {
      fail(`Right line (line ${sDrill.bugLine}), wrong reason — look closely at the boxes and rule schema.`);
    }
  };

  const kindLabel: Record<Drill['kind'], string> = {
    mc: 'Quick check',
    translate: 'Translation',
    bracket: 'Bracketing',
    truthtable: 'Truth table',
    countermodel: 'Countermodel',
    equivalence: 'Normal form',
    proof: 'Fitch proof',
    justify: 'Fill justifications',
    'spot-bug': 'Spot the bug',
    exam: 'Exam question',
  };

  return (
    <section className={`drill-card ${embedded ? 'is-part' : ''}`} aria-labelledby={`drill-title-${drill.id}`}>
      <header className="drill-header">
        <div className="drill-meta-row">
          <span className="pill-tag">{kindLabel[drill.kind]}</span>
          {isSolved ? (
            <span className="status-badge status-good">✓ Solved</span>
          ) : progress.attempted[drill.id] ? (
            <span className="status-badge status-warn">Attempted</span>
          ) : (
            <span className="status-badge status-neutral">Unsolved</span>
          )}
        </div>
        {embedded ? (
          <h3 id={`drill-title-${drill.id}`} className="drill-title drill-title-part">
            <span className="part-label mono">({embedded.label})</span> {drill.title}{' '}
            <span className="part-marks">[{embedded.marks} mark{embedded.marks === 1 ? '' : 's'}]</span>
          </h3>
        ) : headingLevel === 'h1' ? (
          <h1 id={`drill-title-${drill.id}`} className="drill-title">
            {drill.title}
          </h1>
        ) : (
          <h2 id={`drill-title-${drill.id}`} className="drill-title">
            {drill.title}
          </h2>
        )}
        <p className="drill-prompt">{drill.prompt}</p>
      </header>

      <div className="drill-body">
        {drill.kind === 'mc' && (
          <div className="drill-mc">
            <fieldset className="mc-fieldset">
              <legend className="sr-only">Choose the best answer</legend>
              {drill.options.map((opt, idx) => (
                <label
                  key={idx}
                  className={`mc-option ${mcChoice === idx ? 'is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name={`mc-${drill.id}`}
                    checked={mcChoice === idx}
                    onChange={() => {
                      setMcChoice(idx);
                      setFeedback(null);
                    }}
                  />
                  <span className="mc-letter mono">{String.fromCharCode(65 + idx)}.</span>
                  <span>{opt}</span>
                </label>
              ))}
            </fieldset>
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={checkMc}>
                Check answer
              </button>
            </div>
          </div>
        )}

        {drill.kind === 'translate' && (
          <div className="drill-translate">
            {drill.atomsLegend && drill.atomsLegend.length > 0 && (
              <dl className="atoms-legend">
                {drill.atomsLegend.map((item) => (
                  <div key={item.atom} className="atom-legend-item">
                    <dt className="mono">{item.atom}</dt>
                    <dd>{item.meaning}</dd>
                  </div>
                ))}
              </dl>
            )}
            <FormulaInput
              label="Your propositional formula"
              value={formulaText}
              onChange={(v) => {
                setFormulaText(v);
                setFeedback(null);
              }}
              includeNand={drill.allowNand}
              onSubmit={checkTranslate}
            />
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={checkTranslate}>
                Check translation
              </button>
            </div>
          </div>
        )}

        {drill.kind === 'bracket' && (
          <div className="drill-bracket">
            <div className="formula-callout mono" aria-label="Formula to bracket">
              {drill.sourceFormula}
            </div>
            <FormulaInput
              label="Fully bracketed formula"
              value={formulaText}
              onChange={(v) => {
                setFormulaText(v);
                setFeedback(null);
              }}
              parseOptions={{ allBinaryRightAssoc: drill.allBinaryRightAssoc }}
              onSubmit={checkBracket}
            />
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={checkBracket}>
                Check bracketing
              </button>
            </div>
          </div>
        )}

        {drill.kind === 'truthtable' && (
          <TruthTableBuilder
            key={drill.id}
            formulas={drill.formulas}
            defaultIncludeSubformulas={drill.includeSubformulas}
            requireSubformulas={drill.includeSubformulas}
            classifyTarget={drill.classifyTarget}
            onAttempted={() => markAttempted(drill.id, drill.moduleId)}
            onSolved={() => markSolved(drill.id, drill.moduleId)}
          />
        )}

        {drill.kind === 'countermodel' && (
          <div className="drill-countermodel">
            <div className="formula-callout mono">
              {drill.premises.join(', ')} ⊭ {drill.conclusion}
            </div>
            <div className="countermodel-grid" role="group" aria-label="Choose truth values for each atom">
              {Object.keys(valChoice)
                .sort()
                .map((atom) => {
                  const val = valChoice[atom]!;
                  return (
                    <div key={atom} className="cm-atom-card">
                      <span className="cm-atom-name mono">{atom}</span>
                      <div className="segmented">
                        <button
                          type="button"
                          className={`seg-btn ${val ? 'is-active' : ''}`}
                          aria-pressed={val}
                          onClick={() => {
                            setValChoice((prev) => ({ ...prev, [atom]: true }));
                            setFeedback(null);
                          }}
                        >
                          T
                        </button>
                        <button
                          type="button"
                          className={`seg-btn ${!val ? 'is-active' : ''}`}
                          aria-pressed={!val}
                          onClick={() => {
                            setValChoice((prev) => ({ ...prev, [atom]: false }));
                            setFeedback(null);
                          }}
                        >
                          F
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={checkCountermodel}>
                Check valuation
              </button>
            </div>
          </div>
        )}

        {drill.kind === 'equivalence' && (
          <div className="drill-equivalence">
            <div className="formula-callout mono">
              Target ({drill.targetForm.toUpperCase()}): {drill.sourceFormula}
            </div>
            <FormulaInput
              label={`Equivalent formula in ${drill.targetForm.toUpperCase()}`}
              value={formulaText}
              onChange={(v) => {
                setFormulaText(v);
                setFeedback(null);
              }}
              onSubmit={checkEquivalence}
            />
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={checkEquivalence}>
                Check {drill.targetForm.toUpperCase()}
              </button>
            </div>
          </div>
        )}

        {drill.kind === 'proof' && (
          <div className="drill-proof-layout">
            <FitchProver
              resetKey={drill.id}
              sequent={drill.sequent}
              initialLines={drill.initialLines}
              primitiveOnly={drill.primitiveOnly}
              onAttempted={() => markAttempted(drill.id, drill.moduleId)}
              onComplete={(lines) => {
                const used = rulesUsed(lines);
                const missing = (drill.requiredRules ?? []).filter((r) => !used.has(r));
                if (missing.length > 0) {
                  setRuleWarning(
                    `The proof is valid, but this drill asks you to use ${missing.join(', ')}. Rework it with that rule to get the credit.`,
                  );
                  return;
                }
                setRuleWarning(null);
                markSolved(drill.id, drill.moduleId);
              }}
            />
            {ruleWarning && (
              <p className="feedback-banner is-warn" role="status">
                <strong>!</strong> {ruleWarning}
              </p>
            )}
            <RulesCheatSheet collapsible defaultOpen={false} primitiveOnly={drill.primitiveOnly} />
          </div>
        )}

        {drill.kind === 'justify' && (
          <div className="drill-justify">
            <div className="formula-callout mono">
              {drill.sequent.premises.join(', ')} ⊢ {drill.sequent.conclusion}
            </div>
            <JustifyEditor
              drill={drill}
              inputs={justifyInputs}
              onChange={(idx, val) => {
                setJustifyInputs((prev) => ({ ...prev, [idx]: val }));
                setFeedback(null);
              }}
            />
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={() => checkJustify(drill)}>
                Check justifications
              </button>
            </div>
            <RulesCheatSheet collapsible defaultOpen={false} />
          </div>
        )}

        {drill.kind === 'spot-bug' && (
          <div className="drill-spot-bug">
            <StaticFitchProof
              sequent={`${drill.sequent.premises.join(', ')} ⊢ ${drill.sequent.conclusion}`}
              lines={drill.lines}
              highlightLine={revealed ? drill.bugLine : bugLineChoice ?? undefined}
              highlightTone={revealed ? 'bad' : 'accent'}
            />
            <fieldset className="spot-line-picker">
              <legend className="field-label">1. Which line number is illegal?</legend>
              <div className="line-chip-row">
                {drill.lines.map((_, idx) => {
                  const n = idx + 1;
                  return (
                    <button
                      key={n}
                      type="button"
                      className={`line-chip mono ${bugLineChoice === n ? 'is-selected' : ''}`}
                      aria-pressed={bugLineChoice === n}
                      onClick={() => {
                        setBugLineChoice(n);
                        setFeedback(null);
                      }}
                    >
                      Line {n}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <fieldset className="mc-fieldset">
              <legend className="field-label">2. Why is that line illegal?</legend>
              {drill.options.map((opt, idx) => (
                <label
                  key={idx}
                  className={`mc-option ${mcChoice === idx ? 'is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name={`spot-${drill.id}`}
                    checked={mcChoice === idx}
                    onChange={() => {
                      setMcChoice(idx);
                      setFeedback(null);
                    }}
                  />
                  <span className="mc-letter mono">{String.fromCharCode(65 + idx)}.</span>
                  <span>{opt}</span>
                </label>
              ))}
            </fieldset>
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={() => checkSpotBug(drill)}>
                Check diagnosis
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`feedback-banner ${feedback.ok ? 'is-good' : 'is-bad'}`}
            role="status"
          >
            <strong>{feedback.ok ? '✓' : '✗'}</strong> {feedback.message}
          </div>
        )}
      </div>

      <footer className="drill-footer">
        <div className="drill-helpers">
          {drill.hints.length > 0 && hintsShown < drill.hints.length && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setHintsShown((h) => Math.min(h + 1, drill.hints.length))}
            >
              Show hint ({hintsShown + 1}/{drill.hints.length})
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setRevealed((r) => !r)}
            aria-expanded={revealed}
          >
            {revealed ? 'Hide reference answer' : 'Reveal reference answer'}
          </button>
        </div>

        {hintsShown > 0 && (
          <div className="hints-box" aria-label="Hints">
            {drill.hints.slice(0, hintsShown).map((hint, i) => (
              <p key={i} className="hint-item">
                <strong>Hint {i + 1}:</strong> {hint}
              </p>
            ))}
          </div>
        )}

        {revealed && (
          <div className="solution-box">
            <h3 className="solution-heading">{embedded ? 'Model answer' : 'Reference answer'}</h3>
            {drill.kind === 'mc' && (
              <p>
                <strong>Option {String.fromCharCode(65 + drill.correctIndex)}:</strong>{' '}
                {drill.options[drill.correctIndex]}
              </p>
            )}
            {drill.kind === 'translate' && (
              <p>
                <code className="mono">{drill.reference}</code>
              </p>
            )}
            {drill.kind === 'bracket' && (
              <p>
                <code className="mono">
                  {formatFullyBracketed(
                    parseFormulaOrThrow(drill.reference, {
                      allBinaryRightAssoc: drill.allBinaryRightAssoc,
                    }),
                  )}
                </code>
              </p>
            )}
            {drill.kind === 'truthtable' && (
              <ReferenceTruthTable
                formulas={drill.formulas}
                includeSubformulas={Boolean(drill.includeSubformulas)}
                classifyTarget={drill.classifyTarget}
              />
            )}
            {drill.kind === 'countermodel' && (
              <p>
                Countermodel valuation: <code className="mono">{formatValuation(drill.referenceValuation)}</code>
              </p>
            )}
            {drill.kind === 'equivalence' && (
              <div>
                <p>
                  Result: <code className="mono">{drill.reference}</code>
                </p>
                <ol className="steps-list mono">
                  {drill.stepsExplanation.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
            )}
            {(drill.kind === 'proof' || drill.kind === 'justify') && (
              <StaticFitchProof
                sequent={`${drill.sequent.premises.join(', ')} ⊢ ${drill.sequent.conclusion}`}
                lines={drill.referenceProof}
              />
            )}
            {drill.kind === 'spot-bug' && (
              <p>
                <strong>Illegal line:</strong> Line {drill.bugLine} — {drill.options[drill.correctIndex]}
              </p>
            )}
            <p className="solution-explanation">{drill.explanation}</p>
          </div>
        )}
      </footer>
    </section>
  );
};

const JustifyEditor: React.FC<{
  drill: JustifyDrill;
  inputs: Record<number, string>;
  onChange: (idx: number, val: string) => void;
}> = ({ drill, inputs, onChange }) => {
  const edges = computeBoxEdges(
    drill.lines.map((l, i) => ({
      depth: l.depth,
      formula: l.formula,
      justification: l.editable ? (inputs[i] || '…') : l.justification,
    })),
  );

  return (
    <div className="fitch-static fitch-justify-list" role="list" aria-label="Proof with missing justifications">
      {drill.lines.map((line, idx) => {
        const lineNo = idx + 1;
        const edge = edges[idx]!;
        return (
          <div key={lineNo} role="listitem" className="fitch-row">
            <span className="fitch-gutter mono">{lineNo}.</span>
            <div className="fitch-body" style={{ '--depth': line.depth } as React.CSSProperties}>
              <FitchBoxSegments depth={line.depth} edge={edge} />
              <span className="fitch-formula mono">{line.formula}</span>
            </div>
            {line.editable ? (
              <span className="fitch-just-col">
                <input
                  type="text"
                  className="fitch-input fitch-just-input mono"
                  aria-label={`Justification for line ${lineNo} (${line.formula})`}
                  placeholder="Rule & citation…"
                  value={inputs[idx] ?? ''}
                  onChange={(e) => onChange(idx, e.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                />
              </span>
            ) : (
              <span className="fitch-just mono">{line.justification}</span>
            )}
          </div>
        );
      })}
    </div>
  );
};

const ExamRunner: React.FC<{ drill: ExamDrill; headingLevel: 'h1' | 'h2' }> = ({ drill, headingLevel }) => {
  const { progress, markAttempted, markSolved } = useAppState();
  const earned = drill.parts.reduce((sum, p) => sum + (progress.solved[p.drill.id] ? p.marks : 0), 0);
  const isSolved = Boolean(progress.solved[drill.id]);
  const Heading = headingLevel;

  return (
    <section className="drill-card exam-card" aria-labelledby={`drill-title-${drill.id}`}>
      <header className="drill-header">
        <div className="drill-meta-row">
          <span className="pill-tag">Exam question · {drill.totalMarks} marks</span>
          {isSolved ? (
            <span className="status-badge status-good">✓ Solved</span>
          ) : progress.attempted[drill.id] ? (
            <span className="status-badge status-warn">Attempted</span>
          ) : (
            <span className="status-badge status-neutral">Unsolved</span>
          )}
          <span className="status-badge status-neutral" role="status">
            Score: {earned}/{drill.totalMarks}
          </span>
        </div>
        <Heading id={`drill-title-${drill.id}`} className="drill-title">
          {drill.title}
        </Heading>
        <p className="drill-prompt">{drill.prompt}</p>
      </header>
      <ol className="exam-parts">
        {drill.parts.map((part) => (
          <li key={part.drill.id} className="exam-part">
            <SingleDrillRunner
              drill={part.drill}
              embedded={{
                label: part.label,
                marks: part.marks,
                onAttempted: () => markAttempted(drill.id, drill.moduleId),
                onSolved: () => {
                  const others = drill.parts.filter((p) => p.drill.id !== part.drill.id);
                  if (others.every((p) => progress.solved[p.drill.id])) markSolved(drill.id, drill.moduleId);
                },
              }}
            />
          </li>
        ))}
      </ol>
      <p className="solution-explanation">{drill.explanation}</p>
    </section>
  );
};

const ReferenceTruthTable: React.FC<{
  formulas: string[];
  includeSubformulas: boolean;
  classifyTarget?: string;
}> = ({ formulas, includeSubformulas, classifyTarget }) => {
  const table = truthTable(
    formulas.map((f) => parseFormulaOrThrow(f)),
    includeSubformulas,
  );
  return (
    <div className="table-scroll">
      <table className="tt-table mono">
        <caption className="sr-only">Completed reference truth table</caption>
        <thead>
          <tr>
            {table.columns.map((c) => (
              <th key={c.label} scope="col">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r}>
              {row.values.map((v, i) => (
                <td key={i}>{v ? 'T' : 'F'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {classifyTarget && (
        <p>
          Classification: <strong>{classifyTarget}</strong>
        </p>
      )}
    </div>
  );
};
