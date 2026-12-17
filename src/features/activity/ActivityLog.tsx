import { Link } from "react-router-dom";
import { BookText, FileText, FolderKanban, GraduationCap, NotebookPen, Settings2, type LucideIcon } from "lucide-react";
import type { ActivityEvent, ActivityKind } from "@/types";
import { formatDate, formatTime, isoDay } from "@/utils/format";

const kindIcon: Record<ActivityKind, LucideIcon> = {
  project: FolderKanban,
  note: FileText,
  documentation: BookText,
  learning: GraduationCap,
  journal: NotebookPen,
  system: Settings2,
};

/** Chronological work log grouped by day. */
export function ActivityLog({ events, limit }: { events: ActivityEvent[]; limit?: number }) {
  const list = [...events].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
  const days = list.reduce<Record<string, ActivityEvent[]>>((acc, e) => {
    (acc[isoDay(e.at)] ||= []).push(e);
    return acc;
  }, {});
  return (
    <div className="flex flex-col gap-4">
      {Object.entries(days).map(([day, items]) => (
        <section key={day} aria-label={formatDate(day, { weekday: "long", month: "short", day: "numeric" })}>
          <h3 className="t-mono mb-1.5 text-[11px] text-fg-muted">{formatDate(day, { weekday: "short", month: "short", day: "numeric" })}</h3>
          <ol className="relative">
            {items.map((e, i) => {
              const Icon = kindIcon[e.kind];
              const body = (
                <>
                  <span className="text-fg-muted">{e.verb} </span>
                  <span className="font-medium text-fg">{e.target}</span>
                </>
              );
              return (
                <li key={e.id} className="relative flex gap-3 pb-3 last:pb-0">
                  {i < items.length - 1 && <span aria-hidden className="absolute left-[11px] top-6 bottom-0 w-px bg-line-subtle" />}
                  <span className="relative z-[1] mt-px flex h-[23px] w-[23px] shrink-0 items-center justify-center rounded-sm border border-line-subtle bg-workspace text-fg-muted">
                    <Icon size={12} strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0 flex-1 pt-[3px]">
                    <div className="flex items-baseline gap-2">
                      <p className="min-w-0 flex-1 text-[12.5px] leading-[1.45]">
                        {e.path ? <Link to={e.path} className="hover:underline decoration-line-strong underline-offset-2">{body}</Link> : body}
                      </p>
                      <span className="t-mono shrink-0 text-[10.5px] text-fg-muted">{formatTime(e.at)}</span>
                    </div>
                    {e.detail && <p className="mt-0.5 text-[12px] text-fg-muted">{e.detail}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
