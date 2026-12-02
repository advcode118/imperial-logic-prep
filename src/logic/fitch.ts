import { Formula, formatFormula, formulaEquals, parseFormula } from './parser';

export interface ProofLine {
  depth: number;
  formula: string;
  justification: string;
}

export interface ProofSequent {
  premises: string[];
  conclusion: string;
}

export interface BoxSpan {
  id: number;
  start: number; // 1-based line number (the asm line)
  end: number; // 1-based line number (last line in box)
  depth: number;
  parentBoxId: number | null;
  closed: boolean;
}

export interface LineVerification {
  lineNumber: number; // 1-based
  ok: boolean;
  message: string;
  rule?: CanonicalRule;
  parsedFormula?: Formula;
}

export interface ProofVerification {
  lines: LineVerification[];
  boxes: BoxSpan[];
  allLinesOk: boolean;
  complete: boolean;
  summary: string;
}

export interface VerifyOptions {
  /** If true, reject derived rules (¬¬I, MT, PC, ↔I, ↔E, LEM). Default false. */
  primitiveOnly?: boolean;
}

export type CanonicalRule =
  | 'premise'
  | 'asm'
  | 'tick'
  | 'andI'
  | 'andE'
  | 'impI'
  | 'impE'
  | 'orI'
  | 'orE'
  | 'notI'
  | 'notE'
  | 'notnotE'
  | 'botE'
  | 'topI'
  | 'notnotI'
  | 'MT'
  | 'PC'
  | 'iffI'
  | 'iffE'
  | 'LEM';

const DERIVED_RULES = new Set<CanonicalRule>(['notnotI', 'MT', 'PC', 'iffI', 'iffE', 'LEM']);

type CiteArg =
  | { kind: 'line'; line: number }
  | { kind: 'range'; start: number; end: number };

interface ParsedJustification {
  rule: CanonicalRule;
  displayName: string;
  args: CiteArg[];
}

const RULE_ALIASES: Record<string, { rule: CanonicalRule; display: string }> = {
  // Structural
  premise: { rule: 'premise', display: 'premise' },
  prem: { rule: 'premise', display: 'premise' },
  given: { rule: 'premise', display: 'premise' },
  asm: { rule: 'asm', display: 'asm' },
  ass: { rule: 'asm', display: 'asm' },
  assume: { rule: 'asm', display: 'asm' },
  assumption: { rule: 'asm', display: 'asm' },
  hyp: { rule: 'asm', display: 'asm' },
  // Tick / Reiteration
  '✓': { rule: 'tick', display: '✓' },
  '✔': { rule: 'tick', display: '✓' },
  tick: { rule: 'tick', display: '✓' },
  r: { rule: 'tick', display: '✓' },
  reit: { rule: 'tick', display: '✓' },
  copy: { rule: 'tick', display: '✓' },
  // Conjunction
  '∧i': { rule: 'andI', display: '∧I' },
  andi: { rule: 'andI', display: '∧I' },
  '^i': { rule: 'andI', display: '∧I' },
  '&i': { rule: 'andI', display: '∧I' },
  '/\\i': { rule: 'andI', display: '∧I' },
  conji: { rule: 'andI', display: '∧I' },
  '∧e': { rule: 'andE', display: '∧E' },
  '∧e1': { rule: 'andE', display: '∧E' },
  '∧e2': { rule: 'andE', display: '∧E' },
  '∧el': { rule: 'andE', display: '∧E' },
  '∧er': { rule: 'andE', display: '∧E' },
  ande: { rule: 'andE', display: '∧E' },
  '^e': { rule: 'andE', display: '∧E' },
  '&e': { rule: 'andE', display: '∧E' },
  '/\\e': { rule: 'andE', display: '∧E' },
  conje: { rule: 'andE', display: '∧E' },
  // Implication
  '→i': { rule: 'impI', display: '→I' },
  impi: { rule: 'impI', display: '→I' },
  '->i': { rule: 'impI', display: '→I' },
  '=>i': { rule: 'impI', display: '→I' },
  condi: { rule: 'impI', display: '→I' },
  '→e': { rule: 'impE', display: '→E' },
  impe: { rule: 'impE', display: '→E' },
  '->e': { rule: 'impE', display: '→E' },
  '=>e': { rule: 'impE', display: '→E' },
  mp: { rule: 'impE', display: '→E' },
  conde: { rule: 'impE', display: '→E' },
  // Disjunction
  '∨i': { rule: 'orI', display: '∨I' },
  '∨i1': { rule: 'orI', display: '∨I' },
  '∨i2': { rule: 'orI', display: '∨I' },
  '∨il': { rule: 'orI', display: '∨I' },
  '∨ir': { rule: 'orI', display: '∨I' },
  ori: { rule: 'orI', display: '∨I' },
  '\\/i': { rule: 'orI', display: '∨I' },
  '|i': { rule: 'orI', display: '∨I' },
  disji: { rule: 'orI', display: '∨I' },
  '∨e': { rule: 'orE', display: '∨E' },
  ore: { rule: 'orE', display: '∨E' },
  '\\/e': { rule: 'orE', display: '∨E' },
  '|e': { rule: 'orE', display: '∨E' },
  disje: { rule: 'orE', display: '∨E' },
  // Negation & Bottom & Top
  '¬i': { rule: 'notI', display: '¬I' },
  noti: { rule: 'notI', display: '¬I' },
  '~i': { rule: 'notI', display: '¬I' },
  '!i': { rule: 'notI', display: '¬I' },
  '-i': { rule: 'notI', display: '¬I' },
  negi: { rule: 'notI', display: '¬I' },
  '¬e': { rule: 'notE', display: '¬E' },
  note: { rule: 'notE', display: '¬E' },
  '~e': { rule: 'notE', display: '¬E' },
  '!e': { rule: 'notE', display: '¬E' },
  '-e': { rule: 'notE', display: '¬E' },
  nege: { rule: 'notE', display: '¬E' },
  '⊥i': { rule: 'notE', display: '⊥I' },
  boti: { rule: 'notE', display: '⊥I' },
  '_|_i': { rule: 'notE', display: '⊥I' },
  fi: { rule: 'notE', display: '⊥I' },
  '¬¬e': { rule: 'notnotE', display: '¬¬E' },
  notnote: { rule: 'notnotE', display: '¬¬E' },
  '~~e': { rule: 'notnotE', display: '¬¬E' },
  '!!e': { rule: 'notnotE', display: '¬¬E' },
  '--e': { rule: 'notnotE', display: '¬¬E' },
  dne: { rule: 'notnotE', display: '¬¬E' },
  '⊥e': { rule: 'botE', display: '⊥E' },
  bote: { rule: 'botE', display: '⊥E' },
  '_|_e': { rule: 'botE', display: '⊥E' },
  fe: { rule: 'botE', display: '⊥E' },
  efq: { rule: 'botE', display: '⊥E' },
  '⊤i': { rule: 'topI', display: '⊤I' },
  topi: { rule: 'topI', display: '⊤I' },
  ti: { rule: 'topI', display: '⊤I' },
  // Derived rules allowed on Exercise 3
  '¬¬i': { rule: 'notnotI', display: '¬¬I' },
  notnoti: { rule: 'notnotI', display: '¬¬I' },
  '~~i': { rule: 'notnotI', display: '¬¬I' },
  '!!i': { rule: 'notnotI', display: '¬¬I' },
  '--i': { rule: 'notnotI', display: '¬¬I' },
  dni: { rule: 'notnotI', display: '¬¬I' },
  mt: { rule: 'MT', display: 'MT' },
  pc: { rule: 'PC', display: 'PC' },
  raa: { rule: 'PC', display: 'PC' },
  pbc: { rule: 'PC', display: 'PC' },
  '↔i': { rule: 'iffI', display: '↔I' },
  iffi: { rule: 'iffI', display: '↔I' },
  '<->i': { rule: 'iffI', display: '↔I' },
  '<=>i': { rule: 'iffI', display: '↔I' },
  bicondi: { rule: 'iffI', display: '↔I' },
  '↔e': { rule: 'iffE', display: '↔E' },
  iffe: { rule: 'iffE', display: '↔E' },
  '<->e': { rule: 'iffE', display: '↔E' },
  '<=>e': { rule: 'iffE', display: '↔E' },
  biconde: { rule: 'iffE', display: '↔E' },
  lem: { rule: 'LEM', display: 'LEM' },
  lemma: { rule: 'LEM', display: 'Lemma' },
  tnd: { rule: 'LEM', display: 'LEM' },
};

