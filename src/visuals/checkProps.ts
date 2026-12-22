import type { z } from 'zod';

/**
 * Lesson visuals take plain data written by hand in MDX. In development and in
 * tests a bad prop throws with the path to the mistake; production skips it.
 */
export function checkProps(component: string, schema: z.ZodType, props: unknown): void {
  if (process.env.NODE_ENV === 'production') return;
  const res = schema.safeParse(props);
  if (!res.success) {
    const list = res.error.issues
      .slice(0, 6)
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new Error(`<${component}> got invalid props:\n${list}`);
  }
}
