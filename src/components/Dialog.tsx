"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Toaster } from "./Toaster";

type Props = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  className?: string;
  children: ReactNode;
};

// Modal built on the native <dialog> element, which gives focus trapping,
// Escape-to-close and focus restoration (back to the button that opened it) for free.
export function Dialog({ open, onClose, labelledBy, className = "", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      // Clicking the dimmed backdrop (the dialog element itself) closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`bg-zinc-950 p-0 text-zinc-100 backdrop:bg-black/60 ${className}`}
    >
      {children}
      {/* A modal dialog sits in the browser's top layer, above any z-index, so
          toasts are rendered inside it too to stay visible while it's open. */}
      {open && <Toaster />}
    </dialog>
  );
}
