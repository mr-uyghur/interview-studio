import type { TraceGenerator } from '../types';
import { containerWaterTrace, type ContainerWaterInput } from './containerWaterTrace';
import { moveZeroesTrace, type MoveZeroesInput } from './moveZeroesTrace';
import { RAIN_WATER_CODE, rainWaterTrace, type RainWaterInput } from './rainWaterTrace';
import { sortColorsTrace, type SortColorsInput } from './sortColorsTrace';
import { THREE_SUM_CODE, threeSumTrace, type ThreeSumInput } from './threeSumTrace';
import {
  TWO_SUM_SORTED_CODE,
  twoSumSortedTrace,
  type TwoSumSortedInput,
} from './twoSumSortedTrace';
import { twoSumTrace } from './twoSumTrace';
import { validTriangleTrace, type ValidTriangleInput } from './validTriangleTrace';

export {
  containerWaterTrace,
  moveZeroesTrace,
  RAIN_WATER_CODE,
  rainWaterTrace,
  sortColorsTrace,
  THREE_SUM_CODE,
  threeSumTrace,
  TWO_SUM_SORTED_CODE,
  twoSumSortedTrace,
  twoSumTrace,
  validTriangleTrace,
  type ContainerWaterInput,
  type MoveZeroesInput,
  type RainWaterInput,
  type SortColorsInput,
  type ThreeSumInput,
  type TwoSumSortedInput,
  type ValidTriangleInput,
};

export interface TracePresetOption {
  id: string;
  label: string;
  rawInput: string;
}

export const TRACE_PRESETS: Record<string, TracePresetOption[]> = {
  'two-sum-sorted': [
    { id: 'classic', label: '[2,7,11,15], 9', rawInput: '{"nums":[2,7,11,15],"target":9}' },
    { id: 'inner', label: '[1,3,4,6,8,11], 14', rawInput: '{"nums":[1,3,4,6,8,11],"target":14}' },
    { id: 'miss', label: 'No Pair [1,2,4,9], 8', rawInput: '{"nums":[1,2,4,9],"target":8}' },
  ],
  'two-sum': [
    { id: 'classic', label: '[2,7,11,15], 9', rawInput: '{"nums":[2,7,11,15],"target":9}' },
    { id: 'negatives', label: '[-5,-2,0,3,6,9], 4', rawInput: '{"nums":[-5,-2,0,3,6,9],"target":4}' },
    { id: 'miss', label: 'No Pair [1,2,4,9], 8', rawInput: '{"nums":[1,2,4,9],"target":8}' },
  ],
  'container-with-most-water': [
    { id: 'classic', label: '[1,8,6,2,5,4,8,3,7]', rawInput: '{"height":[1,8,6,2,5,4,8,3,7]}' },
    { id: 'wide', label: '[4,3,2,1,4]', rawInput: '{"height":[4,3,2,1,4]}' },
  ],
  '3-sum': [
    { id: 'classic', label: '[-1,0,1,2,-1,-4]', rawInput: '{"nums":[-1,0,1,2,-1,-4]}' },
    { id: 'zeros', label: '[0,0,0,0]', rawInput: '{"nums":[0,0,0,0]}' },
    { id: 'dups', label: '[-2,0,0,2,2]', rawInput: '{"nums":[-2,0,0,2,2]}' },
  ],
  'valid-triangle-number': [
    { id: 'classic', label: '[2,2,3,4]', rawInput: '{"nums":[2,2,3,4]}' },
    { id: 'larger', label: '[4,2,3,4]', rawInput: '{"nums":[4,2,3,4]}' },
  ],
  'move-zeroes': [
    { id: 'classic', label: '[0,1,0,3,12]', rawInput: '{"nums":[0,1,0,3,12]}' },
    { id: 'leading', label: '[0,0,1,0,2]', rawInput: '{"nums":[0,0,1,0,2]}' },
  ],
  'sort-colors': [
    { id: 'classic', label: '[2,0,2,1,1,0]', rawInput: '{"nums":[2,0,2,1,1,0]}' },
    { id: 'short', label: '[2,0,1]', rawInput: '{"nums":[2,0,1]}' },
  ],
  'trapping-rain-water': [
    { id: 'classic', label: '12-Bar Basin', rawInput: '{"height":[0,1,0,2,1,0,1,3,2,1,2,1]}' },
    { id: 'valley', label: 'Deep Valley [4,2,0,3,2,5]', rawInput: '{"height":[4,2,0,3,2,5]}' },
  ],
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const REGISTRY: Record<string, TraceGenerator<any>> = {
  'two-sum-sorted': twoSumSortedTrace,
  'two-sum': twoSumTrace,
  'container-with-most-water': containerWaterTrace,
  '3-sum': threeSumTrace,
  'three-sum': threeSumTrace,
  'valid-triangle-number': validTriangleTrace,
  'move-zeroes': moveZeroesTrace,
  'sort-colors': sortColorsTrace,
  'trapping-rain-water': rainWaterTrace,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getTraceGenerator(id: string): TraceGenerator<any> {
  return REGISTRY[id] ?? twoSumSortedTrace;
}
