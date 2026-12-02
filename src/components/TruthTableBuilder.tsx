import React, { useMemo, useState } from 'react';
import { parseFormulaOrThrow } from '../logic/parser';
import { Classification, truthTable } from '../logic/semantics';

export interface TruthTableBuilderProps {
  formulas: string[];
  defaultIncludeSubformulas?: boolean;
  /** Sub-formula columns are part of the answer: always shown and graded. */
  requireSubformulas?: boolean;
  classifyTarget?: Classification;
  onSolved?: () => void;
  onAttempted?: () => void;
}

type CellValue = boolean | null;

const CLASS_LABELS: Record<Classification, string> = {
  valid: 'Valid (tautology)',
  satisfiable: 'Satisfiable, not valid',
  contradiction: 'Contradiction (unsatisfiable)',
};

export const TruthTableBuilder: React.FC<TruthTableBuilderProps> = ({
  formulas,
  defaultIncludeSubformulas = false,
  requireSubformulas = false,
  classifyTarget,
  onSolved,
  onAttempted,
}) => {
  const [showSubformulasState, setShowSubformulas] = useState(defaultIncludeSubformulas);
  const showSubformulas = requireSubformulas || showSubformulasState;
  const [answers, setAnswers] = useState<Record<string, CellValue>>({});
  const [chosenClass, setChosenClass] = useState<Classification | ''>('');
  const [checked, setChecked] = useState(false);

  const parsedFormulas = useMemo(
    () => formulas.map((f) => parseFormulaOrThrow(f)),
    [formulas],
  );

  const table = useMemo(
    () => truthTable(parsedFormulas, showSubformulas),
    [parsedFormulas, showSubformulas],
  );

  const editableColIndices = useMemo(
    () => table.columns.map((c, idx) => (!c.isAtom ? idx : -1)).filter((i) => i >= 0),
    [table],
  );

  const cellKey = (rowIdx: number, colLabel: string) => `${rowIdx}::${colLabel}`;

  const toggleCell = (rowIdx: number, colLabel: string) => {
    const key = cellKey(rowIdx, colLabel);
    setAnswers((prev) => {
      const cur = prev[key] ?? null;
      const next: CellValue = cur === null ? true : cur === true ? false : null;
      return { ...prev, [key]: next };
    });
    setChecked(false);
  };

  const handleCheck = () => {
    onAttempted?.();
    setChecked(true);

    let allCellsRight = true;
    for (let r = 0; r < table.rows.length; r++) {
      const row = table.rows[r]!;
      for (const cIdx of editableColIndices) {
        const col = table.columns[cIdx]!;
        const userVal = answers[cellKey(r, col.label)] ?? null;
        if (userVal !== row.values[cIdx]) {
          allCellsRight = false;
        }
      }
    }

    const classOk = !classifyTarget || chosenClass === classifyTarget;
    if (allCellsRight && classOk) {
      onSolved?.();
    }
  };

  const handleReset = () => {
    setAnswers({});
    setChosenClass('');
    setChecked(false);
  };

  let wrongCount = 0;
  let blankCount = 0;
  if (checked) {
    for (let r = 0; r < table.rows.length; r++) {
      const row = table.rows[r]!;
      for (const cIdx of editableColIndices) {
        const col = table.columns[cIdx]!;
        const userVal = answers[cellKey(r, col.label)] ?? null;
        if (userVal === null) blankCount++;
        else if (userVal !== row.values[cIdx]) wrongCount++;
      }
    }
  }

  const classOk = !classifyTarget || chosenClass === classifyTarget;
  const allCorrect = checked && wrongCount === 0 && blankCount === 0 && classOk;

  return (
    <div className="tt-builder">
      <div className="tt-toolbar">
        {requireSubformulas ? (
          <span className="tt-hint">Every sub-formula column is graded.</span>
        ) : (
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={showSubformulas}
              onChange={(e) => {
                setShowSubformulas(e.target.checked);
                setChecked(false);
              }}
            />
            <span>Show intermediate sub-formula columns</span>
          </label>
        )}
        <span className="tt-hint">Click a cell to cycle T → F → blank (Imperial order: T down to F).</span>
      </div>

      <div className="table-scroll">
        <table className="tt-table mono">
          <thead>
            <tr>
              {table.columns.map((col, cIdx) => (
                <th
                  key={col.label}
                  scope="col"
                  className={`${col.isAtom ? 'tt-atom-col' : ''} ${col.isTarget ? 'tt-target-col' : ''} ${cIdx === table.atoms.length ? 'tt-divider' : ''}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rIdx) => {
              const rowDesc = table.atoms.map((a) => `${a}=${row.valuation[a] ? 'T' : 'F'}`).join(', ');
              return (
                <tr key={rIdx}>
                  {table.columns.map((col, cIdx) => {
                    const expected = row.values[cIdx]!;
                    const dividerClass = cIdx === table.atoms.length ? 'tt-divider' : '';
                    if (col.isAtom) {
                      return (
                        <td key={col.label} className={`tt-atom-cell ${dividerClass}`}>
                          {expected ? 'T' : 'F'}
                        </td>
                      );
                    }
                    const val = answers[cellKey(rIdx, col.label)] ?? null;
                    const isRight = checked && val === expected;
                    const isWrong = checked && val !== expected;
                    const valLabel = val === null ? 'blank' : val ? 'T' : 'F';

                    return (
                      <td
                        key={col.label}
                        className={`tt-edit-cell ${dividerClass} ${isRight ? 'cell-good' : ''} ${isWrong ? 'cell-bad' : ''}`}
                      >
                        <button
                          type="button"
                          className={`tt-cell-btn ${val === true ? 'val-t' : val === false ? 'val-f' : 'val-empty'}`}
                          onClick={() => toggleCell(rIdx, col.label)}
                          aria-label={`Row ${rIdx + 1} (${rowDesc}), column ${col.label}: ${valLabel}`}
                        >
                          <span>{val === null ? '·' : val ? 'T' : 'F'}</span>
                          {checked && (
                            <span className="tt-cell-mark" aria-hidden="true">
                              {isRight ? '✓' : '✗'}
                            </span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {classifyTarget && (
        <fieldset className="tt-classify">
          <legend className="field-label">Classify the formula from your table:</legend>
          <div className="radio-row">
            {(['valid', 'satisfiable', 'contradiction'] as Classification[]).map((cls) => (
              <label key={cls} className="radio-pill">
                <input
                  type="radio"
                  name={`tt-classify-${formulas.join(',')}`}
                  value={cls}
                  checked={chosenClass === cls}
                  onChange={() => {
                    setChosenClass(cls);
                    setChecked(false);
                  }}
                />
                <span>{CLASS_LABELS[cls]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="action-row">
        <button type="button" className="btn btn-primary" onClick={handleCheck}>
          Check table
        </button>
        <button type="button" className="btn btn-ghost" onClick={handleReset}>
          Clear
        </button>
      </div>

      {checked && (
        <div
          className={`feedback-banner ${allCorrect ? 'is-good' : 'is-bad'}`}
          role="status"
        >
          {allCorrect ? (
            <>
              <strong>✓ Correct!</strong> Every truth value{classifyTarget ? ' and classification' : ''} matches.
            </>
          ) : (
            <>
              <strong>✗ Not quite yet.</strong>{' '}
              {blankCount > 0 && `${blankCount} cell${blankCount === 1 ? '' : 's'} left blank. `}
              {wrongCount > 0 && `${wrongCount} cell${wrongCount === 1 ? '' : 's'} incorrect (marked ✗). `}
              {classifyTarget && !classOk && 'Check your classification against the final column.'}
            </>
          )}
        </div>
      )}
    </div>
  );
};
