import type { FocusItem } from "@/types";

/** SAMPLE DATA — current focus topics named by the owner. */
export const focus: FocusItem[] = [
  {
    id: "f1",
    topic: "Building Zenith Books",
    category: "Project",
    description: "Order flow and token-based authentication for the REST backend.",
    status: "In development",
    path: "/projects/zenith-books",
  },
  {
    id: "f2",
    topic: "Developing Lucent",
    category: "Project",
    description: "Scoping the offline-first data model before writing code.",
    status: "Planning",
    path: "/projects/lucent",
  },
  {
    id: "f3",
    topic: "Software architecture and backend security",
    category: "Study",
    description: "Layered design, the Spring Security filter chain and JWT handling.",
    status: "Studying",
    path: "/garden",
  },
];
