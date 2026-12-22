import { notFound } from 'next/navigation';
import { PathView } from '@/components/PathView';
import { getStudyPath } from '@/content/paths';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const path = getStudyPath((await params).slug);
  return { title: path ? `${path.title} | Interview Studio` : 'Interview Studio' };
}

export default async function StudyPathPage({ params }: { params: Promise<{ slug: string }> }) {
  const path = getStudyPath((await params).slug);
  if (!path) notFound();
  return <PathView slug={path.slug} />;
}
