/**
 * ZIXU CALLATOR — Safe Recursive-Descent Mathematical Expression Parser
 * Zero eval() / Function() usage. Supports DEG/RAD, implicit multiplication,
 * unary minus, factorial, percentage, roots, powers, trig, inverse trig,
 * hyperbolic trig, logs, absolute value, and constants π and e.
 */

export type AngleMode = 'DEG' | 'RAD';

export interface EvalOptions {
  angleMode: AngleMode;
}

export type EvalResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

export interface FormatOptions {
  precision?: number;
  thousandsSeparator?: boolean;
  scientificNotation?: boolean;
}

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; name: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'postfix'; value: '!' | '%' }
  | { type: 'abs' };

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'log',
  'ln',
  'sqrt',
  'cbrt',
  'abs',
]);

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

function normalizeExpression(raw: string): string {
  return raw
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/∛/g, 'cbrt');
}

function tokenize(input: string): { ok: true; tokens: Token[] } | { ok: false; error: string } {
  const s = normalizeExpression(input);
  if (!s) {
    return { ok: false, error: 'Empty expression' };
  }

  const tokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];

    // Number literal (including scientific notation like 1.5e-4 or 2E6)
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      let seenDot = false;
      while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.')) {
        if (s[i] === '.') {
          if (seenDot) {
            return { ok: false, error: 'Invalid number format' };
          }
          seenDot = true;
        }
        numStr += s[i++];
      }
      if (numStr === '.') {
        return { ok: false, error: 'Invalid decimal point' };
      }
      // Scientific notation only when 'e'/'E' is followed by optional +/- and digits
      if (i < s.length && (s[i] === 'e' || s[i] === 'E')) {
        const next1 = s[i + 1];
        const next2 = s[i + 2];
        const hasSignedDigits =
          (next1 === '+' || next1 === '-') && next2 !== undefined && next2 >= '0' && next2 <= '9';
        const hasDigits = next1 !== undefined && next1 >= '0' && next1 <= '9';
        if (hasSignedDigits || hasDigits) {
          numStr += s[i++];
          if (s[i] === '+' || s[i] === '-') {
            numStr += s[i++];
          }
          while (i < s.length && s[i] >= '0' && s[i] <= '9') {
            numStr += s[i++];
          }
        }
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        return { ok: false, error: 'Number out of range' };
      }
      tokens.push({ type: 'number', value });
      continue;
    }

    // Identifiers (functions and constants)
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      let name = '';
      while (i < s.length && ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))) {
        name += s[i++].toLowerCase();
      }
      // Handle concatenated constants/functions like "pie" or "esin" greedily
      if (FUNCTIONS.has(name) || name in CONSTANTS) {
        tokens.push({ type: 'ident', name });
      } else {
        // Attempt greedy decomposition into known identifiers
        let pos = 0;
        while (pos < name.length) {
          let matched = '';
          for (const candidate of [...FUNCTIONS, ...Object.keys(CONSTANTS)].sort((a, b) => b.length - a.length)) {
            if (name.startsWith(candidate, pos)) {
              matched = candidate;
              break;
            }
          }
          if (!matched) {
            return { ok: false, error: `Unknown symbol "${name}"` };
          }
          tokens.push({ type: 'ident', name: matched });
          pos += matched.length;
        }
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === '!' || ch === '%') {
      tokens.push({ type: 'postfix', value: ch });
      i++;
      continue;
    }
    if (ch === '|') {
      tokens.push({ type: 'abs' });
      i++;
      continue;
    }

    return { ok: false, error: `Unexpected character "${ch}"` };
  }

  // Insert implicit multiplication tokens where mathematically natural:
  // 2pi -> 2*pi, 2(3) -> 2*(3), (2)(3) -> (2)*(3), 2sin(30) -> 2*sin(30), pi(2) -> pi*(2), 5!2 -> 5!*2
  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    const prev = expanded[expanded.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        prev.type === 'postfix' ||
        (prev.type === 'ident' && prev.name in CONSTANTS);
      const currStartsValue =
        curr.type === 'number' ||
        curr.type === 'lparen' ||
        curr.type === 'ident';
      if (prevEndsValue && currStartsValue) {
        expanded.push({ type: 'op', value: '*' });
      }
    }
    expanded.push(curr);
  }

  return { ok: true, tokens: expanded };
}

