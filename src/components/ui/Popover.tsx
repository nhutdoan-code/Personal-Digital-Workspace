import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/utils/cn";

interface PopoverProps {
  open: boolean;
  onClose: () => void;
  anchor: RefObject<HTMLElement | null>;
  align?: "start" | "end";
  side?: "bottom" | "top";
  width?: number;
  className?: string;
  children: ReactNode;
  label?: string;
}

/** Anchored floating surface. Closes on outside click and Escape, returns focus to the anchor. */
export function Popover({ open, onClose, anchor, align = "end", side = "bottom", width = 280, className, children, label }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!open || !anchor.current) return;
    const place = () => {
      const r = anchor.current!.getBoundingClientRect();
      const w = Math.min(width, window.innerWidth - 16);
      let left = align === "end" ? r.right - w : r.left;
      left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
      const h = ref.current?.offsetHeight ?? 0;
      const top = side === "bottom" ? r.bottom + 6 : r.top - 6 - h;
      setPos({ left, top });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, anchor, align, side, width]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || anchor.current?.contains(t)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        anchor.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open, onClose, anchor]);

  if (!open) return null;
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      className={cn("anim-pop fixed z-[70] rounded-md border border-line bg-elevated shadow-pop", className)}
      style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, width: Math.min(width, window.innerWidth - 16) }}
    >
      {children}
    </div>,
    document.body,
  );
}

/* ---------- Menu built on Popover ---------- */

export interface MenuItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  hint?: string;
  disabled?: boolean;
  badge?: string;
  onSelect?: () => void;
  separatorBefore?: boolean;
}

export function Menu({ items, onDone }: { items: MenuItem[]; onDone: () => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    refs.current.find((r) => r && !r.disabled)?.focus();
  }, []);
  const move = (from: number, dir: 1 | -1) => {
    const enabled = refs.current.map((r, i) => (r && !r.disabled ? i : -1)).filter((i) => i >= 0);
    const pos = enabled.indexOf(from);
    const next = enabled[(pos + dir + enabled.length) % enabled.length];
    refs.current[next]?.focus();
  };
  return (
    <div role="menu" className="p-1">
      {items.map((it, i) => {
        const Icon = it.icon;
        return (
          <div key={it.id}>
            {it.separatorBefore && <div className="my-1 h-px bg-line-subtle" />}
            <button
              ref={(el) => { refs.current[i] = el; }}
              role="menuitem"
              type="button"
              disabled={it.disabled}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); move(i, 1); }
                if (e.key === "ArrowUp") { e.preventDefault(); move(i, -1); }
              }}
              onClick={() => { it.onSelect?.(); onDone(); }}
              className="flex h-8 w-full items-center gap-2.5 rounded-sm px-2 text-left text-[13px] text-fg-secondary hover:bg-hover hover:text-fg focus-visible:bg-hover focus-visible:text-fg focus-visible:shadow-none disabled:text-fg-disabled disabled:hover:bg-transparent"
            >
              {Icon && <Icon size={15} strokeWidth={1.75} className="shrink-0 text-fg-muted" />}
              <span className="flex-1 truncate">{it.label}</span>
              {it.badge && <span className="rounded-xs border border-line px-1 text-[10.5px] text-fg-muted">{it.badge}</span>}
              {it.hint && <span className="t-mono text-[11px] text-fg-muted">{it.hint}</span>}
            </button>
          </div>
        );
      })}
    </div>
  );
}
