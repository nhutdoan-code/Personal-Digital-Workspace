import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/utils/cn";
import { IconButton } from "./Button";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  width?: number;
  placement?: "center" | "top";
  className?: string;
  children: ReactNode;
  hideHeader?: boolean;
}

/** Modal dialog with scrim, Escape to close, simple focus trap and focus restore. */
export function Dialog({ open, onClose, title, description, width = 520, placement = "center", className, children, hideHeader }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const restore = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    restore.current = document.activeElement as HTMLElement;
    const t = window.setTimeout(() => {
      const first = ref.current?.querySelector<HTMLElement>("[data-autofocus], input, textarea, button");
      first?.focus();
    }, 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      if (e.key === "Tab" && ref.current) {
        const f = Array.from(ref.current.querySelectorAll<HTMLElement>("button:not([disabled]), input, textarea, [href], [tabindex]:not([tabindex='-1'])"));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      restore.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <div className="anim-fade absolute inset-0 bg-[var(--scrim)]" onMouseDown={onClose} aria-hidden />
      <div
        className={cn(
          "pointer-events-none absolute inset-0 flex justify-center px-3",
          placement === "top" ? "items-start pt-[12vh]" : "items-center",
        )}
      >
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={cn("anim-pop pointer-events-auto w-full overflow-hidden rounded-lg border border-line bg-elevated shadow-modal", className)}
          style={{ maxWidth: width }}
        >
          {!hideHeader && title && (
            <div className="flex items-start gap-3 border-b border-line-subtle px-5 py-4">
              <div className="min-w-0 flex-1">
                <h2 className="t-sub">{title}</h2>
                {description && <p className="t-meta mt-0.5">{description}</p>}
              </div>
              <IconButton icon={X} label="Close" shortcut="Esc" size="sm" onClick={onClose} />
            </div>
          )}
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
