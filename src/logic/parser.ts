export type BinaryOp = 'and' | 'or' | 'imp' | 'iff' | 'nand';

export type Formula =
  | { kind: 'atom'; name: string }
  | { kind: 'const'; value: boolean }
  | { kind: 'not'; operand: Formula }
  | { kind: 'bin'; op: BinaryOp; left: Formula; right: Formula };

export interface ParseOptions {
  /** Exam-style convention: all binary connectives associate to the right. */
  allBinaryRightAssoc?: boolean;
}

export type ParseResult =
  | { ok: true; formula: Formula }
  | { ok: false; error: string; position?: number };

export type SequentParseResult =
  | { ok: true; premises: Formula[]; conclusion: Formula }
  | { ok: false; error: string };

export interface FormationNode {
  label: string;
  formula: string;
  kind: 'atom' | 'const' | 'not' | BinaryOp;
  children: FormationNode[];
}

export interface PrincipalConnectiveInfo {
  symbol: string;
  name: string;
  form: string;
}

type TokenKind =
  | 'atom'
  | 'const'
  | 'not'
  | 'and'
  | 'or'
  | 'imp'
  | 'iff'
  | 'nand'
  | 'lparen'
  | 'rparen'
  | 'eof';

interface Token {
  kind: TokenKind;
  text: string;
  pos: number;
  boolVal?: boolean;
}

const OP_SYMBOLS: Record<BinaryOp, string> = {
  nand: '↑',
  and: '∧',
  or: '∨',
  imp: '→',
  iff: '↔',
};

// Binding power (higher = binds tighter): ¬ > ↑ > ∧ > ∨ > → > ↔
const PREC: Record<BinaryOp, number> = {
  iff: 10,
  imp: 20,
  or: 30,
  and: 40,
  nand: 50,
};

const NOT_PREC = 60;

function isWordStart(ch: string): boolean {
  return /[a-zA-Z]/.test(ch);
}

