import React, { useState } from 'react';
import { FitchProver } from '../components/FitchProver';
import { FormulaInput } from '../components/FormulaInput';
import { RulesCheatSheet } from '../components/RulesCheatSheet';
import { PROVER_PRESETS } from '../content/presets';
import { ProofLine, ProofSequent } from '../logic/fitch';
import { formatFormula, parseSequent } from '../logic/parser';

export const ProverPage: React.FC = () => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PROVER_PRESETS[0]!.id);
  const [customSequentInput, setCustomSequentInput] = useState<string>('p ∧ q ⊢ q ∧ p');
  const [activeSequent, setActiveSequent] = useState<ProofSequent>(PROVER_PRESETS[0]!.sequent);
  const [initialLines, setInitialLines] = useState<ProofLine[] | undefined>(undefined);
  const [resetCounter, setResetCounter] = useState(0);
  const [sequentError, setSequentError] = useState<string | null>(null);
  const [primitiveOnly, setPrimitiveOnly] = useState(false);

  const selectedPreset = PROVER_PRESETS.find((p) => p.id === selectedPresetId);

  const loadPreset = (id: string, withSolution = false) => {
    const preset = PROVER_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setSelectedPresetId(id);
    const seqStr =
      preset.sequent.premises.length > 0
        ? `${preset.sequent.premises.join(', ')} ⊢ ${preset.sequent.conclusion}`
        : `⊢ ${preset.sequent.conclusion}`;
    setCustomSequentInput(seqStr);
    setActiveSequent(preset.sequent);
    setInitialLines(withSolution ? preset.referenceProof : undefined);
    setSequentError(null);
    setResetCounter((c) => c + 1);
  };

  const applyCustomSequent = () => {
    const res = parseSequent(customSequentInput);
    if (!res.ok) {
      setSequentError(res.error);
      return;
    }
    setSequentError(null);
    setSelectedPresetId('');
    setActiveSequent({
      premises: res.premises.map((p) => formatFormula(p)),
      conclusion: formatFormula(res.conclusion),
    });
    setInitialLines(undefined);
    setResetCounter((c) => c + 1);
  };

  return (
    <div className="page-prover">
      <header className="page-header">
        <p className="eyebrow">Interactive Sandbox</p>
        <h1 className="page-title">Fitch Natural Deduction Prover</h1>
        <p className="page-lead">
          Build and verify propositional natural deduction proofs line by line with Imperial
          COMP40018 rules and strict closed-box scoping.
        </p>
      </header>

      <section className="sandbox-controls" aria-label="Sequent and preset selector">
        <div className="preset-row">
          <label htmlFor="preset-select" className="field-label">
            Choose a preset sequent ({PROVER_PRESETS.length} verified presets)
          </label>
          <div className="preset-select-group">
            <select
              id="preset-select"
              className="select-input"
              value={selectedPresetId}
              onChange={(e) => {
                if (e.target.value) loadPreset(e.target.value, false);
              }}
            >
              <option value="">Custom sequent…</option>
              {PROVER_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.difficulty}] {p.title} —{' '}
                  {p.sequent.premises.length > 0
                    ? `${p.sequent.premises.join(', ')} ⊢ ${p.sequent.conclusion}`
                    : `⊢ ${p.sequent.conclusion}`}
                </option>
              ))}
            </select>

            {selectedPreset && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => loadPreset(selectedPreset.id, true)}
              >
                Load sample proof
              </button>
            )}
          </div>
          {selectedPreset && <p className="preset-note">{selectedPreset.note}</p>}
        </div>

        <div className="custom-sequent-row">
          <FormulaInput
            label="Or enter your own sequent (premises separated by commas, then ⊢ or |-)"
            mode="sequent"
            value={customSequentInput}
            onChange={(v) => {
              setCustomSequentInput(v);
              setSequentError(null);
            }}
            onSubmit={applyCustomSequent}
            placeholder="e.g. p → q, ¬q ⊢ ¬p   or   ⊢ p ∨ ¬p"
          />
          <div className="action-row">
            <button type="button" className="btn btn-secondary btn-sm" onClick={applyCustomSequent}>
              Set goal sequent
            </button>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={primitiveOnly}
                onChange={(e) => setPrimitiveOnly(e.target.checked)}
              />
              <span>Primitive rules only</span>
            </label>
          </div>
          {sequentError && (
            <p className="error-inline" role="alert">
              {sequentError}
            </p>
          )}
        </div>
      </section>

      <div className="prover-workspace">
        <div className="prover-main">
          <FitchProver
            sequent={activeSequent}
            initialLines={initialLines}
            primitiveOnly={primitiveOnly}
            resetKey={`${selectedPresetId}-${resetCounter}`}
          />
        </div>
        <div className="prover-sidebar">
          <RulesCheatSheet collapsible defaultOpen primitiveOnly={primitiveOnly} />
        </div>
      </div>
    </div>
  );
};
