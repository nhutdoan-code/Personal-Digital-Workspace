import { Fragment } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";

const steps = [
  { id: "study", label: "Studying", detail: "Read, watch, take seed notes" },
  { id: "practice", label: "Practising", detail: "Exercises and small experiments" },
  { id: "build", label: "Building", detail: "Apply it in a real project" },
  { id: "document", label: "Documenting", detail: "Write it up as an evergreen note" },
  { id: "revisit", label: "Revisiting", detail: "Review and refine over time" },
];

/** Learning progression model: a loop, not a ladder. */
export function LearningCycle() {
  return (
    <div className="@container">
      <ol className="grid gap-2 @min-[44rem]:flex @min-[44rem]:items-stretch">
        {steps.map((s, i) => (
          <Fragment key={s.id}>
            <li className="min-w-0 flex-1 rounded-sm border border-line bg-elevated px-3 py-2.5">
              <p className="t-mono text-[10.5px] text-fg-disabled">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-1 text-[12.5px] font-medium text-fg">{s.label}</p>
              <p className="mt-0.5 text-[11.5px] leading-[1.45] text-fg-muted">{s.detail}</p>
            </li>
            {i < steps.length - 1 && <li aria-hidden className="hidden items-center text-fg-disabled @min-[44rem]:flex"><ArrowRight size={12} /></li>}
          </Fragment>
        ))}
      </ol>
      <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-fg-muted"><RotateCcw size={12} /> Revisiting feeds the next round of study.</p>
    </div>
  );
}
