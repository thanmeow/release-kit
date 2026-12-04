"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { sectionToText } from "@/lib/format";
import { mockKit } from "@/lib/mock";
import type { ReleaseDraft } from "@/lib/release";
import {
  getHistory,
  getServerHistory,
  newEntryId,
  subscribeHistory,
  upsertEntry,
  type HistoryEntry,
} from "@/lib/history";
import {
  KitShapeSchema,
  type ApiErrorBody,
  type FormValues,
  type GenerateResponse,
  type RegenerateResponse,
  type ReleaseKit,
  type Section,
} from "@/lib/schemas";

type SectionFlags = Partial<Record<Section, boolean>>;
type SectionErrors = Partial<Record<Section, string>>;

/** An error from /api/generate. `retryable` means Gemini was overloaded or timed out. */
class GenerateError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
  ) {
    super(message);
  }
}

/** A failed full generation. `input` is kept so the UI can retry or show demo output for it. */
export type GenerateErrorState = { message: string; retryable: boolean; input: FormValues };

async function postGenerate<T>(body: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new GenerateError("Network error: could not reach the server. Check your connection.", true);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = data as ApiErrorBody | null;
    throw new GenerateError(err?.error ?? `Request failed (${res.status})`, err?.retryable === true);
  }
  return data as T;
}

const messageOf = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong.");
const toErrorState = (err: unknown, input: FormValues): GenerateErrorState => ({
  message: messageOf(err),
  retryable: err instanceof GenerateError && err.retryable,
  input,
});

/** Add a model name to the list once. */
const withModel = (models: string[], model: string | null) =>
  model && !models.includes(model) ? [...models, model] : models;

/** Saved history, kept in sync with localStorage (and other tabs). */
export function useHistory(): HistoryEntry[] {
  return useSyncExternalStore(subscribeHistory, getHistory, getServerHistory);
}

/**
 * State for the open release kit: generate, regenerate one section, edit,
 * and reopen from history. The open kit is a HistoryEntry, so every change
 * is saved to history automatically.
 */
export function useReleaseKit() {
  const [current, setCurrent] = useState<HistoryEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<GenerateErrorState | null>(null);
  const [regenerating, setRegenerating] = useState<SectionFlags>({});
  const [sectionErrors, setSectionErrors] = useState<SectionErrors>({});

  // Bumped whenever a different kit is opened. Responses that arrive for an
  // older kit (e.g. a slow regenerate) check this and are ignored.
  const kitToken = useRef(0);

  // Persist every change: a new generation, an edit or a regenerated section.
  useEffect(() => {
    if (current) upsertEntry(current);
  }, [current]);

  function resetStatus() {
    setError(null);
    setRegenerating({});
    setSectionErrors({});
  }

  async function generate(input: FormValues) {
    const token = ++kitToken.current;
    resetStatus();
    setLoading(true);
    try {
      const data = await postGenerate<GenerateResponse>(input);
      if (token !== kitToken.current) return;
      setCurrent({
        id: newEntryId(),
        createdAt: Date.now(),
        input,
        kit: data.kit,
        demo: data.demo,
        models: withModel([], data.model),
      });
    } catch (err) {
      if (token === kitToken.current) setError(toErrorState(err, input));
    } finally {
      if (token === kitToken.current) setLoading(false);
    }
  }

  async function regenerate(section: Section) {
    if (!current) return;
    const token = kitToken.current;
    setRegenerating((r) => ({ ...r, [section]: true }));
    setSectionErrors((e) => ({ ...e, [section]: undefined }));
    try {
      // Regenerate with the settings that produced this kit (not whatever is in the form now).
      const data = await postGenerate<RegenerateResponse>({
        ...current.input,
        section,
        avoid: sectionToText(current.kit, section).slice(0, 5000),
      });
      if (token !== kitToken.current) return;
      const value = KitShapeSchema.shape[section].safeParse(data.value);
      if (!value.success) throw new Error("The AI returned an unexpected response. Please try again.");
      updateSection(section, value.data as ReleaseKit[typeof section]);
      setCurrent((prev) => (prev ? { ...prev, models: withModel(prev.models, data.model) } : prev));
    } catch (err) {
      if (token === kitToken.current) setSectionErrors((e) => ({ ...e, [section]: messageOf(err) }));
    } finally {
      if (token === kitToken.current) setRegenerating((r) => ({ ...r, [section]: false }));
    }
  }

  function updateSection<S extends Section>(section: S, value: ReleaseKit[S]) {
    setCurrent((prev) => (prev ? { ...prev, kit: { ...prev.kit, [section]: value } } : prev));
  }

  function updateRelease(release: ReleaseDraft) {
    setCurrent((prev) => (prev ? { ...prev, release } : prev));
  }

  /** Fallback when Gemini is unavailable: show sample output (built in the browser) with the Demo badge. */
  function showDemo(input: FormValues) {
    kitToken.current++;
    resetStatus();
    setLoading(false);
    setCurrent({ id: newEntryId(), createdAt: Date.now(), input, kit: mockKit(input), demo: true, models: [] });
  }

  function openEntry(entry: HistoryEntry) {
    kitToken.current++;
    resetStatus();
    setLoading(false);
    setCurrent(entry);
  }

  return { current, loading, error, regenerating, sectionErrors, generate, regenerate, updateSection, updateRelease, showDemo, openEntry };
}
