import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import { Badge, Button, EmptyState, Skeleton, Tabs } from "@/components/common";
import { notificationService } from "@/services/automationService";
import { cn } from "@/utils/cn";

const CATEGORIES = ["all", "assignment", "overdue", "project", "reminder"];

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("notifications");
  const [category, setCategory] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["notifications", category],
    queryFn: () => notificationService.list(category === "all" ? undefined : category),
  });

  const { data: activity = [] } = useQuery({
    queryKey: ["activity-feed"],
    queryFn: () => notificationService.listActivity(),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const notifications = data?.items ?? [];
  const unreadCount = data?.unread_count ?? 0;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Notifications &amp; Activity</h1>
          <p className="text-xs text-ink-muted">
            Real-time database-backed alerts and organization-wide operational history.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            size="sm"
            variant="outline"
            leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
            onClick={() => markAllMutation.mutate()}
          >
            Mark all as read ({unreadCount})
          </Button>
        )}
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "notifications", label: "Notifications", count: unreadCount },
          { id: "activity", label: "Activity Feed", count: activity.length },
        ]}
      />

      {tab === "notifications" && (
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                category === cat
                  ? "border-lavender-300 bg-lavender-50 text-lavender-700"
                  : "border-border bg-surface text-ink-secondary hover:bg-subtle"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : tab === "notifications" ? (
        notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-5 w-5" />}
            title="You are all caught up"
            description="No notifications match this category."
          />
        ) : (
          <div className="rounded-lg border border-border bg-surface divide-y divide-border">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "flex items-start justify-between gap-4 px-4 py-3.5",
                  !n.is_read && "bg-lavender-50/40"
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-lavender-600" />}
                    <span className="text-sm font-medium text-ink">{n.title}</span>
                    <Badge variant="neutral">{n.category}</Badge>
                  </div>
                  <p className="text-xs text-ink-secondary">{n.message}</p>
                  <p className="text-[11px] text-ink-muted">
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
                {!n.is_read && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => markReadMutation.mutate(n.id)}
                  >
                    Mark read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="rounded-lg border border-border bg-surface divide-y divide-border">
          {activity.map((item) => (
            <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-ink">{item.summary}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  {item.entity_type} · {item.action}
                </p>
              </div>
              <span className="text-[11px] text-ink-muted whitespace-nowrap">
                {new Date(item.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
