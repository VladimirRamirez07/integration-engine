/**
 * A small math-expression compiler, so f(x) can be typed as a string and turned
 * into a fast numeric function without using eval.
 *
 * It is a recursive-descent parser over the usual grammar (addition, then
 * multiplication, then right-associative exponentiation, then unary sign, then
 * primaries), compiling straight to a closure tree. It knows the variable x, the
 * constants pi and e, and the common unary functions. Anything it cannot parse
 * throws, so the UI can report a clear error instead of silently misbehaving.
 */
export type CompiledFunction = (x: number) => number;

const FUNCTIONS: Record<string, (v: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  exp: Math.exp,
  log: Math.log,
  ln: Math.log,
  log10: Math.log10,
  sqrt: Math.sqrt,
  abs: Math.abs,
  sign: Math.sign,
  floor: Math.floor,
  ceil: Math.ceil,
};

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

type Node = (x: number) => number;

type Token =
  | { kind: "num"; value: number }
  | { kind: "name"; value: string }
  | { kind: "op"; value: string };

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === " " || c === "\t") {
      i += 1;
      continue;
    }
    if ((c >= "0" && c <= "9") || c === ".") {
      let j = i + 1;
      while (j < src.length && /[0-9.eE+\-]/.test(src[j])) {
        // Allow exponent form like 1e-3, but stop a trailing sign that is an operator.
        if ((src[j] === "+" || src[j] === "-") && !(src[j - 1] === "e" || src[j - 1] === "E")) break;
        j += 1;
      }
      const num = Number(src.slice(i, j));
      if (!Number.isFinite(num)) throw new Error(`Invalid number: ${src.slice(i, j)}`);
      tokens.push({ kind: "num", value: num });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      let j = i + 1;
      while (j < src.length && /[a-zA-Z0-9_]/.test(src[j])) j += 1;
      tokens.push({ kind: "name", value: src.slice(i, j) });
      i = j;
      continue;
    }
    if ("+-*/^(),".includes(c)) {
      tokens.push({ kind: "op", value: c });
      i += 1;
      continue;
    }
    throw new Error(`Unexpected character: ${c}`);
  }
  return tokens;
}

/** Compile an expression in the variable x into a numeric function. */
export function compile(source: string): CompiledFunction {
  const tokens = tokenize(source);
  let pos = 0;

  const peek = (): Token | undefined => tokens[pos];
  const next = (): Token | undefined => tokens[pos++];

  function expect(value: string): void {
    const t = next();
    if (!t || t.kind !== "op" || t.value !== value) {
      throw new Error(`Expected "${value}"`);
    }
  }

  function parseExpression(): Node {
    let left = parseTerm();
    for (;;) {
      const t = peek();
      if (t?.kind === "op" && (t.value === "+" || t.value === "-")) {
        next();
        const right = parseTerm();
        const op = t.value;
        const l = left;
        left = op === "+" ? (x) => l(x) + right(x) : (x) => l(x) - right(x);
      } else break;
    }
    return left;
  }

  function parseTerm(): Node {
    let left = parseUnary();
    for (;;) {
      const t = peek();
      if (t?.kind === "op" && (t.value === "*" || t.value === "/")) {
        next();
        const right = parseUnary();
        const op = t.value;
        const l = left;
        left = op === "*" ? (x) => l(x) * right(x) : (x) => l(x) / right(x);
      } else break;
    }
    return left;
  }

  function parseUnary(): Node {
    const t = peek();
    if (t?.kind === "op" && (t.value === "+" || t.value === "-")) {
      next();
      const operand = parseUnary();
      return t.value === "-" ? (x) => -operand(x) : operand;
    }
    return parsePower();
  }

  function parsePower(): Node {
    const base = parsePrimary();
    const t = peek();
    if (t?.kind === "op" && t.value === "^") {
      next();
      const exponent = parseUnary(); // right-associative, allows -exp
      return (x) => Math.pow(base(x), exponent(x));
    }
    return base;
  }

  function parsePrimary(): Node {
    const t = next();
    if (!t) throw new Error("Unexpected end of expression");
    if (t.kind === "num") {
      const v = t.value;
      return () => v;
    }
    if (t.kind === "op" && t.value === "(") {
      const inner = parseExpression();
      expect(")");
      return inner;
    }
    if (t.kind === "name") {
      const name = t.value;
      if (peek()?.kind === "op" && peek()!.value === "(") {
        const fn = FUNCTIONS[name];
        if (!fn) throw new Error(`Unknown function: ${name}`);
        next(); // consume "("
        const arg = parseExpression();
        expect(")");
        return (x) => fn(arg(x));
      }
      if (name === "x") return (x) => x;
      if (name in CONSTANTS) {
        const v = CONSTANTS[name];
        return () => v;
      }
      throw new Error(`Unknown symbol: ${name}`);
    }
    throw new Error(`Unexpected token: ${t.value}`);
  }

  const fn = parseExpression();
  if (pos !== tokens.length) throw new Error("Unexpected trailing input");
  return fn;
}
