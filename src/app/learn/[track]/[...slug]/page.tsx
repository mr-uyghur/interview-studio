import { notFound } from 'next/navigation';
import { ModulePageClient } from '@/components/ModulePageClient';
import { PlannedModuleView } from '@/components/PlannedModuleView';
import {
  getModuleById,
  getModulesByTrack,
  getTrackSummary,
} from '@/content/curriculum';
import { hasMdxLesson, loadMdxLesson } from '@/content/mdx';
import { loadCodingSpecForPage } from '@/content/specs/registry';
import type { CurriculumNode, TrackId } from '@/content/types';

function resolveModule(
  track: string,
  slugParts: string[]
): CurriculumNode | undefined {
  const trackSummary = getTrackSummary(track as TrackId);
  if (!trackSummary) return undefined;

  const exactId = `${track}/${slugParts.join('/')}`;
  const exact = getModuleById(exactId);
  if (exact) return exact;

  const trackModules = getModulesByTrack(trackSummary.id);
  const joinedSlug = slugParts.join('/');

  if (slugParts.length === 1) {
    const singleMatch = trackModules.find((m) => m.slug === slugParts[0]);
    if (singleMatch) return singleMatch;
  }

  return trackModules.find(
    (m) => m.slug === joinedSlug || m.id.endsWith(`/${joinedSlug}`)
  );
}

export default async function ModuleLessonPage({
  params,
}: {
  params: Promise<{ track: string; slug: string[] }>;
}) {
  const { track, slug } = await params;
  const node = resolveModule(track, slug);

  if (!node) {
    notFound();
  }

  const trackSummary = getTrackSummary(node.track);
  const trackModules = getModulesByTrack(node.track);
  const authoredInTrack = trackModules.filter(
    (m) => m.id === node.id || m.status === 'live' || hasMdxLesson(m.id)
  );

  const lesson = await loadMdxLesson(node.id);

  if (!lesson) {
    return (
      <PlannedModuleView
        node={node}
        trackTitle={trackSummary?.title}
        authoredInTrack={authoredInTrack.filter((m) => m.id !== node.id)}
      />
    );
  }

  const idx = authoredInTrack.findIndex((m) => m.id === node.id);
  const prevAuthored = idx > 0 ? authoredInTrack[idx - 1] : null;
  const nextAuthored =
    idx >= 0 && idx < authoredInTrack.length - 1
      ? authoredInTrack[idx + 1]
      : null;

  const spec = lesson.frontmatter.codingSpecId
    ? await loadCodingSpecForPage(lesson.frontmatter.codingSpecId)
    : undefined;

  return (
    <ModulePageClient
      node={node}
      frontmatter={lesson.frontmatter}
      spec={spec}
      prevAuthored={prevAuthored}
      nextAuthored={nextAuthored}
    >
      {lesson.content}
    </ModulePageClient>
  );
}
