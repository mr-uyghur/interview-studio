'use client';

import { Inline } from '@/visuals/Inline';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Clock, ExternalLink, StickyNote } from 'lucide-react';
import { SectionMetaContext } from '@/components/editorial/lessonContext';
import { getTrackSummary } from '@/content/curriculum';
import type { CodingSpec } from '@/content/specs/types';
import type { CurriculumNode, LessonFrontmatter } from '@/content/types';
import { useStudyData } from './AppProvider';
import {
  LessonCheckpointBlock,
  LessonPrevNextFooter,
  LevelCalibrationPanel,
} from './EditorialLessonLayout';
import { Provenance } from './editorial/Provenance';
import { MasteryCheckIn } from './MasteryCheckIn';
import { MasteryChip } from './MasteryChip';
import { NoteSheet } from './NoteSheet';

const CodingWorkspacePanel = dynamic(
  () =>
    import('@/sandbox/CodingWorkspacePanel').then(
      (m) => m.CodingWorkspacePanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[460px] items-center justify-center bg-stage-bg px-6 text-sm text-stage-ink/70">
        Loading coding workspace...
      </div>
    ),
  }
);

export interface CodingLessonLayoutProps {
  node: CurriculumNode;
  frontmatter: LessonFrontmatter;
  spec?: CodingSpec;
  prevAuthored?: CurriculumNode | null;
  nextAuthored?: CurriculumNode | null;
  children: ReactNode;
}

