/* Domain types for the workspace. Mock data and future services share these. */

export type ProjectStatus = "active" | "paused" | "planned" | "shipped";
export type LifecycleStage = "idea" | "planning" | "development" | "testing" | "documentation" | "release";
export type KnowledgeStage = "seed" | "growing" | "evergreen";
export type TechGroup = "frontend" | "backend" | "database" | "tools" | "architecture" | "mobile";

export interface ArchitectureNode {
  id: string;
  label: string;
  detail: string;
}

export interface Project {
  id: string;
  name: string;
  summary: string;
  description: string;
  category: string;
  stack: string[];
  status: ProjectStatus;
  stage: LifecycleStage;
  updatedAt: string; // ISO date
  startedAt: string; // ISO date
  repository: { host: string; path: string } | null;
  architecture: ArchitectureNode[];
  /** Whether the project content is illustrative sample data. */
  sample: boolean;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  category: string;
  technology: string;
  stage: KnowledgeStage;
  updatedAt: string;
  summary: string;
  body: string; // markdown
  related: string[]; // project ids
}

export type ActivityKind = "project" | "note" | "documentation" | "learning" | "journal" | "system";

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  verb: string;
  target: string;
  path?: string;
  at: string; // ISO datetime
  detail?: string;
}

export interface FocusItem {
  id: string;
  topic: string;
  category: string;
  description: string;
  status: string;
  path: string;
}

export interface Technology {
  id: string;
  name: string;
  group: TechGroup;
  projects: string[];
  knowledge: string[];
}

export interface JournalEntry {
  id: string;
  title: string;
  date: string;
  body: string;
  tags: string[];
  draft?: boolean;
}

export interface AppNotification {
  id: string;
  tone: "info" | "warning" | "success";
  title: string;
  body: string;
  at: string;
}
