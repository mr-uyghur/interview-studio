import { notFound } from 'next/navigation';
import { Concept3D } from '@/visuals/lazy';
import { StepPlayer } from '@/visuals/algo/embeds';
import type { Frame } from '@/visuals/algo/types';
import { BarCompare, Estimator } from '@/visuals/widgets/numbers';
import { ClassMap, CodeTabs, DecisionPath, StateFlow, Steps, TryFirst } from '@/visuals/widgets/story';

const SCENES = ['btree', 'lsm', 'cache', 'latency', 'sketch', 'vectors', 'log', 'quorum', 'replication', 'shards', 'fanout', 'limiter', 'backpressure', 'geo', 'windows'] as const;

/** Every animation panel once, so a change to the player can be checked at a glance. */
const FRAMES: Frame[] = [
  {
    title: 'Array, map and stack',
    note: 'Pointers sit under the cells, a window sits above them.',
    panels: [
      { kind: 'array', label: 'nums', values: [2, 7, 11, 15, 4, 9], tones: { 0: 'mute', 1: 'active', 2: 'active', 3: 'compare', 5: 'bad' }, pointers: [{ name: 'left', index: 1 }, { name: 'right', index: 3, tone: 'compare' }], windows: [{ from: 1, to: 3, label: 'window' }] },
      { kind: 'map', label: 'seen', entries: [{ key: '2', value: 0 }, { key: '7', value: 1, tone: 'done' }] },
      { kind: 'stack', label: 'stack', items: [{ value: '(' }, { value: '[' }, { value: '{', tone: 'active' }] },
      { kind: 'queue', label: 'queue', items: [{ value: 3 }, { value: 9 }, { value: 20 }] },
    ],
    vars: { sum: 18, best: 3 },
  },
  {
    title: 'Linked list and tree',
    note: 'Lists draw their next arrows; trees lay themselves out.',
    panels: [
      { kind: 'list', label: 'list', nodes: [{ id: 'a', value: 1, next: 'b' }, { id: 'b', value: 2, next: 'c', tone: 'active' }, { id: 'c', value: 3, next: null }], pointers: [{ name: 'slow', at: 'b' }, { name: 'fast', at: 'c', tone: 'compare' }] },
      { kind: 'tree', label: 'tree', root: '1', nodes: [{ id: '1', value: 4, left: '2', right: '3', tone: 'done' }, { id: '2', value: 2, left: '4', right: null, tone: 'active' }, { id: '3', value: 7 }, { id: '4', value: 1, badge: 'h=1' }], pointers: [{ name: 'node', at: '2' }] },
    ],
  },
  {
    title: 'Grid and graph',
    note: 'Grids can show arrows between cells; graphs can be weighted and directed.',
    panels: [
      { kind: 'grid', label: 'dp', cells: [[1, 1, 1], [1, 2, 3], [1, 3, 6]], tones: { '1,2': 'compare', '2,1': 'compare', '2,2': 'active' }, arrows: [{ from: [1, 2], to: [2, 2] }, { from: [2, 1], to: [2, 2] }] },
      { kind: 'graph', label: 'graph', nodes: [{ id: 'a', label: 'A', tone: 'done' }, { id: 'b', label: 'B', tone: 'active' }, { id: 'c', label: 'C' }, { id: 'd', label: 'D' }], edges: [{ from: 'a', to: 'b', label: '4', directed: true }, { from: 'a', to: 'c', label: '1', directed: true }, { from: 'c', to: 'd', label: '7', directed: true }] },
    ],
  },
  {
    title: 'Intervals and text',
    note: 'Intervals share one time axis.',
    panels: [
      { kind: 'intervals', label: 'meetings', items: [{ id: 'x', start: 0, end: 30, tone: 'active' }, { id: 'y', start: 5, end: 10 }, { id: 'z', start: 15, end: 20, tone: 'bad' }] },
      { kind: 'text', label: 'path', value: '[1, 2, 5]' },
    ],
    result: 2,
  },
];

export default function VisualGallery() {
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <div id="gallery" className="mx-auto max-w-5xl space-y-10 px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Visual gallery</h1>
      <StepPlayer title="StepPlayer: every panel" frames={FRAMES} />
      <Estimator title="Estimator" inputs={[{ id: 'a', label: 'Users', min: 1000, max: 1e9, value: 1e6, log: true }]} outputs={[{ label: 'Per second', formula: 'a / 86400', unit: '/s' }]} />
      <BarCompare title="BarCompare" unit="ms" log items={[{ label: 'Memory', value: 0.0001, tone: 'done' }, { label: 'SSD', value: 0.1 }, { label: 'Another continent', value: 150, tone: 'bad' }]} />
      <StateFlow title="StateFlow" start="new" states={[{ id: 'new', label: 'New', at: [0, 1] }, { id: 'paid', label: 'Paid', at: [2, 0], tone: 'done' }, { id: 'void', label: 'Expired', at: [2, 2], tone: 'bad' }]} moves={[{ from: 'new', to: 'paid', label: 'payment succeeds' }, { from: 'new', to: 'void', label: '10 minutes pass' }]} />
      <DecisionPath title="DecisionPath" start="q" nodes={{ q: { ask: 'Do you need order?', options: [{ label: 'Yes', to: 'a' }, { label: 'No', to: 'b' }] }, a: { answer: 'Partition by key', why: 'Order holds inside one partition.' }, b: { answer: 'Any queue', why: 'Workers can pull freely.' } }} />
      <ClassMap title="ClassMap" classes={[{ id: 'lot', name: 'ParkingLot', job: 'Hands out spots', fields: ['spots'], methods: ['park(vehicle)'] }, { id: 'spot', name: 'Spot', job: 'Knows its size', fields: ['size'] }]} links={[{ from: 'lot', to: 'spot', kind: 'owns' }]} />
      <Steps items={[{ title: 'Clarify', text: 'Ask what matters.', time: '5 min' }, { title: 'Design', text: 'Draw the boxes.', time: '15 min' }]} />
      <TryFirst question="What would you do first?">Ask about scale.</TryFirst>
      <CodeTabs title="CodeTabs" python={'def f(x):\n    return x + 1'} typescript={'const f = (x: number) => x + 1;'} />
      {SCENES.map((s) => (
        <Concept3D key={s} scene={s} title={`Concept3D: ${s}`} />
      ))}
    </div>
  );
}
