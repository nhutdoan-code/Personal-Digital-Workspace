import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Search, FolderSearch } from "lucide-react";
import { Page, PageHeader, SampleNote } from "@/components/layout/Page";
import { SplitView } from "@/components/layout/SplitView";
import { EmptyState, Input, Segmented } from "@/components/ui";
import { ProjectTable } from "@/features/projects/ProjectTable";
import { ProjectDetail } from "@/features/projects/ProjectDetail";
import { LifecycleTrack } from "@/components/visualization/LifecycleTrack";
import { projects, projectById } from "@/data/mock";
import type { ProjectStatus } from "@/types";
import { score } from "@/utils/match";
import NotFoundPage from "../NotFound/NotFoundPage";

type F = "all" | ProjectStatus;

export default function ProjectsPage() {
  const { id } = useParams();
  const [f, setF] = useState<F>("all");
  const [q, setQ] = useState("");
  const selected = id ? projectById(id) : undefined;

  const list = useMemo(
    () => projects.filter((p) => (f === "all" || p.status === f) && (!q || Math.max(score(q, p.name), score(q, p.stack.join(" "), false), score(q, p.category)) > 0)),
    [f, q],
  );

  if (id && !selected) return <NotFoundPage />;

  const count = (s: ProjectStatus) => projects.filter((p) => p.status === s).length;

  return (
    <Page>
      <PageHeader
        title="Projects"
        meta={<SampleNote>{projects.length} projects · sample data in src/data/mock/projects.ts</SampleNote>}
        description="Everything being built, with its stack, lifecycle stage, architecture and the notes behind it."
      />
      <SplitView
        hasSelection={!!selected}
        backTo="/projects"
        backLabel="All projects"
        detail={selected ? <ProjectDetail project={selected} /> : (
          <div className="rounded-md border border-dashed border-line">
            <EmptyState icon={FolderSearch} title="Select a project" body="Choose a project to see its lifecycle, architecture and related notes." />
          </div>
        )}
        list={
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Input icon={Search} placeholder="Filter by name, stack or category" value={q} onChange={(e) => setQ(e.target.value)} wrapperClassName="w-full max-w-[300px]" aria-label="Filter projects" />
              <Segmented
                label="Status"
                value={f}
                onChange={setF}
                options={[
                  { value: "all", label: "All", count: projects.length },
                  { value: "active", label: "Active", count: count("active") },
                  { value: "planned", label: "Planned", count: count("planned") },
                  { value: "shipped", label: "Shipped", count: count("shipped") },
                ]}
              />
            </div>
            {list.length ? (
              <ProjectTable projects={list} selectedId={selected?.id} />
            ) : (
              <div className="rounded-md border border-dashed border-line">
                <EmptyState icon={FolderSearch} title="No matching projects" body="Try another status or search term." />
              </div>
            )}

            <section className="mt-8">
              <h2 className="t-sub mb-1">Project lifecycle</h2>
              <p className="t-meta mb-4">The stages every project moves through. Each project’s current stage is shown in its detail view.</p>
              <div className="rounded-md border border-line-subtle bg-surface px-5 py-4">
                <ul className="flex flex-col gap-3">
                  {projects.map((p) => (
                    <li key={p.id} className="grid items-center gap-x-4 gap-y-2 sm:grid-cols-[170px_minmax(0,1fr)]">
                      <span className="truncate text-[12.5px] font-medium text-fg">{p.name}</span>
                      <LifecycleTrack stage={p.stage} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        }
      />
    </Page>
  );
}