export function parseJustification(
  raw: string,
): { ok: true; value: ParsedJustification } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Missing justification (e.g. premise, asm, ∧E(1), →I(2–5)).' };
  }

  // Match rule name followed by optional parenthesised args OR space-separated args
  let rulePart = trimmed;
  let argsPart = '';

  const parenIdx = trimmed.indexOf('(');
  if (parenIdx !== -1) {
    if (!trimmed.endsWith(')')) {
      return { ok: false, error: `Missing closing ")" in justification "${trimmed}".` };
    }
    rulePart = trimmed.slice(0, parenIdx).trim();
    argsPart = trimmed.slice(parenIdx + 1, -1).trim();
  } else {
    // Allow space-separated arguments like "∧E 1" or "→I 2-5"
    const m = trimmed.match(/^([^\s\d]+)\s+([\d].*)$/);
    if (m) {
      rulePart = m[1]!.trim();
      argsPart = m[2]!.trim();
    }
  }

  // Normalize internal spaces in rulePart (e.g. "→ I" -> "→I")
  const normRule = rulePart.replace(/\s+/g, '').toLowerCase();
  const entry = RULE_ALIASES[normRule];
  if (!entry) {
    return {
      ok: false,
      error: `Unknown rule "${rulePart}". Check the Rules Cheat Sheet for valid primitive and derived rules.`,
    };
  }

  const args: CiteArg[] = [];
  if (argsPart.length > 0) {
    const pieces = argsPart.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
    for (const piece of pieces) {
      const rangeMatch = piece.match(/^(\d+)\s*[-–—]\s*(\d+)$/);
      if (rangeMatch) {
        args.push({
          kind: 'range',
          start: Number(rangeMatch[1]),
          end: Number(rangeMatch[2]),
        });
      } else if (/^\d+$/.test(piece)) {
        args.push({ kind: 'line', line: Number(piece) });
      } else {
        return {
          ok: false,
          error: `Invalid citation "${piece}" in "${trimmed}". Use line numbers like 3 or box ranges like 2–5.`,
        };
      }
    }
  }

  return {
    ok: true,
    value: {
      rule: entry.rule,
      displayName: entry.display,
      args,
    },
  };
}

function asSingleBoxRange(args: CiteArg[], ruleName: string): { ok: true; start: number; end: number } | { ok: false; error: string } {
  if (args.length === 1 && args[0]!.kind === 'range') {
    return { ok: true, start: args[0]!.start, end: args[0]!.end };
  }
  // Imperial slide comma form: →I(2, 5), ¬I(1, 3), PC(1, 3)
  if (args.length === 2 && args[0]!.kind === 'line' && args[1]!.kind === 'line') {
    return { ok: true, start: args[0]!.line, end: args[1]!.line };
  }
  return {
    ok: false,
    error: `${ruleName} expects one box range (e.g. ${ruleName}(2–5) or ${ruleName}(2, 5)).`,
  };
}

