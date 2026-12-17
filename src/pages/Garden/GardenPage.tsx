import { Fragment, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowRight, Search, Sprout } from "lucide-react";
import { Page, PageHeader, SampleNote } from "@/components/layout/Page";
import { SplitView } from "@/components/layout/SplitView";
import { EmptyState, Input, Segmented } from "@/components/ui";
import { KnowledgeList } from "@/features/knowledge/KnowledgeList";
import { NoteReader } from "@/features/knowledge/NoteReader";
import { StageGlyph, stageMeta } from "@/features/knowledge/StageGlyph";
import { knowledge, knowledgeById } from "@/data/mock";
import type { KnowledgeStage } from "@/types";
import { score } from "@/utils/match";
import NotFoundPage from "../NotFound/NotFoundPage";

type SF = "all" | KnowledgeStage;
const stages: KnowledgeStage[] = ["seed", "growing", "evergreen"];

export default function GardenPage() {
  const { id } = useParams();
  const [sf, setSf] = useState<SF>("all");
  const [cat, setCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const selected = id ? knowledgeById(id) : undefined;
  const categories = useMemo(() => ["all", ...Array.from(new Set(knowledge.map((k) => k.category))).sort()], []);

  const list = useMemo(
    () =>
      [...knowledge]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .filter((k) => (sf === "all" || k.stage === sf) && (cat === "all" || k.category === cat))
        .filter((k) => !q || Math.max(score(q, k.title), score(q, k.technology), score(q, k.summary, false) * 0.5) > 0),
    [sf, cat, q],
  );

  if (id && !selected) return <NotFoundPage />;

  return (
    <Page>
      <PageHeader
        title="Garden"
        meta={<SampleNote>{knowledge.length} notes · sample data in src/data/mock/knowledge.ts</SampleNote>}
        description="Notes that grow over time. A note starts as a seed, grows as it is tested in practice, and becomes evergreen once it is stable enough to rely on."
      />

      {/* Growth model with real counts */}
      <ol className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px]" aria-label="Growth stages">
        {stages.map((s, i) => (
          <Fragment key={s}>
            <li>
              <button
                onClick={() => setSf(sf === s ? "all" : s)}
                aria-pressed={sf === s}
                title={stageMeta[s].description}
                className="flex items-center gap-2 rounded-sm border border-line-subtle bg-surface px-2.5 py-1.5 hover:border-line aria-pressed:border-accent-muted aria-pressed:bg-accent-subtle"
              >
                <StageGlyph stage={s} />
                <span className="font-medium text-fg">{stageMeta[s].label}</span>
                
                <span className="t-mono text-[11px] text-fg-muted">{knowledge.filter((k) => k.stage === s).length}</span>
              </button>
            </li>
            {i < stages.length - 1 && <li aria-hidden className="text-fg-disabled"><ArrowRight size={13} /></li>}
          </Fragment>
        ))}
      </ol>

      <SplitView
        hasSelection={!!selected}
        backTo="/garden"
        backLabel="All notes"
        detailWidth={500}
        breakpoint={960}
        detail={selected ? <NoteReader note={selected} /> : (
          <div className="rounded-md border border-dashed border-line">
            <EmptyState icon={Sprout} title="Select a note" body="Choose a note to read it here. Notes open beside the list on wide screens." />
          </div>
        )}
        list={
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Input icon={Search} placeholder="Search notes" value={q} onChange={(e) => setQ(e.target.value)} wrapperClassName="w-full max-w-[260px]" aria-label="Search notes" />
              <Segmented label="Stage" value={sf} onChange={setSf} options={[{ value: "all", label: "All" }, ...stages.map((s) => ({ value: s, label: stageMeta[s].label }))]} />
            </div>
            <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Category">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  aria-pressed={cat === c}
                  className="h-6 rounded-xs px-2 text-[12px] text-fg-muted hover:bg-hover hover:text-fg aria-pressed:bg-selected aria-pressed:text-fg"
                >
                  {c === "all" ? "All categories" : c}
                </button>
              ))}
            </div>
            {list.length ? (
              <KnowledgeList items={list} selectedId={selected?.id} />
            ) : (
              <div className="rounded-md border border-dashed border-line">
                <EmptyState icon={Sprout} title="No notes match" body="Clear a filter or try a different search." />
              </div>
            )}
          </div>
        }
      />
    </Page>
  );
}
