import { cn } from "@/utils/cn";

/** Neutral typographic tile standing in for a project cover until real previews exist. */
export function ProjectMark({ name, size = 32, className }: { name: string; size?: number; className?: string }) {
  const letters = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-sm border border-line bg-inset font-mono font-medium text-fg-secondary", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.34) }}
    >
      {letters}
    </span>
  );
}