export function CodingLessonLayout({
  node,
  frontmatter,
  spec,
  prevAuthored,
  nextAuthored,
  children,
}: CodingLessonLayoutProps) {
  const { snapshot, activeGuide, buildLessonCallbacks } = useStudyData();
  const study = buildLessonCallbacks(node.id);
  const progressRecord = snapshot.progress[node.id];
  const trackSummary = getTrackSummary(node.track);

  const [mobilePane, setMobilePane] = useState<'lesson' | 'workspace'>('lesson');
  const [noteSheetOpen, setNoteSheetOpen] = useState(false);
  const [noteSectionId, setNoteSectionId] = useState<string>(
    frontmatter.sections[0]?.id ?? 'general'
  );

  useEffect(() => {
    setNoteSectionId(frontmatter.sections[0]?.id ?? 'general');
    setMobilePane('lesson');
  }, [frontmatter.id, frontmatter.sections]);

  const sectionById = useMemo(
    () => new Map(frontmatter.sections.map((s) => [s.id, s])),
    [frontmatter.sections]
  );

  const totalNotesCount = useMemo(
    () =>
      Object.values(study.notesBySection).reduce(
        (sum, list) => sum + list.length,
        0
      ),
    [study.notesBySection]
  );

  const openNotesFor = useCallback((sectionId: string) => {
    setNoteSectionId(sectionId);
    setNoteSheetOpen(true);
  }, []);

  const renderHeaderAction = useCallback(
    (sectionId: string) => {
      const count = (study.notesBySection[sectionId] ?? []).length;
      return (
        <button
          type="button"
          onClick={() => openNotesFor(sectionId)}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
        >
          <StickyNote className="h-3.5 w-3.5" aria-hidden />
          <span>{count > 0 ? `Notes (${count})` : '+ Note'}</span>
        </button>
      );
    },
    [openNotesFor, study.notesBySection]
  );

  const renderFooter = useCallback(
    (sectionId: string) => {
      const checkpoint = sectionById.get(sectionId)?.checkpoint;
      if (!checkpoint) return null;
      return <LessonCheckpointBlock checkpoint={checkpoint} />;
    },
    [sectionById]
  );

  const sectionMetaValue = useMemo(
    () => ({
      renderHeaderAction,
      renderFooter,
    }),
    [renderFooter, renderHeaderAction]
  );

  const scrollToCheckIn = () => {
    setMobilePane('lesson');
    window.requestAnimationFrame(() => {
      document
        .getElementById('mastery-checkin')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const isLensMatch = Boolean(
    activeGuide && node.companyTags.includes(activeGuide.slug)
  );

  return (
    <SectionMetaContext.Provider value={sectionMetaValue}>
      {/* Mobile (<lg) sticky segmented switcher */}
      <div className="sticky top-14 z-30 border-b border-hairline bg-canvas/95 px-4 py-2 backdrop-blur-sm lg:hidden">
        <div
          role="tablist"
          aria-label="Coding lesson view"
          className="mx-auto grid max-w-md grid-cols-2 rounded-lg bg-subtle p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobilePane === 'lesson'}
            onClick={() => setMobilePane('lesson')}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
              mobilePane === 'lesson'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Lesson
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobilePane === 'workspace'}
            onClick={() => setMobilePane('workspace')}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
              mobilePane === 'workspace'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Workspace
          </button>
        </div>
      </div>

      {/* Desktop 2-pane split: 44% Prose | 56% Sticky Slate Observatory Workspace */}
      <div className="lg:grid lg:grid-cols-[44%_56%]">
        <div
          className={`px-4 py-8 sm:px-8 lg:py-10 ${
            mobilePane === 'lesson' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="mx-auto max-w-measure">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 flex flex-wrap items-center gap-2 text-xs text-ink-muted"
            >
              <Link href="/learn" className="hover:text-ink">
                Curriculum
              </Link>
              <span aria-hidden>/</span>
              <Link href={`/learn/${node.track}`} className="hover:text-ink">
                {trackSummary?.title ?? node.track}
              </Link>
              <span aria-hidden>/</span>
              <span className="capitalize text-ink-secondary">
                {node.section.replace(/-/g, ' ')}
              </span>
            </nav>

            <header className="border-b border-hairline pb-7">
              <h1 className="font-serif text-[2rem] font-medium leading-[1.2] tracking-tight text-ink">
                {node.title}
              </h1>

              {frontmatter.subtitle && (
                <p className="mt-3 font-sans text-[1.03125rem] leading-[1.7] text-ink-secondary">
                  <Inline>{frontmatter.subtitle}</Inline>
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden />
                  {frontmatter.readingMinutes} min read
                </span>

                {isLensMatch && activeGuide && (
                  <span className="rounded-full bg-lens-soft px-2.5 py-1 text-xs font-medium text-lens">
                    High-yield for {activeGuide.company}
                  </span>
                )}

                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <MasteryChip
                    mastery={study.mastery}
                    onClick={scrollToCheckIn}
                  />
                  <button
                    type="button"
                    onClick={() => openNotesFor(noteSectionId)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-strong hover:text-ink"
                  >
                    <StickyNote className="h-3.5 w-3.5 text-accent" aria-hidden />
                    <span>Notes ({totalNotesCount})</span>
                  </button>
                  <a
                    href={node.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-ink-muted hover:text-accent"
                  >
                    <span>Ref</span>
                    <ExternalLink className="h-3 w-3" aria-hidden />
                  </a>
                </div>
              </div>
              <Provenance data={frontmatter.provenance} />
            </header>

            <article className="pt-8">{children}</article>

            <div className="mt-12 space-y-8 border-t border-hairline pt-8">
              <LevelCalibrationPanel
                expectations={frontmatter.levelExpectations}
                defaultLevel={study.defaultLevelBar}
              />

              <MasteryCheckIn
                mastery={study.mastery}
                nextReviewAt={progressRecord?.nextReviewAt}
                onSaveProgress={study.onSaveProgress}
              />

              <LessonPrevNextFooter
                trackId={node.track}
                prevAuthored={prevAuthored}
                nextAuthored={nextAuthored}
              />
            </div>
          </div>
        </div>

        {/* Sticky 56% Coding Workspace Pane */}
        <aside
          aria-label="Interactive coding workspace"
          className={`border-stage-border bg-stage-bg text-stage-ink lg:sticky lg:top-14 lg:block lg:h-[calc(100vh-3.5rem)] lg:border-l ${
            mobilePane === 'workspace'
              ? 'block min-h-[calc(100vh-6.75rem)]'
              : 'hidden'
          }`}
        >
          {spec ? (
            <CodingWorkspacePanel
              moduleId={node.id}
              spec={spec}
              defaultLanguage={study.preferredLang}
              onSaveSubmission={study.onSaveSubmission}
            />
          ) : (
            <div className="flex h-full min-h-[420px] items-center justify-center px-6 text-center text-sm text-stage-ink/70">
              Coding specification for <code className="mx-1 font-mono">{node.id}</code> is not registered yet.
            </div>
          )}
        </aside>
      </div>

      <NoteSheet
        open={noteSheetOpen}
        onClose={() => setNoteSheetOpen(false)}
        moduleTitle={node.title}
        sections={frontmatter.sections.map((s) => ({
          id: s.id,
          title: s.title,
        }))}
        activeSectionId={noteSectionId}
        onSelectSection={setNoteSectionId}
        notesBySection={study.notesBySection}
        onSaveNote={study.onSaveNote}
        onDeleteNote={study.onDeleteNote}
      />
    </SectionMetaContext.Provider>
  );
}
