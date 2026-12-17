import type { ActivityEvent } from "@/types";

/** SAMPLE DATA — a work log. Replace with real events once persistence exists. */
export const activity: ActivityEvent[] = [
  { id: "a1", kind: "project", verb: "Updated", target: "Personal Digital Workspace", path: "/projects/personal-digital-workspace", at: "2026-11-27T09:40:00", detail: "Phase 1 shell and design tokens" },
  { id: "a2", kind: "note", verb: "Revised note", target: "Spring Security filter chain", path: "/garden/spring-security", at: "2026-11-26T21:15:00", detail: "Added request path section" },
  { id: "a3", kind: "journal", verb: "Wrote journal entry", target: "Choosing a direction for the workspace", path: "/journal/j-2026-11-26", at: "2026-11-26T19:02:00" },
  { id: "a4", kind: "note", verb: "Created note", target: "JWT authentication", path: "/garden/jwt-authentication", at: "2026-11-25T16:30:00" },
  { id: "a5", kind: "project", verb: "Updated", target: "Zenith Books", path: "/projects/zenith-books", at: "2026-11-24T14:05:00", detail: "Order service endpoints" },
  { id: "a6", kind: "documentation", verb: "Documented", target: "Zenith Books API errors", at: "2026-11-23T11:20:00", detail: "Error envelope and codes" },
  { id: "a7", kind: "learning", verb: "Started topic", target: "Software architecture", at: "2026-11-21T20:00:00" },
  { id: "a8", kind: "note", verb: "Marked evergreen", target: "REST API design conventions", path: "/garden/rest-api-design", at: "2026-11-20T10:45:00" },
  { id: "a9", kind: "project", verb: "Created project", target: "Lucent", path: "/projects/lucent", at: "2026-11-18T17:10:00" },
];
