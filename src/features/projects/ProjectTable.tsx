import { useNavigate } from "react-router-dom";
import { GitBranch, Minus } from "lucide-react";
import type { Project } from "@/types";
import { Status, Token, Tooltip } from "@/components/ui";
import { formatDate } from "@/utils/format";
import { cn } from "@/utils/cn";
import { statusMeta } from "./meta";
import { ProjectMark } from "./ProjectMark";

interface Props {
  projects: Project[];
  selectedId?: string;
  onSelect?: (p: Project) => void;
  dense?: boolean;
}

/**
 * Project index as a list-table. Rows are links (Enter/click opens).
 * Columns collapse progressively with the container width.
 */
export function ProjectTable({ projects, selectedId, onSelect, dense }: Props) {
  const navigate = useNavigate();
  const open = (p: Project) => (onSelect ? onSelect(p) : navigate(`/projects/${p.id}`));
  return (
    <div className="@container overflow-hidden rounded-md border border-line-subtle bg-surface">
      <div className="hidden h-8 items-center gap-4 border-b border-line-subtle px-4 t-label @min-[40rem]:flex">
        <span className="flex-1">Project</span>
        <span className="hidden w-[188px] @min-[52rem]:block">Stack</span>
        <span className="w-[92px]">Status</span>
        <span className="w-[64px] text-right">Updated</span>
        <span className="w-6" />
      </div>
      <ul role="list">
        {projects.map((p) => {
          const st = statusMeta[p.status];
          const selected = p.id === selectedId;
          return (
            <li key={p.id} className="border-b border-line-subtle last:border-0">
              <button
                onClick={() => open(p)}
                aria-current={selected ? "true" : undefined}
                className={cn(
                  "group flex w-full items-start gap-3 px-4 text-left transition-colors duration-[var(--dur-fast)] hover:bg-hover focus-visible:shadow-[inset_0_0_0_1.5px_var(--accent)] focus-visible:rounded-none @min-[40rem]:items-center @min-[40rem]:gap-4",
                  dense ? "py-2.5" : "py-3",
                  selected && "bg-selected hover:bg-selected",
                )}
              >
                <span className="flex min-w-0 flex-1 items-start gap-3">
                  <ProjectMark name={p.name} size={30} className="mt-0.5" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[13.5px] font-medium text-fg">{p.name}</span>
                      <span className="hidden shrink-0 text-[12px] text-fg-muted @min-[30rem]:inline">{p.category}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-[1.5] text-fg-muted @min-[52rem]:line-clamp-1">{p.summary}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-1 @min-[52rem]:hidden">
                      {p.stack.slice(0, 4).map((s) => <Token key={s}>{s}</Token>)}
                      <span className="ml-1 @min-[40rem]:hidden"><Status tone={st.tone}>{st.label}</Status></span>
                      <span className="t-mono ml-auto text-[11px] text-fg-muted @min-[40rem]:hidden">{formatDate(p.updatedAt)}</span>
                    </span>
                  </span>
                </span>
                <span className="hidden w-[188px] flex-wrap gap-1 @min-[52rem]:flex">
                  {p.stack.slice(0, 3).map((s) => <Token key={s}>{s}</Token>)}
                  {p.stack.length > 3 && <span className="t-mono self-center text-[11px] text-fg-muted">+{p.stack.length - 3}</span>}
                </span>
                <span className="hidden w-[92px] @min-[40rem]:block"><Status tone={st.tone}>{st.label}</Status></span>
                <span className="t-mono hidden w-[64px] text-right text-[11.5px] text-fg-muted @min-[40rem]:block">{formatDate(p.updatedAt)}</span>
                <span className="hidden w-6 justify-end @min-[40rem]:flex">
                  {p.repository ? (
                    <Tooltip label={`${p.repository.host} · ${p.repository.path}`} side="left">
                      <span className="text-fg-muted"><GitBranch size={14} strokeWidth={1.75} /></span>
                    </Tooltip>
                  ) : (
                    <Tooltip label="No repository linked" side="left">
                      <span className="text-fg-disabled"><Minus size={14} /></span>
                    </Tooltip>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