function factorial(n: number): number {
  if (n < 0 || !Number.isFinite(n)) {
    throw new Error('Factorial requires a non-negative integer');
  }
  if (Math.abs(n - Math.round(n)) > 1e-12) {
    throw new Error('Factorial requires an integer');
  }
  const intN = Math.round(n);
  if (intN > 170) {
    throw new Error('Result too large');
  }
  let res = 1;
  for (let i = 2; i <= intN; i++) {
    res *= i;
  }
  return res;
}

function cleanNearZero(value: number): number {
  if (Math.abs(value) < 1e-12) {
    return 0;
  }
  return value;
}

function applyFunction(name: string, arg: number, angleMode: AngleMode): number {
  const toRad = (x: number) => (angleMode === 'DEG' ? (x * Math.PI) / 180 : x);
  const fromRad = (x: number) => (angleMode === 'DEG' ? (x * 180) / Math.PI : x);

  switch (name) {
    case 'sin':
      return cleanNearZero(Math.sin(toRad(arg)));
    case 'cos':
      return cleanNearZero(Math.cos(toRad(arg)));
    case 'tan': {
      const rad = toRad(arg);
      if (Math.abs(Math.cos(rad)) < 1e-12) {
        throw new Error('Undefined (tangent asymptote)');
      }
      return cleanNearZero(Math.tan(rad));
    }
    case 'asin':
      if (arg < -1 || arg > 1) {
        throw new Error('Domain error: asin input must be between -1 and 1');
      }
      return cleanNearZero(fromRad(Math.asin(arg)));
    case 'acos':
      if (arg < -1 || arg > 1) {
        throw new Error('Domain error: acos input must be between -1 and 1');
      }
      return cleanNearZero(fromRad(Math.acos(arg)));
    case 'atan':
      return cleanNearZero(fromRad(Math.atan(arg)));
    case 'sinh':
      return cleanNearZero(Math.sinh(arg));
    case 'cosh':
      return cleanNearZero(Math.cosh(arg));
    case 'tanh':
      return cleanNearZero(Math.tanh(arg));
    case 'log':
      if (arg <= 0) {
        throw new Error('Domain error: log input must be > 0');
      }
      return Math.log10(arg);
    case 'ln':
      if (arg <= 0) {
        throw new Error('Domain error: ln input must be > 0');
      }
      return Math.log(arg);
    case 'sqrt':
      if (arg < 0) {
        throw new Error('Domain error: negative square root');
      }
      return Math.sqrt(arg);
    case 'cbrt':
      return Math.cbrt(arg);
    case 'abs':
      return Math.abs(arg);
    default:
      throw new Error(`Unknown function "${name}"`);
  }
}

/** Auto-closes unmatched opening parentheses for live preview calculations */
export function balanceParentheses(expr: string): string {
  let depth = 0;
  for (const ch of expr) {
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
  }
  return depth > 0 ? expr + ')'.repeat(depth) : expr;
}