function isWordCont(ch: string): boolean {
  return /[a-zA-Z0-9_']/.test(ch);
}

function tokenize(input: string): { ok: true; tokens: Token[] } | { ok: false; error: string; position: number } {
  const tokens: Token[] = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i]!;

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Grouping parentheses
    if (ch === '(' || ch === '[') {
      tokens.push({ kind: 'lparen', text: ch, pos: i });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']') {
      tokens.push({ kind: 'rparen', text: ch, pos: i });
      i++;
      continue;
    }

    // Unicode operators & constants
    if (ch === '¬') {
      tokens.push({ kind: 'not', text: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '∧') {
      tokens.push({ kind: 'and', text: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '∨') {
      tokens.push({ kind: 'or', text: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '→') {
      tokens.push({ kind: 'imp', text: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '↔') {
      tokens.push({ kind: 'iff', text: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '↑') {
      tokens.push({ kind: 'nand', text: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '⊤') {
      tokens.push({ kind: 'const', text: ch, pos: i, boolVal: true });
      i++;
      continue;
    }
    if (ch === '⊥') {
      tokens.push({ kind: 'const', text: ch, pos: i, boolVal: false });
      i++;
      continue;
    }

    // Multi-char ASCII operators
    const rest = input.slice(i);
    if (rest.startsWith('<->') || rest.startsWith('<=>')) {
      tokens.push({ kind: 'iff', text: rest.slice(0, 3), pos: i });
      i += 3;
      continue;
    }
    if (rest.startsWith('->') || rest.startsWith('=>')) {
      tokens.push({ kind: 'imp', text: rest.slice(0, 2), pos: i });
      i += 2;
      continue;
    }
    if (rest.startsWith('_|_')) {
      tokens.push({ kind: 'const', text: '_|_', pos: i, boolVal: false });
      i += 3;
      continue;
    }
    if (rest.startsWith('/\\') || rest.startsWith('&&')) {
      tokens.push({ kind: 'and', text: rest.slice(0, 2), pos: i });
      i += 2;
      continue;
    }
    if (rest.startsWith('\\/') || rest.startsWith('||')) {
      tokens.push({ kind: 'or', text: rest.slice(0, 2), pos: i });
      i += 2;
      continue;
    }
    if (rest.startsWith('~&') || rest.startsWith('!&')) {
      tokens.push({ kind: 'nand', text: rest.slice(0, 2), pos: i });
      i += 2;
      continue;
    }

    // Single-char ASCII operators
    if (ch === '~' || ch === '!' || ch === '-') {
      tokens.push({ kind: 'not', text: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '&' || ch === '^') {
      tokens.push({ kind: 'and', text: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '|') {
      tokens.push({ kind: 'or', text: ch, pos: i });
      i++;
      continue;
    }

    // Identifiers / constants / keyword operators
    if (isWordStart(ch)) {
      const start = i;
      i++;
      while (i < len && isWordCont(input[i]!)) {
        i++;
      }
      const word = input.slice(start, i);
      const lower = word.toLowerCase();

      if (word === 'T' || lower === 'top' || lower === 'true' || word === 'tt') {
        tokens.push({ kind: 'const', text: word, pos: start, boolVal: true });
      } else if (word === 'F' || lower === 'bot' || lower === 'false' || word === 'ff') {
        tokens.push({ kind: 'const', text: word, pos: start, boolVal: false });
      } else if (lower === 'not') {
        tokens.push({ kind: 'not', text: word, pos: start });
      } else if (lower === 'and') {
        tokens.push({ kind: 'and', text: word, pos: start });
      } else if (lower === 'or') {
        tokens.push({ kind: 'or', text: word, pos: start });
      } else if (lower === 'nand') {
        tokens.push({ kind: 'nand', text: word, pos: start });
      } else if (lower === 'imp' || lower === 'implies') {
        tokens.push({ kind: 'imp', text: word, pos: start });
      } else if (lower === 'iff') {
        tokens.push({ kind: 'iff', text: word, pos: start });
      } else if (/^[a-z][0-9_']*$/.test(word)) {
        tokens.push({ kind: 'atom', text: word, pos: start });
      } else {
        return {
          ok: false,
          error: `Invalid propositional atom "${word}". Use lowercase letters with optional digits or primes (e.g. p, q, r1, p').`,
          position: start,
        };
      }
      continue;
    }

    return {
      ok: false,
      error: `Unexpected character "${ch}" at position ${i + 1}.`,
      position: i,
    };
  }

  tokens.push({ kind: 'eof', text: '', pos: len });
  return { ok: true, tokens };
}

function isRightAssoc(op: BinaryOp, allRight: boolean): boolean {
  if (allRight) return true;
  return op === 'imp' || op === 'iff';
}

function peekInfixOp(tok: Token): BinaryOp | null {
  if (tok.kind === 'and' || tok.kind === 'or' || tok.kind === 'imp' || tok.kind === 'iff' || tok.kind === 'nand') {
    return tok.kind;
  }
  // Allow standalone lowercase 'v' ONLY in infix position as disjunction
  if (tok.kind === 'atom' && tok.text === 'v') {
    return 'or';
  }
  return null;
}

export function parseFormula(input: string, options: ParseOptions = {}): ParseResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: 'Formula cannot be empty.', position: 0 };
  }

  const lexed = tokenize(trimmed);
  if (!lexed.ok) {
    return lexed;
  }

  const tokens = lexed.tokens;
  const allRight = options.allBinaryRightAssoc ?? false;
  let idx = 0;

  const peek = (): Token => tokens[idx]!;
  const next = (): Token => tokens[idx++]!;

  function parseExpr(minBP: number): Formula {
    let left = parsePrefix();

    while (true) {
      const tok = peek();
      const op = peekInfixOp(tok);
      if (!op) break;

      const bp = PREC[op];
      if (bp < minBP) break;

      next();
      const nextMinBP = isRightAssoc(op, allRight) ? bp : bp + 1;
      const right = parseExpr(nextMinBP);
      left = { kind: 'bin', op, left, right };
    }

    return left;
  }

  function parsePrefix(): Formula {
    const tok = peek();
    if (tok.kind === 'atom') {
      next();
      return { kind: 'atom', name: tok.text };
    }
    if (tok.kind === 'const') {
      next();
      return { kind: 'const', value: tok.boolVal! };
    }
    if (tok.kind === 'not') {
      next();
      const operand = parseExpr(NOT_PREC);
      return { kind: 'not', operand };
    }
    if (tok.kind === 'lparen') {
      const openTok = next();
      if (peek().kind === 'rparen') {
        throw { error: `Empty parentheses at position ${openTok.pos + 1}.`, position: openTok.pos };
      }
      const inner = parseExpr(0);
      const closeTok = peek();
      if (closeTok.kind !== 'rparen') {
        throw {
          error: `Expected closing ")" matching "${openTok.text}" at position ${openTok.pos + 1}.`,
          position: closeTok.pos,
        };
      }
      const expectedClose = openTok.text === '[' ? ']' : ')';
      if (closeTok.text !== expectedClose) {
        throw {
          error: `Mismatched bracket "${closeTok.text}" at position ${closeTok.pos + 1}; expected "${expectedClose}".`,
          position: closeTok.pos,
        };
      }
      next();
      return inner;
    }
    if (tok.kind === 'eof') {
      throw { error: 'Unexpected end of formula — expected an atom, ⊤, ⊥, ¬, or "(".' , position: tok.pos };
    }
    throw {
      error: `Unexpected "${tok.text}" at position ${tok.pos + 1} — expected an atom, ⊤, ⊥, ¬, or "(".`,
      position: tok.pos,
    };
  }

  try {
    const formula = parseExpr(0);
    const trailing = peek();
    if (trailing.kind !== 'eof') {
      return {
        ok: false,
        error: `Unexpected "${trailing.text}" at position ${trailing.pos + 1}.`,
        position: trailing.pos,
      };
    }
    return { ok: true, formula };
  } catch (err) {
    const e = err as { error: string; position?: number };
    return { ok: false, error: e.error ?? 'Could not parse formula.', position: e.position };
  }
}

export function parseFormulaOrThrow(input: string, options?: ParseOptions): Formula {
  const res = parseFormula(input, options);
  if (!res.ok) {
    throw new Error(`Invalid formula "${input}": ${res.error}`);
  }
  return res.formula;
}

/**
 * Splits a sequent string like "p → q, ¬q ⊢ ¬p" or "⊢ p ∨ ¬p" into premises and conclusion.
 * Supports ⊢, |-, ⊨, |=.
 */
export function parseSequent(input: string): SequentParseResult {
  const turnstileMatch = input.match(/(⊢|\|-|⊨|\|=)/);
  if (!turnstileMatch || turnstileMatch.index === undefined) {
    return { ok: false, error: 'Sequent must contain a turnstile (⊢ or |-).' };
  }
  const lhs = input.slice(0, turnstileMatch.index).trim();
  const rhs = input.slice(turnstileMatch.index + turnstileMatch[0].length).trim();

  if (!rhs) {
    return { ok: false, error: 'Sequent must have a conclusion after the turnstile.' };
  }

  const concRes = parseFormula(rhs);
  if (!concRes.ok) {
    return { ok: false, error: `Invalid conclusion: ${concRes.error}` };
  }

  const premises: Formula[] = [];
  if (lhs.length > 0) {
    const parts = lhs.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
    for (const part of parts) {
      const pRes = parseFormula(part);
      if (!pRes.ok) {
        return { ok: false, error: `Invalid premise "${part}": ${pRes.error}` };
      }
      premises.push(pRes.formula);
    }
  }

  return { ok: true, premises, conclusion: concRes.formula };
}

/**
 * Checks whether every binary subexpression inside another connective has explicit parentheses.
 * Used for full-bracketing drills so pasting an unbracketed string does not pass.
 */
export function hasExplicitBracketing(input: string): boolean {
  const lexed = tokenize(input.trim());
  if (!lexed.ok) return false;
  const tokens = lexed.tokens;
  let idx = 0;

  const peek = (): Token => tokens[idx]!;
  const next = (): Token => tokens[idx++]!;

  // Parses a "bracketed unit": atom, const, (expr), or ¬unit
  function parseAtomOrGrouped(): boolean {
    const tok = peek();
    if (tok.kind === 'atom' || tok.kind === 'const') {
      next();
      return true;
    }
    if (tok.kind === 'not') {
      next();
      return parseAtomOrGrouped();
    }
    if (tok.kind === 'lparen') {
      next();
      if (!parseTop()) return false;
      if (peek().kind !== 'rparen') return false;
      next();
      return true;
    }
    return false;
  }

  // At each paren level (or root), at most ONE binary operator is allowed without extra parens.
  function parseTop(): boolean {
    if (!parseAtomOrGrouped()) return false;
    const op = peekInfixOp(peek());
    if (op) {
      next();
      if (!parseAtomOrGrouped()) return false;
      // A second binary operator at the same paren depth means missing brackets!
      if (peekInfixOp(peek())) return false;
    }
    return true;
  }

  return parseTop() && peek().kind === 'eof';
}

export function formulaEquals(a: Formula, b: Formula): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'atom':
      return b.kind === 'atom' && a.name === b.name;
    case 'const':
      return b.kind === 'const' && a.value === b.value;
    case 'not':
      return b.kind === 'not' && formulaEquals(a.operand, b.operand);
    case 'bin':
      return (
        b.kind === 'bin' &&
        a.op === b.op &&
        formulaEquals(a.left, b.left) &&
        formulaEquals(a.right, b.right)
      );
  }
}

/**
 * Pretty-prints with minimal brackets respecting standard Imperial precedence
 * (¬ > ↑ > ∧ > ∨ > → > ↔; → and ↔ right-assoc, ∧ and ∨ left-assoc).
 */
export function formatFormula(f: Formula, options: ParseOptions = {}): string {
  const allRight = options.allBinaryRightAssoc ?? false;

  function fmt(node: Formula, parentPrec: number, isRightChild: boolean, parentOp?: BinaryOp): string {
    switch (node.kind) {
      case 'atom':
        return node.name;
      case 'const':
        return node.value ? '⊤' : '⊥';
      case 'not': {
        const inner =
          node.operand.kind === 'bin'
            ? `(${fmt(node.operand, 0, false)})`
            : fmt(node.operand, NOT_PREC, false);
        return `¬${inner}`;
      }
      case 'bin': {
        const myPrec = PREC[node.op];
        const leftStr = fmt(node.left, myPrec, false, node.op);
        const rightStr = fmt(node.right, myPrec, true, node.op);
        const raw = `${leftStr} ${OP_SYMBOLS[node.op]} ${rightStr}`;

        let needsParens = myPrec < parentPrec;
        if (myPrec === parentPrec && parentOp) {
          if (parentOp !== node.op || node.op === 'nand') {
            needsParens = true;
          } else {
            const rightAssoc = isRightAssoc(node.op, allRight);
            // If right-assoc, left child of same op needs parens; if left-assoc, right child needs parens
            if (rightAssoc && !isRightChild) needsParens = true;
            if (!rightAssoc && isRightChild) needsParens = true;
          }
        }
        return needsParens ? `(${raw})` : raw;
      }
    }
  }

  return fmt(f, 0, false);
}

/**
 * Prints every binary operation wrapped in explicit parentheses.
 */
export function formatFullyBracketed(f: Formula): string {
  switch (f.kind) {
    case 'atom':
      return f.name;
    case 'const':
      return f.value ? '⊤' : '⊥';
    case 'not':
      return f.operand.kind === 'atom' || f.operand.kind === 'const'
        ? `¬${formatFullyBracketed(f.operand)}`
        : f.operand.kind === 'not'
          ? `¬(${formatFullyBracketed(f.operand)})`
          : `¬${formatFullyBracketed(f.operand)}`;
    case 'bin':
      return `(${formatFullyBracketed(f.left)} ${OP_SYMBOLS[f.op]} ${formatFullyBracketed(f.right)})`;
  }
}

export function getAtoms(f: Formula): string[] {
  const set = new Set<string>();
  function walk(node: Formula): void {
    switch (node.kind) {
      case 'atom':
        set.add(node.name);
        break;
      case 'const':
        break;
      case 'not':
        walk(node.operand);
        break;
      case 'bin':
        walk(node.left);
        walk(node.right);
        break;
    }
  }
  walk(f);
  return Array.from(set).sort();
}

export function getSubformulas(f: Formula): Formula[] {
  const seen = new Set<string>();
  const result: Formula[] = [];
  function walk(node: Formula): void {
    if (node.kind === 'not') {
      walk(node.operand);
    } else if (node.kind === 'bin') {
      walk(node.left);
      walk(node.right);
    }
    const key = formatFullyBracketed(node);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(node);
    }
  }
  walk(f);
  return result;
}

export function principalConnective(f: Formula): PrincipalConnectiveInfo {
  switch (f.kind) {
    case 'atom':
      return { symbol: f.name, name: 'none (atomic)', form: 'propositional atom' };
    case 'const':
      return {
        symbol: f.value ? '⊤' : '⊥',
        name: f.value ? 'verum (⊤)' : 'contradiction (⊥)',
        form: 'logical constant',
      };
    case 'not':
      return { symbol: '¬', name: 'negation (¬)', form: 'negation' };
    case 'bin':
      switch (f.op) {
        case 'and':
          return { symbol: '∧', name: 'conjunction (∧)', form: 'conjunction' };
        case 'or':
          return { symbol: '∨', name: 'disjunction (∨)', form: 'disjunction' };
        case 'imp':
          return { symbol: '→', name: 'implication (→)', form: 'implication (conditional)' };
        case 'iff':
          return { symbol: '↔', name: 'biconditional (↔)', form: 'biconditional' };
        case 'nand':
          return { symbol: '↑', name: 'Sheffer stroke (↑)', form: 'NAND (Sheffer stroke)' };
      }
  }
}

export function toFormationTree(f: Formula): FormationNode {
  const formula = formatFormula(f);
  switch (f.kind) {
    case 'atom':
      return { label: f.name, formula, kind: 'atom', children: [] };
    case 'const':
      return { label: f.value ? '⊤' : '⊥', formula, kind: 'const', children: [] };
    case 'not':
      return { label: '¬', formula, kind: 'not', children: [toFormationTree(f.operand)] };
    case 'bin':
      return {
        label: OP_SYMBOLS[f.op],
        formula,
        kind: f.op,
        children: [toFormationTree(f.left), toFormationTree(f.right)],
      };
  }
}