function asLineArgs(args: CiteArg[], expected: number, ruleName: string): { ok: true; lines: number[] } | { ok: false; error: string } {
  if (args.length !== expected || args.some((a) => a.kind !== 'line')) {
    const example = expected === 1 ? `${ruleName}(1)` : `${ruleName}(1, 2)`;
    return {
      ok: false,
      error: `${ruleName} expects ${expected} line citation${expected === 1 ? '' : 's'} (e.g. ${example}).`,
    };
  }
  return { ok: true, lines: args.map((a) => (a as { kind: 'line'; line: number }).line) };
}

function asOrEArgs(
  args: CiteArg[],
): { ok: true; disjLine: number; box1: { start: number; end: number }; box2: { start: number; end: number } } | { ok: false; error: string } {
  // Standard form: ∨E(1, 2–3, 4–5)
  if (
    args.length === 3 &&
    args[0]!.kind === 'line' &&
    args[1]!.kind === 'range' &&
    args[2]!.kind === 'range'
  ) {
    return {
      ok: true,
      disjLine: args[0]!.line,
      box1: { start: args[1]!.start, end: args[1]!.end },
      box2: { start: args[2]!.start, end: args[2]!.end },
    };
  }
  // Also accept comma form: ∨E(1, 2, 3, 4, 5)
  if (args.length === 5 && args.every((a) => a.kind === 'line')) {
    const nums = args.map((a) => (a as { kind: 'line'; line: number }).line);
    return {
      ok: true,
      disjLine: nums[0]!,
      box1: { start: nums[1]!, end: nums[2]! },
      box2: { start: nums[3]!, end: nums[4]! },
    };
  }
  return {
    ok: false,
    error: '∨E expects a disjunction line and two box ranges, e.g. ∨E(1, 2–4, 5–7).',
  };
}

