import { Fragment } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import type { ArchitectureNode } from "@/types";
import { cn } from "@/utils/cn";

/** Request path through a project's layers. Horizontal when there is room, vertical otherwise. */
export function ArchitectureFlow({ nodes }: { nodes: ArchitectureNode[] }) {
  return (
    <div className="@container">
      <ol className="flex flex-col items-stretch gap-1 @min-[30rem]:flex-row @min-[30rem]:items-center">
        {nodes.map((n, i) => {
          const planned = n.detail === "Planned";
          return (
            <Fragment key={n.id}>
              <li className={cn("min-w-0 flex-1 rounded-sm border px-2.5 py-2", planned ? "border-dashed border-line" : "border-line bg-elevated")}>
                <p className={cn("truncate text-[12px] font-medium", planned ? "text-fg-muted" : "text-fg")}>{n.label}</p>
                <p className="t-mono truncate text-[10.5px] text-fg-muted">{n.detail}</p>
              </li>
              {i < nodes.length - 1 && (
                <li aria-hidden className="flex shrink-0 justify-center text-fg-disabled">
                  <ArrowDown size={12} className="@min-[30rem]:hidden" />
                  <ArrowRight size={12} className="hidden @min-[30rem]:block" />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </div>
  );
}
