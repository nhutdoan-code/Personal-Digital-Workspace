import { forwardRef, type InputHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
  trailing?: React.ReactNode;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, Props>(function Input({ icon: Icon, trailing, className, wrapperClassName, ...rest }, ref) {
  return (
    <label
      className={cn(
        "flex h-8 items-center gap-2 rounded-sm border border-line bg-inset px-2.5 text-[13px] transition-colors duration-[var(--dur-fast)]",
        "focus-within:border-accent-muted focus-within:shadow-[0_0_0_3px_var(--accent-subtle)] hover:border-line-strong",
        wrapperClassName,
      )}
    >
      {Icon && <Icon size={14} strokeWidth={1.75} className="shrink-0 text-fg-muted" />}
      <input ref={ref} className={cn("min-w-0 flex-1 bg-transparent outline-none focus-visible:shadow-none", className)} {...rest} />
      {trailing}
    </label>
  );
});
