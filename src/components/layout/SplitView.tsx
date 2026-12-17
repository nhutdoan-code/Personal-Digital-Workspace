import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useElementWidth } from "@/hooks/useElementWidth";
import { cn } from "@/utils/cn";

interface Props {
  list: ReactNode;
  detail: ReactNode;
  /** Whether an item is selected; when false on narrow widths the list is shown. */
  hasSelection: boolean;
  backTo: string;
  backLabel: string;
  /** Detail pane width when side-by-side. */
  detailWidth?: number;
  breakpoint?: number;
}

/**
 * Index + detail. Side by side when the workspace is wide enough;
 * otherwise one at a time with a back link, so narrow screens never squeeze both.
 */
export function SplitView({ list, detail, hasSelection, backTo, backLabel, detailWidth = 440, breakpoint = 980 }: Props) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const split = width >= breakpoint;
  return (
    <div ref={ref}>
      {split ? (
        <div className="grid items-start gap-6" style={{ gridTemplateColumns: `minmax(0,1fr) ${detailWidth}px` }}>
          <div className="min-w-0">{list}</div>
          <div className="sticky top-0 min-w-0">{detail}</div>
        </div>
      ) : hasSelection ? (
        <div>
          <Link to={backTo} className={cn("mb-4 inline-flex h-7 items-center gap-1.5 rounded-sm pr-2 text-[12.5px] text-fg-muted hover:text-fg")}>
            <ArrowLeft size={14} /> {backLabel}
          </Link>
          {detail}
        </div>
      ) : (
        list
      )}
    </div>
  );
}
