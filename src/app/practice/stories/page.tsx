import { PracticeShell } from '@/components/practice/shared';
import { StoryBuilder } from '@/components/practice/StoryBuilder';

export const metadata = { title: 'Your stories | Interview Studio' };

export default function StoriesPage() {
  return (
    <PracticeShell title="Your stories" intro="Write each one once: context, actions, result, learning. Then practise telling them.">
      <StoryBuilder />
    </PracticeShell>
  );
}
