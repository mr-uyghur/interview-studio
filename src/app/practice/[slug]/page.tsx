import { notFound } from 'next/navigation';
import { MockRunner } from '@/components/practice/MockRunner';
import { QuizRunner, type QuizQuestion } from '@/components/practice/QuizRunner';
import { ReviewDrillRunner } from '@/components/practice/ReviewDrill';
import { PracticeShell } from '@/components/practice/shared';
import { allModules, getModuleById, getTrackSummary, practiceSurfaces } from '@/content/curriculum';
import { loadLessonCards } from '@/content/mdx';
import { BEHAVIORAL_QUESTIONS } from '@/content/practice/behavioral-questions';
import { MOCKS } from '@/content/practice/mocks';
import { REVIEW_DRILLS } from '@/content/practice/reviews';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `${practiceSurfaces.find((s) => s.slug === slug)?.title ?? 'Practice'} | Interview Studio` };
}

export default async function PracticeModePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const surface = practiceSurfaces.find((s) => s.slug === slug);
  if (!surface) notFound();

  if (slug === 'quiz') {
    const questions: QuizQuestion[] = loadLessonCards(allModules.map((m) => m.id)).flatMap((card) => {
      const node = getModuleById(card.id)!;
      return card.checkpoints.map(({ sectionId, prompt, options, correctIndex, explanation }) => ({
        id: `${card.id}#${sectionId}`,
        moduleId: card.id,
        moduleTitle: node.title,
        track: node.track,
        trackTitle: getTrackSummary(node.track)?.title ?? node.track,
        prompt,
        options,
        correctIndex,
        explanation,
      }));
    });
    return <PracticeShell title={surface.title} intro={surface.description}><QuizRunner questions={questions} /></PracticeShell>;
  }

  if (slug === 'code-review') {
    return <PracticeShell title={surface.title} intro={surface.description}><ReviewDrillRunner drills={REVIEW_DRILLS} /></PracticeShell>;
  }

  const mock = MOCKS.find((m) => m.slug === slug);
  if (!mock) notFound();
  const nodes = allModules.filter((m) => m.status === 'live' && mock.problemPrefixes.some((p) => m.id.startsWith(p)));
  const cards = new Map(loadLessonCards(nodes.map((n) => n.id)).map((c) => [c.id, c]));
  return (
    <PracticeShell title={mock.title} intro={mock.intro}>
      <MockRunner
        mock={mock}
        questions={slug === 'behavioral' ? BEHAVIORAL_QUESTIONS : []}
        problems={nodes.map((n) => ({
          id: n.id,
          title: n.title,
          group: n.section.replace(/-/g, ' '),
          levels: cards.get(n.id)?.levels ?? {},
        }))}
      />
    </PracticeShell>
  );
}
