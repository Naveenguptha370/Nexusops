import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-ink-secondary">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "flex h-9 w-full rounded-md border bg-surface px-3 py-1.5 text-sm text-ink transition-colors",
            "placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 focus-visible:border-lavender-500",
            "disabled:cursor-not-allowed disabled:bg-canvas disabled:opacity-60",
            error ? "border-status-danger focus-visible:ring-status-danger" : "border-border",
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-status-danger">{error}</p>}
        {!error && hint && <p className="text-xs text-ink-muted">{hint}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
