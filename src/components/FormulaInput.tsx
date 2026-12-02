import React, { useId, useRef } from 'react';
import {
  formatFormula,
  parseFormula,
  ParseOptions,
  parseSequent,
  principalConnective,
} from '../logic/parser';

const BASE_SYMBOLS = ['¬', '∧', '∨', '→', '↔', '⊥', '⊤', '⊢'];

export interface FormulaInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  mode?: 'formula' | 'sequent';
  parseOptions?: ParseOptions;
  includeNand?: boolean;
  onSubmit?: () => void;
  showPreview?: boolean;
}

export const FormulaInput: React.FC<FormulaInputProps> = ({
  value,
  onChange,
  label = 'Formula',
  placeholder = 'e.g. (p → q) ∧ ¬r  (ASCII ~ & | -> <-> F T accepted)',
  mode = 'formula',
  parseOptions,
  includeNand = false,
  onSubmit,
  showPreview = true,
}) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const symbols = includeNand ? [...BASE_SYMBOLS, '↑'] : BASE_SYMBOLS;

  const insertSymbol = (sym: string) => {
    const el = inputRef.current;
    if (!el) {
      onChange(value + sym);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + sym + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + sym.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  let previewOk = false;
  let previewText = '';
  let previewMeta = '';
  let previewError = '';

  if (showPreview && value.trim().length > 0) {
    if (mode === 'sequent') {
      const res = parseSequent(value);
      if (res.ok) {
        previewOk = true;
        const lhs = res.premises.map((p) => formatFormula(p)).join(', ');
        const rhs = formatFormula(res.conclusion);
        previewText = lhs ? `${lhs} ⊢ ${rhs}` : `⊢ ${rhs}`;
      } else {
        previewError = res.error;
      }
    } else {
      const res = parseFormula(value, parseOptions);
      if (res.ok) {
        previewOk = true;
        previewText = formatFormula(res.formula, parseOptions);
        const pc = principalConnective(res.formula);
        previewMeta = `Principal connective: ${pc.name}`;
      } else {
        previewError = res.error;
      }
    }
  }

  return (
    <div className="formula-input">
      {label && (
        <label htmlFor={inputId} className="field-label">
          {label}
        </label>
      )}
      <div className="symbol-toolbar" role="toolbar" aria-label="Insert logic symbols">
        {symbols.map((sym) => (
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
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        className="text-input mono"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onSubmit) {
            e.preventDefault();
            onSubmit();
          }
        }}
      />
      {showPreview && value.trim().length > 0 && (
        <div
          className={`formula-preview ${previewOk ? 'is-ok' : 'is-err'}`}
          role={previewOk ? 'status' : 'alert'}
        >
          {previewOk ? (
            <>
              <span className="status-badge status-good" aria-hidden="true">
                ✓ Parsed
              </span>
              <code className="mono preview-formula">{previewText}</code>
              {previewMeta && <span className="preview-meta">{previewMeta}</span>}
            </>
          ) : (
            <>
              <span className="status-badge status-bad" aria-hidden="true">
                ✗ Syntax
              </span>
              <span>{previewError}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
