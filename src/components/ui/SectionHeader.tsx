import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface Props {
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
  as?: "h2" | "h3";
  className?: string;
  id?: string;
}

/** Section title with optional metadata and right-aligned actions. Sits on a hairline. */
export function SectionHeader({ title, meta, actions, as: H = "h2", className, id }: Props) {
  return (
    <div className={cn("flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2 pb-3", className)}>
      <H id={id} className={H === "h2" ? "t-sub" : "text-[13px] font-semibold text-fg"}>
        {title}
      </H>
      {meta && <span className="t-meta">{meta}</span>}
      {actions && <div className="ml-auto flex items-center gap-1">{actions}</div>}
    </div>
  );
}
