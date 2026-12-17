import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Square } from "lucide-react";
import { Page } from "@/components/layout/Page";
import { findNavItem } from "@/components/navigation/nav";
import { LearningCycle } from "@/components/visualization/LearningCycle";
import NotFoundPage from "../NotFound/NotFoundPage";

/** Honest placeholder for modules that are planned but not built in phase 1. */
export default function NotImplementedPage() {
  const { pathname } = useLocation();
  const item = findNavItem(pathname);
  if (!item) return <NotFoundPage />;
  const Icon = item.icon;
  return (
    <Page>
      <div className="max-w-[760px]">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface text-fg-muted">
            <Icon size={17} strokeWidth={1.6} />
          </span>
          <span className="rounded-xs border border-line px-1.5 py-0.5 text-[11px] font-medium text-fg-secondary">Planned · Phase {item.phase}</span>
          <span className="t-mono text-[11px] text-fg-muted">not implemented in this build</span>
        </div>
        <h1 className="t-page">{item.label}</h1>
        <p className="t-body mt-2 max-w-[60ch]">{item.purpose}</p>

        <section className="mt-8">
          <h2 className="t-label mb-2">Planned capabilities</h2>
          <ul className="overflow-hidden rounded-md border border-line-subtle bg-surface">
            {item.planned?.map((p) => (
              <li key={p} className="flex items-center gap-3 border-b border-line-subtle px-4 py-2.5 text-[13px] text-fg-secondary last:border-0">
                <Square size={13} className="shrink-0 text-fg-disabled" />
                {p}
              </li>
            ))}
          </ul>
        </section>

        {item.id === "learning" && (
          <section className="mt-8">
            <h2 className="t-label mb-2">Learning model</h2>
            <LearningCycle />
          </section>
        )}

        <p className="mt-8 text-[12.5px] text-fg-muted">
          Nothing on this page is functional yet. Related material lives in{" "}
          <Link to="/projects" className="text-fg-secondary underline decoration-line-strong underline-offset-2 hover:text-fg">Projects</Link> and{" "}
          <Link to="/garden" className="text-fg-secondary underline decoration-line-strong underline-offset-2 hover:text-fg">Garden</Link>.
        </p>
        <Link to="/" className="mt-4 inline-flex items-center gap-1 text-[12.5px] text-fg-secondary hover:text-fg">Back to overview <ArrowRight size={12} /></Link>
      </div>
    </Page>
  );
}
