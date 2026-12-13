/**
 * Small, safe expression engine.
 *
 * A2S never calls `eval` or `new Function`. This parser accepts numbers,
 * variable names, arithmetic, comparisons, a ternary conditional and a fixed
 * list of mathematical functions. It is enough for declarative model equations
 * and it cannot reach the host environment.
 */

export type ExpressionScope = Record<string, number | boolean>;

type Node =
  | {type: "number"; value: number}
  | {type: "variable"; name: string}
  | {type: "unary"; operator: string; operand: Node}
  | {type: "binary"; operator: string; left: Node; right: Node}
  | {type: "conditional"; test: Node; yes: Node; no: Node}
  | {type: "call"; name: string; args: Node[]};

export const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  tau: Math.PI * 2,
  e: Math.E,
  k_B: 1.380649e-23,
  N_A: 6.02214076e23,
  R: 8.314462618,
  R_LATM: 0.082057366,
  c: 299792458,
  h: 6.62607015e-34,
  hbar: 1.054571817e-34,
  G: 6.6743e-11,
  g: 9.80665,
  sigma: 5.670374419e-8,
  F: 96485.33212,
  e_charge: 1.602176634e-19,
  m_e: 9.1093837015e-31,
  m_p: 1.67262192369e-27,
  u: 1.6605390666e-27,
  Rydberg: 10973731.568,
  a0: 5.29177210903e-11,
  epsilon0: 8.8541878128e-12,
  mu0: 1.25663706212e-6,
  AU: 1.495978707e11,
  ly: 9.4607304725808e15,
  pc: 3.0856775814913673e16,
  M_sun: 1.98847e30,
  M_earth: 5.9722e24,
  R_earth: 6.371e6,
  year_s: 31557600,
};

const FUNCTIONS: Record<string, {arity: number | [number, number]; fn: (...args: number[]) => number}> = {
  abs: {arity: 1, fn: Math.abs},
  acos: {arity: 1, fn: Math.acos},
  asin: {arity: 1, fn: Math.asin},
  atan: {arity: 1, fn: Math.atan},
  atan2: {arity: 2, fn: Math.atan2},
  ceil: {arity: 1, fn: Math.ceil},
  clamp: {arity: 3, fn: (x, lo, hi) => Math.min(hi, Math.max(lo, x))},
  cos: {arity: 1, fn: Math.cos},
  cosh: {arity: 1, fn: Math.cosh},
  deg: {arity: 1, fn: (x) => (x * 180) / Math.PI},
  exp: {arity: 1, fn: Math.exp},
  expm1: {arity: 1, fn: Math.expm1},
  floor: {arity: 1, fn: Math.floor},
  gcd: {arity: 2, fn: (a, b) => {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y) [x, y] = [y, x % y];
    return x;
  }},
  lcm: {arity: 2, fn: (a, b) => {
    const gcd = (p: number, q: number): number => (q ? gcd(q, p % q) : Math.abs(p));
    return Math.abs(Math.trunc(a) * Math.trunc(b)) / gcd(a, b);
  }},
  factorial: {arity: 1, fn: (n) => {
    const value = Math.trunc(n);
    if (value < 0 || value > 170) throw new Error("Factorial input must be 0-170.");
    let total = 1;
    for (let index = 2; index <= value; index += 1) total *= index;
    return total;
  }},
  choose: {arity: 2, fn: (n, k) => {
    const top = Math.trunc(n);
    const bottom = Math.trunc(k);
    if (bottom < 0 || bottom > top) return 0;
    let total = 1;
    for (let index = 1; index <= bottom; index += 1) total = (total * (top - bottom + index)) / index;
    return total;
  }},
  modpow: {arity: 3, fn: (base, exponent, modulus) => {
    let b = Math.trunc(base) % Math.trunc(modulus);
    let e = Math.trunc(exponent);
    let m = Math.trunc(modulus);
    if (m === 0) throw new Error("modpow modulus must not be zero.");
    let result = 1;
    while (e > 0) {
      if (e % 2 === 1) result = (result * b) % m;
      e = Math.floor(e / 2);
      b = (b * b) % m;
    }
    return result;
  }},
  hypot: {arity: [2, 12], fn: (...args) => Math.hypot(...args)},
  if: {arity: 3, fn: (test, yes, no) => (test !== 0 ? yes : no)},
  ln: {arity: 1, fn: Math.log},
  log: {arity: [1, 2], fn: (x, base) => (base === undefined ? Math.log(x) : Math.log(x) / Math.log(base))},
  log2: {arity: 1, fn: Math.log2},
  log10: {arity: 1, fn: Math.log10},
  max: {arity: [2, 12], fn: (...args) => Math.max(...args)},
  min: {arity: [2, 12], fn: (...args) => Math.min(...args)},
  pow: {arity: 2, fn: Math.pow},
  rad: {arity: 1, fn: (x) => (x * Math.PI) / 180},
  round: {arity: [1, 2], fn: (x, digits = 0) => Number(x.toFixed(Math.max(0, Math.min(12, digits))))},
  sign: {arity: 1, fn: Math.sign},
  sin: {arity: 1, fn: Math.sin},
  sinh: {arity: 1, fn: Math.sinh},
  sqrt: {arity: 1, fn: Math.sqrt},
  step: {arity: 1, fn: (x) => (x > 0 ? 1 : 0)},
  tan: {arity: 1, fn: Math.tan},
  tanh: {arity: 1, fn: Math.tanh},
  trunc: {arity: 1, fn: Math.trunc},
};

