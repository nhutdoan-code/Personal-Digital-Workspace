import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Page, SampleNote } from "@/components/layout/Page";
import { SectionHeader, Segmented } from "@/components/ui";
import { OverviewHeader } from "@/features/dashboard/OverviewHeader";
import { FocusStrip } from "@/features/dashboard/FocusStrip";
import { ProjectTable } from "@/features/projects/ProjectTable";
import { KnowledgeList, StageDistribution } from "@/features/knowledge/KnowledgeList";
import { ActivityLog } from "@/features/activity/ActivityLog";
import { TechMap } from "@/components/visualization/TechMap";
import { activity, focus, knowledge, projects, technologies, techGroups } from "@/data/mock";
import type { KnowledgeStage, ProjectStatus } from "@/types";
import { formatDate } from "@/utils/format";

type ProjectFilter = "all" | ProjectStatus;
type StageFilter = "all" | KnowledgeStage;

function ViewAll({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-sm px-2 text-[12px] text-fg-muted hover:bg-hover hover:text-fg">
      {children}
      <ArrowRight size={12} />
    </Link>
  );
}

export default function HomePage() {
  const [pf, setPf] = useState<ProjectFilter>("all");
  const [kf, setKf] = useState<StageFilter>("all");

  const shownProjects = useMemo(() => projects.filter((p) => pf === "all" || p.status === pf), [pf]);
  const recentNotes = useMemo(
    () => [...knowledge].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).filter((k) => kf === "all" || k.stage === kf).slice(0, 5),
    [kf],
  );
  const lastActivity = [...activity].sort((a, b) => b.at.localeCompare(a.at))[0];

  const facts = [
    { label: "Active projects", value: String(projects.filter((p) => p.status === "active").length) },
    { label: "Garden notes", value: String(knowledge.length) },
    { label: "Technologies", value: String(technologies.length) },
    { label: "Last activity", value: lastActivity ? formatDate(lastActivity.at) : "—" },
  ];

  const linkCount = technologies.reduce((n, t) => n + t.projects.length + t.knowledge.length, 0);

  return (
    <Page>
      <OverviewHeader facts={facts} />

      <section aria-labelledby="focus-h" className="mb-9">
        <SectionHeader id="focus-h" title="Current focus" meta="3 threads" />
        <FocusStrip items={focus} />
      </section>

      <div className="grid gap-x-8 gap-y-9 @min-[48rem]:grid-cols-2 @min-[68rem]:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-labelledby="projects-h" className="min-w-0 @min-[48rem]:col-span-2 @min-[68rem]:col-span-1">
          <SectionHeader
            id="projects-h"
            title="Projects"
            meta={<SampleNote />}
            actions={
              <>
                <Segmented
                  label="Filter projects by status"
                  value={pf}
                  onChange={setPf}
                  options={[
                    { value: "all", label: "All", count: projects.length },
                    { value: "active", label: "Active", count: projects.filter((p) => p.status === "active").length },
                    { value: "planned", label: "Planned", count: projects.filter((p) => p.status === "planned").length },
                  ]}
                />
                <ViewAll to="/projects">All projects</ViewAll>
              </>
            }
          />
          <ProjectTable projects={shownProjects} />
        </section>

        <aside aria-labelledby="activity-h" className="min-w-0 @min-[48rem]:col-start-2 @min-[48rem]:row-start-2 @min-[68rem]:row-start-1 @min-[68rem]:row-span-2">
          <SectionHeader id="activity-h" title="Activity" meta="work log" />
          <div className="border-t border-line-subtle pt-4">
            <ActivityLog events={activity} limit={8} />
          </div>
        </aside>

        <section aria-labelledby="knowledge-h" className="min-w-0 @min-[48rem]:col-start-1 @min-[48rem]:row-start-2">
          <SectionHeader
            id="knowledge-h"
            title="Knowledge"
            meta="recently updated"
            actions={
              <>
                <Segmented
                  label="Filter notes by growth stage"
                  value={kf}
                  onChange={setKf}
                  options={[
                    { value: "all", label: "All" },
                    { value: "seed", label: "Seed" },
                    { value: "growing", label: "Growing" },
                    { value: "evergreen", label: "Evergreen" },
                  ]}
                />
              </>
            }
          />
          {recentNotes.length ? (
            <KnowledgeList items={recentNotes} />
          ) : (
            <p className="rounded-md border border-dashed border-line px-4 py-6 text-center t-secondary">No notes in this stage yet.</p>
          )}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <StageDistribution items={knowledge} />
            <ViewAll to="/garden">Open garden</ViewAll>
          </div>
        </section>

        <section aria-labelledby="tech-h" className="min-w-0 @min-[48rem]:col-span-2">
          <SectionHeader
            id="tech-h"
            title="Technical profile"
            meta={`${technologies.length} technologies · ${projects.length} projects · ${knowledge.length} notes · ${linkCount} links`}
            actions={<SampleNote>sample · src/data/mock/technologies.ts</SampleNote>}
          />
          <div className="rounded-md border border-line-subtle bg-surface px-5 pb-4 pt-4">
            <p className="mb-3 max-w-[72ch] text-[12.5px] text-fg-muted">
              What was studied, which technologies it concerns, and where each one is used. Links come from each project’s stack and each note’s subject. Hover or focus a node to trace it; select a note or project to open it.
            </p>
            <TechMap technologies={technologies} groups={techGroups} projects={projects} notes={knowledge} />
          </div>
        </section>
      </div>
    </Page>
  );
}