export function evaluateExpression(
  expression: string,
  options: EvalOptions = { angleMode: 'DEG' },
  autoCloseParens = false,
): EvalResult {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { ok: false, error: 'Empty expression' };
  }

  const prepared = autoCloseParens ? balanceParentheses(trimmed) : trimmed;
  const tokRes = tokenize(prepared);
  if (!tokRes.ok) {
    return tokRes;
  }

  const tokens = tokRes.tokens;
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  // Grammar:
  // expr     := term (('+' | '-') term)*
  // term     := unary (('*' | '/') unary)*
  // unary    := ('+' | '-') unary | power
  // power    := postfix ('^' unary)?        (right-associative; handles -2^2 = -(2^2) and 2^-3)
  // postfix  := primary ('!' | '%')*
  // primary  := NUMBER | CONSTANT | FUNC '(' expr ')' | FUNC primary | '(' expr ')' | '|' expr '|'
  // Note: for percentage in "a + b%" or "a - b%", we handle standard math b% = b/100
  // while providing a dedicated helper when users want calculator-style additive percent.

  function parseExpr(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: '+' | '-' }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: '*' | '/' }).value;
      const right = parseUnary();
      if (op === '/') {
        if (Math.abs(right) === 0) {
          throw new Error('Cannot divide by zero');
        }
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseUnary(): number {
    const t = peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
      consume();
      const val = parseUnary();
      return t.value === '-' ? -val : val;
    }
    return parsePower();
  }

  function parsePower(): number {
    const base = parsePostfix();
    const t = peek();
    if (t?.type === 'op' && t.value === '^') {
      consume();
      const exponent = parseUnary();
      const result = Math.pow(base, exponent);
      if (!Number.isFinite(result)) {
        throw new Error('Math error (overflow or invalid power)');
      }
      return result;
    }
    return base;
  }

  function parsePostfix(): number {
    let value = parsePrimary();
    while (peek()?.type === 'postfix') {
      const p = consume() as { type: 'postfix'; value: '!' | '%' };
      if (p.value === '!') {
        value = factorial(value);
      } else {
        value = value / 100;
      }
    }
    return value;
  }

  function parsePrimary(): number {
    const t = peek();
    if (!t) {
      throw new Error('Incomplete expression');
    }

    if (t.type === 'number') {
      consume();
      return t.value;
    }

    if (t.type === 'ident') {
      consume();
      if (t.name in CONSTANTS) {
        return CONSTANTS[t.name];
      }
      if (FUNCTIONS.has(t.name)) {
        if (peek()?.type === 'lparen') {
          consume();
          const arg = parseExpr();
          if (peek()?.type !== 'rparen') {
            throw new Error('Missing closing parenthesis');
          }
          consume();
          return applyFunction(t.name, arg, options.angleMode);
        }
        // Allow shorthand like sin30 or sqrt9 or √16
        const arg = parseUnary();
        return applyFunction(t.name, arg, options.angleMode);
      }
      throw new Error(`Unknown identifier "${t.name}"`);
    }

    if (t.type === 'lparen') {
      consume();
      const val = parseExpr();
      if (peek()?.type !== 'rparen') {
        throw new Error('Missing closing parenthesis');
      }
      consume();
      return val;
    }

    if (t.type === 'abs') {
      consume();
      const val = parseExpr();
      if (peek()?.type !== 'abs') {
        throw new Error('Missing closing vertical bar');
      }
      consume();
      return Math.abs(val);
    }

    throw new Error('Invalid expression syntax');
  }

  try {
    const rawValue = parseExpr();
    if (pos < tokens.length) {
      return { ok: false, error: 'Unexpected trailing token' };
    }
    if (Number.isNaN(rawValue)) {
      return { ok: false, error: 'Math error' };
    }
    if (!Number.isFinite(rawValue)) {
      return { ok: false, error: 'Result out of range' };
    }
    // Clean IEEE-754 floating noise like 0.1 + 0.2 = 0.30000000000000004
    const normalized = Number(rawValue.toPrecision(12));
    return { ok: true, value: Object.is(normalized, -0) ? 0 : normalized };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid expression',
    };
  }
}

export function formatNumber(value: number, options: FormatOptions = {}): string {
  const { precision = 10, thousandsSeparator = true, scientificNotation = true } = options;

  if (!Number.isFinite(value)) {
    return 'Error';
  }
  if (value === 0) {
    return '0';
  }

  const absVal = Math.abs(value);
  const clampedPrecision = Math.max(2, Math.min(12, precision));

  if (scientificNotation && (absVal >= 1e12 || (absVal > 0 && absVal < 1e-7))) {
    return value
      .toExponential(Math.min(clampedPrecision, 8))
      .replace(/\.?0+e/, 'e')
      .replace('e+', 'e');
  }

  const fixed = Number(value.toPrecision(clampedPrecision));
  const str = fixed.toString();

  if (!thousandsSeparator || str.includes('e') || str.includes('E')) {
    return str;
  }

  const [intPart, decPart] = str.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function formatRawValue(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const cleaned = Number(value.toPrecision(12));
  return Object.is(cleaned, -0) ? '0' : cleaned.toString();
}