export const FUNCTION_NAMES = Object.keys(FUNCTIONS);

type Token =
  | {type: "number"; value: number}
  | {type: "name"; value: string}
  | {type: "operator"; value: string}
  | {type: "punct"; value: string};

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if (/[0-9.]/.test(char)) {
      const match = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(source.slice(index));
      if (!match) throw new Error(`Bad number at ${index}.`);
      const value = Number(match[0]);
      if (!Number.isFinite(value)) throw new Error(`Bad number: ${match[0]}.`);
      tokens.push({type: "number", value});
      index += match[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(char)) {
      const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(index));
      if (!match) throw new Error(`Bad name at ${index}.`);
      tokens.push({type: "name", value: match[0]});
      index += match[0].length;
      continue;
    }
    const two = source.slice(index, index + 2);
    if (["<=", ">=", "==", "!=", "&&", "||"].includes(two)) {
      tokens.push({type: "operator", value: two});
      index += 2;
      continue;
    }
    if ("+-*/^%<>!?:".includes(char)) {
      tokens.push({type: "operator", value: char});
      index += 1;
      continue;
    }
    if ("(),".includes(char)) {
      tokens.push({type: "punct", value: char});
      index += 1;
      continue;
    }
    throw new Error(`Unexpected character "${char}".`);
  }
  return tokens;
}

class Parser {
  private position = 0;

  constructor(private readonly tokens: Token[]) {}

  parse(): Node {
    const node = this.parseConditional();
    if (this.position < this.tokens.length) {
      const token = this.tokens[this.position];
      throw new Error(`Unexpected token "${token.value}" in expression.`);
    }
    return node;
  }

  private peek(): Token | undefined {
    return this.tokens[this.position];
  }

  private eat(value?: string): Token {
    const token = this.tokens[this.position];
    if (!token) throw new Error("Unexpected end of expression.");
    if (value !== undefined && token.value !== value) {
      throw new Error(`Expected "${value}", got "${token.value}".`);
    }
    this.position += 1;
    return token;
  }

  private parseConditional(): Node {
    const test = this.parseBinary(0);
    const next = this.peek();
    if (next?.type === "operator" && next.value === "?") {
      this.eat("?");
      const yes = this.parseConditional();
      this.eat(":");
      const no = this.parseConditional();
      return {type: "conditional", test, yes, no};
    }
    return test;
  }

  private precedence(operator: string): number {
    switch (operator) {
      case "||":
        return 1;
      case "&&":
        return 2;
      case "==":
      case "!=":
      case "<":
      case "<=":
      case ">":
      case ">=":
        return 3;
      case "+":
      case "-":
        return 4;
      case "*":
      case "/":
      case "%":
        return 5;
      case "^":
        return 6;
      default:
        return -1;
    }
  }

  private parseBinary(minPrecedence: number): Node {
    let left = this.parseUnary();
    for (;;) {
      const token = this.peek();
      if (token?.type !== "operator") break;
      const precedence = this.precedence(token.value);
      if (precedence < minPrecedence) break;
      this.eat();
      const right = this.parseBinary(precedence + (token.value === "^" ? 0 : 1));
      left = {type: "binary", operator: token.value, left, right};
    }
    return left;
  }

  private parseUnary(): Node {
    const token = this.peek();
    if (token?.type === "operator" && (token.value === "-" || token.value === "+" || token.value === "!")) {
      this.eat();
      return {type: "unary", operator: token.value, operand: this.parseUnary()};
    }
    return this.parsePower();
  }

  private parsePower(): Node {
    const base = this.parsePrimary();
    const token = this.peek();
    if (token?.type === "operator" && token.value === "^") {
      this.eat();
      return {type: "binary", operator: "^", left: base, right: this.parseUnary()};
    }
    return base;
  }

