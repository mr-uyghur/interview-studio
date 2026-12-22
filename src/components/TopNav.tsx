'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { allGuides } from '@/content/curriculum';
import { useStudyActions, useStudyData, useUi } from './AppProvider';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/learn', label: 'Curriculum' },
  { href: '/practice', label: 'Practice' },
  { href: '/guides', label: 'Guides' },
  { href: '/quick-references', label: 'Quick Refs' },
];

export function TopNav() {
  const pathname = usePathname();
  const { snapshot, activeGuide } = useStudyData();
  const { updatePreferences } = useStudyActions();
  const { setCommandPaletteOpen, theme, toggleTheme } = useUi();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeSlug = snapshot.preferences.activeGuideSlug;

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 font-serif text-lg font-semibold tracking-tight text-ink transition-colors hover:text-accent"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm bg-accent"
              aria-hidden
            />
            <span>Interview Studio</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-subtle text-ink'
                      : 'text-ink-muted hover:bg-subtle/60 hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Open global search"
            title="Search (Ctrl+K / Cmd+K)"
            className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink-muted transition-colors hover:border-strong hover:text-ink"
          >
            <Search className="h-3.5 w-3.5 text-accent" aria-hidden />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink-muted sm:inline">
              ⌘K
            </kbd>
          </button>

          <div className="hidden items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 py-1 sm:flex">
            <Compass className="h-3.5 w-3.5 shrink-0 text-lens" aria-hidden />
            <select
              aria-label="Active Company and Level Lens"
              value={activeSlug}
              onChange={(e) => {
                void updatePreferences({ activeGuideSlug: e.target.value });
              }}
              className="max-w-[165px] cursor-pointer bg-transparent py-0.5 text-xs font-medium text-ink focus:outline-none"
            >
              {allGuides.map((guide) => (
                <option key={guide.slug} value={guide.slug} className="bg-surface text-ink">
                  {guide.company} — {guide.level}
                </option>
              ))}
            </select>
            {activeGuide && (
              <Link
                href={`/guides/${activeGuide.slug}`}
                className="hidden rounded bg-lens-soft px-1.5 py-0.5 text-xs font-medium uppercase text-lens hover:opacity-85 lg:inline-flex"
                title={`View ${activeGuide.title}`}
              >
                {activeGuide.defaultLevelBar}
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to Warm Paper light mode' : 'Switch to Slate-Ink dark mode'}
            className="inline-flex items-center justify-center rounded-lg border border-hairline bg-surface p-1.5 text-ink-secondary transition-colors hover:border-strong hover:text-ink"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden />
            ) : (
              <Moon className="h-4 w-4" aria-hidden />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex items-center justify-center rounded-lg border border-hairline bg-surface p-1.5 text-ink-secondary hover:bg-subtle hover:text-ink md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden />
            ) : (
              <Menu className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-hairline bg-surface px-4 py-3 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive
                      ? 'bg-subtle text-ink'
                      : 'text-ink-secondary hover:bg-subtle/60 hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 border-t border-hairline pt-3 sm:hidden">
            <label
              htmlFor="mobile-guide-lens"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted"
            >
              <Compass className="h-3.5 w-3.5 text-lens" aria-hidden />
              <span>Target Company &amp; Level</span>
            </label>
            <select
              id="mobile-guide-lens"
              value={activeSlug}
              onChange={(e) => {
                void updatePreferences({ activeGuideSlug: e.target.value });
              }}
              className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              {allGuides.map((guide) => (
                <option key={guide.slug} value={guide.slug} className="bg-surface text-ink">
                  {guide.company} — {guide.level}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
}
