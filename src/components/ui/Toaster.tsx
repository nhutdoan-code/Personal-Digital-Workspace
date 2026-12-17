import { CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { useToasts, type ToastTone } from "@/stores/toast";
import { cn } from "@/utils/cn";

const icon: Record<ToastTone, React.ReactNode> = {
  neutral: <Info size={15} strokeWidth={1.75} className="text-fg-muted" />,
  info: <Info size={15} strokeWidth={1.75} className="text-info" />,
  success: <CircleCheck size={15} strokeWidth={1.75} className="text-accent" />,
  warning: <TriangleAlert size={15} strokeWidth={1.75} className="text-warning" />,
};

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 left-1/2 z-[90] flex w-[min(380px,calc(100vw-24px))] -translate-x-1/2 flex-col gap-2 md:left-auto md:right-4 md:translate-x-0">
      {toasts.map((t) => (
        <div key={t.id} role="status" className={cn("anim-toast pointer-events-auto flex items-start gap-2.5 rounded-md border border-line bg-elevated px-3 py-2.5 shadow-pop")}>
          <span className="mt-0.5">{icon[t.tone]}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-fg">{t.title}</p>
            {t.body && <p className="t-meta mt-0.5">{t.body}</p>}
          </div>
          <button aria-label="Dismiss" onClick={() => dismiss(t.id)} className="rounded-xs p-0.5 text-fg-muted hover:text-fg">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
