import type { Project } from "@/types";

/**
 * SAMPLE DATA — edit freely.
 * Zenith Books and Lucent are placeholders named by the owner; their
 * descriptions, stacks and dates are illustrative, not records of real work.
 * Personal Digital Workspace describes this repository.
 */
export const projects: Project[] = [
  {
    id: "personal-digital-workspace",
    name: "Personal Digital Workspace",
    summary: "The browser-based workspace you are looking at: portfolio, digital garden and daily engineering environment.",
    description:
      "A long-term personal platform combining a developer portfolio, a digital garden and a private workspace for projects, documentation, research and AI-assisted work. Phase 1 delivers the personal view: application shell, design system, overview, project and knowledge indexes, and the AI panel foundation.",
    category: "Platform",
    stack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Zustand"],
    status: "active",
    stage: "development",
    updatedAt: "2026-11-27",
    startedAt: "2026-11-01",
    repository: null,
    architecture: [
      { id: "ui", label: "Web client", detail: "React · Vite" },
      { id: "state", label: "Local state", detail: "Zustand · localStorage" },
      { id: "api", label: "Workspace API", detail: "Planned" },
      { id: "db", label: "Storage", detail: "Planned" },
    ],
    sample: false,
  },
  {
    id: "zenith-books",
    name: "Zenith Books",
    summary: "Book catalogue and ordering platform with a REST backend and role-based access.",
    description:
      "Sample description. A web platform for browsing a book catalogue, managing an inventory and placing orders, built around a layered Spring backend with token-based authentication. Replace with the real scope, decisions and outcomes.",
    category: "Web application",
    stack: ["Java", "Spring Boot", "Spring Security", "MariaDB", "React"],
    status: "active",
    stage: "development",
    updatedAt: "2026-11-24",
    startedAt: "2026-09-08",
    repository: { host: "github", path: "your-account/zenith-books" },
    architecture: [
      { id: "ui", label: "Frontend", detail: "React SPA" },
      { id: "api", label: "REST API", detail: "Spring Web · JWT" },
      { id: "svc", label: "Services", detail: "Domain + security layer" },
      { id: "db", label: "Database", detail: "MariaDB" },
    ],
    sample: true,
  },
  {
    id: "lucent",
    name: "Lucent",
    summary: "Personal reading and highlights app with offline-first sync.",
    description:
      "Sample description. A cross-platform app for collecting reading highlights and turning them into reviewable notes, designed to work offline and sync when a connection is available. Replace with the real scope.",
    category: "Mobile application",
    stack: ["TypeScript", "React Native", "Node.js", "MongoDB"],
    status: "planned",
    stage: "planning",
    updatedAt: "2026-11-18",
    startedAt: "2026-11-10",
    repository: { host: "github", path: "your-account/lucent" },
    architecture: [
      { id: "ui", label: "Mobile client", detail: "React Native" },
      { id: "api", label: "Sync API", detail: "Node.js" },
      { id: "svc", label: "Sync service", detail: "Conflict resolution" },
      { id: "db", label: "Database", detail: "MongoDB" },
    ],
    sample: true,
  },
];

export const projectById = (id: string) => projects.find((p) => p.id === id);
