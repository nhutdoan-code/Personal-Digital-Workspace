import { useEffect } from "react";

const isTyping = (el: EventTarget | null) => {
  const t = el as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
};

/**
 * Registers a keyboard shortcut. `combo` like "mod+k", "mod+b", "?", "escape".
 * "mod" is Ctrl on Windows/Linux and ⌘ on macOS.
 */
export function useHotkey(combo: string, handler: (e: KeyboardEvent) => void, opts: { allowInInput?: boolean; enabled?: boolean } = {}) {
  const { allowInInput = false, enabled = true } = opts;
  useEffect(() => {
    if (!enabled) return;
    const parts = combo.toLowerCase().split("+");
    const key = parts.pop()!;
    const mod = parts.includes("mod");
    const shift = parts.includes("shift");
    const onKey = (e: KeyboardEvent) => {
      if (!allowInInput && !mod && isTyping(e.target)) return;
      if (mod !== (e.ctrlKey || e.metaKey)) return;
      if (shift && !e.shiftKey) return;
      if (e.key.toLowerCase() !== key) return;
      e.preventDefault();
      handler(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [combo, handler, allowInInput, enabled]);
}

export const modKey = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
