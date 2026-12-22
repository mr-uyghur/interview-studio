'use client';

import { Inline } from '@/visuals/Inline';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  StickyNote,
  XCircle,
} from 'lucide-react';
import {
  EditorialLessonContext,
  SectionMetaContext,
} from '@/components/editorial/lessonContext';
import { getTrackSummary } from '@/content/curriculum';
import type {
  CheckpointQuestion,
  CurriculumNode,
  LessonFrontmatter,
  LevelBar,
} from '@/content/types';
import { useStudyData, useUi } from './AppProvider';
import { Provenance } from './editorial/Provenance';
import { MasteryCheckIn } from './MasteryCheckIn';
import { MasteryChip } from './MasteryChip';
import { NoteSheet } from './NoteSheet';

const LEVEL_TABS: Array<{ id: LevelBar; label: string; tag: string }> = [
  { id: 'mid', label: 'Mid-level', tag: 'L4 / E4' },
  { id: 'senior', label: 'Senior', tag: 'L5 / E5' },
  { id: 'staff', label: 'Staff+', tag: 'L6+' },
];

const DEFAULT_LEVEL_EXPECTATIONS: Record<LevelBar, string[]> = {
  mid: [
    'Produces a clean, working end-to-end solution or architecture with clear core entities.',
    'Explains time/space complexity or primary scaling bottlenecks accurately.',
  ],
  senior: [
    'Proactively identifies hotspots, concurrency races, and failure modes before prompting.',
    'Articulates concrete tradeoffs with quantitative capacity or latency anchors.',
  ],
  staff: [
    'Drives multi-region, blast-radius isolation, backpressure, and operational observability.',
    'Frames organizational/API evolution constraints and cost-vs-latency tradeoffs crisply.',
  ],
};

