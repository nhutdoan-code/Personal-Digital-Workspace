import { cloneElement, useCallback, useId, useRef, useState, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Side = "top" | "bottom" | "right" | "left";

interface TooltipProps {
  label: ReactNode;
  shortcut?: string;
  side?: Side;
  disabled?: boolean;
  children: ReactElement<Record<string, unknown>>;
}

/** Portal tooltip so it is never clipped by scroll containers. Shows on hover and keyboard focus. */
export function Tooltip({ label, shortcut, side = "bottom", disabled, children }: TooltipProps) {
  const id = useId();
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback(
    (el: HTMLElement, delay: number) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const r = el.getBoundingClientRect();
        const gap = 8;
        const p =
          side === "top" ? { x: r.left + r.width / 2, y: r.top - gap }
          : side === "bottom" ? { x: r.left + r.width / 2, y: r.bottom + gap }
          : side === "right" ? { x: r.right + gap, y: r.top + r.height / 2 }
          : { x: r.left - gap, y: r.top + r.height / 2 };
        setPos(p);
      }, delay);
    },
    [side],
  );
  const hide = () => {
    window.clearTimeout(timer.current);
    setPos(null);
  };

  if (disabled) return children;

  const transform =
    side === "top" ? "translate(-50%, -100%)"
    : side === "bottom" ? "translate(-50%, 0)"
    : side === "right" ? "translate(0, -50%)"
    : "translate(-100%, -50%)";

  const props = children.props as Record<string, ((e: unknown) => void) | undefined>;
  return (
    <>
      {cloneElement(children, {
        "aria-describedby": pos ? id : undefined,
        onMouseEnter: (e: React.MouseEvent<HTMLElement>) => { show(e.currentTarget, 350); props.onMouseEnter?.(e); },
        onMouseLeave: (e: React.MouseEvent<HTMLElement>) => { hide(); props.onMouseLeave?.(e); },
        onFocus: (e: React.FocusEvent<HTMLElement>) => { if (e.currentTarget.matches(":focus-visible")) show(e.currentTarget, 0); props.onFocus?.(e); },
        onBlur: (e: React.FocusEvent<HTMLElement>) => { hide(); props.onBlur?.(e); },
        onPointerDown: (e: React.PointerEvent<HTMLElement>) => { hide(); props.onPointerDown?.(e); },
      })}
      {pos &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            className="anim-fade pointer-events-none fixed z-[80] flex items-center gap-2 whitespace-nowrap rounded-sm border border-line bg-elevated px-2 py-1 text-[12px] font-medium text-fg shadow-pop"
            style={{ left: pos.x, top: pos.y, transform }}
          >
            {label}
            {shortcut && <span className="t-mono text-[11px] text-fg-muted">{shortcut}</span>}
          </div>,
          document.body,
        )}
    </>
  );
}
