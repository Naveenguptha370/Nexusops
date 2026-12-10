import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Play, Plus, Workflow } from "lucide-react";
import { useState } from "react";
import { Badge, Button, Input, Modal, Select, Skeleton, Tabs } from "@/components/common";
import { getErrorMessage } from "@/services/api";
import { automationService } from "@/services/automationService";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";

export default function AutomationPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const addToast = useUIStore((s) => s.addToast);

  const [tab, setTab] = useState("rules");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [triggerEvent, setTriggerEvent] = useState("task_overdue");
  const [actionType, setActionType] = useState("create_notification");

  const canManage =
    user?.role === "super_admin" ||
    user?.role === "org_admin" ||
    user?.role === "project_manager";

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ["automation-rules"],
    queryFn: () => automationService.listRules(),
  });

  const { data: executions = [] } = useQuery({
    queryKey: ["automation-executions"],
    queryFn: () => automationService.listExecutions(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      automationService.createRule({
        name,
        description: description || undefined,
        trigger_event: triggerEvent,
        action_type: actionType,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["automation-rules"] });
      setCreateOpen(false);
      setName("");
      setDescription("");
      addToast({ title: "Automation rule created", variant: "success" });
    },
    onError: (err) => {
      addToast({ title: "Failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_enabled }: { id: string; is_enabled: boolean }) =>
      automationService.toggleRule(id, is_enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["automation-rules"] });
    },
  });

  const runMutation = useMutation({
    mutationFn: () => automationService.evaluate(),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["automation-executions"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      addToast({
        title: "Automation engine executed",
        description: `${res.rules_executed} rules evaluated, ${res.notifications_created} alerts issued.`,
        variant: "success",
      });
    },
    onError: (err) => {
      addToast({ title: "Execution failed", description: getErrorMessage(err), variant: "error" });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Workflow Automation</h1>
          <p className="text-xs text-ink-muted">
            Local rule-based triggers, automated progress rollups, and execution audit logs.
          </p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              leftIcon={<Play className="h-3.5 w-3.5" />}
              loading={runMutation.isPending}
              onClick={() => runMutation.mutate()}
            >
              Run Engine Now
            </Button>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              New Rule
            </Button>
          </div>
        )}
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "rules", label: "Rules", count: rules.length },
          { id: "executions", label: "Execution History", count: executions.length },
        ]}
      />

      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : tab === "rules" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-lg border border-border bg-surface p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Workflow className="h-4 w-4 text-lavender-600" />
                    <h2 className="text-sm font-semibold text-ink">{rule.name}</h2>
                  </div>
                  <Badge variant={rule.is_enabled ? "success" : "neutral"}>
                    {rule.is_enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
                {rule.description && (
                  <p className="mt-1.5 text-xs text-ink-secondary">{rule.description}</p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="font-mono text-[11px] text-ink-muted">
                  {rule.trigger_event} → {rule.action_type}
                </span>
                {canManage && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toggleMutation.mutate({ id: rule.id, is_enabled: !rule.is_enabled })
                    }
                  >
                    {rule.is_enabled ? "Disable" : "Enable"}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-canvas/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-2.5">Rule</th>
                <th className="px-4 py-2.5">Trigger</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Details</th>
                <th className="px-4 py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {executions.map((ex) => (
                <tr key={ex.id}>
                  <td className="px-4 py-2.5 font-medium text-ink">{ex.rule_name}</td>
                  <td className="px-4 py-2.5 font-mono text-ink-muted">{ex.trigger_event}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant={ex.status === "success" ? "success" : "danger"}>
                      {ex.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-ink-secondary">{ex.details}</td>
                  <td className="px-4 py-2.5 tabular-nums text-ink-muted">
                    {new Date(ex.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Automation Rule">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) createMutation.mutate();
          }}
          className="space-y-3.5"
        >
          <Input
            label="Rule Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Select
            label="Trigger Event"
            value={triggerEvent}
            onChange={(e) => setTriggerEvent(e.target.value)}
            options={[
              { label: "Task Overdue", value: "task_overdue" },
              { label: "Deadline Approaching (3d)", value: "deadline_approaching" },
              { label: "Task Completed", value: "task_completed" },
              { label: "Task Assigned", value: "task_assigned" },
              { label: "Project Completion Check", value: "project_completion_check" },
            ]}
          />
          <Select
            label="Action"
            value={actionType}
            onChange={(e) => setActionType(e.target.value)}
            options={[
              { label: "Create In-App Notification", value: "create_notification" },
              { label: "Update Project Progress", value: "update_project_progress" },
              { label: "Mark Project Completed", value: "mark_project_completed" },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create Rule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
