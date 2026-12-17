import { useLocation } from "react-router-dom";
import { findNavItem, groupOf, type NavItem } from "@/components/navigation/nav";
import { knowledgeById, projectById } from "@/data/mock";
import { useJournal } from "@/stores/journal";

export interface RouteContext {
  group?: string;
  page?: NavItem;
  item?: { label: string; kind: string };
  /** Short label for the AI panel, e.g. "Project · Zenith Books". */
  aiLabel: string;
  aiKind: "home" | "project" | "garden" | "journal" | "documentation" | "code" | "research" | "page";
  aiDetail: Record<string, unknown>;
}

/** Derives breadcrumb + AI context from the current URL. */
export function useRouteContext(): RouteContext {
  const { pathname } = useLocation();
  const entries = useJournal((s) => s.entries);
  const page = findNavItem(pathname);
  const group = page ? groupOf(page)?.label : undefined;
  const [, section, id] = pathname.split("/");

  if (section === "projects" && id) {
    const p = projectById(id);
    if (p) return { group, page, item: { label: p.name, kind: "Project" }, aiLabel: `Project · ${p.name}`, aiKind: "project", aiDetail: { project: p.id, stack: p.stack, stage: p.stage } };
  }
  if (section === "garden" && id) {
    const k = knowledgeById(id);
    if (k) return { group, page, item: { label: k.title, kind: "Note" }, aiLabel: `Garden note · ${k.title}`, aiKind: "garden", aiDetail: { note: k.id, stage: k.stage } };
  }
  if (section === "journal" && id) {
    const e = entries.find((j) => j.id === id);
    if (e) return { group, page, item: { label: e.title || "Untitled entry", kind: "Entry" }, aiLabel: `Journal · ${e.title || "Untitled entry"}`, aiKind: "journal", aiDetail: { entry: e.id } };
  }
  if (!page) return { aiLabel: "Workspace", aiKind: "page", aiDetail: { path: pathname } };
  if (page.id === "home") return { group, page, aiLabel: "Home · Workspace overview", aiKind: "home", aiDetail: { view: "overview" } };
  const kind = page.id === "documentation" ? "documentation" : page.id === "development" ? "code" : page.id === "research" ? "research" : page.id === "garden" ? "garden" : page.id === "projects" ? "project" : "page";
  return { group, page, aiLabel: page.label, aiKind: kind, aiDetail: { view: page.id } };
}
