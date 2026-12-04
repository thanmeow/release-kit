import { primarySmallButton } from "./ui";

const OUTPUTS = [
  ["5 YouTube titles", "with length checks"],
  ["Full description", "hook, about, credits, links, CTA"],
  ["Hashtags & tags", "for reach and YouTube SEO"],
  ["Shorts & Reels", "titles and captions"],
  ["Thumbnail text", "4 punchy options"],
  ["Release page", "a shareable link + Discord post"],
] as const;

/** Shown before the first generation: what you'll get, plus a one-click example. */
export function EmptyState({ onTryExample }: { onTryExample: () => void }) {
  return (
    <div className="animate-fade-up rounded-2xl border border-dashed border-white/15 bg-zinc-900/30 p-6 sm:p-10">
      <h2 className="font-display text-3xl text-zinc-50">Your release kit will appear here</h2>
      <p className="mt-2 max-w-lg text-zinc-300">
        Describe your song or film on the left, or start from a sample project to see what Release Kit makes.
      </p>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {OUTPUTS.map(([title, detail]) => (
          <li key={title} className="rounded-xl border border-white/5 bg-black/20 px-4 py-3">
            <p className="text-sm font-medium text-zinc-100">{title}</p>
            <p className="text-xs text-zinc-400">{detail}</p>
          </li>
        ))}
      </ul>

      <button type="button" onClick={onTryExample} className={`${primarySmallButton} mt-6 px-4 py-2 text-sm`}>
        ✨ Try an example
      </button>
    </div>
  );
}
