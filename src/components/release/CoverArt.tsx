"use client";

import { useState } from "react";

/** `sources` are tried in order: if one fails to load, the next is used. */
type Props = { sources: string[]; title: string; className?: string };

/**
 * Cover image. Tries each source in turn; if none loads (or there are none),
 * shows a gradient tile with the title's initials instead of a broken image.
 * A plain <img> is used on purpose: covers come from arbitrary hosts, which
 * next/image would need to allow-list in next.config.
 */
export function CoverArt({ sources, title, className = "" }: Props) {
  const [index, setIndex] = useState(0);
  const src = sources[index];
  const tryNext = () => setIndex((i) => i + 1);
  const initials = title
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  if (!src) {
    return (
      <div
        role="img"
        aria-label={`${title} cover art`}
        className={`flex items-center justify-center bg-gradient-to-br from-amber-500/40 via-rose-600/30 to-indigo-900/60 text-5xl font-black tracking-tight text-white/80 ${className}`}
      >
        {initials || "♪"}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary user hosts, see comment above
    <img
      src={src}
      alt={`${title} cover art`}
      onError={tryNext}
      // YouTube answers a missing maxresdefault.jpg with a tiny 120px placeholder instead of an error.
      onLoad={(e) => e.currentTarget.naturalWidth <= 120 && tryNext()}
      className={`object-cover ${className}`}
    />
  );
}
