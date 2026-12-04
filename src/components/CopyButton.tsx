"use client";

import { useCopy } from "@/hooks/useCopy";
import { smallButton } from "./ui";

type Props = { text: string; label?: string; className?: string; onCopy?: () => void };

export function CopyButton({ text, label = "Copy", className = "", onCopy }: Props) {
  const { copied, copy } = useCopy();
  return (
    <button
      type="button"
      onClick={() => {
        copy(text);
        onCopy?.();
      }}
      className={`${smallButton} ${copied ? "border-emerald-400/60 text-emerald-300" : ""} ${className}`}
    >
      {/* aria-live so screen readers announce the change */}
      <span aria-live="polite">{copied ? "Copied!" : label}</span>
    </button>
  );
}
