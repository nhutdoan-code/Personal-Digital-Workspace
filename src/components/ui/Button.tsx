import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";
import { Tooltip } from "./Tooltip";

type Variant = "primary" | "secondary" | "ghost" | "subtle";
type Size = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-sm font-medium select-none " +
  "transition-[background-color,border-color,color] duration-[var(--dur-fast)] disabled:opacity-45 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-fg-on-accent hover:bg-accent-hover border border-transparent",
  secondary: "bg-elevated text-fg border border-line hover:bg-hover hover:border-line-strong",
  ghost: "text-fg-secondary hover:text-fg hover:bg-hover border border-transparent",
  subtle: "bg-surface text-fg-secondary border border-line-subtle hover:text-fg hover:bg-hover",
};

const sizes: Record<Size, string> = {
  sm: "h-7 px-2.5 text-[12.5px]",
  md: "h-8 px-3 text-[13px]",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  trailing?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", icon: Icon, trailing, className, children, type = "button", ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {Icon && <Icon size={size === "sm" ? 14 : 15} strokeWidth={1.75} className="shrink-0" />}
      {children}
      {trailing}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  size?: "sm" | "md";
  active?: boolean;
  tooltipSide?: "top" | "bottom" | "left" | "right";
}

/** Icon-only control. Always has an accessible label and a tooltip. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, label, shortcut, size = "md", active, tooltipSide = "bottom", className, type = "button", ...rest },
  ref,
) {
  return (
    <Tooltip label={label} shortcut={shortcut} side={tooltipSide}>
      <button
        ref={ref}
        type={type}
        aria-label={label}
        aria-pressed={active}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-sm text-fg-muted transition-colors duration-[var(--dur-fast)]",
          "hover:bg-hover hover:text-fg disabled:opacity-40 disabled:pointer-events-none",
          size === "sm" ? "h-7 w-7" : "h-8 w-8",
          active && "bg-selected text-fg",
          className,
        )}
        {...rest}
      >
        <Icon size={size === "sm" ? 15 : 16} strokeWidth={1.75} />
      </button>
    </Tooltip>
  );
});
