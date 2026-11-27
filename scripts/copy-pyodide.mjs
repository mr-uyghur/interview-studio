import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'node_modules', 'pyodide');
const destDir = path.join(root, 'public', 'pyodide');

const requiredFiles = [
  'pyodide.mjs',
  'pyodide.js',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
];

if (!fs.existsSync(srcDir)) {
  console.error(`Pyodide package not found at ${srcDir}`);
  process.exit(1);
}

fs.mkdirSync(destDir, { recursive: true });

let copied = 0;
for (const file of requiredFiles) {
  const src = path.join(srcDir, file);
  const dest = path.join(destDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    copied += 1;
  } else {
    console.warn(`Optional Pyodide file missing: ${file}`);
  }
}

console.log(`Staged ${copied} Pyodide runtime files to ${destDir}`);
