"use client";

import { useEffect, useRef, useState } from "react";
import { downloadFile, exportFilename, kitToJson, kitToMarkdown } from "@/lib/export";
import { kitToText, SECTION_LABELS, sectionToText } from "@/lib/format";
import type { ReleaseDraft } from "@/lib/release";
import type { FormValues, ReleaseKit, Section } from "@/lib/schemas";

// BCP 47 language tags, so screen readers pronounce the output correctly.
const LANG_TAG: Record<FormValues["language"], string> = {
  English: "en",
  Hindi: "hi",
  Telugu: "te",
  Hinglish: "hi-Latn", // Hindi written in Latin script
};
import { CopyButton } from "./CopyButton";
import { DiscordDialog } from "./DiscordDialog";
import { ReleasePageDialog } from "./ReleasePageDialog";
import { ResultCard } from "./ResultCard";
import { ListEditor, ShortsEditor, TextEditor, TitlesEditor } from "./SectionEditors";
import { TitleList } from "./TitleList";
import { primarySmallButton, smallButton } from "./ui";

type Props = {
  kit: ReleaseKit;
  input: FormValues;
  demo: boolean;
  /** Gemini models that produced this kit, shown under the results. */
  models: string[];
  regenerating: Partial<Record<Section, boolean>>;
  sectionErrors: Partial<Record<Section, string>>;
  onRegenerate: (section: Section) => void;
  onUpdate: <S extends Section>(section: S, value: ReleaseKit[S]) => void;
  /** Saved release page form, if the user has opened it before. */
  release?: ReleaseDraft;
  onSaveRelease: (draft: ReleaseDraft) => void;
  onOpenSettings: () => void;
};

function Pre({ text }: { text: string }) {
  // whitespace-pre-wrap keeps the line breaks and blank lines from the text.
  return <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-200">{text}</p>;
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item, i) => (
        <li key={i} className="rounded-full bg-white/5 px-3 py-1 text-xs text-zinc-200">
          {item}
        </li>
      ))}
    </ul>
  );
}

export function ResultsView({
  kit,
  input,
  demo,
  models,
  regenerating,
  sectionErrors,
  onRegenerate,
  onUpdate,
  release,
  onSaveRelease,
  onOpenSettings,
}: Props) {
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [discordOpen, setDiscordOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // When a new kit appears (this component remounts per kit), move focus to it.
  // Keyboard and screen-reader users land on the results; on phones it scrolls them into view.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // Props every card shares, so each card below only says what is unique to it.
  const card = (section: Section) => ({
    title: SECTION_LABELS[section],
    copyText: sectionToText(kit, section),
    onRegenerate: () => onRegenerate(section),
    regenerating: regenerating[section],
    error: sectionErrors[section],
  });

  // Save handler for an editor: update the kit, then close the editor.
  const save =
    <S extends Section>(section: S, close: () => void) =>
    (value: ReleaseKit[S]) => {
      onUpdate(section, value);
      close();
    };

  const exportData = { input, kit, demo };

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="font-display text-3xl text-zinc-50 focus:outline-none">
          Your release kit
        </h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primarySmallButton} onClick={() => setReleaseOpen(true)}>
            Create release page
          </button>
          <button type="button" className={smallButton} onClick={() => setDiscordOpen(true)}>
            Post to Discord
          </button>
          <button
            type="button"
            className={smallButton}
            onClick={() => downloadFile(exportFilename(input.topic, "md"), kitToMarkdown(exportData), "text/markdown")}
          >
            Export .md
          </button>
          <button
            type="button"
            className={smallButton}
            onClick={() => downloadFile(exportFilename(input.topic, "json"), kitToJson(exportData), "application/json")}
          >
            Export .json
          </button>
          <CopyButton text={kitToText(kit)} label="Copy all" />
        </div>
      </div>

      <div lang={LANG_TAG[input.language]} className="space-y-4">
        <ResultCard
          {...card("youtubeTitles")}
          renderEditor={(close) => (
            <TitlesEditor value={kit.youtubeTitles} onSave={save("youtubeTitles", close)} onCancel={close} />
          )}
        >
          <TitleList titles={kit.youtubeTitles} />
        </ResultCard>

        <ResultCard
          {...card("description")}
          renderEditor={(close) => (
            <TextEditor label="Description" rows={18} value={kit.description} onSave={save("description", close)} onCancel={close} />
          )}
        >
          <Pre text={kit.description} />
        </ResultCard>

        <div className="grid gap-4 md:grid-cols-2">
          <ResultCard
            {...card("hashtags")}
            title={`Hashtags (${kit.hashtags.length})`}
            renderEditor={(close) => (
              <ListEditor label="Hashtags" value={kit.hashtags} onSave={save("hashtags", close)} onCancel={close} />
            )}
          >
            <Chips items={kit.hashtags} />
          </ResultCard>

          <ResultCard
            {...card("tags")}
            renderEditor={(close) => <ListEditor label="Tags" value={kit.tags} onSave={save("tags", close)} onCancel={close} />}
          >
            <Chips items={kit.tags} />
          </ResultCard>

          <ResultCard
            {...card("shorts")}
            renderEditor={(close) => <ShortsEditor value={kit.shorts} onSave={save("shorts", close)} onCancel={close} />}
          >
            <p className="mb-1 font-medium text-zinc-100">{kit.shorts.title}</p>
            <Pre text={kit.shorts.caption} />
          </ResultCard>

          <ResultCard
            {...card("reelsCaption")}
            renderEditor={(close) => (
              <TextEditor label="Instagram Reels caption" value={kit.reelsCaption} onSave={save("reelsCaption", close)} onCancel={close} />
            )}
          >
            <Pre text={kit.reelsCaption} />
          </ResultCard>

          <ResultCard
            {...card("thumbnailText")}
            renderEditor={(close) => (
              <ListEditor label="Thumbnail text" value={kit.thumbnailText} onSave={save("thumbnailText", close)} onCancel={close} />
            )}
          >
            <ul className="grid grid-cols-2 gap-2">
              {kit.thumbnailText.map((t, i) => (
                <li
                  key={i}
                  className="rounded-lg bg-black/40 px-3 py-3 text-center text-sm font-black uppercase tracking-wide text-amber-300"
                >
                  {t}
                </li>
              ))}
            </ul>
          </ResultCard>

          <ResultCard
            {...card("announcement")}
            renderEditor={(close) => (
              <TextEditor label="Announcement" rows={5} value={kit.announcement} onSave={save("announcement", close)} onCancel={close} />
            )}
          >
            <Pre text={kit.announcement} />
          </ResultCard>
        </div>
      </div>

      <p className="text-xs text-zinc-400">
        {demo
          ? "Demo output: sample data, not generated by AI."
          : models.length > 0
            ? `Generated with ${models.join(", ")}`
            : null}
      </p>

      {releaseOpen && (
        <ReleasePageDialog
          kit={kit}
          input={input}
          savedDraft={release}
          onSaveDraft={onSaveRelease}
          onClose={() => setReleaseOpen(false)}
        />
      )}

      {discordOpen && (
        <DiscordDialog
          kit={kit}
          input={input}
          release={release}
          onSaveRelease={onSaveRelease}
          onOpenSettings={onOpenSettings}
          onClose={() => setDiscordOpen(false)}
        />
      )}
    </div>
  );
}
