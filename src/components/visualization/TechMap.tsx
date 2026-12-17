import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { KnowledgeItem, Project, TechGroup, Technology } from "@/types";
import { useElementWidth } from "@/hooks/useElementWidth";
import { cn } from "@/utils/cn";

interface Props {
  technologies: Technology[];
  groups: { id: TechGroup; label: string }[];
  projects: Project[];
  notes: KnowledgeItem[];
}

type NodeRef = `t:${string}` | `p:${string}` | `n:${string}`;

const ROW = 22;
const GROUP_GAP = 10;
const TOP = 34;

/**
 * Technology ecosystem: notes (what was studied) → technologies → projects (where it was used).
 * Links are derived from the data, not drawn by hand. Hover or focus any node to trace it.
 */
export function TechMap({ technologies, groups, projects, notes }: Props) {
  const navigate = useNavigate();
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hot, setHot] = useState<NodeRef | null>(null);
  const showNotes = width >= 600;

  const layout = useMemo(() => {
    // Middle column: technologies grouped
    const techPos: Record<string, number> = {};
    const groupPos: { id: TechGroup; label: string; y: number }[] = [];
    let y = TOP;
    for (const g of groups) {
      const items = technologies.filter((t) => t.group === g.id);
      if (!items.length) continue;
      groupPos.push({ ...g, y: y - 4 });
      y += 14;
      for (const t of items) { techPos[t.id] = y; y += ROW; }
      y += GROUP_GAP;
    }
    const height = y - GROUP_GAP + 14;
    const spread = (n: number, i: number) => TOP + ((height - TOP - 24) * (i + 0.5)) / n;
    const projPos = Object.fromEntries(projects.map((p, i) => [p.id, spread(projects.length, i)]));
    const notePos = Object.fromEntries(notes.map((n, i) => [n.id, spread(notes.length, i)]));
    return { techPos, groupPos, projPos, notePos, height };
  }, [technologies, groups, projects, notes]);

  // Column geometry
  const W = Math.max(width, 320);
  const techW = 150;
  const xNoteDot = showNotes ? Math.round(W * 0.27) : 0;
  const xTechL = showNotes ? Math.round(W * 0.43) : 96;
  const xTechR = xTechL + techW;
  const xProj = Math.max(xTechR + 70, Math.round(W * (showNotes ? 0.76 : 0.62)));

  const links = useMemo(() => {
    const out: { a: NodeRef; b: NodeRef; tech: string }[] = [];
    for (const t of technologies) {
      for (const p of t.projects) out.push({ a: `t:${t.id}`, b: `p:${p}`, tech: t.id });
      if (showNotes) for (const n of t.knowledge) out.push({ a: `n:${n}`, b: `t:${t.id}`, tech: t.id });
    }
    return out;
  }, [technologies, showNotes]);

  // Connected set for highlighting
  const lit = useMemo(() => {
    if (!hot) return null;
    const set = new Set<string>([hot]);
    const [kind, id] = hot.split(":") as ["t" | "p" | "n", string];
    if (kind === "t") {
      const t = technologies.find((x) => x.id === id)!;
      t.projects.forEach((p) => set.add(`p:${p}`));
      t.knowledge.forEach((n) => set.add(`n:${n}`));
    } else {
      for (const t of technologies) {
        const hit = kind === "p" ? t.projects.includes(id) : t.knowledge.includes(id);
        if (hit) { set.add(`t:${t.id}`); if (kind === "p") t.knowledge.forEach((n) => set.add(`n:${n}`)); else t.projects.forEach((p) => set.add(`p:${p}`)); }
      }
    }
    return set;
  }, [hot, technologies]);

  const isLit = (r: string) => !lit || lit.has(r);
  const linkLit = (l: { a: NodeRef; b: NodeRef; tech: string }) => {
    if (!lit || !hot) return true;
    const [kind] = hot.split(":");
    if (kind === "t") return l.tech === hot.slice(2);
    return lit.has(l.a) && lit.has(l.b) && lit.has(`t:${l.tech}`);
  };

  const yOf = (r: NodeRef) => {
    const [k, id] = r.split(":");
    return k === "t" ? layout.techPos[id] : k === "p" ? layout.projPos[id] : layout.notePos[id];
  };
  const curve = (x1: number, y1: number, x2: number, y2: number) => {
    const mx = (x1 + x2) / 2;
    return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  };

  const nodeProps = (r: NodeRef, onOpen?: () => void) => ({
    tabIndex: 0,
    role: onOpen ? "link" : "img",
    onMouseEnter: () => setHot(r),
    onMouseLeave: () => setHot(null),
    onFocus: () => setHot(r),
    onBlur: () => setHot(null),
    onClick: onOpen,
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" && onOpen) onOpen(); },
    className: cn("outline-none transition-opacity duration-[var(--dur-base)]", onOpen && "cursor-pointer", isLit(r) ? "opacity-100" : "opacity-25"),
  });

  return (
    <div ref={ref} className="relative w-full">
      {width > 0 && (
        <svg width={W} height={layout.height} role="group" aria-label="Technology map linking notes, technologies and projects" className="block select-none">
          {/* Column headings */}
          <g className="t-mono" fontSize={10.5} fill="var(--fg-muted)">
            {showNotes && <text x={xNoteDot - 8} y={12} textAnchor="end">Notes</text>}
            <text x={xTechL} y={12}>Technologies</text>
            <text x={xProj + 12} y={12}>Projects</text>
          </g>

          {/* Links */}
          <g fill="none">
            {links.map((l, i) => {
              const fromX = l.a.startsWith("n:") ? xNoteDot : xTechR;
              const toX = l.b.startsWith("t:") ? xTechL : xProj;
              const on = linkLit(l);
              return (
                <path
                  key={i}
                  d={curve(fromX, yOf(l.a), toX, yOf(l.b))}
                  stroke={hot && on ? "var(--accent)" : "var(--viz-link)"}
                  strokeOpacity={hot ? (on ? 0.9 : 0.12) : 0.75}
                  strokeWidth={hot && on ? 1.25 : 1}
                  style={{ transition: "stroke-opacity var(--dur-base), stroke var(--dur-base)" }}
                />
              );
            })}
          </g>

          {/* Group labels */}
          {layout.groupPos.map((g) => (
            <text key={g.id} x={xTechL + 2} y={g.y + 4} fontSize={10} fill="var(--fg-muted)" className="t-mono">
              {g.label}
            </text>
          ))}

          {/* Notes */}
          {showNotes &&
            notes.map((n) => (
              <g key={n.id} {...nodeProps(`n:${n.id}`, () => navigate(`/garden/${n.id}`))} aria-label={`Note: ${n.title}`}>
                <rect x={0} y={layout.notePos[n.id] - 10} width={xNoteDot + 6} height={20} fill="transparent" />
                <text x={xNoteDot - 10} y={layout.notePos[n.id] + 4} textAnchor="end" fontSize={12} fill={hot === `n:${n.id}` ? "var(--fg)" : "var(--fg-secondary)"}>
                  {n.title.length > 30 ? n.title.slice(0, 29) + "…" : n.title}
                </text>
                <circle cx={xNoteDot} cy={layout.notePos[n.id]} r={3} fill="var(--bg-surface)" stroke="var(--fg-muted)" strokeWidth={1.25} />
              </g>
            ))}

          {/* Technologies */}
          {technologies.map((t) => {
            const y = layout.techPos[t.id];
            const r = `t:${t.id}` as NodeRef;
            const unused = t.projects.length === 0;
            return (
              <g key={t.id} {...nodeProps(r)} aria-label={`${t.name}: ${t.projects.length} projects, ${t.knowledge.length} notes`}>
                <rect x={xTechL} y={y - 9} width={techW} height={18} rx={4} fill={hot === r ? "var(--bg-hover)" : "var(--bg-elevated)"} stroke="var(--line)" />
                <text x={xTechL + 10} y={y + 4} fontSize={12} fill="var(--fg)">{t.name}</text>
                <text x={xTechR - 8} y={y + 4} fontSize={10.5} textAnchor="end" fill="var(--fg-muted)" className="t-mono">
                  {unused ? "–" : `${t.projects.length}p`}
                </text>
                {showNotes && t.knowledge.length > 0 && <circle cx={xTechL} cy={y} r={2.5} fill="var(--fg-muted)" />}
                {!unused && <circle cx={xTechR} cy={y} r={2.5} fill="var(--fg-muted)" />}
              </g>
            );
          })}

          {/* Projects */}
          {projects.map((p) => {
            const y = layout.projPos[p.id];
            const r = `p:${p.id}` as NodeRef;
            return (
              <g key={p.id} {...nodeProps(r, () => navigate(`/projects/${p.id}`))} aria-label={`Project: ${p.name}`}>
                <rect x={xProj - 6} y={y - 12} width={W - xProj + 6} height={24} fill="transparent" />
                <circle cx={xProj} cy={y} r={4} fill={hot === r || (lit && lit.has(r)) ? "var(--accent)" : "var(--bg-surface)"} stroke="var(--accent)" strokeWidth={1.5} />
                <text x={xProj + 12} y={y + 4} fontSize={12.5} fontWeight={550} fill="var(--fg)">{p.name}</text>
                <text x={xProj + 12} y={y + 19} fontSize={11} fill="var(--fg-muted)">{p.category}</text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