export function verifyProof(
  lines: ProofLine[],
  sequent?: ProofSequent,
  options: VerifyOptions = {},
): ProofVerification {
  const results: LineVerification[] = [];
  const boxes: BoxSpan[] = [];
  const openStack: BoxSpan[] = [];
  const parsedFormulas: Array<Formula | undefined> = [];
  // For each 1-based line, which box id it directly belongs to (null = depth 0)
  const lineOwnerBox: Array<number | null> = [];
  // For each 1-based line, the set of box ids that were open at that line (not needed for lookup, we can check openStack!)
  let nextBoxId = 1;
  let seenNonPremise = false;

  const boxById = new Map<number, BoxSpan>();

  function getCurrentBoxId(): number | null {
    return openStack.length > 0 ? openStack[openStack.length - 1]!.id : null;
  }

  function findClosedEnclosingBox(targetLineNo: number): BoxSpan | null {
    // Walk up from the target line's owning box to find the outermost closed box containing it
    let bid = lineOwnerBox[targetLineNo - 1] ?? null;
    const openIds = new Set(openStack.map((b) => b.id));
    let closedBox: BoxSpan | null = null;
    while (bid !== null) {
      const b = boxById.get(bid)!;
      if (!openIds.has(b.id)) {
        closedBox = b;
      }
      bid = b.parentBoxId;
    }
    return closedBox;
  }

  function checkLineCitable(targetLineNo: number, currentLineNo: number): { ok: true; formula: Formula } | { ok: false; error: string } {
    if (targetLineNo < 1 || targetLineNo > lines.length) {
      return { ok: false, error: `Line ${targetLineNo} does not exist.` };
    }
    if (targetLineNo >= currentLineNo) {
      return {
        ok: false,
        error: `Line ${targetLineNo} cannot be cited at line ${currentLineNo} — you may only cite earlier lines.`,
      };
    }

    const closedBox = findClosedEnclosingBox(targetLineNo);
    if (closedBox) {
      return {
        ok: false,
        error: `Line ${targetLineNo} is inside the box ${closedBox.start}–${closedBox.end}, which closed at line ${closedBox.end} — nothing inside a closed box can be cited afterwards.`,
      };
    }

    const f = parsedFormulas[targetLineNo - 1];
    if (!f) {
      return {
        ok: false,
        error: `Line ${targetLineNo} does not contain a valid formula.`,
      };
    }
    return { ok: true, formula: f };
  }

  function checkSingleBox(
    start: number,
    end: number,
    currentLineNo: number,
    currentDepth: number,
    ruleLabel: string,
  ): { ok: true; box: BoxSpan; asmFormula: Formula; endFormula: Formula } | { ok: false; error: string } {
    const currentParentId = getCurrentBoxId();
    const box = boxes.find((b) => b.start === start && b.end === end);

    if (!box) {
      // Give a helpful diagnostic if a box starting at start or ending at end exists
      const byStart = boxes.find((b) => b.start === start);
      if (byStart) {
        return {
          ok: false,
          error: `${ruleLabel}(${start}–${end}) needs line ${start} to be the box's asm and line ${end} its last line (box starting at ${start} actually ends at line ${byStart.end}).`,
        };
      }
      const byEnd = boxes.find((b) => b.end === end && b.depth === currentDepth + 1);
      if (byEnd) {
        return {
          ok: false,
          error: `${ruleLabel}(${start}–${end}) needs line ${start} to be the box's asm and line ${end} its last line (box ending at ${end} starts at line ${byEnd.start}).`,
        };
      }
      return {
        ok: false,
        error: `${ruleLabel}(${start}–${end}) needs line ${start} to be the box's asm and line ${end} its last line.`,
      };
    }

    if (!box.closed) {
      return {
        ok: false,
        error: `Box ${start}–${end} is still open — outdent to close it before applying ${ruleLabel}.`,
      };
    }

    if (box.depth !== currentDepth + 1 || box.parentBoxId !== currentParentId) {
      return {
        ok: false,
        error: `Box ${start}–${end} is not directly enclosed in the current scope.`,
      };
    }

    if (box.end !== currentLineNo - 1) {
      return {
        ok: false,
        error: `${ruleLabel}(${start}–${end}) must appear immediately after the box closes (expected at line ${box.end + 1}, not line ${currentLineNo}).`,
      };
    }

    const asmF = parsedFormulas[box.start - 1];
    const endF = parsedFormulas[box.end - 1];
    if (!asmF || !endF) {
      return {
        ok: false,
        error: `Box ${start}–${end} contains an invalid formula at its assumption or last line.`,
      };
    }

    return { ok: true, box, asmFormula: asmF, endFormula: endF };
  }

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const rawLine = lines[i]!;
    const depth = Math.max(0, rawLine.depth);

    const parsedJust = parseJustification(rawLine.justification);
    const isAsm = parsedJust.ok && parsedJust.value.rule === 'asm';

    // Close boxes deeper than current line
    while (openStack.length > 0 && openStack[openStack.length - 1]!.depth > depth) {
      const popped = openStack.pop()!;
      popped.end = lineNo - 1;
      popped.closed = true;
    }

    // If this line is an `asm` at the same depth as the current open box, it starts a sibling box (e.g. second case of ∨E)
    if (isAsm && depth >= 1 && openStack.length > 0 && openStack[openStack.length - 1]!.depth === depth) {
      const popped = openStack.pop()!;
      popped.end = lineNo - 1;
      popped.closed = true;
    }

    const currentOpenDepth = openStack.length;
    let structuralError: string | null = null;

    if (depth === currentOpenDepth + 1) {
      const newBox: BoxSpan = {
        id: nextBoxId++,
        start: lineNo,
        end: lineNo,
        depth,
        parentBoxId: getCurrentBoxId(),
        closed: false,
      };
      boxes.push(newBox);
      boxById.set(newBox.id, newBox);
      openStack.push(newBox);
      if (!isAsm) {
        structuralError = `First line of a new box (line ${lineNo}) must be justified as "asm".`;
      }
    } else if (depth > currentOpenDepth + 1) {
      structuralError = `Cannot jump from box depth ${currentOpenDepth} to ${depth} — indent one box level at a time with "asm".`;
    } else if (isAsm && depth === 0) {
      structuralError = 'Assumptions ("asm") must be inside a box — indent this line to open a box.';
    } else if (isAsm && depth < currentOpenDepth) {
      // Should already be handled by the sibling pop above, unless depth skipped
      structuralError = 'Unexpected assumption placement.';
    }

    // Update running end of all currently open boxes
    for (const b of openStack) {
      b.end = lineNo;
    }
    lineOwnerBox[i] = getCurrentBoxId();

    // Parse formula
    const fRes = parseFormula(rawLine.formula);
    if (fRes.ok) {
      parsedFormulas[i] = fRes.formula;
    } else {
      parsedFormulas[i] = undefined;
    }

    if (structuralError) {
      results.push({
        lineNumber: lineNo,
        ok: false,
        message: structuralError,
        rule: parsedJust.ok ? parsedJust.value.rule : undefined,
        parsedFormula: fRes.ok ? fRes.formula : undefined,
      });
      if (!isAsm) seenNonPremise = true;
      continue;
    }

    if (!fRes.ok) {
      results.push({
        lineNumber: lineNo,
        ok: false,
        message: `Formula error: ${fRes.error}`,
        rule: parsedJust.ok ? parsedJust.value.rule : undefined,
      });
      seenNonPremise = true;
      continue;
    }

    if (!parsedJust.ok) {
      results.push({
        lineNumber: lineNo,
        ok: false,
        message: parsedJust.error,
        parsedFormula: fRes.formula,
      });
      seenNonPremise = true;
      continue;
    }

    const formula = fRes.formula;
    const { rule, displayName, args } = parsedJust.value;

    if (rule !== 'premise') {
      seenNonPremise = true;
    }

    if (options.primitiveOnly && DERIVED_RULES.has(rule)) {
      results.push({
        lineNumber: lineNo,
        ok: false,
        message: `${displayName} is a derived rule — this proof only allows primitive rules.`,
        rule,
        parsedFormula: formula,
      });
      continue;
    }

    const check = checkRule(rule, displayName, args, formula, lineNo, depth);
    results.push({
      lineNumber: lineNo,
      ok: check.ok,
      message: check.message,
      rule,
      parsedFormula: formula,
    });
  }

  function checkRule(
    rule: CanonicalRule,
    displayName: string,
    args: CiteArg[],
    formula: Formula,
    lineNo: number,
    depth: number,
  ): { ok: boolean; message: string } {
    switch (rule) {
      case 'premise': {
        if (args.length > 0) {
          return { ok: false, message: 'premise does not take line citations.' };
        }
        if (depth !== 0) {
          return { ok: false, message: 'Premises must be at depth 0 (outside all boxes).' };
        }
        if (seenNonPremise) {
          return { ok: false, message: 'Premises must appear at the start of the proof before any derived lines or boxes.' };
        }
        if (sequent) {
          const allowedPremises = sequent.premises
            .map((p) => parseFormula(p))
            .filter((r): r is { ok: true; formula: Formula } => r.ok)
            .map((r) => r.formula);
          if (!allowedPremises.some((ap) => formulaEquals(ap, formula))) {
            return {
              ok: false,
              message: `${formatFormula(formula)} is not one of the sequent's premises.`,
            };
          }
        }
        return { ok: true, message: 'Valid premise.' };
      }

      case 'asm': {
        if (args.length > 0) {
          return { ok: false, message: 'asm does not take line citations.' };
        }
        return { ok: true, message: 'Opens a new assumption box.' };
      }

      case 'topI': {
        if (args.length > 0) {
          return { ok: false, message: '⊤I does not take any line citations.' };
        }
        if (formula.kind === 'const' && formula.value) {
          return { ok: true, message: 'Valid ⊤I.' };
        }
        return { ok: false, message: `⊤I can only derive ⊤, not ${formatFormula(formula)}.` };
      }

      case 'LEM': {
        if (args.length > 0) {
          return { ok: false, message: `${displayName} does not take any line citations.` };
        }
        if (
          formula.kind === 'bin' &&
          formula.op === 'or' &&
          formula.right.kind === 'not' &&
          formulaEquals(formula.left, formula.right.operand)
        ) {
          return { ok: true, message: `Valid ${displayName} (${formatFormula(formula.left)} ∨ ¬${formatFormula(formula.left)}).` };
        }
        return {
          ok: false,
          message: `${displayName} must have the form φ ∨ ¬φ (e.g. p ∨ ¬p), got ${formatFormula(formula)}.`,
        };
      }

      case 'tick': {
        const lArgs = asLineArgs(args, 1, '✓');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const cite = checkLineCitable(lArgs.lines[0]!, lineNo);
        if (!cite.ok) return { ok: false, message: cite.error };
        if (!formulaEquals(cite.formula, formula)) {
          return {
            ok: false,
            message: `✓(${lArgs.lines[0]}) copies line ${lArgs.lines[0]} (${formatFormula(cite.formula)}), which does not match ${formatFormula(formula)}.`,
          };
        }
        return { ok: true, message: `Valid reiteration of line ${lArgs.lines[0]}.` };
      }

      case 'andI': {
        const lArgs = asLineArgs(args, 2, '∧I');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const [m, n] = [lArgs.lines[0]!, lArgs.lines[1]!];
        const c1 = checkLineCitable(m, lineNo);
        if (!c1.ok) return { ok: false, message: c1.error };
        const c2 = checkLineCitable(n, lineNo);
        if (!c2.ok) return { ok: false, message: c2.error };
        if (formula.kind !== 'bin' || formula.op !== 'and') {
          return { ok: false, message: `∧I must produce a conjunction (φ ∧ ψ), not ${formatFormula(formula)}.` };
        }
        const matchOrder =
          (formulaEquals(formula.left, c1.formula) && formulaEquals(formula.right, c2.formula)) ||
          (formulaEquals(formula.left, c2.formula) && formulaEquals(formula.right, c1.formula));
        if (!matchOrder) {
          return {
            ok: false,
            message: `∧I(${m}, ${n}) combines ${formatFormula(c1.formula)} and ${formatFormula(c2.formula)}, which does not form ${formatFormula(formula)}.`,
          };
        }
        return { ok: true, message: 'Valid ∧I.' };
      }

      case 'andE': {
        const lArgs = asLineArgs(args, 1, '∧E');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const m = lArgs.lines[0]!;
        const c = checkLineCitable(m, lineNo);
        if (!c.ok) return { ok: false, message: c.error };
        if (c.formula.kind !== 'bin' || c.formula.op !== 'and') {
          return {
            ok: false,
            message: `∧E(${m}) requires line ${m} to be a conjunction (φ ∧ ψ), but it is ${formatFormula(c.formula)}.`,
          };
        }
        if (!formulaEquals(c.formula.left, formula) && !formulaEquals(c.formula.right, formula)) {
          return {
            ok: false,
            message: `∧E(${m}) on ${formatFormula(c.formula)} can only derive ${formatFormula(c.formula.left)} or ${formatFormula(c.formula.right)}.`,
          };
        }
        return { ok: true, message: 'Valid ∧E.' };
      }

      case 'impE': {
        const lArgs = asLineArgs(args, 2, '→E');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const [m, n] = [lArgs.lines[0]!, lArgs.lines[1]!];
        const c1 = checkLineCitable(m, lineNo);
        if (!c1.ok) return { ok: false, message: c1.error };
        const c2 = checkLineCitable(n, lineNo);
        if (!c2.ok) return { ok: false, message: c2.error };

        const tryMatch = (imp: Formula, ant: Formula): boolean =>
          imp.kind === 'bin' &&
          imp.op === 'imp' &&
          formulaEquals(imp.left, ant) &&
          formulaEquals(imp.right, formula);

        if (tryMatch(c1.formula, c2.formula) || tryMatch(c2.formula, c1.formula)) {
          return { ok: true, message: 'Valid →E (modus ponens).' };
        }
        return {
          ok: false,
          message: `→E(${m}, ${n}) needs an implication φ → ψ and its antecedent φ, deriving ψ (lines ${m} and ${n} are ${formatFormula(c1.formula)} and ${formatFormula(c2.formula)}).`,
        };
      }

      case 'impI': {
        const range = asSingleBoxRange(args, '→I');
        if (!range.ok) return { ok: false, message: range.error };
        const bCheck = checkSingleBox(range.start, range.end, lineNo, depth, '→I');
        if (!bCheck.ok) return { ok: false, message: bCheck.error };

        if (formula.kind !== 'bin' || formula.op !== 'imp') {
          return {
            ok: false,
            message: `→I(${range.start}–${range.end}) must derive an implication (${formatFormula(bCheck.asmFormula)} → ${formatFormula(bCheck.endFormula)}), not ${formatFormula(formula)}.`,
          };
        }
        if (!formulaEquals(formula.left, bCheck.asmFormula) || !formulaEquals(formula.right, bCheck.endFormula)) {
          return {
            ok: false,
            message: `Box ${range.start}–${range.end} assumes ${formatFormula(bCheck.asmFormula)} and ends with ${formatFormula(bCheck.endFormula)}, so →I derives ${formatFormula({ kind: 'bin', op: 'imp', left: bCheck.asmFormula, right: bCheck.endFormula })}.`,
          };
        }
        return { ok: true, message: 'Valid →I.' };
      }

      case 'orI': {
        const lArgs = asLineArgs(args, 1, '∨I');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const m = lArgs.lines[0]!;
        const c = checkLineCitable(m, lineNo);
        if (!c.ok) return { ok: false, message: c.error };
        if (formula.kind !== 'bin' || formula.op !== 'or') {
          return { ok: false, message: `∨I(${m}) must derive a disjunction (φ ∨ ψ), not ${formatFormula(formula)}.` };
        }
        if (!formulaEquals(formula.left, c.formula) && !formulaEquals(formula.right, c.formula)) {
          return {
            ok: false,
            message: `∨I(${m}) requires one side of ${formatFormula(formula)} to be line ${m} (${formatFormula(c.formula)}).`,
          };
        }
        return { ok: true, message: 'Valid ∨I.' };
      }

      case 'orE': {
        const oArgs = asOrEArgs(args);
        if (!oArgs.ok) return { ok: false, message: oArgs.error };
        const disjCite = checkLineCitable(oArgs.disjLine, lineNo);
        if (!disjCite.ok) return { ok: false, message: disjCite.error };
        if (disjCite.formula.kind !== 'bin' || disjCite.formula.op !== 'or') {
          return {
            ok: false,
            message: `∨E: line ${oArgs.disjLine} must be a disjunction (φ ∨ ψ), but it is ${formatFormula(disjCite.formula)}.`,
          };
        }
        const leftDisj = disjCite.formula.left;
        const rightDisj = disjCite.formula.right;
        const currentParentId = getCurrentBoxId();

        const b1 = boxes.find((b) => b.start === oArgs.box1.start && b.end === oArgs.box1.end);
        if (!b1 || !b1.closed || b1.depth !== depth + 1 || b1.parentBoxId !== currentParentId) {
          return {
            ok: false,
            message: `∨E: first box ${oArgs.box1.start}–${oArgs.box1.end} must be a complete closed box directly inside the current scope.`,
          };
        }
        const b2 = boxes.find((b) => b.start === oArgs.box2.start && b.end === oArgs.box2.end);
        if (!b2 || !b2.closed || b2.depth !== depth + 1 || b2.parentBoxId !== currentParentId) {
          return {
            ok: false,
            message: `∨E: second box ${oArgs.box2.start}–${oArgs.box2.end} must be a complete closed box directly inside the current scope.`,
          };
        }
        if (b1.id === b2.id) {
          return { ok: false, message: '∨E requires two distinct boxes — one for each disjunct.' };
        }

        // The two boxes must immediately precede lineNo back-to-back
        const contiguous =
          (b1.end === b2.start - 1 && b2.end === lineNo - 1) ||
          (b2.end === b1.start - 1 && b1.end === lineNo - 1);
        if (!contiguous) {
          return {
            ok: false,
            message: `∨E boxes ${b1.start}–${b1.end} and ${b2.start}–${b2.end} must appear side-by-side immediately before line ${lineNo}.`,
          };
        }

        const asm1 = parsedFormulas[b1.start - 1];
        const end1 = parsedFormulas[b1.end - 1];
        const asm2 = parsedFormulas[b2.start - 1];
        const end2 = parsedFormulas[b2.end - 1];
        if (!asm1 || !end1 || !asm2 || !end2) {
          return { ok: false, message: '∨E boxes contain an unparseable formula.' };
        }

        if (!formulaEquals(asm1, leftDisj)) {
          return {
            ok: false,
            message: `∨E: the first box must assume ${formatFormula(leftDisj)} (left disjunct of line ${oArgs.disjLine}), not ${formatFormula(asm1)}.`,
          };
        }
        if (!formulaEquals(asm2, rightDisj)) {
          return {
            ok: false,
            message: `∨E: the second box must assume ${formatFormula(rightDisj)} (right disjunct of line ${oArgs.disjLine}), not ${formatFormula(asm2)}.`,
          };
        }
        if (!formulaEquals(end1, formula)) {
          return {
            ok: false,
            message: `∨E: the first box (${b1.start}–${b1.end}) ends with ${formatFormula(end1)}, which must match the conclusion ${formatFormula(formula)}.`,
          };
        }
        if (!formulaEquals(end2, formula)) {
          return {
            ok: false,
            message: `∨E: the second box (${b2.start}–${b2.end}) ends with ${formatFormula(end2)}, which must match the conclusion ${formatFormula(formula)}.`,
          };
        }
        return { ok: true, message: 'Valid ∨E (case split).' };
      }

      case 'notI': {
        const range = asSingleBoxRange(args, '¬I');
        if (!range.ok) return { ok: false, message: range.error };
        const bCheck = checkSingleBox(range.start, range.end, lineNo, depth, '¬I');
        if (!bCheck.ok) return { ok: false, message: bCheck.error };

        if (bCheck.endFormula.kind !== 'const' || bCheck.endFormula.value !== false) {
          return {
            ok: false,
            message: `¬I(${range.start}–${range.end}) requires the box to end in ⊥, but line ${range.end} is ${formatFormula(bCheck.endFormula)}.`,
          };
        }
        const expected: Formula = { kind: 'not', operand: bCheck.asmFormula };
        if (!formulaEquals(formula, expected)) {
          return {
            ok: false,
            message: `¬I(${range.start}–${range.end}) from assumption ${formatFormula(bCheck.asmFormula)} derives ${formatFormula(expected)}, not ${formatFormula(formula)}.`,
          };
        }
        return { ok: true, message: 'Valid ¬I.' };
      }

      case 'notE': {
        const lArgs = asLineArgs(args, 2, displayName);
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const [m, n] = [lArgs.lines[0]!, lArgs.lines[1]!];
        const c1 = checkLineCitable(m, lineNo);
        if (!c1.ok) return { ok: false, message: c1.error };
        const c2 = checkLineCitable(n, lineNo);
        if (!c2.ok) return { ok: false, message: c2.error };

        if (formula.kind !== 'const' || formula.value !== false) {
          return { ok: false, message: `${displayName}(${m}, ${n}) must derive ⊥, not ${formatFormula(formula)}.` };
        }
        const contradicts =
          (c2.formula.kind === 'not' && formulaEquals(c2.formula.operand, c1.formula)) ||
          (c1.formula.kind === 'not' && formulaEquals(c1.formula.operand, c2.formula));
        if (!contradicts) {
          return {
            ok: false,
            message: `${displayName}(${m}, ${n}) needs a formula φ and its negation ¬φ, but lines ${m} and ${n} are ${formatFormula(c1.formula)} and ${formatFormula(c2.formula)}.`,
          };
        }
        return { ok: true, message: `Valid ${displayName}.` };
      }

      case 'notnotE': {
        const lArgs = asLineArgs(args, 1, '¬¬E');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const m = lArgs.lines[0]!;
        const c = checkLineCitable(m, lineNo);
        if (!c.ok) return { ok: false, message: c.error };
        if (
          c.formula.kind === 'not' &&
          c.formula.operand.kind === 'not' &&
          formulaEquals(c.formula.operand.operand, formula)
        ) {
          return { ok: true, message: 'Valid ¬¬E.' };
        }
        return {
          ok: false,
          message: `¬¬E(${m}) expects line ${m} to be ¬¬(${formatFormula(formula)}), but it is ${formatFormula(c.formula)}.`,
        };
      }

      case 'botE': {
        const lArgs = asLineArgs(args, 1, '⊥E');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const m = lArgs.lines[0]!;
        const c = checkLineCitable(m, lineNo);
        if (!c.ok) return { ok: false, message: c.error };
        if (c.formula.kind !== 'const' || c.formula.value !== false) {
          return {
            ok: false,
            message: `⊥E(${m}) requires line ${m} to be ⊥, but it is ${formatFormula(c.formula)}.`,
          };
        }
        return { ok: true, message: 'Valid ⊥E.' };
      }

      case 'notnotI': {
        const lArgs = asLineArgs(args, 1, '¬¬I');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const m = lArgs.lines[0]!;
        const c = checkLineCitable(m, lineNo);
        if (!c.ok) return { ok: false, message: c.error };
        const expected: Formula = { kind: 'not', operand: { kind: 'not', operand: c.formula } };
        if (!formulaEquals(formula, expected)) {
          return {
            ok: false,
            message: `¬¬I(${m}) derives ${formatFormula(expected)}, not ${formatFormula(formula)}.`,
          };
        }
        return { ok: true, message: 'Valid ¬¬I (derived).' };
      }

      case 'MT': {
        const lArgs = asLineArgs(args, 2, 'MT');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const [m, n] = [lArgs.lines[0]!, lArgs.lines[1]!];
        const c1 = checkLineCitable(m, lineNo);
        if (!c1.ok) return { ok: false, message: c1.error };
        const c2 = checkLineCitable(n, lineNo);
        if (!c2.ok) return { ok: false, message: c2.error };

        const tryMT = (imp: Formula, negConseq: Formula): boolean =>
          imp.kind === 'bin' &&
          imp.op === 'imp' &&
          negConseq.kind === 'not' &&
          formulaEquals(negConseq.operand, imp.right) &&
          formula.kind === 'not' &&
          formulaEquals(formula.operand, imp.left);

        if (tryMT(c1.formula, c2.formula) || tryMT(c2.formula, c1.formula)) {
          return { ok: true, message: 'Valid MT (modus tollens).' };
        }
        return {
          ok: false,
          message: `MT(${m}, ${n}) needs φ → ψ and ¬ψ to derive ¬φ (lines ${m} and ${n} are ${formatFormula(c1.formula)} and ${formatFormula(c2.formula)}).`,
        };
      }

      case 'PC': {
        const range = asSingleBoxRange(args, 'PC');
        if (!range.ok) return { ok: false, message: range.error };
        const bCheck = checkSingleBox(range.start, range.end, lineNo, depth, 'PC');
        if (!bCheck.ok) return { ok: false, message: bCheck.error };

        if (bCheck.endFormula.kind !== 'const' || bCheck.endFormula.value !== false) {
          return {
            ok: false,
            message: `PC(${range.start}–${range.end}) requires the box to end in ⊥, but line ${range.end} is ${formatFormula(bCheck.endFormula)}.`,
          };
        }
        if (bCheck.asmFormula.kind !== 'not' || !formulaEquals(bCheck.asmFormula.operand, formula)) {
          return {
            ok: false,
            message: `PC(${range.start}–${range.end}) to prove ${formatFormula(formula)} must assume ¬${formatFormula(formula)} at line ${range.start}, not ${formatFormula(bCheck.asmFormula)}.`,
          };
        }
        return { ok: true, message: 'Valid PC (proof by contradiction).' };
      }

      case 'iffI': {
        const lArgs = asLineArgs(args, 2, '↔I');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const [m, n] = [lArgs.lines[0]!, lArgs.lines[1]!];
        const c1 = checkLineCitable(m, lineNo);
        if (!c1.ok) return { ok: false, message: c1.error };
        const c2 = checkLineCitable(n, lineNo);
        if (!c2.ok) return { ok: false, message: c2.error };

        if (formula.kind !== 'bin' || formula.op !== 'iff') {
          return { ok: false, message: `↔I(${m}, ${n}) must derive a biconditional (φ ↔ ψ).` };
        }
        const fwd: Formula = { kind: 'bin', op: 'imp', left: formula.left, right: formula.right };
        const bwd: Formula = { kind: 'bin', op: 'imp', left: formula.right, right: formula.left };
        const ok =
          (formulaEquals(c1.formula, fwd) && formulaEquals(c2.formula, bwd)) ||
          (formulaEquals(c1.formula, bwd) && formulaEquals(c2.formula, fwd));
        if (!ok) {
          return {
            ok: false,
            message: `↔I(${m}, ${n}) needs ${formatFormula(fwd)} and ${formatFormula(bwd)}.`,
          };
        }
        return { ok: true, message: 'Valid ↔I.' };
      }

      case 'iffE': {
        const lArgs = asLineArgs(args, 2, '↔E');
        if (!lArgs.ok) return { ok: false, message: lArgs.error };
        const [m, n] = [lArgs.lines[0]!, lArgs.lines[1]!];
        const c1 = checkLineCitable(m, lineNo);
        if (!c1.ok) return { ok: false, message: c1.error };
        const c2 = checkLineCitable(n, lineNo);
        if (!c2.ok) return { ok: false, message: c2.error };

        const tryIffE = (bic: Formula, side: Formula): boolean =>
          bic.kind === 'bin' &&
          bic.op === 'iff' &&
          ((formulaEquals(bic.left, side) && formulaEquals(bic.right, formula)) ||
            (formulaEquals(bic.right, side) && formulaEquals(bic.left, formula)));

        if (tryIffE(c1.formula, c2.formula) || tryIffE(c2.formula, c1.formula)) {
          return { ok: true, message: 'Valid ↔E.' };
        }
        return {
          ok: false,
          message: `↔E(${m}, ${n}) needs φ ↔ ψ and one side (φ or ψ) to derive the other.`,
        };
      }
    }
  }

  const allLinesOk = lines.length > 0 && results.every((r) => r.ok);
  const hasOpenBoxes = openStack.length > 0;

  let complete = false;
  let summary = '';

  if (lines.length === 0) {
    summary = 'Empty proof — add lines to begin.';
  } else if (!allLinesOk) {
    const firstBad = results.find((r) => !r.ok)!;
    summary = `Line ${firstBad.lineNumber}: ${firstBad.message}`;
  } else if (hasOpenBoxes) {
    const top = openStack[openStack.length - 1]!;
    summary = `Box starting at line ${top.start} is still open — close all boxes before finishing.`;
  } else if (sequent) {
    const goalRes = parseFormula(sequent.conclusion);
    if (!goalRes.ok) {
      summary = `Invalid goal formula: ${goalRes.error}`;
    } else {
      const lastLine = lines[lines.length - 1]!;
      const lastFormula = parsedFormulas[lines.length - 1];
      if (lastLine.depth === 0 && lastFormula && formulaEquals(lastFormula, goalRes.formula)) {
        complete = true;
        summary = `Proof complete ✓ (${formatFormula(goalRes.formula)} proved).`;
      } else {
        summary = `All lines valid so far — still need to reach goal ${formatFormula(goalRes.formula)} at top level.`;
      }
    }
  } else {
    complete = true;
    summary = 'All lines valid ✓.';
  }

  return { lines: results, boxes, allLinesOk, complete, summary };
}

