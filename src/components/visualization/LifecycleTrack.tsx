import { Fragment } from "react";
import type { LifecycleStage } from "@/types";
import { lifecycle } from "@/features/projects/meta";
import { cn } from "@/utils/cn";

/** Idea → Release as a stepped track. Completed steps are filled, the current one is marked. */
export function LifecycleTrack({ stage }: { stage: LifecycleStage }) {
  const current = lifecycle.findIndex((s) => s.id === stage);
  return (
    <ol className="flex items-start" aria-label={`Lifecycle: ${lifecycle[current].label}`}>
      {lifecycle.map((s, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <Fragment key={s.id}>
            <li className="flex min-w-0 flex-col items-center gap-1.5" aria-current={now ? "step" : undefined}>
              <span
                className={cn(
                  "flex h-3 w-3 items-center justify-center rounded-full border",
                  done && "border-accent bg-accent",
                  now && "border-accent bg-accent-subtle",
                  !done && !now && "border-line-strong bg-transparent",
                )}
              >
                {now && <span className="h-1 w-1 rounded-full bg-accent" />}
              </span>
              <span className={cn("max-w-[72px] truncate text-[10.5px]", now ? "font-medium text-fg" : done ? "text-fg-secondary" : "text-fg-muted")}>{s.label}</span>
            </li>
            {i < lifecycle.length - 1 && <span aria-hidden className={cn("mt-[5.5px] h-px min-w-2 flex-1", i < current ? "bg-accent" : "bg-line")} />}
          </Fragment>
        );
      })}
    </ol>
  );
}