  private parsePrimary(): Node {
    const token = this.peek();
    if (!token) throw new Error("Unexpected end of expression.");
    if (token.type === "number") {
      this.eat();
      return {type: "number", value: token.value};
    }
    if (token.type === "name") {
      this.eat();
      if (this.peek()?.value === "(") {
        this.eat("(");
        const args: Node[] = [];
        if (this.peek()?.value !== ")") {
          for (;;) {
            args.push(this.parseConditional());
            if (this.peek()?.value !== ",") break;
            this.eat(",");
          }
        }
        this.eat(")");
        return {type: "call", name: token.value, args};
      }
      return {type: "variable", name: token.value};
    }
    if (token.type === "punct" && token.value === "(") {
      this.eat("(");
      const node = this.parseConditional();
      this.eat(")");
      return node;
    }
    throw new Error(`Unexpected token "${token.value}".`);
  }
}

function evaluateNode(node: Node, scope: ExpressionScope): number {
  switch (node.type) {
    case "number":
      return node.value;
    case "variable": {
      if (node.name in scope) {
        const value = scope[node.name];
        return typeof value === "boolean" ? (value ? 1 : 0) : value;
      }
      if (node.name in CONSTANTS) return CONSTANTS[node.name];
      throw new Error(`Unknown symbol "${node.name}".`);
    }
    case "unary": {
      const value = evaluateNode(node.operand, scope);
      if (node.operator === "-") return -value;
      if (node.operator === "+") return value;
      return value === 0 ? 1 : 0;
    }
    case "binary": {
      if (node.operator === "&&") {
        return evaluateNode(node.left, scope) !== 0 && evaluateNode(node.right, scope) !== 0 ? 1 : 0;
      }
      if (node.operator === "||") {
        return evaluateNode(node.left, scope) !== 0 || evaluateNode(node.right, scope) !== 0 ? 1 : 0;
      }
      const left = evaluateNode(node.left, scope);
      const right = evaluateNode(node.right, scope);
      switch (node.operator) {
        case "+":
          return left + right;
        case "-":
          return left - right;
        case "*":
          return left * right;
        case "/":
          return left / right;
        case "%":
          return left % right;
        case "^":
          return left ** right;
        case "<":
          return left < right ? 1 : 0;
        case "<=":
          return left <= right ? 1 : 0;
        case ">":
          return left > right ? 1 : 0;
        case ">=":
          return left >= right ? 1 : 0;
        case "==":
          return left === right ? 1 : 0;
        case "!=":
          return left !== right ? 1 : 0;
        default:
          throw new Error(`Unknown operator "${node.operator}".`);
      }
    }
    case "conditional":
      return evaluateNode(node.test, scope) !== 0 ? evaluateNode(node.yes, scope) : evaluateNode(node.no, scope);
    case "call": {
      const definition = FUNCTIONS[node.name];
      if (!definition) throw new Error(`Unknown function "${node.name}".`);
      const args = node.args.map((arg) => evaluateNode(arg, scope));
      const [min, max] = Array.isArray(definition.arity) ? definition.arity : [definition.arity, definition.arity];
      if (args.length < min || args.length > max) {
        throw new Error(`Function "${node.name}" takes ${min === max ? min : `${min}-${max}`} arguments.`);
      }
      return definition.fn(...args);
    }
  }
}

const CACHE = new Map<string, Node>();
const MAX_EXPRESSION_LENGTH = 4000;

function parse(source: string): Node {
  if (source.length > MAX_EXPRESSION_LENGTH) throw new Error("Expression is too long.");
  const cached = CACHE.get(source);
  if (cached) return cached;
  const node = new Parser(tokenize(source)).parse();
  if (CACHE.size > 5000) CACHE.clear();
  CACHE.set(source, node);
  return node;
}

export function evaluateExpression(source: string, scope: ExpressionScope = {}): number {
  const value = evaluateNode(parse(source), scope);
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Expression "${source}" did not give a finite number.`);
  }
  return value;
}

export function compileExpression(source: string): (scope?: ExpressionScope) => number {
  const node = parse(source);
  return (scope = {}) => {
    const value = evaluateNode(node, scope);
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`Expression "${source}" did not give a finite number.`);
    }
    return value;
  };
}

export function expressionSymbols(source: string): string[] {
  const names = new Set<string>();
  const visit = (node: Node): void => {
    if (node.type === "variable") names.add(node.name);
    else if (node.type === "unary") visit(node.operand);
    else if (node.type === "binary") {
      visit(node.left);
      visit(node.right);
    } else if (node.type === "conditional") {
      visit(node.test);
      visit(node.yes);
      visit(node.no);
    } else if (node.type === "call") node.args.forEach(visit);
  };
  visit(parse(source));
  return [...names].filter((name) => !(name in CONSTANTS));
}

export function checkExpression(source: string): {ok: boolean; error?: string} {
  try {
    parse(source);
    return {ok: true};
  } catch (error) {
    return {ok: false, error: error instanceof Error ? error.message : String(error)};
  }
}