export function LessonCheckpointBlock({
  checkpoint,
}: {
  checkpoint: CheckpointQuestion;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const isAnswered = selectedIndex !== null;
  const isCorrect = selectedIndex === checkpoint.correctIndex;

  return (
    <div className="rounded-xl border border-hairline bg-surface p-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-accent">
          Checkpoint
        </span>
        {isAnswered && (
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              isCorrect ? 'text-ok' : 'text-bad'
            }`}
          >
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                Verified
              </>
            ) : (
              <>
                <XCircle className="h-3.5 w-3.5" aria-hidden />
                Review explanation
              </>
            )}
          </span>
        )}
      </div>

      <p className="mb-3 font-sans text-sm font-medium leading-relaxed text-ink">
        <Inline>{checkpoint.prompt}</Inline>
      </p>

      <div className="space-y-2">
        {checkpoint.options.map((option, idx) => {
          const isChosen = selectedIndex === idx;
          const isAnswer = idx === checkpoint.correctIndex;

          let style = 'bg-subtle text-ink-secondary hover:bg-hairline/70 hover:text-ink';
          if (isAnswered) {
            if (isAnswer) {
              style = 'bg-accent-soft text-ink ring-1 ring-inset ring-ok/40';
            } else if (isChosen) {
              style = 'bg-bad/10 text-ink ring-1 ring-inset ring-bad/40';
            }
          }

          return (
            <button
              key={option}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`flex w-full items-start gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-xs leading-relaxed transition-colors ${style}`}
            >
              <span className="mt-0.5 font-mono text-xs font-medium text-ink-muted">
                {String.fromCharCode(65 + idx)}.
              </span>
              <span className="flex-1"><Inline>{option}</Inline></span>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <p className="mt-3 rounded-lg bg-subtle px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary">
          <span className="font-semibold text-ink">Why: </span>
          <Inline>{checkpoint.explanation}</Inline>
        </p>
      )}
    </div>
  );
}

export function LevelCalibrationPanel({
  expectations,
  defaultLevel,
}: {
  expectations?: Record<LevelBar, string[]>;
  defaultLevel: LevelBar;
}) {
  const [selectedLevel, setSelectedLevel] = useState<LevelBar>(defaultLevel);

  useEffect(() => {
    setSelectedLevel(defaultLevel);
  }, [defaultLevel]);

  const bullets =
    expectations?.[selectedLevel]?.length
      ? expectations[selectedLevel]
      : DEFAULT_LEVEL_EXPECTATIONS[selectedLevel];

  return (
    <section
      aria-labelledby="level-calibration-heading"
      className="rounded-xl border border-hairline bg-surface p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="level-calibration-heading"
            className="font-serif text-xl font-medium tracking-tight text-ink"
          >
            Level calibration
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            What interviewers look for at each target level
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Interview level calibration"
          className="inline-flex rounded-lg bg-subtle p-1"
        >
          {LEVEL_TABS.map((tab) => {
            const active = selectedLevel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedLevel(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
                <span className="ml-1 hidden font-mono text-xs text-ink-muted sm:inline">
                  ({tab.tag})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ul className="mt-4 space-y-2.5 border-t border-hairline pt-4">
        {bullets.map((point) => (
          <li
            key={point}
            className="flex items-start gap-2.5 font-sans text-sm leading-relaxed text-ink-secondary"
          >
            <span
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-lens"
              aria-hidden
            />
            <span><Inline>{point}</Inline></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LessonPrevNextFooter({
  trackId,
  prevAuthored,
  nextAuthored,
}: {
  trackId: string;
  prevAuthored?: CurriculumNode | null;
  nextAuthored?: CurriculumNode | null;
}) {
  if (!prevAuthored && !nextAuthored) {
    return (
      <div className="border-t border-hairline pt-6">
        <Link
          href={`/learn/${trackId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to track curriculum
        </Link>
      </div>
    );
  }

  return (
    <nav
      aria-label="Lesson navigation"
      className="grid gap-3 border-t border-hairline pt-6 sm:grid-cols-2"
    >
      {prevAuthored ? (
        <Link
          href={`/learn/${prevAuthored.id}`}
          className="group flex flex-col rounded-xl border border-hairline bg-surface p-4 transition-colors hover:border-strong"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Previous lesson
          </span>
          <span className="mt-1 font-serif text-base font-medium text-ink group-hover:text-accent">
            {prevAuthored.title}
          </span>
        </Link>
      ) : (
        <div />
      )}

      {nextAuthored ? (
        <Link
          href={`/learn/${nextAuthored.id}`}
          className="group flex flex-col items-end rounded-xl border border-hairline bg-surface p-4 text-right transition-colors hover:border-strong"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            Next lesson
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </span>
          <span className="mt-1 font-serif text-base font-medium text-ink group-hover:text-accent">
            {nextAuthored.title}
          </span>
        </Link>
      ) : (
        <div />
      )}
    </nav>
  );
}

export interface EditorialLessonLayoutProps {
  node: CurriculumNode;
  frontmatter: LessonFrontmatter;
  prevAuthored?: CurriculumNode | null;
  nextAuthored?: CurriculumNode | null;
  children: ReactNode;
}

export function EditorialLessonLayout({
  node,
  frontmatter,
  prevAuthored,
  nextAuthored,
  children,
}: EditorialLessonLayoutProps) {
  const { snapshot, activeGuide, buildLessonCallbacks } = useStudyData();
  const { cinemaMode, toggleCinemaMode } = useUi();
  const study = buildLessonCallbacks(node.id);
  const progressRecord = snapshot.progress[node.id];
  const trackSummary = getTrackSummary(node.track);

  const [activeSectionId, setActiveSectionId] = useState<string>(
    frontmatter.sections[0]?.id ?? 'general'
  );
  const [noteSheetOpen, setNoteSheetOpen] = useState(false);
  const [noteSectionId, setNoteSectionId] = useState<string>(
    frontmatter.sections[0]?.id ?? 'general'
  );
  const articleRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const firstId = frontmatter.sections[0]?.id ?? 'general';
    setActiveSectionId(firstId);
    setNoteSectionId(firstId);
  }, [frontmatter.id, frontmatter.sections]);

  useEffect(() => {
    const container = articleRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    const sectionEls = Array.from(
      container.querySelectorAll<HTMLElement>('[data-section-id]')
    );
    if (sectionEls.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let best: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) {
              best = entry;
            }
          }
        }
        const id = (best?.target as HTMLElement | undefined)?.dataset.sectionId;
        if (id) setActiveSectionId(id);
      },
      { rootMargin: '-18% 0px -55% 0px', threshold: [0.1, 0.35, 0.65] }
    );

    for (const el of sectionEls) observer.observe(el);
    return () => observer.disconnect();
  }, [frontmatter.id]);

  const activePresetId = useMemo(
    () => frontmatter.sections.find((s) => s.id === activeSectionId)?.simPresetId,
    [activeSectionId, frontmatter.sections]
  );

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

  const scrollToCheckIn = () => {
    document
      .getElementById('mastery-checkin')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isLensMatch = Boolean(
    activeGuide && node.companyTags.includes(activeGuide.slug)
  );

  const lessonCtxValue = useMemo(
    () => ({
      stagePluginId: frontmatter.stagePluginId,
      activePresetId,
      cinemaMode,
      onToggleCinema: toggleCinemaMode,
    }),
    [activePresetId, cinemaMode, frontmatter.stagePluginId, toggleCinemaMode]
  );

  const sectionMetaValue = useMemo(
    () => ({
      renderHeaderAction,
      renderFooter,
    }),
    [renderFooter, renderHeaderAction]
  );

  return (
    <EditorialLessonContext.Provider value={lessonCtxValue}>
      <SectionMetaContext.Provider value={sectionMetaValue}>
        <div className="lesson-editorial mx-auto max-w-measure px-4 py-10 sm:px-6 sm:py-12">
          {/* Quiet Breadcrumb */}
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

          {/* Editorial Title Block */}
          <header className="border-b border-hairline pb-8">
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
                  High-yield for {activeGuide.company} {activeGuide.level}
                </span>
              )}

              <div className="ml-auto flex flex-wrap items-center gap-2">
                <MasteryChip
                  mastery={study.mastery}
                  onClick={scrollToCheckIn}
                  title="Jump to end-of-lesson mastery check-in"
                />

                <button
                  type="button"
                  onClick={() => openNotesFor(activeSectionId)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-strong hover:text-ink"
                >
                  <StickyNote className="h-3.5 w-3.5 text-accent" aria-hidden />
                  <span>Notes ({totalNotesCount})</span>
                </button>

                <a
                  href={node.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-ink-muted transition-colors hover:text-accent"
                >
                  <span>Reference</span>
                  <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
              </div>
            </div>
            <Provenance data={frontmatter.provenance} />
          </header>

          {/* MDX Editorial Prose */}
          <article ref={articleRef} className="pt-8">
            {children}
          </article>

          {/* End-of-lesson Calibration & Check-In */}
          <div className="mt-14 space-y-8 border-t border-hairline pt-10">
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
    </EditorialLessonContext.Provider>
  );
}
