import {
  Activity, BookText, Boxes, CodeXml, FileUser, Files, FlaskConical, FolderKanban, GraduationCap, House,
  Network, Newspaper, NotebookPen, PenTool, Plug, Settings, Sprout, UserRound, type LucideIcon,
} from "lucide-react";

export type ModuleStatus = "ready" | "partial" | "planned";

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  status: ModuleStatus;
  /** What the module is for — used by the planned-module page and the command palette. */
  purpose: string;
  planned?: string[];
  phase?: number;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    items: [
      { id: "home", label: "Home", path: "/", icon: House, status: "ready", purpose: "Workspace overview: focus, projects, knowledge and recent work." },
      { id: "profile", label: "My Profile", path: "/profile", icon: UserRound, status: "partial", purpose: "Identity, focus areas and technical profile." },
    ],
  },
  {
    id: "build",
    label: "Build",
    items: [
      { id: "projects", label: "Projects", path: "/projects", icon: FolderKanban, status: "ready", purpose: "Index of projects with status, stack, lifecycle and architecture." },
      {
        id: "development", label: "Development", path: "/development", icon: CodeXml, status: "planned", phase: 3,
        purpose: "Repository view, branches, issues and code browsing for linked projects.",
        planned: ["Connect repositories", "Commit and branch history per project", "Code browser with AI explanations"],
      },
      {
        id: "architecture", label: "Architecture", path: "/architecture", icon: Network, status: "planned", phase: 3,
        purpose: "Architecture diagrams and decision records for each project.",
        planned: ["Editable system diagrams", "Architecture decision records (ADR)", "Link components to code and notes"],
      },
    ],
  },
  {
    id: "knowledge",
    label: "Knowledge",
    items: [
      { id: "garden", label: "Garden", path: "/garden", icon: Sprout, status: "ready", purpose: "Notes that grow from seed to evergreen." },
      {
        id: "learning", label: "Learning", path: "/learning", icon: GraduationCap, status: "planned", phase: 2,
        purpose: "Learning paths that move from studying to practising, building, documenting and revisiting.",
        planned: ["Learning paths with milestones", "Spaced revisiting of notes", "Link study topics to projects"],
      },
      { id: "journal", label: "Journal", path: "/journal", icon: NotebookPen, status: "ready", purpose: "Dated writing on decisions, progress and reflection." },
      {
        id: "documentation", label: "Documentation", path: "/documentation", icon: BookText, status: "planned", phase: 2,
        purpose: "Structured technical documentation for projects.",
        planned: ["Doc trees per project", "Versioned pages", "AI-assisted drafting from code and notes"],
      },
    ],
  },
  {
    id: "work",
    label: "Work",
    items: [
      {
        id: "studio", label: "Studio", path: "/studio", icon: PenTool, status: "planned", phase: 3,
        purpose: "Writing and design surface for long-form drafts and diagrams.",
        planned: ["Long-form editor", "Whiteboard and diagrams", "Export to Markdown and PDF"],
      },
      {
        id: "file-lab", label: "File Lab", path: "/file-lab", icon: Files, status: "planned", phase: 3,
        purpose: "Inspect, convert and analyse files.",
        planned: ["Upload and preview files", "Format conversion", "AI file review"],
      },
      {
        id: "sandbox", label: "Sandbox", path: "/sandbox", icon: FlaskConical, status: "planned", phase: 4,
        purpose: "Isolated environment for running code snippets.",
        planned: ["Run snippets in an isolated runtime", "Saved scratch files", "Explicitly authorised execution only"],
      },
    ],
  },
  {
    id: "research",
    label: "Research",
    items: [
      {
        id: "research", label: "News & Research", path: "/research", icon: Newspaper, status: "planned", phase: 3,
        purpose: "Reading list, sources and research threads.",
        planned: ["Feeds and saved articles", "Research threads with sources", "Summaries linked to notes"],
      },
    ],
  },
  {
    id: "career",
    label: "Career",
    items: [
      {
        id: "cv", label: "CV Builder", path: "/cv", icon: FileUser, status: "planned", phase: 2,
        purpose: "Build a CV from projects, skills and experience recorded in the workspace.",
        planned: ["CV sections generated from workspace records", "Multiple versions per role", "PDF export"],
      },
    ],
  },
  {
    id: "system",
    label: "System",
    items: [
      {
        id: "integrations", label: "Integrations", path: "/integrations", icon: Plug, status: "planned", phase: 2,
        purpose: "Connect GitHub, an AI model provider and storage.",
        planned: ["GitHub repositories", "AI model provider and API key", "Cloud storage and backup"],
      },
      { id: "settings", label: "Settings", path: "/settings", icon: Settings, status: "partial", purpose: "Appearance and workspace preferences." },
    ],
  },
];

export const navItems: NavItem[] = navGroups.flatMap((g) => g.items);

export const findNavItem = (pathname: string): NavItem | undefined => {
  if (pathname === "/") return navItems[0];
  return navItems.filter((n) => n.path !== "/").find((n) => pathname === n.path || pathname.startsWith(n.path + "/"));
};

export const groupOf = (item: NavItem) => navGroups.find((g) => g.items.includes(item));

// Re-exported for places that need a generic module icon
export { Activity as ActivityIcon, Boxes as ModulesIcon };
