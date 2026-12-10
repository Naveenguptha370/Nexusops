import { CheckCircle2, Info, X, AlertCircle } from "lucide-react";
import { useUIStore } from "@/stores/uiStore";
import { cn } from "@/utils/cn";

export function ToastContainer() {
  const { toasts, removeToast } = useUIStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
      {toasts.map((toast) => {
        const variant = toast.variant ?? "info";
        return (
          <div
            key={toast.id}
            className={cn(
              "flex items-start gap-2.5 rounded-lg border bg-surface px-3.5 py-3 shadow-sm",
              variant === "error" && "border-red-200",
              variant === "success" && "border-emerald-200",
              variant === "info" && "border-border"
            )}
          >
            {variant === "success" && (
              <CheckCircle2 className="h-4 w-4 text-status-success shrink-0 mt-0.5" />
            )}
            {variant === "error" && (
              <AlertCircle className="h-4 w-4 text-status-danger shrink-0 mt-0.5" />
            )}
            {variant === "info" && <Info className="h-4 w-4 text-lavender-600 shrink-0 mt-0.5" />}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-ink">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-ink-muted">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-ink-muted hover:text-ink"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
