import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export function EmptyState({ icon: Icon, title, body, action, className }: { icon: LucideIcon; title: string; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md border border-line-subtle bg-surface text-fg-muted">
        <Icon size={17} strokeWidth={1.6} />
      </div>
      <p className="text-[13.5px] font-medium text-fg">{title}</p>
      {body && <p className="t-secondary mt-1 max-w-[34ch] text-fg-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
