import { z } from 'zod';

/**
 * Step-by-step animation format shared by every DSA lesson.
 *
 * A trace is a list of frames. Each frame shows one or more panels (array,
 * tree, grid, …), says what just happened, and may point at the line of the
 * solution that did it. Pure data: no React, no DOM.
 */

/**
 * idle     not involved right now        compare  being looked at / candidate
 * active   the current element           done     settled, part of the answer
 * bad      rejected, violated, removed   alt      a second group (e.g. visited)
 * mute     out of play, faded
 */
export const TONES = ['idle', 'active', 'compare', 'done', 'bad', 'alt', 'mute'] as const;
export const ToneSchema = z.enum(TONES);
export type Tone = z.infer<typeof ToneSchema>;

const Cell = z.union([z.string(), z.number(), z.boolean(), z.null()]);
export type CellValue = z.infer<typeof Cell>;

const base = { label: z.string().optional() };

export const ArrayPanelSchema = z.strictObject({
  kind: z.literal('array'),
  ...base,
  values: z.array(Cell),
  /** Stable identity per item, so a swap slides instead of relabelling. */
  ids: z.array(z.union([z.string(), z.number()])).optional(),
  /** Tone by index, e.g. { 3: 'active' }. */
  tones: z.record(z.string(), ToneSchema).optional(),
  pointers: z
    .array(z.strictObject({ name: z.string(), index: z.number(), tone: ToneSchema.optional() }))
    .optional(),
  /** Bracket around an inclusive range, e.g. a sliding window or live search range. */
  windows: z
    .array(
      z.strictObject({
        from: z.number(),
        to: z.number(),
        label: z.string().optional(),
        tone: ToneSchema.optional(),
      })
    )
    .optional(),
  /** 'bars' draws numbers as column heights. */
  as: z.enum(['cells', 'bars']).optional(),
  /** Extra fill stacked on each bar (e.g. water). Only with as: 'bars'. */
  fill: z.array(z.number()).optional(),
  /** Hide the index row (strings, results). */
  hideIndex: z.boolean().optional(),
});

export const ListPanelSchema = z.strictObject({
  kind: z.literal('list'),
  ...base,
  /** Drawn left to right in this order; `next` decides the arrows. */
  nodes: z.array(
    z.strictObject({
      id: z.string(),
      value: Cell,
      next: z.string().nullable().optional(),
      tone: ToneSchema.optional(),
      /** 0 = main row, 1 = row below (a detached or second list). */
      row: z.number().optional(),
      /** Column override when several rows are used. */
      col: z.number().optional(),
    })
  ),
  pointers: z
    .array(z.strictObject({ name: z.string(), at: z.string().nullable(), tone: ToneSchema.optional() }))
    .optional(),
});

export const TreePanelSchema = z.strictObject({
  kind: z.literal('tree'),
  ...base,
  /** Binary trees use left/right; tries and recursion trees use children. */
  nodes: z.array(
    z.strictObject({
      id: z.string(),
      value: Cell,
      left: z.string().nullable().optional(),
      right: z.string().nullable().optional(),
      children: z.array(z.string()).optional(),
      tone: ToneSchema.optional(),
      /** Small text next to the node (return value, depth, count…). */
      badge: z.string().optional(),
      /** Text on the edge coming from the parent. */
      edge: z.string().optional(),
    })
  ),
  root: z.string().nullable(),
  pointers: z
    .array(z.strictObject({ name: z.string(), at: z.string(), tone: ToneSchema.optional() }))
    .optional(),
});

export const GraphPanelSchema = z.strictObject({
  kind: z.literal('graph'),
  ...base,
  nodes: z.array(
    z.strictObject({
      id: z.string(),
      label: z.string().optional(),
      tone: ToneSchema.optional(),
      badge: z.string().optional(),
      /** Position from 0 to 1. Leave out for an automatic circle. */
      x: z.number().optional(),
      y: z.number().optional(),
    })
  ),
  edges: z.array(
    z.strictObject({
      from: z.string(),
      to: z.string(),
      label: z.string().optional(),
      tone: ToneSchema.optional(),
      directed: z.boolean().optional(),
    })
  ),
});

