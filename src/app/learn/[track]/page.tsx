import { notFound } from 'next/navigation';
import { TrackDetailClient } from '@/components/TrackDetailClient';
import { getModulesByTrack, getTrackSummary } from '@/content/curriculum';
import type { TrackId } from '@/content/types';

export default async function TrackDetailPage({
  params,
}: {
  params: Promise<{ track: string }>;
}) {
  const { track } = await params;
  const trackSummary = getTrackSummary(track as TrackId);

  if (!trackSummary) {
    notFound();
  }

  const modules = getModulesByTrack(trackSummary.id);

  return <TrackDetailClient track={trackSummary} modules={modules} />;
}