/**
 * Parses a pasted plain-text Fitch proof into ProofLine[].
 * Supports optional leading line numbers ("1."), vertical bars ("| ", "│ ") or
 * 2-space indentation for box depth, and 2+ spaces or tabs separating formula & justification.
 */
export function parseTextProof(text: string): ProofLine[] {
  const rawLines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  const out: ProofLine[] = [];

  for (const raw of rawLines) {
    let s = raw;
    // Strip optional leading line number like "1." or "12)" or "3 "
    const numMatch = s.match(/^\s*\d+[.)]?\s+(.*)$/);
    if (numMatch) {
      s = numMatch[1]!;
    }

    // Count box depth from '|' / '│' prefixes OR leading 2-space indents
    let depth = 0;
    const barMatch = s.match(/^([\s|│]+)(.*)$/);
    if (barMatch && /[|│]/.test(barMatch[1]!)) {
      depth = (barMatch[1]!.match(/[|│]/g) ?? []).length;
      s = barMatch[2]!.trim();
    } else {
      const spaceMatch = s.match(/^(\s*)(.*)$/);
      if (spaceMatch) {
        depth = Math.floor(spaceMatch[1]!.replace(/\t/g, '  ').length / 2);
        s = spaceMatch[2]!.trim();
      }
    }

    // Split formula and justification by tab or 2+ spaces, or fall back to trailing rule token
    let formula = s;
    let justification = '';
    const splitMatch = s.match(/^(.*?)(?:\t+|\s{2,})([^\s].*)$/);
    if (splitMatch) {
      formula = splitMatch[1]!.trim();
      justification = splitMatch[2]!.trim();
    } else {
      // Fallback: last token if it parses as a justification
      const lastSpace = s.lastIndexOf(' ');
      if (lastSpace > 0) {
        const candidateJust = s.slice(lastSpace + 1).trim();
        if (parseJustification(candidateJust).ok) {
          formula = s.slice(0, lastSpace).trim();
          justification = candidateJust;
        }
      }
    }

    out.push({ depth, formula, justification });
  }

  return out;
}

/** Canonical names of the rules cited in a proof (unparseable justifications are skipped). */
export function rulesUsed(lines: ProofLine[]): Set<string> {
  const used = new Set<string>();
  for (const line of lines) {
    const parsed = parseJustification(line.justification);
    if (parsed.ok) used.add(parsed.value.rule);
  }
  return used;
}