export const GridPanelSchema = z.strictObject({
  kind: z.literal('grid'),
  ...base,
  cells: z.array(z.array(Cell)),
  /** Tone by "row,col", e.g. { '0,2': 'active' }. */
  tones: z.record(z.string(), ToneSchema).optional(),
  rowLabels: z.array(z.string()).optional(),
  colLabels: z.array(z.string()).optional(),
  /** Dependency arrows, cell to cell. */
  arrows: z
    .array(
      z.strictObject({
        from: z.tuple([z.number(), z.number()]),
        to: z.tuple([z.number(), z.number()]),
        tone: ToneSchema.optional(),
      })
    )
    .optional(),
});

export const StackPanelSchema = z.strictObject({
  /** stack: top is last item. queue: front is first item. */
  kind: z.enum(['stack', 'queue']),
  ...base,
  items: z.array(z.strictObject({ value: Cell, tone: ToneSchema.optional(), id: z.string().optional() })),
});

export const MapPanelSchema = z.strictObject({
  kind: z.literal('map'),
  ...base,
  entries: z.array(z.strictObject({ key: Cell, value: Cell.optional(), tone: ToneSchema.optional() })),
});

export const IntervalPanelSchema = z.strictObject({
  kind: z.literal('intervals'),
  ...base,
  items: z.array(
    z.strictObject({
      start: z.number(),
      end: z.number(),
      label: z.string().optional(),
      tone: ToneSchema.optional(),
      row: z.number().optional(),
      id: z.string().optional(),
    })
  ),
  /** Vertical marker lines, e.g. "current end". */
  cursors: z.array(z.strictObject({ at: z.number(), label: z.string() })).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
});

export const TextPanelSchema = z.strictObject({
  kind: z.literal('text'),
  ...base,
  value: z.string(),
  tone: ToneSchema.optional(),
});

export const PanelSchema = z.discriminatedUnion('kind', [
  ArrayPanelSchema,
  ListPanelSchema,
  TreePanelSchema,
  GraphPanelSchema,
  GridPanelSchema,
  StackPanelSchema,
  MapPanelSchema,
  IntervalPanelSchema,
  TextPanelSchema,
]);

export const FrameSchema = z.strictObject({
  /** What happened, in a few words. */
  title: z.string().min(1).max(90),
  /** Why, in one or two short sentences. */
  note: z.string().min(1).max(320),
  panels: z.array(PanelSchema).min(1).max(4),
  /** Small live values, e.g. { sum: 9, best: 12 }. */
  vars: z.record(z.string(), Cell).optional(),
  /** Exact (trimmed) solution line that just ran. Append "@@2" for the 2nd identical line. */
  code: z.strictObject({ ts: z.string(), py: z.string() }).optional(),
  /** Set on the last frame; must equal what the solution returns. */
  result: z.unknown().optional(),
});

export type ArrayPanel = z.infer<typeof ArrayPanelSchema>;
export type ListPanel = z.infer<typeof ListPanelSchema>;
export type TreePanel = z.infer<typeof TreePanelSchema>;
export type GraphPanel = z.infer<typeof GraphPanelSchema>;
export type GridPanel = z.infer<typeof GridPanelSchema>;
export type StackPanel = z.infer<typeof StackPanelSchema>;
export type MapPanel = z.infer<typeof MapPanelSchema>;
export type IntervalPanel = z.infer<typeof IntervalPanelSchema>;
export type TextPanel = z.infer<typeof TextPanelSchema>;
export type Panel = z.infer<typeof PanelSchema>;
export type Frame = z.infer<typeof FrameSchema>;

export interface TracePreset<I> {
  label: string;
  input: I;
}

export interface AlgoTrace<I extends object = Record<string, unknown>> {
  /** First preset is what the lesson opens with. */
  presets: TracePreset<I>[];
  /** Return a plain-English problem with a custom input, or null when it is fine. */
  validate?: (input: I) => string | null;
  /** Positional arguments for the solution. Defaults to Object.values(input). */
  args?: (input: I) => unknown[];
  frames: (input: I) => Frame[];
}

/**
 * Finds the 1-based line of `needle` in `source`, comparing trimmed text.
 * "x += 1@@2" means the second line that reads "x += 1".
 */
export function locateLine(source: string, needle: string): number | null {
  const m = /^(.*?)(?:@@(\d+))?$/.exec(needle)!;
  const text = m[1].trim();
  let left = m[2] ? Number(m[2]) : 1;
  const lines = source.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === text && --left === 0) return i + 1;
  }
  return null;
}
