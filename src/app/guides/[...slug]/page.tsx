import { notFound } from 'next/navigation';
import { GuideDetailClient } from '@/components/GuideDetailClient';
import { getGuideBySlug } from '@/content/curriculum';

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const fullSlug = slug.join('/');
  const guide = getGuideBySlug(fullSlug);

  if (!guide) {
    notFound();
  }

  return <GuideDetailClient guide={guide} />;
}
