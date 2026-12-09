export interface CalcLineResult {
  lineNumber: number;
  raw: string;
  variable?: string;
  expression: string;
  value: number | null;
  unit?: string;
  formatted: string;
  error?: string;
}

export interface CalcSheetResult {
  lines: CalcLineResult[];
  variables: Record<string, number>;
  totalNumeric: number;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

const KNOWN_UNITS = ['idr', 'rp', 'usd', 'eur', 'km', 'm', 'cm', 'kg', 'g', 'hrs', 'hr', 'h', 'pcs', 'unit'];

function detectCurrencyPrefix(expr: string): { cleaned: string; unit?: string } {
  const trimmed = expr.trim();
  if (/^Rp\.?\s*/i.test(trimmed)) {
    return { cleaned: trimmed.replace(/^Rp\.?\s*/i, ''), unit: 'Rp' };
  }
  if (/^\$\s*/.test(trimmed)) {
    return { cleaned: trimmed.replace(/^\$\s*/, ''), unit: '$' };
  }
  return { cleaned: trimmed };
}

function stripTrailingUnit(expr: string): { cleaned: string; unit?: string } {
  const match = expr.trim().match(/^(.+?)\s+([a-zA-Z]+)$/);
  if (match && KNOWN_UNITS.includes(match[2].toLowerCase())) {
    return { cleaned: match[1], unit: match[2] };
  }
  return { cleaned: expr };
}

function normalizePercentages(expr: string): string {
  // Convert "15% of 200" to "(15/100)*200" before tokenizing
  let next = expr.replace(/(\d+(?:\.\d+)?)\s*%\s*of\s+/gi, '($1/100)*');
  // Convert "100 + 10%" or "100 - 10%" to "100 + (100*(10/100))"
  next = next.replace(/(\b[a-zA-Z_]\w*|\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)\s*%/g, '$1 $2 ($1*($3/100))');
  // Convert standalone "25%" to "(25/100)"
  next = next.replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)');
  return next;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(input[i + 1] ?? ''))) {
      let numStr = '';
      while (i < input.length && (/\d|\.|_/.test(input[i]) || (input[i] === ',' && /\d{3}/.test(input.slice(i + 1, i + 4))))) {
        if (input[i] !== ',' && input[i] !== '_') numStr += input[i];
        i++;
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) throw new Error(`Invalid number: ${numStr}`);
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i];
        i++;
      }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected character: ${ch}`);
  }

  return tokens;
}

function evaluateTokens(tokens: Token[], vars: Record<string, number>): number {
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpression = (): number => parseAddSub();

  const parseAddSub = (): number => {
    let left = parseMulDiv();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { value: string }).value;
      const right = parseMulDiv();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseMulDiv = (): number => {
    let left = parsePower();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { value: string }).value;
      const right = parsePower();
      if (op === '/' && right === 0) throw new Error('Division by zero');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '-') {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '+') {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  };

  const callFunction = (name: string, args: number[]): number => {
    const fn = name.toLowerCase();
    if (args.length === 0) throw new Error(`${name}() requires at least one argument`);
    switch (fn) {
      case 'sum':
        return args.reduce((a, b) => a + b, 0);
      case 'avg':
      case 'mean':
        return args.reduce((a, b) => a + b, 0) / args.length;
      case 'min':
        return Math.min(...args);
      case 'max':
        return Math.max(...args);
      case 'round':
        return Math.round(args[0]);
      case 'floor':
        return Math.floor(args[0]);
      case 'ceil':
        return Math.ceil(args[0]);
      case 'abs':
        return Math.abs(args[0]);
      case 'sqrt':
        if (args[0] < 0) throw new Error('Cannot take sqrt of negative number');
        return Math.sqrt(args[0]);
      case 'pow':
        return Math.pow(args[0], args[1] ?? 1);
      default:
        throw new Error(`Unknown function: ${name}`);
    }
  };

  const parsePrimary = (): number => {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');

    if (tok.type === 'num') {
      consume();
      return tok.value;
    }

    if (tok.type === 'ident') {
      consume();
      if (peek()?.type === 'paren' && (peek() as { value: string }).value === '(') {
        consume();
        const args: number[] = [];
        if (!(peek()?.type === 'paren' && (peek() as { value: string }).value === ')')) {
          args.push(parseExpression());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpression());
          }
        }
        const closing = consume();
        if (!closing || closing.type !== 'paren' || closing.value !== ')') {
          throw new Error('Missing closing parenthesis');
        }
        return callFunction(tok.value, args);
      }
      if (tok.value in vars) {
        return vars[tok.value];
      }
      const lower = tok.value.toLowerCase();
      if (lower === 'pi') return Math.PI;
      if (lower === 'e') return Math.E;
      throw new Error(`Unknown variable: ${tok.value}`);
    }

    if (tok.type === 'paren' && tok.value === '(') {
      consume();
      const val = parseExpression();
      const closing = consume();
      if (!closing || closing.type !== 'paren' || closing.value !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      return val;
    }

    throw new Error('Invalid syntax');
  };

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens');
  }
  return result;
}

export function formatCalcValue(value: number, unit?: string): string {
  const rounded = Number.isInteger(value) ? value : Number(value.toFixed(4));
  const formattedNum = rounded.toLocaleString('en-US', { maximumFractionDigits: 4 });
  if (!unit) return formattedNum;
  if (unit === 'Rp' || unit === '$') return `${unit} ${formattedNum}`;
  return `${formattedNum} ${unit}`;
}

export function evaluateSafeExpression(
  expression: string,
  variables: Record<string, number> = {}
): { value: number; unit?: string; formatted: string } {
  const currency = detectCurrencyPrefix(expression);
  const unitInfo = stripTrailingUnit(currency.cleaned);
  const unit = currency.unit ?? unitInfo.unit;
  const normalized = normalizePercentages(unitInfo.cleaned);
  const tokens = tokenize(normalized);
  const value = evaluateTokens(tokens, variables);
  return { value, unit, formatted: formatCalcValue(value, unit) };
}

/**
 * Evaluates a multi-line calculation block with reactive variables and comment lines.
 */
export function evaluateCalculationSheet(source: string): CalcSheetResult {
  const rawLines = source.split(/\r?\n/);
  const variables: Record<string, number> = {};
  const lines: CalcLineResult[] = [];
  let totalNumeric = 0;

  rawLines.forEach((raw, index) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) {
      lines.push({
        lineNumber: index + 1,
        raw,
        expression: '',
        value: null,
        formatted: '',
      });
      return;
    }

    // Strip inline "= result" suffix so users can re-evaluate lines safely
    const withoutTrailingEq = trimmed.replace(/\s*=\s*(?:[^=]+)?$/, (full) => {
      const assignIdx = trimmed.indexOf('=');
      const lastEqIdx = trimmed.lastIndexOf('=');
      return assignIdx !== lastEqIdx ? '' : full;
    });

    const assignMatch = withoutTrailingEq.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    const variable = assignMatch?.[1];
    const expr = (assignMatch ? assignMatch[2] : trimmed).replace(/=\s*$/, '').trim();

    try {
      const evaluated = evaluateSafeExpression(expr, variables);
      if (variable) {
        variables[variable] = evaluated.value;
      }
      totalNumeric += evaluated.value;
      lines.push({
        lineNumber: index + 1,
        raw,
        variable,
        expression: expr,
        value: evaluated.value,
        unit: evaluated.unit,
        formatted: evaluated.formatted,
      });
    } catch (err) {
      lines.push({
        lineNumber: index + 1,
        raw,
        variable,
        expression: expr,
        value: null,
        formatted: '',
        error: err instanceof Error ? err.message : 'Calculation error',
      });
    }
  });

  return { lines, variables, totalNumeric };
}

/**
 * Evaluates an inline calculation trigger ending with "=" on the current editor line.
 * Returns the updated line text if evaluation succeeds, or null if not a math line.
 */
export function evaluateInlineCalculationLine(
  lineText: string,
  precedingText = ''
): string | null {
  const trimmed = lineText.trimEnd();
  if (!trimmed.endsWith('=')) return null;

  const vars = precedingText ? evaluateCalculationSheet(precedingText).variables : {};
  const withoutEq = trimmed.slice(0, -1).trim();
  if (!withoutEq) return null;

  try {
    const res = evaluateSafeExpression(withoutEq, vars);
    return `${trimmed} ${res.formatted}`;
  } catch {
    return null;
  }
}
