import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/utils/cn";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface Props<T extends string> {
  value: T;
  options: SegmentOption<T>[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}

/** Filter control / tab strip. Arrow keys move between options (roving tabindex). */
export function Segmented<T extends string>({ value, options, onChange, label, className }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={cn("inline-flex h-7 items-center gap-0.5 rounded-sm border border-line-subtle bg-inset p-0.5", className)}>
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => onKey(e, i)}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex h-[22px] items-center gap-1.5 rounded-[4px] px-2 text-[12px] font-medium transition-colors duration-[var(--dur-fast)]",
              active ? "bg-elevated text-fg shadow-[0_0_0_1px_var(--line)]" : "text-fg-muted hover:text-fg-secondary",
            )}
          >
            {o.label}
            {o.count !== undefined && <span className="t-mono text-[10.5px] text-fg-muted">{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
