import type { SpecIO } from '@/sandbox/harness';
import type { TestCase, VirtualFile } from '@/sandbox/types';
import type { AlgoTrace } from '@/visuals/algo/types';

export type { TestCase, VirtualFile };

/**
 * Contract C — declarative description of a coding lesson's sandbox:
 * starter files per language, test cases, and which trace generator drives
 * the synced visualization. Lives in the content layer (pure data).
 */
export interface CodingSpec {
  id: string;
  title: string;
  entryFnName: string;
  defaultLang?: 'python' | 'typescript';
  starterFiles: {
    python: VirtualFile[];
    typescript: VirtualFile[];
  };
  testCases: TestCase[];
  /** Argument/result conversion for linked lists, trees, graphs and class-design problems. */
  io?: SpecIO;
  /** Step-by-step animation driving the workspace and `<AlgoTrace />`. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trace?: AlgoTrace<any>;
  /** Legacy two-pointer traces; removed once every spec carries `trace`. */
  traceGeneratorId?: string;
  defaultInput?: string;
  inputLabel?: string;
  inputPlaceholder?: string;
  /** Hand-written blank exercise, only when the automatic stub is not good enough. */
  stub?: Partial<Record<'python' | 'typescript', string>>;
  complexity: {
    bruteForce: string;
    optimal: string;
  };
}
