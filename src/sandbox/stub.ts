import type { SupportedLanguage, VirtualFile } from './types';
import { toSnakeCase } from './harness';

/**
 * Turns a finished solution into a blank exercise: keeps the signatures and
 * docstring of the entry function (or class), drops bodies and helpers.
 */
export function makeStub(
  language: SupportedLanguage,
  file: VirtualFile,
  entryName: string
): VirtualFile {
  const content =
    language === 'python'
      ? stubPython(file.content, entryName)
      : stubTypeScript(file.content, entryName);
  return { ...file, content };
}

function stubPython(source: string, entry: string): string {
  const names = new Set([entry, toSnakeCase(entry)]);
  const lines = source.split('\n');
  const out: string[] = [];
  const indentOf = (s: string) => s.length - s.trimStart().length;

  const emitDef = (start: number): number => {
    const indent = indentOf(lines[start]);
    let i = start;
    // Signature may span lines; it ends at the first line whose code ends with ':'.
    while (i < lines.length && !/:\s*(#.*)?$/.test(lines[i])) i++;
    for (let k = start; k <= i; k++) out.push(lines[k]);
    i++;
    const doc = lines[i]?.trim() ?? '';
    if (doc.startsWith('"""')) {
      out.push(lines[i]);
      if (!(doc.length > 3 && doc.endsWith('"""'))) {
        do out.push(lines[++i]);
        while (i < lines.length - 1 && !lines[i].trim().endsWith('"""'));
      }
      i++;
    }
    const pad = ' '.repeat(indent + 4);
    out.push(`${pad}# Your code here`, `${pad}pass`, '');
    while (i < lines.length && (lines[i].trim() === '' || indentOf(lines[i]) > indent)) i++;
    return i;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const def = /^(?:async\s+)?def\s+(\w+)/.exec(line);
    const cls = /^class\s+(\w+)/.exec(line);
    // Plain data types belong to the question, not the answer: keep them whole.
    const isData = /^@dataclass/.test(line) || (cls && cls[1] !== entry && /\((Enum|IntEnum|NamedTuple|TypedDict|Exception|ValueError)\)/.test(line));
    if (isData) {
      out.push(line);
      i++;
      while (i < lines.length && (/^class\s/.test(lines[i]) && /^@/.test(lines[i - 1]) || lines[i].trim() === '' || indentOf(lines[i]) > 0)) out.push(lines[i++]);
    } else if (/^(from|import)\s/.test(line)) {
      out.push(line);
      i++;
    } else if (def && names.has(def[1])) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      i = emitDef(i);
    } else if (cls && cls[1] === entry) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      out.push(line);
      i++;
      while (i < lines.length && (lines[i].trim() === '' || indentOf(lines[i]) > 0)) {
        if (/^\s+def\s+/.test(lines[i]) && indentOf(lines[i]) === 4 && !/^\s+def\s+_(?!_init__)/.test(lines[i])) {
          i = emitDef(i);
        } else i++;
      }
    } else i++;
  }
  return out.join('\n').trimEnd() + '\n';
}

function stubTypeScript(source: string, entry: string): string {
  const matchBrace = (from: number): number => {
    let depth = 0;
    let quote = '';
    for (let i = from; i < source.length; i++) {
      const c = source[i];
      if (quote) {
        if (c === '\\') i++;
        else if (c === quote) quote = '';
      } else if (c === "'" || c === '"' || c === '`') quote = c;
      else if (c === '/' && source[i + 1] === '/') i = source.indexOf('\n', i);
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) return i;
      if (i < 0) break;
    }
    return source.length - 1;
  };
  /** The body brace is the first '{' outside parentheses whose line ends right after it. */
  const bodyBrace = (from: number): number => {
    let depth = 0;
    for (let i = from; i < source.length; i++) {
      const c = source[i];
      if (c === '(' || c === '<' || c === '[') depth++;
      else if (c === ')' || (c === '>' && source[i - 1] !== '=') || c === ']') depth--;
      else if (c === '{' && depth === 0 && /^\{[ \t]*(\/\/.*)?\n/.test(source.slice(i, i + 200))) return i;
    }
    return -1;
  };

  // A declaration runs until the next line that starts at column 0 without continuing it.
  const types = [...source.matchAll(/^(?:export )?(?:type|interface|enum) \w+.*\n(?:(?:[ \t]+.*|[}|&].*)\n)*/gm)].map((m) => m[0]);
  const head = types.length ? types.join('\n') + '\n' : '';

  const fn = new RegExp(`^(?:export )?function ${entry}\\b`, 'm').exec(source);
  if (fn) {
    const open = bodyBrace(fn.index);
    if (open > 0) return `${head}${source.slice(fn.index, open + 1)}\n  // Your code here\n  throw new Error('Not solved yet');\n}\n`;
  }
  const cls = new RegExp(`^(?:export )?class ${entry}\\b`, 'm').exec(source);
  if (cls) {
    const open = source.indexOf('{', cls.index);
    const end = matchBrace(open);
    let out = head + source.slice(cls.index, open + 1) + '\n';
    const body = source.slice(open + 1, end);
    const method = /^ {2}(?!private|#|if|for|while)(?:public |static |async )*(\w+)\([^\n]*\{[ \t]*$/gm;
    for (let m = method.exec(body); m; m = method.exec(body)) {
      out += `${m[0]}\n    // Your code here\n${m[1] === 'constructor' ? '' : "    throw new Error('Not solved yet');\n"}  }\n\n`;
    }
    return out.trimEnd() + '\n}\n';
  }
  return source;
}
