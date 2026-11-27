'use client';

import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Maximize2, X } from 'lucide-react';
import {
  getStageModality,
  loadStageComponent,
} from '@/content/stages/registry';
import { useEditorialLesson } from './lessonContext';

export interface InlineStageSlotProps {
  /** Explicit plugin id; falls back to the lesson's frontmatter `stagePluginId`. */
  stagePluginId?: string;
  /** Explicit preset; falls back to the active section's `simPresetId`. */
  presetId?: string;
  title?: string;
  caption?: string;
  height?: number;
}

class StageErrorBoundary extends Component<
  { children: ReactNode; label: string },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[InlineStageSlot] stage "${this.props.label}" crashed`, error, info.componentStack);
  }
  render() {
    if (this.state.failed) {
      return (
        <StagePlaceholder>
          This interactive figure failed to load. The lesson text is unaffected.
        </StagePlaceholder>
      );
    }
    return this.props.children;
  }
}

function StagePlaceholder({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-ink-muted">
      {children}
    </div>
  );
}

/** Tracks whether the element is within `margin` px of the viewport. */
function useNearViewport(margin = 400) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  const [everNear, setEverNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      setEverNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        if (entry.isIntersecting) setEverNear(true);
      },
      { rootMargin: `${margin}px 0px` }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [margin]);

  return { ref, near, everNear };
}

/**
 * Inline interactive figure. Lazy-loads the stage plugin from the registry
 * only when near the viewport. 3D stages are unmounted when scrolled far away
 * (single WebGL context budget) and while the Cinema modal hosts the single
 * live instance.
 */
export function InlineStageSlot({
  stagePluginId,
  presetId,
  title,
  caption,
  height = 460,
}: InlineStageSlotProps) {
  const lesson = useEditorialLesson();
  const pluginId = stagePluginId ?? lesson.stagePluginId;
  const activePresetId = presetId ?? lesson.activePresetId;
  const modality = pluginId ? getStageModality(pluginId) : undefined;
  const is3d = modality === '3d';
  const StageComponent = useMemo(
    () => (pluginId ? loadStageComponent(pluginId) : null),
    [pluginId]
  );

  const { ref, near, everNear } = useNearViewport();
  const [cinema, setCinema] = useState(false);
  const toggleCinema = useCallback(() => setCinema((c) => !c), []);

  useEffect(() => {
    if (!cinema) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCinema(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [cinema]);

  const shouldMountInline = !cinema && (is3d ? near : everNear);

  const frameClass = is3d
    ? 'border-stage-border bg-stage-bg text-stage-ink'
    : 'border-hairline bg-surface text-ink';
  const barClass = is3d ? 'border-stage-border' : 'border-hairline';
  const btnClass = is3d
    ? 'text-stage-ink/70 hover:bg-white/10 hover:text-stage-ink'
    : 'text-ink-muted hover:bg-subtle hover:text-ink';

  const renderStage = (isCinema: boolean) => {
    if (!pluginId || !StageComponent) {
      return (
        <StagePlaceholder>
          {pluginId
            ? `Interactive stage “${pluginId}” is not registered yet.`
            : 'No stage plugin configured for this figure.'}
        </StagePlaceholder>
      );
    }
    return (
      <StageErrorBoundary label={pluginId}>
        <Suspense
          fallback={<StagePlaceholder>Loading interactive figure…</StagePlaceholder>}
        >
          <StageComponent
            activePresetId={activePresetId}
            cinemaMode={isCinema}
            onToggleCinema={toggleCinema}
          />
        </Suspense>
      </StageErrorBoundary>
    );
  };

  const canCinema = Boolean(StageComponent);

  return (
    <figure className="my-8 w-full">
      <div
        ref={ref}
        className={`overflow-hidden rounded-xl border ${frameClass}`}
        data-stage-plugin={pluginId}
        data-stage-modality={modality}
      >
        {(title || canCinema) && (
          <div className={`flex items-center justify-between gap-3 border-b px-4 py-2 ${barClass}`}>
            <p className="truncate font-sans text-sm font-medium">{title ?? ''}</p>
            {canCinema && (
              <button
                type="button"
                onClick={toggleCinema}
                aria-label="Open figure in cinema mode"
                title="Cinema (fullscreen)"
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${btnClass}`}
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden />
                Cinema
              </button>
            )}
          </div>
        )}
        <div className="relative w-full" style={{ height }}>
          {shouldMountInline ? (
            renderStage(false)
          ) : cinema ? (
            <StagePlaceholder>Viewing in cinema mode</StagePlaceholder>
          ) : null}
        </div>
      </div>
      {caption && (
        <figcaption className="mt-2 max-w-measure font-sans text-sm leading-relaxed text-ink-muted">
          {caption}
        </figcaption>
      )}

      {cinema && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title ?? 'Interactive figure'}
          className="fixed inset-0 z-50 flex flex-col bg-stage-bg text-stage-ink"
        >
          <div className="flex items-center justify-between border-b border-stage-border px-5 py-3">
            <p className="font-sans text-sm font-medium">{title ?? 'Interactive figure'}</p>
            <button
              type="button"
              onClick={toggleCinema}
              aria-label="Close cinema mode"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-stage-ink/80 hover:bg-white/10 hover:text-stage-ink"
            >
              <X className="h-4 w-4" aria-hidden />
              Close (Esc)
            </button>
          </div>
          <div className="relative min-h-0 flex-1">{renderStage(true)}</div>
        </div>
      )}
    </figure>
  );
}
