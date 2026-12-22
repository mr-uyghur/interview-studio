import type { CodingSpec } from '@/content/specs/types';
import type { AlgoTrace, Frame, Tone } from '@/visuals/algo/types';

interface Input {
  commands: string[];
}

interface Node {
  id: string;
  name: string;
  parent: Node | null;
  content?: string;
  children?: Map<string, Node>;
}

type Op = 'mkdir' | 'write' | 'move' | 'remove' | 'read' | 'ls';
const parse = (line: string): { op: Op; args: string[] } => {
  const [op, ...args] = line.trim().split(/\s+/);
  return { op: op as Op, args };
};

const COMMAND = /^(mkdir|read|ls|remove) \/[a-z/]{0,24}$|^write \/[a-z/]{1,24} [a-z]{1,8}$|^move \/[a-z/]{0,24} \/[a-z/]{0,24}$/;

const trace: AlgoTrace<Input> = {
  presets: [
    { label: 'Move a folder', input: { commands: ['mkdir /docs', 'mkdir /docs/work', 'write /docs/work/todo ship', 'mkdir /old', 'move /docs/work /old/work', 'read /old/work/todo'] } },
    { label: 'Into itself', input: { commands: ['mkdir /a', 'mkdir /a/b', 'mkdir /a/b/c', 'move /a /a/b/c/a', 'ls /a/b'] } },
  ],
  validate: ({ commands }) =>
    !Array.isArray(commands) || commands.length < 1 || commands.length > 8 || commands.some((c) => !COMMAND.test(c))
      ? 'Use up to 8 commands such as "mkdir /a", "write /a/f hi" or "move /a /b" (lowercase names).'
      : null,
  args: ({ commands }) => {
    const list = commands.map(parse);
    return [['FileSystem', ...list.map((c) => c.op)], [[], ...list.map((c) => c.args)]];
  },
  frames: ({ commands }) => {
    const frames: Frame[] = [];
    let serial = 0;
    const root: Node = { id: 'n0', name: '/', parent: null, children: new Map() };
    const results: unknown[] = [null];

    const parts = (path: string): string[] | null => {
      if (!path.startsWith('/')) return null;
      return path === '/' ? [] : path.slice(1).split('/');
    };
    /** The nodes along a path, or null when it does not exist. */
    const walk = (names: string[] | null): Node[] | null => {
      if (names === null) return null;
      const seen = [root];
      for (const name of names) {
        const next = seen[seen.length - 1].children?.get(name);
        if (!next) return null;
        seen.push(next);
      }
      return seen;
    };
    const find = (path: string) => walk(parts(path))?.at(-1) ?? null;
    const slot = (path: string) => {
      const cut = path.lastIndexOf('/');
      const name = path.slice(cut + 1);
      if (!path.startsWith('/') || !name) return null;
      const parent = find(path.slice(0, cut) || '/');
      return parent?.children && !parent.children.has(name) ? { parent, name } : null;
    };

    const show = (title: string, note: string, code: Frame['code'], tones: Array<[Node, Tone]> = []) => {
      const tone = new Map(tones.map(([n, t]) => [n.id, t]));
      const all: Node[] = [];
      const visit = (n: Node) => {
        all.push(n);
        [...(n.children?.values() ?? [])].forEach(visit);
      };
      visit(root);
      frames.push({
        title,
        note,
        code,
        panels: [
          {
            kind: 'tree',
            label: 'Tree',
            root: 'n0',
            nodes: all.map((n) => ({ id: n.id, value: n.name, children: [...(n.children?.values() ?? [])].map((c) => c.id), tone: tone.get(n.id), badge: n.content })),
          },
        ],
      });
    };
    const lineage = (n: Node) => {
      const list: Node[] = [];
      for (let cur: Node | null = n; cur; cur = cur.parent) list.unshift(cur);
      return list;
    };
    const paint = (nodes: Node[], t: Tone): Array<[Node, Tone]> => nodes.map((n) => [n, t]);

    show('Just the root', 'Each folder maps names to entries, and every entry points back to its parent.', { ts: "private root = new Folder('', null);", py: 'self.root = Folder("", None)' });

    for (const line of commands) {
      const { op, args } = parse(line);
      const [first, second] = args;
      if (op === 'mkdir' || op === 'write') {
        const existing = op === 'write' ? find(first) : null;
        if (existing && existing.content !== undefined) {
          existing.content = second;
          results.push(true);
          show(`Overwrite ${first}`, 'The file exists, so only its content changes.', { ts: 'node.content = content;', py: 'node.content = content' }, [[existing, 'active']]);
          continue;
        }
        const free = slot(first);
        if (!free) {
          results.push(false);
          show(`Refuse: ${line}`, 'The parent folder is missing, or the name is taken.', { ts: 'if (!slot) return false;', py: 'if slot is None:' });
          continue;
        }
        const node: Node = { id: `n${++serial}`, name: free.name, parent: free.parent, ...(op === 'mkdir' ? { children: new Map() } : { content: second }) };
        free.parent.children!.set(free.name, node);
        results.push(true);
        show(`${op === 'mkdir' ? 'New folder' : 'New file'} ${first}`, 'One map lookup per path part finds the parent. Then add one entry.', { ts: 'slot.parent.children.set(slot.name, make(slot.name, slot.parent));', py: 'parent.children[name] = make(name, parent)' }, [...paint(lineage(free.parent), 'compare'), [node, 'done']]);
      } else if (op === 'move') {
        const node = find(first);
        const target = slot(second);
        if (!node || node === root || !target) {
          results.push(false);
          show(`Refuse: ${line}`, 'No such source, or it is the root, or the destination is missing or taken.', { ts: 'if (!node || node === this.root || !slot) return false;', py: 'if node is None or node is self.root or slot is None:' });
          continue;
        }
        show(`Found ${first} and the new parent`, 'Nothing changes yet. First make sure the new parent is not inside what we are moving.', { ts: 'const slot = this.slot(dst);', py: 'slot = self._slot(dst)' }, [[node, 'active'], [target.parent, 'alt']]);
        let cycle = false;
        for (let cur: Node | null = target.parent; cur; cur = cur.parent) {
          if (cur === node) {
            cycle = true;
            break;
          }
          show(`Climbing: ${cur === root ? 'the root' : cur.name} is not ${node.name}`, 'Follow parent pointers up from the destination.', { ts: 'folder = folder.parent;', py: 'folder = folder.parent' }, [[node, 'active'], [cur, 'compare']]);
        }
        if (cycle) {
          results.push(false);
          show(`Refused: the destination is inside ${node.name}`, 'Linking it there would make a loop, cut off from the root.', { ts: 'if (folder === node) return false;', py: 'if folder is node:' }, [[node, 'bad'], [target.parent, 'bad']]);
          continue;
        }
        node.parent!.children!.delete(node.name);
        node.name = target.name;
        node.parent = target.parent;
        target.parent.children!.set(target.name, node);
        results.push(true);
        show(`Relink to ${second}`, 'Detach, rename, attach. The same three updates however big the subtree is, because children never stored a full path.', { ts: 'slot.parent.children.set(node.name, node);', py: 'parent.children[name] = node' }, paint(lineage(node), 'done'));
      } else if (op === 'remove') {
        const node = find(first);
        const ok = !!node && node !== root;
        if (ok) node!.parent!.children!.delete(node!.name);
        results.push(ok);
        show(ok ? `Remove ${first}` : `Refuse: ${line}`, ok ? 'Unlinking one entry drops the whole subtree with it.' : 'Missing, or the root.', { ts: 'return node.parent.children.delete(node.name);', py: 'del node.parent.children[node.name]@@2' });
      } else {
        const trail = walk(parts(first));
        const node = trail?.at(-1) ?? null;
        const value = op === 'read' ? (node?.content ?? null) : node?.children ? [...node.children.keys()].sort() : null;
        results.push(value);
        show(value === null ? `${first}: nothing to ${op}` : `${op} ${first} → ${Array.isArray(value) ? value.join(', ') || 'empty' : value}`, 'Resolving a path costs one lookup per part.', op === 'read' ? { ts: 'return node instanceof File ? node.content : null;', py: 'return node.content if isinstance(node, File) else None' } : { ts: 'return node instanceof Folder ? [...node.children.keys()].sort() : null;', py: 'return sorted(node.children) if isinstance(node, Folder) else None' }, paint(trail ?? [], 'compare'));
      }
    }
    frames[frames.length - 1].result = results;
    return frames;
  },
};

