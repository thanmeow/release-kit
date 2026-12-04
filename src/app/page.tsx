"use client";

import { useRef, useState } from "react";
import { DemoBadge } from "@/components/DemoBadge";
import { EmptyState } from "@/components/EmptyState";
import { GenerateError } from "@/components/GenerateError";
import { EMPTY_FORM, GeneratorForm, toFormValues } from "@/components/GeneratorForm";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import { ResultsView } from "@/components/ResultsView";
import { SettingsDialog } from "@/components/SettingsDialog";
import { ResultsSkeleton } from "@/components/Skeletons";
import { Toaster } from "@/components/Toaster";
import { smallButton } from "@/components/ui";
import { useHistory, useReleaseKit } from "@/hooks/useReleaseKit";
import { EXAMPLES } from "@/lib/examples";
import { clearHistory, deleteEntry, type HistoryEntry } from "@/lib/history";
import type { FormValues } from "@/lib/schemas";

export default function Home() {
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const release = useReleaseKit();
  const history = useHistory();
  const { current } = release;
  const exampleIndex = useRef(0);

  function openFromHistory(entry: HistoryEntry) {
    release.openEntry(entry);
    setForm(toFormValues(entry.input));
    setHistoryOpen(false);
  }

  /** Fill the form with the next sample project (cycles through them). */
  function tryExample() {
    setForm(EXAMPLES[exampleIndex.current % EXAMPLES.length]);
    exampleIndex.current++;
    document.getElementById("topic")?.focus();
  }

  // Short message for screen readers (the results themselves are not a live region).
  const status = release.loading ? "Generating your release kit…" : current ? "Release kit ready." : "";

  return (
    <>
      <a
        href="#results"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-amber-400 focus:px-3 focus:py-2 focus:font-semibold focus:text-black"
      >
        Skip to results
      </a>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300/90">For film &amp; music studios</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="font-display text-5xl leading-none text-zinc-50 sm:text-6xl">
                Release <em className="text-amber-300">Kit</em>
              </h1>
              {current?.demo && <DemoBadge />}
            </div>
            <p className="mt-4 text-zinc-300">
              Turn a song or short film idea into everything you need to release it: YouTube titles and description,
              hashtags, Shorts and Reels captions, a shareable release page and a Discord announcement.
            </p>
          </div>
          <nav aria-label="App" className="flex gap-2">
            <button type="button" onClick={() => setHistoryOpen(true)} className={smallButton}>
              History{history.length > 0 && ` (${history.length})`}
            </button>
            <button type="button" onClick={() => setSettingsOpen(true)} className={smallButton}>
              Settings
            </button>
          </nav>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section aria-label="Your project" className="lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-5 shadow-2xl shadow-black/40 backdrop-blur sm:p-6">
              <GeneratorForm
                values={form}
                onChange={setForm}
                onSubmit={() => release.generate(form)}
                onTryExample={tryExample}
                loading={release.loading}
              />
            </div>
          </section>

          <section id="results" aria-label="Results" className="min-w-0 scroll-mt-6">
            <p className="sr-only" role="status" aria-live="polite">
              {status}
            </p>
            {release.error && (
              <GenerateError
                error={release.error}
                onTryAgain={() => release.error && release.generate(release.error.input)}
                onShowDemo={() => release.error && release.showDemo(release.error.input)}
              />
            )}
            {release.loading ? (
              <ResultsSkeleton />
            ) : current ? (
              <ResultsView
                // Remount when a different kit is opened, so open editors are discarded.
                key={current.id}
                kit={current.kit}
                input={current.input}
                demo={current.demo}
                models={current.models}
                regenerating={release.regenerating}
                sectionErrors={release.sectionErrors}
                onRegenerate={release.regenerate}
                onUpdate={release.updateSection}
                release={current.release}
                onSaveRelease={release.updateRelease}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            ) : (
              !release.error && <EmptyState onTryExample={tryExample} />
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-white/5 px-4 py-6 text-center text-xs text-zinc-400">
        Release Kit · Built with Next.js, Gemini and Discord webhooks · Your history stays in this browser
      </footer>

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        entries={history}
        currentId={current?.id}
        onOpenEntry={openFromHistory}
        onDelete={deleteEntry}
        onClear={clearHistory}
      />
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
      <Toaster />
    </>
  );
}
