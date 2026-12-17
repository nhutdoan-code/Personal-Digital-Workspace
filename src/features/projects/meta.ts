import type { LifecycleStage, ProjectStatus } from "@/types";
import type { Tone } from "@/components/ui";

export const statusMeta: Record<ProjectStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "accent" },
  planned: { label: "Planned", tone: "neutral" },
  paused: { label: "Paused", tone: "warning" },
  shipped: { label: "Shipped", tone: "info" },
};

export const lifecycle: { id: LifecycleStage; label: string }[] = [
  { id: "idea", label: "Idea" },
  { id: "planning", label: "Planning" },
  { id: "development", label: "Development" },
  { id: "testing", label: "Testing" },
  { id: "documentation", label: "Docs" },
  { id: "release", label: "Release" },
];
