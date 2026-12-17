import type { AppNotification } from "@/types";

/** System notices that describe the real state of this build. */
export const notifications: AppNotification[] = [
  {
    id: "n1",
    tone: "warning",
    title: "AI model not connected",
    body: "The assistant panel runs in demo mode. No message leaves this browser.",
    at: "2026-11-27T09:00:00",
  },
  {
    id: "n2",
    tone: "info",
    title: "Content is sample data",
    body: "Projects, notes and activity come from src/data/mock and are meant to be edited.",
    at: "2026-11-27T09:00:00",
  },
  {
    id: "n3",
    tone: "success",
    title: "Phase 1 build",
    body: "Shell, overview, projects, garden and journal are available. Other modules are marked planned.",
    at: "2026-11-27T09:00:00",
  },
];
