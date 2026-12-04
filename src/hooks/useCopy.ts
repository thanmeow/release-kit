"use client";

import { useEffect, useRef, useState } from "react";

/** Copy text to the clipboard and show a temporary "Copied!" state. */
export function useCopy(resetMs = 1500) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), resetMs);
    } catch {
      // Clipboard can fail on insecure origins or when permission is denied.
      alert("Could not copy to clipboard. Please select and copy the text manually.");
    }
  }

  return { copied, copy };
}
