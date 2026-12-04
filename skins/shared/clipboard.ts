import { useEffect, useRef, useState } from 'preact/hooks';

/** How long a "Copied" label stays up. */
export const COPIED_MS = 2000;

/**
 * B31: copy text to the clipboard and remember which thing was copied for COPIED_MS.
 * The timer is cleared on unmount, and nothing is set after unmount. A blocked
 * clipboard is ignored: callers keep the text itself selectable.
 */
export function useCopy<K extends string>(): [K | null, (key: K, text: string) => Promise<void>] {
  const [copied, setCopied] = useState<K | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  const copyText = async (key: K, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    if (!alive.current) return;
    clearTimeout(timer.current);
    setCopied(key);
    timer.current = setTimeout(() => setCopied(null), COPIED_MS);
  };
  return [copied, copyText];
}
