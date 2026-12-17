import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export type Tone = "neutral" | "accent" | "info" | "warning" | "danger";

const tones: Record<Tone, string> = {
  neutral: "text-fg-secondary border-line bg-transparent",
  accent: "text-accent-fg border-accent-muted bg-accent-subtle",
  info: "text-info border-[color-mix(in_srgb,var(--info)_35%,transparent)] bg-info-subtle",
  warning: "text-warning border-[color-mix(in_srgb,var(--warning)_35%,transparent)] bg-warning-subtle",
  danger: "text-danger border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-danger-subtle",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-5 items-center gap-1 rounded-xs border px-1.5 text-[11px] font-medium leading-none", tones[tone], className)}>
      {children}
    </span>
  );
}

/** Monospace technical token, e.g. a stack item or version. */
export function Token({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("t-mono inline-flex h-5 items-center rounded-xs bg-[var(--token-bg)] px-1.5 text-[11px] text-fg-secondary", className)}>
      {children}
    </span>
  );
}

const dotTones: Record<Tone, string> = {
  neutral: "bg-fg-muted",
  accent: "bg-accent",
  info: "bg-info",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function StatusDot({ tone = "neutral", className }: { tone?: Tone; className?: string }) {
  return <span aria-hidden className={cn("inline-block h-1.5 w-1.5 shrink-0 rounded-full", dotTones[tone], className)} />;
}

export function Status({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[12px] text-fg-secondary", className)}>
      <StatusDot tone={tone} />
      {children}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}
