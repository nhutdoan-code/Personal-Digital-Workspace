import { cn } from "@/utils/cn";
import { profile } from "@/data/profile";

/** Initials mark: a precise square monogram, no illustration. */
export function Monogram({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex shrink-0 items-center justify-center rounded-[5px] border border-line-strong bg-elevated font-mono font-semibold text-fg", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4), letterSpacing: "-0.02em" }}
    >
      {profile.initials}
      <span className="absolute bottom-[3px] right-[3px] h-[3px] w-[3px] bg-accent" />
    </span>
  );
}

/** Typographic wordmark: owner handle over the product name. */
export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Monogram />
      {!compact && (
        <span className="flex min-w-0 flex-col leading-none">
          <span className="text-[13px] font-[650] tracking-[0.06em] text-fg">{profile.handle}</span>
          <span className="t-mono mt-[3px] truncate text-[10.5px] text-fg-muted">workspace · v0.1</span>
        </span>
      )}
    </span>
  );
}
