import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import type { FocusItem } from "@/types";

/** Current focus: one surface, columns divided by hairlines (rows on narrow widths). */
export function FocusStrip({ items }: { items: FocusItem[] }) {
  return (
    <ol className="grid overflow-hidden rounded-md border border-line-subtle bg-surface @min-[52rem]:grid-cols-3">
      {items.map((f, i) => (
        <li key={f.id} className="border-b border-line-subtle last:border-0 @min-[52rem]:border-b-0 @min-[52rem]:border-r @min-[52rem]:last:border-r-0">
          <Link to={f.path} className="group flex h-full flex-col px-4 py-3.5 transition-colors duration-[var(--dur-fast)] hover:bg-hover focus-visible:rounded-none focus-visible:shadow-[inset_0_0_0_1.5px_var(--accent)]">
            <span className="flex items-center gap-2 text-[11.5px]">
              <span className="t-mono text-fg-disabled">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-fg-muted">{f.category}</span>
              <span className="ml-auto flex items-center gap-1.5 text-fg-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {f.status}
              </span>
            </span>
            <span className="mt-2 flex items-start gap-1.5">
              <span className="t-sub text-[14.5px]">{f.topic}</span>
              <ArrowUpRight size={14} className="mt-[3px] shrink-0 text-fg-disabled transition-colors group-hover:text-fg-secondary" />
            </span>
            <span className="mt-1 text-[12.5px] leading-[1.5] text-fg-muted">{f.description}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
