import type { TestCase, VirtualFile } from '@/sandbox/types';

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
  traceGeneratorId: string;
  defaultInput: string;
  inputLabel: string;
  inputPlaceholder: string;
  complexity: {
    bruteForce: string;
    optimal: string;
  };
}
