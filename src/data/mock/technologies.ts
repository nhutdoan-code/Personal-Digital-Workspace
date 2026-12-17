import type { TechGroup, Technology } from "@/types";

/**
 * SAMPLE DATA — technologies and how they connect to projects and notes.
 * Confirm or edit; nothing here is a claim of proficiency.
 */
export const technologies: Technology[] = [
  { id: "react", name: "React", group: "frontend", projects: ["personal-digital-workspace", "zenith-books"], knowledge: ["react-architecture"] },
  { id: "typescript", name: "TypeScript", group: "frontend", projects: ["personal-digital-workspace", "lucent"], knowledge: ["react-architecture"] },
  { id: "tailwind", name: "Tailwind CSS", group: "frontend", projects: ["personal-digital-workspace"], knowledge: [] },
  { id: "java", name: "Java", group: "backend", projects: ["zenith-books"], knowledge: ["spring-security"] },
  { id: "spring", name: "Spring", group: "backend", projects: ["zenith-books"], knowledge: ["spring-security", "jwt-authentication"] },
  { id: "node", name: "Node.js", group: "backend", projects: ["lucent"], knowledge: [] },
  { id: "sql", name: "SQL", group: "database", projects: ["zenith-books"], knowledge: ["database-design"] },
  { id: "mariadb", name: "MariaDB", group: "database", projects: ["zenith-books"], knowledge: ["database-design"] },
  { id: "postgresql", name: "PostgreSQL", group: "database", projects: [], knowledge: ["database-design"] },
  { id: "mongodb", name: "MongoDB", group: "database", projects: ["lucent"], knowledge: [] },
  { id: "git", name: "Git", group: "tools", projects: ["personal-digital-workspace", "zenith-books", "lucent"], knowledge: [] },
  { id: "docker", name: "Docker", group: "tools", projects: ["zenith-books"], knowledge: ["docker-basics"] },
  { id: "rest", name: "REST", group: "architecture", projects: ["zenith-books", "lucent"], knowledge: ["rest-api-design"] },
  { id: "jwt", name: "JWT", group: "architecture", projects: ["zenith-books"], knowledge: ["jwt-authentication"] },
  { id: "react-native", name: "React Native", group: "mobile", projects: ["lucent"], knowledge: [] },
];

export const techGroups: { id: TechGroup; label: string }[] = [
  { id: "frontend", label: "Frontend" },
  { id: "backend", label: "Backend" },
  { id: "database", label: "Database" },
  { id: "tools", label: "Tools" },
  { id: "architecture", label: "Architecture" },
  { id: "mobile", label: "Mobile" },
];
