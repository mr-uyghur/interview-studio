import { transform } from 'sucrase';
import type { SupportedLanguage, VirtualFile } from './types';

const ENTRY_BASENAMES = ['solution', 'main', 'index', 'app'];

function getStem(filePath: string): string {
  const filename = filePath.split('/').pop() ?? filePath;
  const dotIdx = filename.lastIndexOf('.');
  return dotIdx === -1 ? filename.toLowerCase() : filename.slice(0, dotIdx).toLowerCase();
}

export function orderVirtualFiles(files: VirtualFile[]): VirtualFile[] {
  const indexed = files.map((file, index) => ({
    file,
    index,
    isEntry: ENTRY_BASENAMES.includes(getStem(file.path)),
  }));
  indexed.sort((a, b) => {
    if (a.isEntry !== b.isEntry) return a.isEntry ? 1 : -1;
    return a.index - b.index;
  });
  return indexed.map((item) => item.file);
}

/**
 * Strips TypeScript annotations via Sucrase and removes module-level
 * relative import/export syntax so multi-file VirtualFile[] bundles execute
 * cleanly inside a single Web Worker Function scope.
 */
export function transpileTypeScriptFiles(files: VirtualFile[]): string {
  const ordered = orderVirtualFiles(files);

  const chunks = ordered.map((file) => {
    const { code } = transform(file.content, {
      transforms: ['typescript'],
      // Browsers support `?.` and `??`. Without this Sucrase puts helpers on line 1, before `export`.
      disableESTransforms: true,
    });

    // Strip relative ES imports between virtual files and module export modifiers
    const sanitized = code
      // Remove side-effect or named/default relative imports like `import { x } from './helpers';`
      .replace(/^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"]\.\.?\/[^'"]+['"];?\s*$/gm, '')
      // Remove `export { a, b };` re-export statements
      .replace(/^\s*export\s*\{[^}]*\}\s*(?:from\s+['"][^'"]+['"])?;?\s*$/gm, '')
      // Replace `export default function` / `export default class` / `export default`
      .replace(/^\s*export\s+default\s+(?=(?:async\s+)?(?:function|class)\b)/gm, '')
      .replace(/^\s*export\s+default\s+/gm, 'const __defaultExport = ')
      // Strip leading `export ` before declarations (`function`, `async function`, `const`, `let`, `var`, `class`)
      .replace(/^\s*export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)/gm, '');

    return `// --- ${file.path} ---\n${sanitized}`;
  });

  return chunks.join('\n\n');
}

export function combinePythonFiles(files: VirtualFile[]): string {
  const ordered = orderVirtualFiles(files);
  const stems = new Set(ordered.map((f) => getStem(f.path)));

  const chunks = ordered.map((file) => {
    const lines = file.content.split(/\r?\n/);
    const filtered = lines.filter((line) => {
      const fromMatch = line.match(/^\s*from\s+\.?([A-Za-z0-9_]+)\s+import\b/);
      if (fromMatch && stems.has(fromMatch[1].toLowerCase())) {
        return false;
      }
      const importMatch = line.match(/^\s*import\s+([A-Za-z0-9_]+)\s*$/);
      if (importMatch && stems.has(importMatch[1].toLowerCase())) {
        return false;
      }
      return true;
    });
    return `# --- ${file.path} ---\n${filtered.join('\n')}`;
  });

  return chunks.join('\n\n');
}

export function prepareCodeForWorker(
  language: SupportedLanguage,
  files: VirtualFile[]
): string {
  if (language === 'typescript') {
    return transpileTypeScriptFiles(files);
  }
  return combinePythonFiles(files);
}