const run = (...list: [string, string[], unknown][]) => ({
  args: [['FileSystem', ...list.map((c) => c[0])], [[], ...list.map((c) => c[1])]],
  expected: [null, ...list.map((c) => c[2])],
});

const spec: CodingSpec = {
  id: 'low-level-design/problem-breakdowns/file-system',
  title: 'In-memory File System',
  entryFnName: 'FileSystem',
  defaultLang: 'python',
  io: { className: 'FileSystem' },
  starterFiles: {
    python: [
      {
        path: 'entry.py',
        content: `class Entry:
    """A named thing inside a folder. It does not store its full path."""

    def __init__(self, name: str, parent):
        self.name = name
        self.parent = parent


class File(Entry):
    def __init__(self, name: str, parent, content: str):
        super().__init__(name, parent)
        self.content = content


class Folder(Entry):
    def __init__(self, name: str, parent):
        super().__init__(name, parent)
        self.children = {}  # name -> Entry
`,
      },
      {
        path: 'solution.py',
        content: `from entry import File, Folder


class FileSystem:
    """A tree of folders and files addressed by absolute paths."""

    def __init__(self):
        self.root = Folder("", None)

    def mkdir(self, path: str) -> bool:
        return self._add(path, lambda name, parent: Folder(name, parent))

    def write(self, path: str, content: str) -> bool:
        node = self._find(path)
        if isinstance(node, File):
            node.content = content
            return True
        return self._add(path, lambda name, parent: File(name, parent, content))

    def read(self, path: str):
        node = self._find(path)
        return node.content if isinstance(node, File) else None

    def ls(self, path: str):
        node = self._find(path)
        return sorted(node.children) if isinstance(node, Folder) else None

    def move(self, src: str, dst: str) -> bool:
        """Also renames. dst is the full new path and must be free."""
        node = self._find(src)
        slot = self._slot(dst)
        if node is None or node is self.root or slot is None:
            return False
        parent, name = slot
        folder = parent
        while folder is not None:
            if folder is node:
                return False
            folder = folder.parent
        del node.parent.children[node.name]
        node.name, node.parent = name, parent
        parent.children[name] = node
        return True

    def remove(self, path: str) -> bool:
        node = self._find(path)
        if node is None or node is self.root:
            return False
        del node.parent.children[node.name]
        return True

    def _add(self, path, make) -> bool:
        slot = self._slot(path)
        if slot is None:
            return False
        parent, name = slot
        parent.children[name] = make(name, parent)
        return True

    def _find(self, path):
        if not path.startswith("/"):
            return None
        node = self.root
        for name in path[1:].split("/") if path != "/" else []:
            node = node.children.get(name) if isinstance(node, Folder) else None
        return node

    def _slot(self, path):
        """(parent folder, new name) if something can be created at path."""
        head, _, name = path.rpartition("/")
        if not path.startswith("/") or not name:
            return None
        parent = self._find(head or "/")
        if not isinstance(parent, Folder) or name in parent.children:
            return None
        return parent, name
`,
      },
    ],
    typescript: [
      {
        path: 'entry.ts',
        content: `/** A named thing inside a folder. It does not store its full path. */
export abstract class Entry {
  constructor(public name: string, public parent: Folder | null) {}
}

export class File extends Entry {
  constructor(name: string, parent: Folder, public content: string) {
    super(name, parent);
  }
}

export class Folder extends Entry {
  children = new Map<string, Entry>();
}
`,
      },
      {
        path: 'solution.ts',
        content: `import { Entry, File, Folder } from './entry';

export class FileSystem {
  private root = new Folder('', null);

  mkdir(path: string): boolean {
    return this.add(path, (name, parent) => new Folder(name, parent));
  }

  write(path: string, content: string): boolean {
    const node = this.find(path);
    if (node instanceof File) {
      node.content = content;
      return true;
    }
    return this.add(path, (name, parent) => new File(name, parent, content));
  }

  read(path: string): string | null {
    const node = this.find(path);
    return node instanceof File ? node.content : null;
  }

  ls(path: string): string[] | null {
    const node = this.find(path);
    return node instanceof Folder ? [...node.children.keys()].sort() : null;
  }

  /** Also renames. dst is the full new path and must be free. */
  move(src: string, dst: string): boolean {
    const node = this.find(src);
    const slot = this.slot(dst);
    if (!node || node === this.root || !slot) return false;
    let folder: Folder | null = slot.parent;
    while (folder) {
      if (folder === node) return false;
      folder = folder.parent;
    }
    node.parent!.children.delete(node.name);
    node.name = slot.name;
    node.parent = slot.parent;
    slot.parent.children.set(node.name, node);
    return true;
  }

  remove(path: string): boolean {
    const node = this.find(path);
    if (!node?.parent) return false;
    return node.parent.children.delete(node.name);
  }

  private add(path: string, make: (name: string, parent: Folder) => Entry): boolean {
    const slot = this.slot(path);
    if (!slot) return false;
    slot.parent.children.set(slot.name, make(slot.name, slot.parent));
    return true;
  }

  private find(path: string): Entry | null {
    if (!path.startsWith('/')) return null;
    let node: Entry | null = this.root;
    for (const name of path === '/' ? [] : path.slice(1).split('/')) {
      node = node instanceof Folder ? (node.children.get(name) ?? null) : null;
    }
    return node;
  }

  /** The parent folder and new name, if something can be created at path. */
  private slot(path: string): { parent: Folder; name: string } | null {
    const cut = path.lastIndexOf('/');
    const name = path.slice(cut + 1);
    if (!path.startsWith('/') || !name) return null;
    const parent = this.find(path.slice(0, cut) || '/');
    if (!(parent instanceof Folder) || parent.children.has(name)) return null;
    return { parent, name };
  }
}
`,
      },
    ],
  },
  testCases: [
    { id: 'basic', name: 'Create and read', inputDisplay: 'mkdir, write, ls', ...run(['mkdir', ['/docs'], true], ['write', ['/docs/a', 'hi'], true], ['read', ['/docs/a'], 'hi'], ['write', ['/docs/a', 'yo'], true], ['read', ['/docs/a'], 'yo'], ['mkdir', ['/docs/z'], true], ['ls', ['/docs'], ['a', 'z']], ['ls', ['/'], ['docs']]) },
    { id: 'missing', name: 'Missing parent and clashes', inputDisplay: 'refusals', ...run(['mkdir', ['/a/b'], false], ['mkdir', ['/a'], true], ['mkdir', ['/a'], false], ['write', ['/f', 'x'], true], ['mkdir', ['/f/g'], false], ['ls', ['/f'], null], ['read', ['/a'], null], ['mkdir', ['/a/'], false], ['ls', ['a'], null]) },
    { id: 'move', name: 'Move keeps the subtree', inputDisplay: 'move then rename', ...run(['mkdir', ['/a'], true], ['mkdir', ['/b'], true], ['write', ['/a/f', '1'], true], ['move', ['/a', '/b/a'], true], ['read', ['/b/a/f'], '1'], ['read', ['/a/f'], null], ['move', ['/b/a/f', '/b/a/g'], true], ['ls', ['/b/a'], ['g']]) },
    { id: 'cycle', name: 'No moving into itself', inputDisplay: 'cycle and clash', ...run(['mkdir', ['/a'], true], ['mkdir', ['/a/b'], true], ['move', ['/a', '/a/b/a'], false], ['move', ['/a', '/a/c'], false], ['move', ['/', '/a/r'], false], ['mkdir', ['/c'], true], ['move', ['/c', '/a'], false], ['ls', ['/'], ['a', 'c']]) },
    { id: 'remove', name: 'Remove', inputDisplay: 'subtree and root', ...run(['mkdir', ['/a'], true], ['write', ['/a/f', 'x'], true], ['remove', ['/a'], true], ['read', ['/a/f'], null], ['remove', ['/a'], false], ['remove', ['/'], false], ['ls', ['/'], []]) },
  ],
  complexity: { bruteForce: 'Flat map of full paths: O(n) to move a folder', optimal: 'O(depth) to resolve, move or remove; ls sorts the k children' },
  trace,
};

export default spec;
