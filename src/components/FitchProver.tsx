import React, { useEffect, useMemo, useRef, useState } from 'react';
import { parseTextProof, ProofLine, ProofSequent, verifyProof } from '../logic/fitch';
import { computeBoxEdges } from './StaticFitchProof';

const PROVER_SYMBOLS = ['¬', '∧', '∨', '→', '↔', '⊥', '⊤', '✓'];

export interface FitchProverProps {
  sequent?: ProofSequent;
  initialLines?: ProofLine[];
  primitiveOnly?: boolean;
  onComplete?: (lines: ProofLine[]) => void;
  onAttempted?: () => void;
  /** Controlled reset key when switching drills or presets */
  resetKey?: string;
}

function makeInitialLines(sequent?: ProofSequent, initialLines?: ProofLine[]): ProofLine[] {
  if (initialLines && initialLines.length > 0) {
    return initialLines.map((l) => ({ ...l }));
  }
  if (sequent && sequent.premises.length > 0) {
    return [
      ...sequent.premises.map((p) => ({ depth: 0, formula: p, justification: 'premise' })),
      { depth: 0, formula: '', justification: '' },
    ];
  }
  return [{ depth: 0, formula: '', justification: '' }];
}

export const FitchProver: React.FC<FitchProverProps> = ({
  sequent,
  initialLines,
  primitiveOnly = false,
  onComplete,
  onAttempted,
  resetKey,
}) => {
  const [lines, setLines] = useState<ProofLine[]>(() => makeInitialLines(sequent, initialLines));
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [activeField, setActiveField] = useState<{ index: number; field: 'formula' | 'justification' }>({
    index: 0,
    field: 'formula',
  });

  const formulaRefs = useRef<Array<HTMLInputElement | null>>([]);
  const justRefs = useRef<Array<HTMLInputElement | null>>([]);
  const completedNotifiedRef = useRef(false);

  useEffect(() => {
    setLines(makeInitialLines(sequent, initialLines));
    completedNotifiedRef.current = false;
  }, [resetKey]);

  const verification = useMemo(
    () => verifyProof(lines, sequent, { primitiveOnly }),
    [lines, sequent, primitiveOnly],
  );

  const edges = useMemo(() => computeBoxEdges(lines), [lines]);

  useEffect(() => {
    if (verification.complete && !completedNotifiedRef.current) {
      completedNotifiedRef.current = true;
      onComplete?.(lines);
    }
  }, [verification.complete, lines, onComplete]);

  const focusLine = (index: number, field: 'formula' | 'justification' = 'formula') => {
    requestAnimationFrame(() => {
      const ref = field === 'formula' ? formulaRefs.current[index] : justRefs.current[index];
      ref?.focus();
    });
  };

  const updateLine = (index: number, patch: Partial<ProofLine>) => {
    onAttempted?.();
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  };

  const insertLineAfter = (index: number, overrides?: Partial<ProofLine>) => {
    onAttempted?.();
    const baseDepth = lines[index]?.depth ?? 0;
    const newLine: ProofLine = {
      depth: overrides?.depth ?? baseDepth,
      formula: overrides?.formula ?? '',
      justification: overrides?.justification ?? '',
    };
    setLines((prev) => {
      const copy = [...prev];
      copy.splice(index + 1, 0, newLine);
      return copy;
    });
    focusLine(index + 1, 'formula');
  };

  const openBoxAt = (index: number) => {
    onAttempted?.();
    setLines((prev) => {
      const cur = prev[index];
      if (!cur) return prev;
      const prevLine = prev[index - 1];
      const maxDepth = prevLine ? prevLine.depth + 1 : 1;
      const nextDepth = Math.min(cur.depth + 1, maxDepth);
      return prev.map((l, i) =>
        i === index
          ? {
              ...l,
              depth: nextDepth,
              justification: l.justification.trim() === '' || l.justification === 'premise' ? 'asm' : l.justification,
            }
          : l,
      );
    });
  };

  const closeBoxAt = (index: number) => {
    onAttempted?.();
    setLines((prev) =>
      prev.map((l, i) => {
        if (i !== index) return l;
        const nextDepth = Math.max(0, l.depth - 1);
        const nextJust = nextDepth === 0 && l.justification.trim() === 'asm' ? '' : l.justification;
        return { ...l, depth: nextDepth, justification: nextJust };
      }),
    );
  };

  const openNewBoxAfter = (index: number) => {
    const curDepth = lines[index]?.depth ?? 0;
    insertLineAfter(index, { depth: curDepth + 1, formula: '', justification: 'asm' });
  };

  const deleteLine = (index: number) => {
    if (lines.length <= 1) {
      setLines([{ depth: 0, formula: '', justification: '' }]);
      return;
    }
    onAttempted?.();
    setLines((prev) => prev.filter((_, i) => i !== index));
    focusLine(Math.max(0, index - 1), 'formula');
  };

  const moveLine = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= lines.length) return;
    onAttempted?.();
    setLines((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item!);
      return copy;
    });
    focusLine(target, activeField.field);
  };

  const insertSymbol = (sym: string) => {
    const { index, field } = activeField;
    const clamped = Math.min(index, lines.length - 1);
    const el = field === 'formula' ? formulaRefs.current[clamped] : justRefs.current[clamped];
    const currentVal = lines[clamped]?.[field] ?? '';
    const start = el?.selectionStart ?? currentVal.length;
    const end = el?.selectionEnd ?? currentVal.length;
    const nextVal = currentVal.slice(0, start) + sym + currentVal.slice(end);
    updateLine(clamped, { [field]: nextVal });
    requestAnimationFrame(() => {
      if (el) {
        el.focus();
        const cursor = start + sym.length;
        el.setSelectionRange(cursor, cursor);
      }
    });
  };

  const handleApplyPaste = () => {
    const parsed = parseTextProof(pasteText);
    if (parsed.length > 0) {
      onAttempted?.();
      setLines(parsed);
      setShowPaste(false);
      setPasteText('');
    }
  };

  const handleReset = () => {
    setLines(makeInitialLines(sequent, initialLines));
    completedNotifiedRef.current = false;
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number,
    field: 'formula' | 'justification',
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      insertLineAfter(index);
    } else if (e.key === 'Tab' && field === 'formula') {
      if (e.shiftKey && lines[index]!.depth > 0) {
        e.preventDefault();
        closeBoxAt(index);
      } else if (!e.shiftKey && lines[index]!.formula.trim() === '') {
        e.preventDefault();
        openBoxAt(index);
      }
    }
  };

  const sequentText = sequent
    ? `${sequent.premises.join(', ')}${sequent.premises.length > 0 ? ' ' : ''}⊢ ${sequent.conclusion}`
    : null;

  return (
    <div className="fitch-prover">
      {sequentText && (
        <div className="prover-goal-bar">
          <div className="prover-goal-sequent">
            <span className="prover-goal-label">Goal sequent:</span>
            <code className="mono">{sequentText}</code>
            {primitiveOnly && <span className="pill-tag">Primitive rules only</span>}
          </div>
          <div
            className={`prover-status-pill ${verification.complete ? 'status-good' : verification.allLinesOk ? 'status-warn' : 'status-bad'}`}
            role="status"
          >
            {verification.complete ? '✓ Proof complete' : verification.allLinesOk ? '… In progress' : '✗ Check errors'}
          </div>
        </div>
      )}

      <div className="prover-toolbar">
        <div className="symbol-toolbar" role="toolbar" aria-label="Insert proof symbols">
          {PROVER_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              className="sym-btn"
              onClick={() => insertSymbol(sym)}
              aria-label={`Insert ${sym}`}
              title={`Insert ${sym}`}
            >
              {sym}
            </button>
          ))}
        </div>

        <div className="prover-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => insertLineAfter(lines.length - 1)}
          >
            + Line
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => openNewBoxAfter(lines.length - 1)}
          >
            + Open box (asm)
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setShowPaste((v) => !v)}
            aria-expanded={showPaste}
          >
            Paste text
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>

      {showPaste && (
        <div className="paste-drawer">
          <label htmlFor="fitch-paste-area" className="field-label">
            Paste a plain-text Fitch proof (use <code>|</code> or 2 spaces per box level, and 2+ spaces before justification):
          </label>
          <textarea
            id="fitch-paste-area"
            className="text-area mono"
            rows={5}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'1. p ∧ q   premise\n2. | p     asm\n3. | q     ∧E(1)\n4. p → q   →I(2–3)'}
          />
          <div className="action-row">
            <button type="button" className="btn btn-primary btn-sm" onClick={handleApplyPaste}>
              Load pasted proof
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowPaste(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="prover-keyboard-hint">
        Shortcuts: <kbd>Enter</kbd> new line · <kbd>Tab</kbd> on empty formula indents a new box (<code>asm</code>) ·{' '}
        <kbd>Shift+Tab</kbd> closes/outdents box · ASCII rules (<code>-&gt;I</code>, <code>andE</code>, <code>notE</code>) accepted.
      </div>

      <div className="fitch-editor" role="list" aria-label="Fitch proof lines">
        {lines.map((line, idx) => {
          const lineNo = idx + 1;
          const v = verification.lines[idx]!;
          const edge = edges[idx]!;
          const rails = Array.from({ length: line.depth }, (_, k) => k + 1);
          const isBlank = line.formula.trim() === '' && line.justification.trim() === '';

          return (
            <div key={idx} role="listitem" className="fitch-edit-item">
              <div className={`fitch-row fitch-edit-row ${!isBlank && !v.ok ? 'is-row-bad' : ''}`}>
                <span className="fitch-gutter mono" aria-label={`Line ${lineNo}`}>
                  {lineNo}.
                </span>
                <div className="fitch-body">
                  {rails.map((d) => {
                    const isInnermost = d === line.depth;
                    const opens = edge.opensAtDepth === d;
                    const closes = edge.closesAtDepths.includes(d);
                    return (
                      <span
                        key={d}
                        className={`fitch-rail ${opens ? 'rail-open' : ''} ${closes ? 'rail-close' : ''} ${isInnermost ? 'rail-inner' : ''}`}
                        aria-hidden="true"
                      />
                    );
                  })}

                  <div
                    className={`fitch-cell fitch-edit-cell ${line.depth > 0 ? 'in-box' : ''} ${edge.opensAtDepth === line.depth ? 'box-top' : ''} ${edge.closesAtDepths.includes(line.depth) ? 'box-bottom' : ''} ${edge.isAsmLine ? 'is-asm' : ''}`}
                  >
                    <input
                      ref={(el) => {
                        formulaRefs.current[idx] = el;
                      }}
                      type="text"
                      className="fitch-input fitch-formula-input mono"
                      aria-label={`Line ${lineNo} formula`}
                      placeholder="Formula (e.g. p → q)"
                      value={line.formula}
                      onFocus={() => setActiveField({ index: idx, field: 'formula' })}
                      onChange={(e) => updateLine(idx, { formula: e.target.value })}
                      onKeyDown={(e) => handleKeyDown(e, idx, 'formula')}
                      spellCheck={false}
                      autoComplete="off"
                    />
                    <input
                      ref={(el) => {
                        justRefs.current[idx] = el;
                      }}
                      type="text"
                      className="fitch-input fitch-just-input mono"
                      aria-label={`Line ${lineNo} justification`}
                      placeholder="Rule (e.g. →I(2–4))"
                      value={line.justification}
                      onFocus={() => setActiveField({ index: idx, field: 'justification' })}
                      onChange={(e) => updateLine(idx, { justification: e.target.value })}
                      onKeyDown={(e) => handleKeyDown(e, idx, 'justification')}
                      spellCheck={false}
                      autoComplete="off"
                    />
                    <span
                      className={`line-check-icon ${isBlank ? 'is-blank' : v.ok ? 'is-ok' : 'is-bad'}`}
                      title={isBlank ? 'Empty line' : v.message}
                      aria-label={isBlank ? 'Empty line' : v.ok ? 'Valid line' : `Error: ${v.message}`}
                    >
                      {isBlank ? '·' : v.ok ? '✓' : '✗'}
                    </span>
                  </div>
                </div>

                <div className="row-controls" aria-label={`Controls for line ${lineNo}`}>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => openBoxAt(idx)}
                    title="Indent / open box (asm)"
                    aria-label={`Indent line ${lineNo} into a box`}
                  >
                    →|
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => closeBoxAt(idx)}
                    disabled={line.depth === 0}
                    title="Outdent / close box"
                    aria-label={`Outdent line ${lineNo}`}
                  >
                    |←
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => moveLine(idx, -1)}
                    disabled={idx === 0}
                    title="Move line up"
                    aria-label={`Move line ${lineNo} up`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => moveLine(idx, 1)}
                    disabled={idx === lines.length - 1}
                    title="Move line down"
                    aria-label={`Move line ${lineNo} down`}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => insertLineAfter(idx)}
                    title="Insert line below"
                    aria-label={`Insert line after line ${lineNo}`}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => deleteLine(idx)}
                    title="Delete line"
                    aria-label={`Delete line ${lineNo}`}
                  >
                    ×
                  </button>
                </div>
              </div>

              {!isBlank && !v.ok && (
                <div className="fitch-line-error" role="alert">
                  <strong>Line {lineNo}:</strong> {v.message}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div
        className={`feedback-banner ${verification.complete ? 'is-good' : verification.allLinesOk ? 'is-warn' : 'is-bad'}`}
        role="status"
      >
        <strong>{verification.complete ? '✓' : verification.allLinesOk ? '!' : '✗'}</strong>{' '}
        {verification.summary}
      </div>
    </div>
  );
};
