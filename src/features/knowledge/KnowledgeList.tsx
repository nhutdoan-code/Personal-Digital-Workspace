import { useNavigate } from "react-router-dom";
import type { KnowledgeItem } from "@/types";
import { formatDate } from "@/utils/format";
import { cn } from "@/utils/cn";
import { StageGlyph, stageMeta } from "./StageGlyph";
import { Tooltip } from "@/components/ui";

interface Props {
  items: KnowledgeItem[];
  selectedId?: string;
  showSummary?: boolean;
  bordered?: boolean;
}

export function KnowledgeList({ items, selectedId, showSummary = true, bordered = true }: Props) {
  const navigate = useNavigate();
  return (
    <ul role="list" className={cn(bordered && "overflow-hidden rounded-md border border-line-subtle bg-surface")}>
      {items.map((k) => (
        <li key={k.id} className="border-b border-line-subtle last:border-0">
          <button
            onClick={() => navigate(`/garden/${k.id}`)}
            aria-current={selectedId === k.id ? "true" : undefined}
            className={cn(
              "flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors duration-[var(--dur-fast)] hover:bg-hover focus-visible:rounded-none focus-visible:shadow-[inset_0_0_0_1.5px_var(--accent)]",
              selectedId === k.id && "bg-selected hover:bg-selected",
            )}
          >
            <Tooltip label={`${stageMeta[k.stage].label} — ${stageMeta[k.stage].description}`} side="right">
              <span className="mt-[5px]"><StageGlyph stage={k.stage} /></span>
            </Tooltip>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className="truncate text-[13.5px] font-medium text-fg">{k.title}</span>
                <span className="t-mono ml-auto shrink-0 text-[11px] text-fg-muted">{formatDate(k.updatedAt)}</span>
              </span>
              {showSummary && <span className="mt-0.5 line-clamp-1 block text-[12.5px] text-fg-muted">{k.summary}</span>}
              <span className="mt-1 flex items-center gap-2 text-[11.5px] text-fg-muted">
                <span>{k.category}</span>
                <span className="text-fg-disabled">/</span>
                <span className="t-mono text-[11px]">{k.technology}</span>
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Real counts by growth stage, drawn as a proportional bar. */
export function StageDistribution({ items }: { items: KnowledgeItem[] }) {
  const stages = (["seed", "growing", "evergreen"] as const).map((s) => ({ s, n: items.filter((k) => k.stage === s).length }));
  const total = items.length || 1;
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-1.5 w-24 overflow-hidden rounded-full bg-inset" aria-hidden>
        {stages.map(({ s, n }) => (
          <span key={s} style={{ width: `${(n / total) * 100}%`, background: s === "seed" ? "var(--line-strong)" : s === "growing" ? "var(--accent-muted)" : "var(--accent)" }} />
        ))}
      </div>
      <span className="t-mono text-[11px] text-fg-muted">
        {stages.map(({ s, n }) => `${n} ${stageMeta[s].label.toLowerCase()}`).join(" · ")}
      </span>
    </div>
  );
}
