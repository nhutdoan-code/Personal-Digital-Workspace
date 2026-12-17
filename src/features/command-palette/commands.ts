import { Keyboard, Moon, NotebookPen, PanelLeft, PanelRight, Sprout, FolderKanban, type LucideIcon } from "lucide-react";
import { navItems } from "@/components/navigation/nav";
import { knowledge, projects } from "@/data/mock";
import type { JournalEntry } from "@/types";

export type CommandGroup = "Pages" | "Projects" | "Knowledge" | "Journal" | "Actions";

export interface Command {
  id: string;
  group: CommandGroup;
  label: string;
  hint?: string;
  icon: LucideIcon;
  keywords?: string;
  badge?: string;
  shortcut?: string;
  run: { type: "navigate"; to: string } | { type: "action"; action: ActionId };
}

export type ActionId = "toggle-ai" | "toggle-sidebar" | "cycle-theme" | "new-journal" | "shortcuts";

export function buildCommands(entries: JournalEntry[], mod: string): Command[] {
  const pages: Command[] = navItems.map((n) => ({
    id: `page:${n.id}`,
    group: "Pages",
    label: n.label,
    hint: n.purpose,
    icon: n.icon,
    badge: n.status === "planned" ? "Planned" : undefined,
    run: { type: "navigate", to: n.path },
  }));
  const proj: Command[] = projects.map((p) => ({
    id: `project:${p.id}`,
    group: "Projects",
    label: p.name,
    hint: p.category,
    keywords: p.stack.join(" "),
    icon: FolderKanban,
    run: { type: "navigate", to: `/projects/${p.id}` },
  }));
  const notes: Command[] = knowledge.map((k) => ({
    id: `note:${k.id}`,
    group: "Knowledge",
    label: k.title,
    hint: `${k.category} · ${k.stage}`,
    keywords: `${k.technology} ${k.summary}`,
    icon: Sprout,
    run: { type: "navigate", to: `/garden/${k.id}` },
  }));
  const journal: Command[] = entries.map((e) => ({
    id: `journal:${e.id}`,
    group: "Journal",
    label: e.title || "Untitled entry",
    hint: e.date,
    icon: NotebookPen,
    run: { type: "navigate", to: `/journal/${e.id}` },
  }));
  const actions: Command[] = [
    { id: "act:new-journal", group: "Actions", label: "New journal entry", icon: NotebookPen, run: { type: "action", action: "new-journal" } },
    { id: "act:ai", group: "Actions", label: "Toggle assistant panel", icon: PanelRight, shortcut: `${mod} I`, run: { type: "action", action: "toggle-ai" } },
    { id: "act:sidebar", group: "Actions", label: "Toggle sidebar", icon: PanelLeft, shortcut: `${mod} B`, run: { type: "action", action: "toggle-sidebar" } },
    { id: "act:theme", group: "Actions", label: "Switch theme", keywords: "dark light appearance", icon: Moon, run: { type: "action", action: "cycle-theme" } },
    { id: "act:keys", group: "Actions", label: "Keyboard shortcuts", icon: Keyboard, shortcut: "?", run: { type: "action", action: "shortcuts" } },
  ];
  return [...actions, ...pages, ...proj, ...notes, ...journal];
}
