import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export type BadgeVariant = "neutral" | "lavender" | "success" | "warning" | "danger";

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  neutral: "bg-subtle text-ink-secondary border-border",
  lavender: "bg-lavender-50 text-lavender-700 border-lavender-200",
  success: "bg-status-success-bg text-status-success border-emerald-200",
  warning: "bg-status-warning-bg text-status-warning border-amber-200",
  danger: "bg-status-danger-bg text-status-danger border-red-200",
};

export function Badge({ children, variant = "neutral", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium leading-tight",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
