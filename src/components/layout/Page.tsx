import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

/** Standard page frame: consistent padding and max width inside the workspace. */
export function Page({ children, className, wide }: { children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <div
      className={cn("mx-auto w-full", className)}
      style={{ maxWidth: wide ? "none" : "var(--content-max)", padding: "var(--content-py) var(--content-px) calc(var(--content-py) * 2)" }}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, description, meta, actions }: { title: string; description?: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1">
        {meta && <div className="t-mono mb-1.5 text-[11.5px] text-fg-muted">{meta}</div>}
        <h1 className="t-page">{title}</h1>
        {description && <p className="t-body mt-1.5 max-w-[68ch]">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SampleNote({ children = "Sample data — edit in src/data/mock" }: { children?: ReactNode }) {
  return <span className="t-mono text-[11px] text-fg-muted">{children}</span>;
}
