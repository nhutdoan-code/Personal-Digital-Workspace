import type { KnowledgeStage } from "@/types";

export const stageMeta: Record<KnowledgeStage, { label: string; description: string }> = {
  seed: { label: "Seed", description: "Captured idea or first notes" },
  growing: { label: "Growing", description: "Being expanded and tested in practice" },
  evergreen: { label: "Evergreen", description: "Stable, reviewed and reusable" },
};

/** Growth stage as a quiet geometric glyph: hollow → half → filled. */
export function StageGlyph({ stage, size = 12 }: { stage: KnowledgeStage; size?: number }) {
  const r = size / 2 - 1;
  const c = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="shrink-0">
      <circle cx={c} cy={c} r={r} fill="none" stroke={stage === "seed" ? "var(--fg-muted)" : "var(--accent)"} strokeWidth="1.25" />
      {stage === "growing" && <path d={`M ${c} ${c - r} A ${r} ${r} 0 0 1 ${c} ${c + r} Z`} fill="var(--accent)" />}
      {stage === "evergreen" && <circle cx={c} cy={c} r={r - 0.6} fill="var(--accent)" />}
    </svg>
  );
}

export function StageLabel({ stage }: { stage: KnowledgeStage }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-fg-secondary">
      <StageGlyph stage={stage} />
      {stageMeta[stage].label}
    </span>
  );
}
