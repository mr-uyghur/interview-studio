import { lazy, Suspense, type ComponentType } from 'react';

/** Test stand-in for next/dynamic: loads the real component so its props get checked. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function dynamic(loader: () => Promise<any>) {
  const Lazy = lazy(async () => {
    const m = await loader();
    return { default: (m.default ?? m) as ComponentType<Record<string, unknown>> };
  });
  return function Dynamic(props: Record<string, unknown>) {
    return (
      <Suspense fallback={null}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}
