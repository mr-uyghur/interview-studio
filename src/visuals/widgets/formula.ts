/**
 * Tiny arithmetic evaluator for lesson calculators: numbers, names, + - * / ^,
 * parentheses and min/max/ceil/floor/round/sqrt/log2/log10. No access to JS.
 */
const FUNCS: Record<string, (...a: number[]) => number> = {
  min: Math.min,
  max: Math.max,
  ceil: Math.ceil,
  floor: Math.floor,
  round: Math.round,
  sqrt: Math.sqrt,
  log2: Math.log2,
  log10: Math.log10,
};

export function evaluate(src: string, vars: Record<string, number>): number {
  const tokens = src.match(/\d+(?:\.\d+)?(?:e[+-]?\d+)?|[A-Za-z_]\w*|[-+*/^(),]|\S/g) ?? [];
  let i = 0;
  const fail = (why: string): never => {
    throw new Error(`Formula "${src}": ${why}`);
  };
  const eat = (t: string) => (tokens[i] === t ? (i++, true) : false);

  const atom = (): number => {
    const t = tokens[i++];
    if (t === undefined) return fail('unexpected end');
    if (t === '(') {
      const v = sum();
      if (!eat(')')) fail('missing )');
      return v;
    }
    if (t === '-') return -power();
    if (/^\d/.test(t)) return Number(t);
    if (/^[A-Za-z_]/.test(t)) {
      if (eat('(')) {
        const args = [sum()];
        while (eat(',')) args.push(sum());
        if (!eat(')')) fail('missing )');
        return (FUNCS[t] ?? fail(`unknown function ${t}`))(...args);
      }
      return t in vars ? vars[t] : fail(`unknown name ${t}`);
    }
    return fail(`unexpected "${t}"`);
  };
  const power = (): number => {
    const b = atom();
    return eat('^') ? b ** power() : b;
  };
  const product = (): number => {
    let v = power();
    for (;;) {
      if (eat('*')) v *= power();
      else if (eat('/')) v /= power();
      else return v;
    }
  };
  const sum = (): number => {
    let v = product();
    for (;;) {
      if (eat('+')) v += product();
      else if (eat('-')) v -= product();
      else return v;
    }
  };
  const out = sum();
  if (i < tokens.length) fail(`unexpected "${tokens[i]}"`);
  return out;
}

const DATA = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];

/** unit 'bytes' and 'seconds' pick a readable scale; anything else is a suffix. */
export function formatQuantity(n: number, unit = ''): string {
  if (!Number.isFinite(n)) return '—';
  const trim = (x: number) => (Math.abs(x) >= 100 ? Math.round(x).toLocaleString('en-US') : String(+x.toPrecision(3)));
  if (unit === 'bytes' || unit === 'bytes/s') {
    let k = 0;
    while (Math.abs(n) >= 1000 && k < DATA.length - 1) {
      n /= 1000;
      k++;
    }
    return `${trim(n)} ${DATA[k]}${unit === 'bytes/s' ? '/s' : ''}`;
  }
  if (unit === 'seconds') {
    if (n < 1e-3) return `${trim(n * 1e6)} µs`;
    if (n < 1) return `${trim(n * 1e3)} ms`;
    if (n < 120) return `${trim(n)} s`;
    if (n < 7200) return `${trim(n / 60)} min`;
    if (n < 172800) return `${trim(n / 3600)} h`;
    return `${trim(n / 86400)} days`;
  }
  const abs = Math.abs(n);
  const [d, s] = abs >= 1e12 ? [1e12, 'T'] : abs >= 1e9 ? [1e9, 'B'] : abs >= 1e6 ? [1e6, 'M'] : abs >= 1e4 ? [1e3, 'K'] : [1, ''];
  const body = `${trim(n / d)}${s}`;
  return unit === '$' ? `$${body}` : unit ? `${body}${unit.startsWith('/') || unit === '%' || unit === '×' ? '' : ' '}${unit}` : body;
}
