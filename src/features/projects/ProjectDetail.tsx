import { useNavigate } from "react-router-dom";
import { GitBranch, Info, Sparkles } from "lucide-react";
import type { Project } from "@/types";
import { Button, Status, Token } from "@/components/ui";
import { LifecycleTrack } from "@/components/visualization/LifecycleTrack";
import { ArchitectureFlow } from "@/components/visualization/ArchitectureFlow";
import { ActivityLog } from "@/features/activity/ActivityLog";
import { KnowledgeList } from "@/features/knowledge/KnowledgeList";
import { activity, knowledge } from "@/data/mock";
import { useUI } from "@/stores/ui";
import { useAi } from "@/stores/ai";
import { formatDateLong } from "@/utils/format";
import { statusMeta } from "./meta";
import { ProjectMark } from "./ProjectMark";

function Block({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line-subtle px-5 py-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-[12.5px] font-semibold text-fg">{title}</h3>
        {aside && <span className="t-mono text-[10.5px] text-fg-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

export function ProjectDetail({ project: p }: { project: Project }) {
  const navigate = useNavigate();
  const setAiOpen = useUI((s) => s.setAiOpen);
  const setContextMode = useAi((s) => s.setContextMode);
  const st = statusMeta[p.status];
  const notes = knowledge.filter((k) => k.related.includes(p.id));
  const events = activity.filter((e) => e.path === `/projects/${p.id}` || e.target.startsWith(p.name));

  return (
    <article className="overflow-hidden rounded-md border border-line-subtle bg-surface" aria-labelledby={`proj-${p.id}`}>
      <header className="px-5 pb-4 pt-5">
        <div className="flex items-start gap-3">
          <ProjectMark name={p.name} size={36} />
          <div className="min-w-0 flex-1">
            <h2 id={`proj-${p.id}`} className="t-section">{p.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-fg-muted">
              <span>{p.category}</span>
              <Status tone={st.tone}>{st.label}</Status>
            </div>
          </div>
        </div>
        {p.sample && (
          <p className="mt-4 flex items-start gap-2 rounded-sm border border-line-subtle bg-inset px-3 py-2 text-[12px] text-fg-muted">
            <Info size={13} className="mt-[2px] shrink-0" />
            <span>Sample project content. Edit it in <span className="t-mono text-[11px] text-fg-secondary">src/data/mock/projects.ts</span>.</span>
          </p>
        )}
        <p className="mt-4 text-[13px] leading-[1.6] text-fg-secondary">{p.description}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={Sparkles} onClick={() => { setContextMode("auto"); setAiOpen(true); navigate(`/projects/${p.id}`); }}>
            Ask assistant
          </Button>
          <Button size="sm" variant="ghost" icon={GitBranch} disabled title={p.repository ? "Repository integration is planned" : "No repository linked"}>
            {p.repository ? "Open repository" : "No repository"}
          </Button>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line-subtle px-5 py-4 text-[12px]">
        <div><dt className="text-fg-muted">Started</dt><dd className="t-mono mt-0.5 text-fg">{formatDateLong(p.startedAt)}</dd></div>
        <div><dt className="text-fg-muted">Last updated</dt><dd className="t-mono mt-0.5 text-fg">{formatDateLong(p.updatedAt)}</dd></div>
        <div className="col-span-2">
          <dt className="text-fg-muted">Repository</dt>
          <dd className="t-mono mt-0.5 truncate text-fg-secondary">{p.repository ? `${p.repository.host}:${p.repository.path}` : "Not linked"}</dd>
        </div>
        <div className="col-span-2">
          <dt className="mb-1.5 text-fg-muted">Stack</dt>
          <dd className="flex flex-wrap gap-1">{p.stack.map((s) => <Token key={s}>{s}</Token>)}</dd>
        </div>
      </dl>

      <Block title="Lifecycle" aside={p.stage}>
        <LifecycleTrack stage={p.stage} />
      </Block>

      <Block title="Architecture" aside="conceptual">
        <ArchitectureFlow nodes={p.architecture} />
      </Block>

      <Block title="Related notes" aside={String(notes.length)}>
        {notes.length ? <div className="-mx-5 -mb-4 border-t border-line-subtle"><KnowledgeList items={notes} showSummary={false} bordered={false} /></div> : <p className="t-meta">No notes linked yet.</p>}
      </Block>

      <Block title="Recent activity" aside={String(events.length)}>
        {events.length ? <ActivityLog events={events} /> : <p className="t-meta">No recorded activity.</p>}
      </Block>
    </article>
  );
}
