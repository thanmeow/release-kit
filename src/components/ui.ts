// Shared Tailwind class strings, so buttons and inputs look the same everywhere.

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400";

export const smallButton = `rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

export const primarySmallButton = `rounded-md bg-amber-400 px-3 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-amber-300 ${focusRing}`;

export const inputClass =
  "w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/30";
