"use client";

import { useId, type FormEvent } from "react";
import { GENRE_SUGGESTIONS, LANGUAGES, RELEASE_TYPES, TONES, type FormValues } from "@/lib/schemas";
import { inputClass, smallButton } from "./ui";

export const EMPTY_FORM: FormValues = {
  topic: "",
  type: "Song",
  genre: "",
  tone: "Cinematic",
  language: "English",
  artist: "",
  credits: "",
  audience: "",
};

/** Fill in missing optional fields so every input stays controlled (e.g. when reopening history). */
export function toFormValues(input: FormValues): FormValues {
  return { ...EMPTY_FORM, ...input, artist: input.artist ?? "", credits: input.credits ?? "", audience: input.audience ?? "" };
}

type Props = {
  values: FormValues;
  onChange: (values: FormValues) => void;
  onSubmit: () => void;
  onTryExample: () => void;
  loading: boolean;
};

const labelClass = "mb-1.5 block text-sm font-medium text-zinc-300";

/** A row of radio buttons styled as segmented pills. */
function Segmented<T extends string>(props: {
  legend: string;
  name: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className={labelClass}>{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input
              type="radio"
              name={props.name}
              value={option}
              checked={props.value === option}
              onChange={() => props.onChange(option)}
              className="peer sr-only"
            />
            <span className="block rounded-full border border-white/10 px-3 py-1.5 text-sm text-zinc-300 transition-colors peer-checked:border-amber-400/70 peer-checked:bg-amber-400/15 peer-checked:text-amber-200 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400/60 hover:bg-white/5">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function GeneratorForm({ values, onChange, onSubmit, onTryExample, loading }: Props) {
  const id = useId();
  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    onChange({ ...values, [key]: value });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl text-zinc-50">Your project</h2>
        <button type="button" onClick={onTryExample} className={smallButton}>
          ✨ Try an example
        </button>
      </div>

      <div>
        <label htmlFor="topic" className={labelClass}>
          Topic / idea{" "}
          <span className="text-amber-400" aria-hidden>
            *
          </span>
          <span className="sr-only">(required)</span>
        </label>
        <textarea
          id="topic"
          required
          minLength={3}
          maxLength={2000}
          rows={4}
          value={values.topic}
          onChange={(e) => set("topic", e.target.value)}
          placeholder="e.g. A lo-fi song about missing the last train home in Mumbai, rain on the platform…"
          aria-describedby={`${id}-topic-count`}
          className={inputClass}
        />
        <p id={`${id}-topic-count`} className="mt-1 text-right text-xs tabular-nums text-zinc-400">
          {values.topic.length}/2000
        </p>
      </div>

      <Segmented legend="Type" name="type" options={RELEASE_TYPES} value={values.type} onChange={(v) => set("type", v)} />
      <Segmented legend="Tone" name="tone" options={TONES} value={values.tone} onChange={(v) => set("tone", v)} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-genre`} className={labelClass}>
            Genre
          </label>
          <input
            id={`${id}-genre`}
            list={`${id}-genres`}
            maxLength={60}
            value={values.genre}
            onChange={(e) => set("genre", e.target.value)}
            placeholder="Type or pick a suggestion"
            className={inputClass}
          />
          <datalist id={`${id}-genres`}>
            {GENRE_SUGGESTIONS.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </div>
        <div>
          <label htmlFor={`${id}-language`} className={labelClass}>
            Output language
          </label>
          <select
            id={`${id}-language`}
            value={values.language}
            onChange={(e) => set("language", e.target.value as FormValues["language"])}
            className={inputClass}
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Opens automatically when an example (or a history entry) fills these fields. */}
      <details
        open={Boolean(values.artist || values.credits || values.audience) || undefined}
        className="group rounded-lg border border-white/10 p-4"
      >
        <summary className="cursor-pointer text-sm font-medium text-zinc-300 focus-visible:outline-2 focus-visible:outline-amber-400">
          Optional details <span className="font-normal text-zinc-400">(artist, credits, audience)</span>
        </summary>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor={`${id}-artist`} className={labelClass}>
              Artist / director name
            </label>
            <input id={`${id}-artist`} maxLength={100} value={values.artist} onChange={(e) => set("artist", e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor={`${id}-credits`} className={labelClass}>
              Credits
            </label>
            <textarea
              id={`${id}-credits`}
              rows={3}
              maxLength={1000}
              value={values.credits}
              onChange={(e) => set("credits", e.target.value)}
              placeholder={"Vocals: …\nMusic: …\nVisuals: …"}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor={`${id}-audience`} className={labelClass}>
              Target audience
            </label>
            <input
              id={`${id}-audience`}
              maxLength={200}
              value={values.audience}
              onChange={(e) => set("audience", e.target.value)}
              placeholder="e.g. Gen Z lo-fi listeners in India"
              className={inputClass}
            />
          </div>
        </div>
      </details>

      <button
        type="submit"
        disabled={loading}
        aria-busy={loading}
        className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-4 py-3 font-semibold text-black shadow-lg shadow-amber-500/20 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
      >
        {loading ? "Generating…" : "Generate release kit →"}
      </button>
    </form>
  );
}
